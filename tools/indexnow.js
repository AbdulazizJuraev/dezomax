/* ============================================================
   IndexNow — yangi/o'zgargan/olib tashlangan sahifalarni Yandex va Bing'ga darhol xabar qilish (2026-12-05).
   Google IndexNow'ni ishlatmaydi — u uchun sitemap.xml va Search Console yetarli.

   Kalit: sayt ildizidagi <KEY>.txt (ichida faqat kalitning o'zi) — bu ochiq kalit, sir emas (IndexNow qoidasi).

   Ishlatish (cf-site.yml):
     node tools/indexnow.js --snapshot old.txt       # deploydan OLDIN: hozirgi jonli sitemap (URL + lastmod) saqlanadi
     node tools/indexnow.js --since old.txt          # deploydan KEYIN: yangi sitemap bilan farqi yuboriladi
     node tools/indexnow.js --all                    # bir martalik: jonli sitemap'dagi hammasi
   Xato bo'lsa ham deploy to'xtamaydi (workflow'da continue-on-error).
   ============================================================ */
const fs = require('fs');
const path = require('path');

const SITE = 'https://dezomax.uz/';
const HOST = 'dezomax.uz';
const ENDPOINT = 'https://api.indexnow.org/indexnow';   // Bing, Yandex, Seznam, Naver… o'zaro ulashadi
const BATCH = 10000;                                    // IndexNow: bitta so'rovda ko'pi bilan 10 000 URL
const root = path.join(__dirname, '..');

const keyFile = fs.readdirSync(root).find(f => /^[a-f0-9]{32}\.txt$/.test(f));
if (!keyFile) { console.log('IndexNow: kalit fayli yo‘q — o‘tkazib yuborildi'); process.exit(0); }
const KEY = fs.readFileSync(path.join(root, keyFile), 'utf8').trim();

const parse = xml => {
  const out = new Map();
  for (const m of xml.matchAll(/<url>\s*<loc>([^<]+)<\/loc>(?:\s*<lastmod>([^<]*)<\/lastmod>)?/g)) out.set(m[1].replace(/&amp;/g, '&'), m[2] || '');
  return out;
};
const subLocs = xml => /<sitemapindex/.test(xml) ? [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]) : null;

async function liveSitemap() {
  const get = async u => { const r = await fetch(u, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(`${u}: HTTP ${r.status}`); return r.text(); };
  const top = await get(SITE + 'sitemap.xml');
  const subs = subLocs(top);
  if (!subs) return parse(top);
  const all = new Map();
  for (const u of subs) for (const [k, v] of parse(await get(u))) all.set(k, v);
  return all;
}
function localSitemap() {
  const top = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  const subs = subLocs(top);
  if (!subs) return parse(top);
  const all = new Map();
  for (const u of subs) for (const [k, v] of parse(fs.readFileSync(path.join(root, u.slice(SITE.length)), 'utf8'))) all.set(k, v);
  return all;
}

async function submit(urls) {
  urls = urls.filter(u => u.startsWith(SITE));
  if (!urls.length) { console.log('IndexNow: yuboriladigan o‘zgarish yo‘q'); return; }
  for (let i = 0; i < urls.length; i += BATCH) {
    const urlList = urls.slice(i, i + BATCH);
    const r = await fetch(ENDPOINT, {
      method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' },
      body: JSON.stringify({ host: HOST, key: KEY, keyLocation: SITE + keyFile, urlList }),
      signal: AbortSignal.timeout(60000)
    });
    // 200 — qabul qilindi, 202 — qabul qilindi (kalit hali tekshirilmoqda); 4xx — xato (kalit/host/URL)
    console.log(`IndexNow: ${urlList.length} ta URL → HTTP ${r.status} ${r.status >= 400 ? await r.text().catch(() => '') : ''}`.trim());
  }
}

(async () => {
  const arg = process.argv[2], file = process.argv[3];
  if (arg === '--snapshot') {
    const live = await liveSitemap().catch(e => { console.log('IndexNow: jonli sitemap o‘qilmadi —', e.message); return new Map(); });
    fs.writeFileSync(file, [...live].map(([u, d]) => `${u}\t${d}`).join('\n'));
    console.log(`IndexNow: jonli sitemap saqlandi — ${live.size} URL`);
  } else if (arg === '--since') {
    const old = new Map(fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(l => l.split('\t')) : []);
    if (!old.size) { console.log('IndexNow: eski sitemap yo‘q — birinchi marta «--all» bilan yuboring'); return; }
    const now = localSitemap();
    const changed = [...now].filter(([u, d]) => old.get(u) !== d).map(([u]) => u);   // yangi yoki lastmod o'zgargan
    const removed = [...old.keys()].filter(u => !now.has(u));                        // sitemap'dan chiqqan (noindex/o'chirilgan)
    console.log(`IndexNow: ${changed.length} yangi/o‘zgargan, ${removed.length} chiqarilgan`);
    // ko'p sahifa birdan sitemap'dan chiqsa (saralash) ular o'chmagan — qayta ko'rishga yuborilmaydi
    await submit([...changed, ...(removed.length > 1000 ? [] : removed)]);
  } else if (arg === '--all') {
    await submit([...(await liveSitemap()).keys()]);   // jonli sitemap — deploydan keyin u aynan yuklangan holat
  } else {
    console.log('Ishlatish: --snapshot <fayl> | --since <fayl> | --all');
  }
})().catch(e => { console.log('IndexNow xatosi (deployga ta’sir qilmaydi):', e.message); });
