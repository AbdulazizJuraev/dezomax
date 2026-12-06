/* ============================================================
   DezoMax — YouTube kanallari (js/data-channels.js → CHANNELS) ning BARCHA videolari (2026-12-06, foydalanuvchi so'rovi:
   «kanallarning barcha videolari saytda o'z manzili bilan ko'rinsin, bitta ham tushib qolmasin, yangisi avtomatik o'tsin»).
   Har kanal: uzun videolar (UULF…), jonli efirlar (UULV…), Shorts (/shorts) — API kalitisiz, YouTube sahifasi + innertube.
   Natija: data/yt/<key>.json  { at, id, lf: [[id, nom, ko'rishlar, sana, saytga qo'shilgan kun]], lv: [...], sh: [...] }  (fun-<key>.json bilan bir xil + 5-maydon)
   Keyin tools/gen-video-seo.js ularni /video/<nom>-<ID> sahifalari, sitemap va js/fun-yt.js (kanal sahifasi) ga aylantiradi.

   Ishga tushirish:
     node tools/fetch-channel-all.js            — hamma kanal, faqat yangilari (fayl bo'lsa: eng yangi sahifalardan, tanish videoga yetguncha)
     node tools/fetch-channel-all.js --full     — hammasini qaytadan (ko'rishlar soni yangilanadi)
     node tools/fetch-channel-all.js marvel     — faqat shu kanal (CHANNELS[].key)
   Hech qachon video o'chirilmaydi: yangi ro'yxat eskisi bilan qo'shiladi. Admin'da qo'shilgan yangi kanal keyingi ishga tushishda o'zi olinadi.
   .github/workflows/yt-channels.yml har 3 soatda ishga tushiradi.
   ============================================================ */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'data', 'yt');
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36';
const HEAD = { en: { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9' }, uz: { 'User-Agent': UA, 'Accept-Language': 'uz-UZ,uz;q=0.9' } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const args = process.argv.slice(2);
const FULL = args.includes('--full');
const ONLY = (args.find(a => !a.startsWith('--')) || '').toLowerCase();

async function get(url, opt = {}, tries = 3) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, opt);
      if (r.ok || i >= tries || r.status === 404) return r;
    } catch (e) { if (i >= tries) throw e; }
    await sleep(3000 * i);
  }
}
function pageJson(html, name) {
  const i = html.indexOf(name + ' = ');
  if (i < 0) return null;
  const s = html.indexOf('{', i);
  let d = 0, q = false, e = false;
  for (let k = s; k < html.length; k++) {
    const c = html[k];
    if (q) { if (e) e = false; else if (c === '\\') e = true; else if (c === '"') q = false; continue; }
    if (c === '"') q = true; else if (c === '{') d++; else if (c === '}' && !--d) return JSON.parse(html.slice(s, k + 1));
  }
  return null;
}
const UNIT = { second: 1e3, minute: 6e4, hour: 36e5, day: 864e5, week: 6048e5, month: 2592e6, year: 31536e6 };
function meta(o) {
  const s = JSON.stringify(o).replace(/\\u00a0| | /g, ' ');
  const m = s.match(/([\d.,]+)\s*([KMB]?)\s*views?/i);
  const v = m ? Math.round(parseFloat(m[1].replace(/,/g, '')) * ({ K: 1e3, M: 1e6, B: 1e9 }[m[2].toUpperCase()] || 1)) : 0;
  const a = s.match(/(\d+)\s*(second|minute|hour|day|week|month|year)s?\s+ago/i);
  const d = a ? new Date(Date.now() - +a[1] * UNIT[a[2].toLowerCase()]).toISOString().slice(0, 10) : '';
  return { v, d };
}
function take(d) {
  const out = [];
  (function walk(o) {
    if (!o || typeof o !== 'object') return;
    if (o.playlistVideoRenderer) {
      const r = o.playlistVideoRenderer, m = meta(r.videoInfo || r);
      out.push([r.videoId, r.title?.runs?.[0]?.text || r.title?.simpleText || '', m.v, m.d]);
      return;
    }
    if (o.lockupViewModel && o.lockupViewModel.contentId) {
      const l = o.lockupViewModel, m = meta(l.metadata || {});
      out.push([l.contentId, l.metadata?.lockupMetadataViewModel?.title?.content || '', m.v, m.d]);
      return;
    }
    if (o.shortsLockupViewModel) {
      const s = o.shortsLockupViewModel, id = JSON.stringify(s).match(/"videoId":"([\w-]{11})"/)?.[1], m = meta(s.overlayMetadata || {});
      if (id) out.push([id, s.overlayMetadata?.primaryText?.content || '', m.v, '']);
      return;
    }
    if (o.reelItemRenderer) { out.push([o.reelItemRenderer.videoId, o.reelItemRenderer.headline?.simpleText || '', meta(o.reelItemRenderer).v, '']); return; }
    for (const k in o) walk(o[k]);
  })(d);
  return out;
}
// url — pleylist yoki /shorts sahifasi; known — allaqachon bor ID'lar (bo'lsa: hammasi tanish sahifaga yetganda to'xtaydi)
async function collect(url, lang, label, known) {
  const head = HEAD[lang];
  const html = await (await get(url + (url.includes('?') ? '&' : '?') + 'hl=' + lang, { headers: head })).text();
  const key = html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1], ver = html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/)?.[1];
  const data = pageJson(html, 'ytInitialData');
  if (!data) { console.log('   ', label, lang, '— sahifa yo\'q'); return { items: [], ok: !/captcha|unusual traffic/i.test(html) }; }
  const items = take(data);
  const stale = add => known && add.length && add.every(x => known.has(x[0]));
  let tok = stale(items) ? null : JSON.stringify(data).match(/"continuationCommand":\{"token":"([^"]+)"/)?.[1], n = 0, ok = true;
  while (tok && key && n++ < 600) {
    await sleep(400);
    const r = await get(`https://www.youtube.com/youtubei/v1/browse?key=${key}&prettyPrint=false`, {
      method: 'POST', headers: { ...head, 'Content-Type': 'application/json' },
      body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: ver, hl: lang } }, continuation: tok })
    });
    if (!r.ok) { console.log(`\n    to'xtadi: ${r.status}`); ok = false; break; }
    const j = await r.json(), add = take(j);
    if (!add.length) break;
    const have = new Set(items.map(x => x[0]));
    if (add.every(x => have.has(x[0]))) break;   // YouTube bir xil sahifani qaytaraversa — cheksiz aylanmasin
    items.push(...add);
    if (stale(add)) break;
    tok = JSON.stringify(j).match(/"continuationCommand":\{"token":"([^"]+)"/)?.[1];
    if (process.stdout.isTTY) process.stdout.write(`\r    ${label} (${lang}): ${items.length}   `);
  }
  if (process.stdout.isTTY) process.stdout.write('\r');
  console.log(`    ${label} (${lang}): ${items.length}`);
  const seen = new Set();
  return { items: items.filter(x => x[0] && !/^\[(private|deleted)/i.test(x[1]) && !seen.has(x[0]) && seen.add(x[0])), ok };
}
// inglizchadan — ko'rishlar va sana, o'zbekchadan — asl sarlavha (YouTube sarlavhani so'ralgan tilga tarjima qiladi)
async function both(url, label, known) {
  const en = await collect(url, 'en', label, known);
  const uz = new Map((await collect(url, 'uz', label, known)).items.map(x => [x[0], x[1]]));
  return { items: en.items.map(([id, t, v, d]) => [id, uz.get(id) || t, v, d]), ok: en.ok };
}
// yangi ro'yxat + eski: yangilari birinchi, eski videolar saqlanadi (o'chirilmaydi); bor videoning ko'rishlari yangilanadi, sana saqlanadi
// 5-maydon — saytga birinchi tushgan kun (admin grafigi; birinchi to'ldirishda — YouTube'ga yuklangan kun)
const TODAY = new Date(Date.now() + 5 * 3600e3).toISOString().slice(0, 10);
function merge(fresh, old, first) {
  const oldMap = new Map((old || []).map(x => [x[0], x]));
  const out = fresh.map(([id, t, v, d]) => { const o = oldMap.get(id);
    return [id, t || (o && o[1]) || '', v || (o && o[2]) || 0, (o && o[3]) || d || '', (o && o[4]) || (first && d && d < TODAY ? d : TODAY)]; });
  const seen = new Set(out.map(x => x[0]));
  for (const x of old || []) if (!seen.has(x[0])) out.push(x);
  return out;
}
async function channelId(c) {
  if (c.id) return c.id;
  const html = await (await get(c.url, { headers: HEAD.en })).text();
  return html.match(/"externalId":"(UC[\w-]{22})"/)?.[1] || html.match(/channel\/(UC[\w-]{22})/)?.[1] || '';
}

