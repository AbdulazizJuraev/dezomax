/* ============================================================
   DezoMax admin — «RuTube» bo'limi: kanallar va har biridan olingan kinolar.
   Kanallar ro'yxati → kanal ichi (kinolar). «Olib tashlash» = yashirish (HIDDEN_MOVIES), qaytariladi.
   Qo'shish: bitta maydon — kanal havolasi (ulanadi) yoki video havolasi (navbatga, keyin admin tasdig'i).
   ============================================================ */
const rtLib = { ch: null, q: '', shown: 60, sel: null, busy: false, src: null, open: false };

/* Saytdagi (va yashirilgan) barcha RuTube yozuvlari: kanal manbasi yoki video havolasi bo'yicha */
function rtLibItems() {
  const out = [];
  for (const m of allMovies()) {
    const url = String(m.source?.url || '');
    const ch = (url.match(/rutube\.ru\/channel\/(\d+)/) || [])[1] || '';
    if (!ch && !/rutube\.ru\//.test(`${m.video || ''} ${url}`)) continue;
    out.push({ m, ch: ch || 'other', name: m.source?.name || 'RuTube' });
  }
  return out;
}

/* ---------- Ulangan kanallar (data/rutube-sources.json) — havola orqali ulash / uzish.
   Admin ulagan kanal doim rights: 'review' — videolari navbatga tushadi, saytga o'zi chiqmaydi.
   Ro'yxatni kunlik import (tools/rutube-import.js) o'qiydi. ---------- */
const RTS_PATH = 'data/rutube-sources.json';

async function loadRtSources() {
  const f = await getFile(RTS_PATH);
  if (!f) throw new Error('rutube-sources.json topilmadi');
  return { sha: f.sha, data: JSON.parse(b64decode(f.content)) };
}
async function saveRtSources(mutate, message) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const cur = await loadRtSources();
    cur.data.sources = mutate(cur.data.sources || []);
    try { await putFile(RTS_PATH, b64encode(JSON.stringify(cur.data, null, 2) + '\n'), message, cur.sha); return; }
    catch (e) { if (e.status !== 409 || attempt) throw e; }
  }
}
/* Kanal havolasi (rutube.ru/channel/ID) yoki shu kanaldagi istalgan video havolasi → { id, name } */
async function rtChannelFrom(url) {
  if (!/(^|\/\/|\.)rutube\.ru\//.test(url)) throw new Error('Bu RuTube havolasi emas');
  let id = +((url.match(/rutube\.ru\/(?:channel|video\/person)\/(\d+)/) || [])[1] || 0);
  let name = '';
  if (!id) {
    const rt = rtParse(url)?.rt;
    if (!rt) throw new Error('Kanal havolasi rutube.ru/channel/123456/ ko‘rinishida bo‘lishi kerak (yoki shu kanaldagi video havolasi)');
    const v = await rtApi(`video/${rt}`);
    id = v.author?.id || 0; name = v.author?.name || '';
    if (!id) throw new Error('Videodan kanal aniqlanmadi');
  }
  if (!name) name = (await rtApi(`person/${id}`).catch(() => null))?.results?.[0]?.author?.name || '';
  return { id, name };
}

/* Kanalni ulash (rights: 'review' — videolar navbatga). Admin rad etsa false */
async function rtConnectChannel(url) {
  const ch = await rtChannelFrom(url);
  if ((await loadRtSources()).data.sources.some(s => s.id === ch.id)) throw new Error('Bu kanal allaqachon ulangan');
  if (!ch.name) throw new Error('Kanal topilmadi yoki unda video yo‘q');
  if (!await dzConfirm(`«${ch.name}» kanali ulansinmi?\n\nVideolari ertalabki importda «Kutilmoqda» navbatiga tushadi. Tasdiqlashdan oldin ko‘rsatish huquqi borligini tekshiring.`)) return false;
  const kind = /мульт/i.test(ch.name) ? 'multfilm' : 'film';
  await saveRtSources(items => items.some(s => s.id === ch.id) ? items : [...items, { id: ch.id, name: ch.name, kind, rights: 'review', country: 'ru' }], `RuTube kanali ulandi: ${ch.name}`);
  toast('Kanal ulandi — videolari ertalab 06:17 da navbatga tushadi');
  return true;
}

function renderRtSources() {
  loadRtSources().then(r => { rtLib.src = r.data.sources || []; renderRtLibrary(); }).catch(e => console.warn('rutube manbalari', e));
}

/* Kanallar: saytdagi kinolardan + ulangan, lekin hali kinosi yo'qlari */
function rtChannels(all) {
  const map = new Map();
  const at = (id, name) => map.get(id) || map.set(id, { id, name, on: [], off: [] }).get(id);
  for (const x of all) at(x.ch, x.ch === 'other' ? 'Boshqa' : x.name)[isHidden(x.m.id) ? 'off' : 'on'].push(x);
  for (const s of rtLib.src || []) at(String(s.id), s.name).src = s;
  return [...map.values()].sort((a, b) => b.on.length - a.on.length || a.name.localeCompare(b.name));
}

/* Kanal surati: RuTube'dan bir marta olinadi va shu brauzerda eslab qolinadi */
const RT_AVA_KEY = 'dzxRtAva';
let rtAva = null;
const rtAvaMap = () => { if (!rtAva) { try { rtAva = JSON.parse(localStorage.getItem(RT_AVA_KEY) || '{}'); } catch { rtAva = {}; } } return rtAva; };
const rtAvaHTML = c => {
  const u = rtAvaMap()[c.id];
  return `<span class="rt-ava" data-ava="${esc(c.id)}">${esc((c.name.match(/[\p{L}\p{N}]/u) || ['?'])[0])}${u ? `<img src="${esc(u)}" alt="" onerror="this.remove()">` : ''}</span>`;
};
const rtAvaTried = new Set();
async function rtLoadAvatars(chans) {
  for (const c of chans) {
    if (!/^\d+$/.test(c.id) || rtAvaMap()[c.id] || rtAvaTried.has(c.id)) continue;
    rtAvaTried.add(c.id);
    const u = (await rtApi(`person/${c.id}`).catch(() => null))?.results?.[0]?.author?.avatar_url;
    if (!u || !/^https:\/\//.test(u)) continue;
    rtAvaMap()[c.id] = u;
    try { localStorage.setItem(RT_AVA_KEY, JSON.stringify(rtAva)); } catch {}
    const el = document.querySelector(`[data-ava="${c.id}"]`);
    if (el && !el.querySelector('img')) el.insertAdjacentHTML('beforeend', `<img src="${esc(u)}" alt="" onerror="this.remove()">`);
  }
}
/* jami davomiylik, soatda (duration — daqiqa) */
const rtHours = items => Math.round(items.reduce((n, x) => n + (+x.m.duration || 0), 0) / 60);

function renderRtLibrary() {
  const box = $('#rtLib');
  if (!box) return;
  const chans = rtChannels(rtLibItems());
  const cur = rtLib.ch === 'off' ? null : chans.find(c => c.id === rtLib.ch);
  if (rtLib.ch && rtLib.ch !== 'off' && !cur) rtLib.ch = null;
  if (rtLib.ch) return renderRtChannel(box, chans, cur);
  const total = chans.reduce((n, c) => n + c.on.length, 0), off = chans.reduce((n, c) => n + c.off.length, 0);
  const num = n => n.toLocaleString('ru-RU');
  const hours = rtHours(chans.flatMap(c => c.on));
  box.innerHTML = `
    <header class="rt-total">
      <div><b>${num(total)}</b><span>kino</span></div>
      <div><b>${num(hours)}</b><span>soat</span></div>
      <div><b>${chans.filter(c => c.on.length).length}</b><span>kanal</span></div>
    </header>
    <form class="rt-add" id="rtLibAdd">
      <input id="rtLibUrl" type="url" inputmode="url" placeholder="Kanal yoki video havolasi" autocomplete="off">
      <button type="submit" aria-label="Qo‘shish">${NAV_ICONS.plus}</button>
    </form>
    <div class="rt-cards">${chans.map(c => `
      <button type="button" class="rt-card${c.on.length ? '' : ' is-empty'}" data-ch="${esc(c.id)}">
        <span class="rt-card-top">${rtAvaHTML(c)}<span class="rt-name">${esc(c.name)}${c.on.length ? '' : '<small>ulangan · hali kino yo‘q</small>'}</span><i>›</i></span>
        ${c.on.length ? `
        <span class="rt-shots">${c.on.slice(0, 3).map(x => `<img src="${esc(x.m.poster || x.m.hposter || '')}" alt="" loading="lazy">`).join('')}</span>
        <span class="rt-nums"><span><b>${num(c.on.length)}</b> kino</span><span><b>${num(rtHours(c.on))}</b> soat</span></span>` : ''}
      </button>`).join('')}
      ${off ? `<button type="button" class="rt-card is-empty" data-ch="off"><span class="rt-card-top"><span class="rt-ava">✕</span><span class="rt-name">Olib tashlanganlar<small>${num(off)} ta kino</small></span><i>›</i></span></button>` : ''}
    </div>`;
  rtLoadAvatars(chans);
  box.querySelectorAll('[data-ch]').forEach(b => b.addEventListener('click', () => { Object.assign(rtLib, { ch: b.dataset.ch, q: '', shown: 60, sel: null }); renderRtLibrary(); window.scrollTo(0, 0); }));
  $('#rtLibAdd').addEventListener('submit', rtAddLink);
}

/* Bitta kanal (yoki olib tashlanganlar) */
function renderRtChannel(box, chans, cur) {
  const off = rtLib.ch === 'off';
  const items = off ? chans.flatMap(c => c.off) : cur.on;
  const all = chans.flatMap(c => [...c.on, ...c.off]);
  box.innerHTML = `
    <header class="rt-head">
      <button type="button" id="rtBack" aria-label="Kanallarga qaytish">‹</button>
      ${off ? '' : rtAvaHTML(cur)}
      <div><h3>${esc(off ? 'Olib tashlanganlar' : cur.name)}</h3><span>${items.length} ta kino · ${rtHours(items)} soat</span></div>
    </header>
    <div class="rt-tools">
      <input id="rtLibQ" type="search" placeholder="Qidirish" value="${esc(rtLib.q)}">
      ${off ? '' : `<button type="button" id="rtSelBtn">${rtLib.sel ? 'Bekor' : 'Tanlash'}</button>`}
    </div>
    <div id="rtLibList"></div>
    ${cur?.src ? '<button type="button" class="rt-unsrc" id="rtUnsrc">Kanalni uzish</button>' : ''}`;

  if (cur) rtLoadAvatars([cur]);

  // serial bo'lsa — hamma qismi birga olib tashlanadi / qaytariladi
  const withParts = id => { const x = all.find(y => y.m.id === id); return [id, ...(x?.m.parts || []).filter(p => p !== id)]; };
  const setHidden = async (ids, hide, label) => {
    if (rtLib.busy) return;
    rtLib.busy = true;
    try {
      // qaytarish — bittadan (saveCustom himoyasi bir saqlashda bitta yozuvdan ko'p o'zgarishni rad etadi)
      for (const group of hide ? [ids] : ids.map(id => [id])) {
        if (group.every(id => isHidden(id) === hide)) continue;
        await saveCustom((list, hidden) => {
          for (const id of group) {
            const i = hidden.indexOf(id);
            if (hide && i === -1) hidden.push(id);
            if (!hide && i > -1) hidden.splice(i, 1);
          }
          return list;
        }, `${hide ? 'Saytdan olib tashlandi' : 'Saytga qaytarildi'} (RuTube): ${label}`);
      }
      rtLib.sel = null;
      commitsCache = null;
      toast(hide ? 'Saytdan olib tashlandi' : 'Saytga qaytarildi');
    } catch (ex) { toast(friendlyError(ex), true); }
    rtLib.busy = false;
    renderRtLibrary();
  };

  const draw = () => {
    const q = rtLib.q.toLowerCase();
    const list = items.filter(x => !q || `${x.m.title?.uz || ''} ${x.m.title?.ru || ''}`.toLowerCase().includes(q))
      .sort((a, b) => String(a.m.title?.uz || '').localeCompare(String(b.m.title?.uz || ''), 'ru', { numeric: true }));
    const vis = list.slice(0, rtLib.shown);
    $('#rtLibList').innerHTML = !list.length ? '<p class="rt-empty">Kino yo‘q</p>' : `
      <div class="rt-grid">${vis.map(({ m }) => `
        <figure data-mid="${m.id}" class="${rtLib.sel?.has(m.id) ? 'is-sel' : ''}">
          <div>
            <img src="${esc(m.poster || m.hposter || '')}" alt="" loading="lazy">
            ${rtLib.sel ? '' : `<button type="button" data-lact aria-label="${off ? 'Qaytarish' : 'Olib tashlash'}">${off ? '↺' : '✕'}</button>`}
          </div>
          <figcaption>${esc(m.title?.uz || String(m.id))}</figcaption>
        </figure>`).join('')}</div>
      ${list.length > vis.length ? `<button type="button" class="rt-more-btn" id="rtLibMore">Yana ${Math.min(60, list.length - vis.length)} ta</button>` : ''}
      ${rtLib.sel?.size ? `<button type="button" class="rt-bulk" id="rtLibBulk">Olib tashlash (${rtLib.sel.size})</button>` : ''}`;
    $('#rtLibMore')?.addEventListener('click', () => { rtLib.shown += 60; draw(); });
    $('#rtLibBulk')?.addEventListener('click', async () => {
      const ids = [...new Set([...rtLib.sel].flatMap(withParts))];
      if (await dzConfirm(`${ids.length} ta kino saytdan olib tashlansinmi?\n\nKeyin qaytarish mumkin.`, 'Olib tashlash')) setHidden(ids, true, `${ids.length} ta`);
    });
  };
  draw();

  $('#rtBack').addEventListener('click', () => { rtLib.ch = null; rtLib.sel = null; renderRtLibrary(); });
  $('#rtSelBtn')?.addEventListener('click', () => { rtLib.sel = rtLib.sel ? null : new Set(); renderRtLibrary(); });
  $('#rtLibQ').addEventListener('input', e => { rtLib.q = e.target.value.trim(); rtLib.shown = 60; draw(); });
  $('#rtLibList').addEventListener('click', async e => {
    const card = e.target.closest('[data-mid]');
    if (!card) return;
    const id = +card.dataset.mid;
    if (rtLib.sel) { rtLib.sel.has(id) ? rtLib.sel.delete(id) : rtLib.sel.add(id); draw(); return; }
    const title = all.find(x => x.m.id === id)?.m.title?.uz || String(id);
    if (!e.target.closest('[data-lact]')) return;
    if (!off && !await dzConfirm(`«${title}» saytdan olib tashlansinmi?\n\nKeyin qaytarish mumkin.`, 'Olib tashlash')) return;
    setHidden(withParts(id), !off, title);
  });
  $('#rtUnsrc')?.addEventListener('click', async () => {
    if (!await dzConfirm(`«${cur.name}» kanali uzilsinmi?\n\nYangi videolar olinmaydi. Saytdagi kinolari qoladi.`, 'Uzish')) return;
    try {
      await saveRtSources(list => list.filter(s => s.id !== cur.src.id), `RuTube kanali uzildi: ${cur.name}`);
      toast('Kanal uzildi'); rtLib.ch = null; renderRtSources();
    } catch (ex) { toast(friendlyError(ex), true); }
  });
}

/* Bitta maydon: kanal havolasi — ulanadi; video havolasi — tekshirilib «Kutilmoqda» navbatiga */
async function rtAddLink(e) {
  e.preventDefault();
  const url = $('#rtLibUrl').value.trim();
  if (!url || rtLib.busy) return;
  const btn = e.target.querySelector('button');
  rtLib.busy = true; btn.disabled = true; btn.classList.add('is-busy');
  try {
    if (/rutube\.ru\/(channel|video\/person)\/\d+/.test(url)) {
      if (await rtConnectChannel(url)) { $('#rtLibUrl').value = ''; renderRtSources(); }
    } else {
      const rt = /rutube\.ru\//.test(url) ? rtParse(url)?.rt : '';
      if (!rt) throw new Error('Bu RuTube havolasi emas');
      const same = rtDupes(rt, '', null).same;
      if (same.length) throw new Error(`Bu video saytda bor: ${same.join(', ')}`);
      const { c, v } = await rtCheck(rt);
      if (!c.exists) throw new Error('Video topilmadi yoki o‘chirilgan');
      const item = rtqItemFrom(v, c);
      await saveRtQueue(items => items.some(x => x.id === item.id) ? items.map(x => x.id === item.id ? { ...x, status: 'pending', check: c } : x) : [item, ...items], `RuTube navbatiga: ${item.title}`);
      toast(c.ok ? 'Navbatga qo‘shildi — pastda tasdiqlang' : 'Tekshiruvdan o‘tmadi', !c.ok);
      rtqTab = 'pending'; rtLib.open = true;
      rtLib.busy = false;
      renderRutubeView();
      return;
    }
  } catch (ex) { toast(friendlyError(ex), true); }
  rtLib.busy = false; btn.disabled = false; btn.classList.remove('is-busy');
}

/* Brauzerning oddiy confirm() oynasi o'rniga admin uslubidagi oyna. true — tasdiqlandi */
function dzConfirm(text, ok = 'Tasdiqlash') {
  return new Promise(done => {
    const [title, ...rest] = String(text).split('\n\n');
    const d = document.createElement('dialog');
    d.className = 'dz-ask';
    d.innerHTML = `<form method="dialog"><h3>${esc(title)}</h3>${rest.map(p => `<p>${esc(p)}</p>`).join('')}
      <div><button class="btn btn-ghost" value="">Bekor qilish</button><button class="btn btn-primary" value="ok">${esc(ok)}</button></div></form>`;
    d.addEventListener('close', () => { d.remove(); done(d.returnValue === 'ok'); });
    d.addEventListener('click', e => { if (e.target === d) d.close(''); });
    document.body.appendChild(d);
    d.showModal();
  });
}

/* ---------- Jonli yangilanish (2026-12-27) ----------
   Har soniyada admin.html (1,5 KB) so'raladi. Unda data-rutube.js versiyasi o'zgargan bo'lsa (yangi kinolar chiqdi),
   fayl sahifani yangilamasdan qayta o'qiladi va ro'yxat joyida almashtiriladi. Sahifa ko'rinmasa so'ramaydi. */
let rtLiveVer = (document.querySelector('script[src*="js/data-rutube.js"]')?.getAttribute('src').match(/v=([\w-]+)/) || [])[1] || '';
let rtLiveBusy = false;

async function rtLiveApply(ver) {
  const res = await fetch(`js/data-rutube.js?v=${ver}`);
  if (!res.ok) return;
  const json = ((await res.text()).match(/\/\*RTDATA\*\/([\s\S]*?)\/\*ENDRTDATA\*\//) || [])[1];
  if (!json) return;
  const next = JSON.parse(json);
  for (const m of next) if (!m.title.ru) m.title.ru = m.title.uz;
  const old = new Set(RUTUBE_MOVIES.map(m => m.id)), fresh = new Set(next.map(m => m.id));
  for (const list of new Set([window.BASE_MOVIES, MOVIES])) {
    if (!list) continue;
    const keep = list.filter(m => !old.has(m.id) && !fresh.has(m.id));
    list.length = 0;
    for (const m of keep) list.push(m);
    for (const m of next) list.push(m);
  }
  RUTUBE_MOVIES = next;
  allCache = null; baseMap = null;   // admin.js keshlari
  rtLiveVer = ver;
  const added = next.filter(m => !old.has(m.id)).length;
  if (added) toast(`${added.toLocaleString('ru-RU')} ta yangi kino qo‘shildi`);
  // qidiruv yoki havola yozilayotgan bo'lsa — chizmaymiz, keyingi bosishda yangisi chiqadi
  if ($('#rtLib') && !document.activeElement?.matches('#rtLib input')) renderRtLibrary();
}

setInterval(async () => {
  if (rtLiveBusy || document.hidden || !rtLiveVer || typeof RUTUBE_MOVIES === 'undefined') return;
  rtLiveBusy = true;
  try {
    const html = await (await fetch(`admin.html?live=${Date.now()}`, { cache: 'no-store' })).text();
    const ver = (html.match(/js\/data-rutube\.js\?v=([\w-]+)/) || [])[1];
    if (ver && ver !== rtLiveVer) await rtLiveApply(ver);
  } catch {} finally { rtLiveBusy = false; }
}, 1000);