(async () => {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/data-channels.js'), 'utf8').replace(/^(const|let) /gm, 'var '), ctx);
  fs.mkdirSync(OUT, { recursive: true });
  let added = 0, fail = 0;
  for (const c of (ctx.CHANNELS || []).filter(c => c.key && (!ONLY || c.key.toLowerCase() === ONLY))) {
    const file = path.join(OUT, c.key + '.json');
    let old = null;
    try { old = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) {}
    const id = (old && old.id) || await channelId(c);
    if (!/^UC[\w-]{22}$/.test(id)) { console.log(`${c.key}: kanal ID topilmadi — o'tkazildi`); fail++; continue; }
    console.log(`${c.name} (${c.key}, ${id})${old && !FULL ? ' — faqat yangilari' : ''}`);
    const tail = id.slice(2), res = { at: Date.now(), id };
    let before = 0, after = 0, ok = true;
    for (const [y, url, label] of [['lf', `https://www.youtube.com/playlist?list=UULF${tail}`, 'videolar'],
      ['lv', `https://www.youtube.com/playlist?list=UULV${tail}`, 'jonli'], ['sh', `https://www.youtube.com/channel/${id}/shorts`, 'shorts']]) {
      const prev = (old && old[y]) || [];
      const known = old && !FULL && prev.length ? new Set(prev.map(x => x[0])) : null;
      let got = await both(url, label, known);
      // ba'zi kanallarda (Disney Kids) UULF/UULV pleylist sahifasi ochilmaydi — kanalning /videos, /streams bo'limi
      if (!got.items.length && y !== 'sh') {
        const alt = await both(`https://www.youtube.com/channel/${id}/${y === 'lf' ? 'videos' : 'streams'}`, label + ' (kanal bo\'limi)', known);
        if (alt.items.length) got = alt;
      }
      ok = ok && got.ok;
      res[y] = merge(got.items, prev, !old);
      before += prev.length; after += res[y].length;
    }
    if (!ok) fail++;
    if (!after) { console.log('    bo\'sh — fayl yozilmadi'); continue; }
    // yangi video bo'lmasa fayl o'zgarmaydi (har 3 soatlik ishga tushish behuda commit va deploy qilmasin); --full — doim yoziladi
    if (old && !FULL && after === before) { console.log('    yangi video yo\'q'); continue; }
    fs.writeFileSync(file, JSON.stringify(res));
    added += after - before;
    console.log(`    jami: videolar ${res.lf.length}, shorts ${res.sh.length}, jonli ${res.lv.length} (+${after - before}) — ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
  }
  console.log(`fetch-channel-all: +${added} yangi video${fail ? `, ${fail} kanal o'qilmadi` : ''}`);
})().catch(e => { console.error(e); process.exit(1); });
