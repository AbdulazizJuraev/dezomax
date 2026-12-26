/* ============================================================
   DezoMax admin — «RuTube» bo'limi: saytdagi RuTube kinolari.
   Nechta olingani (kanal bo'yicha), saytdan olib tashlash / qaytarish va havola orqali qo'shish.
   «Olib tashlash» = yashirish (HIDDEN_MOVIES) — istalgan vaqtda qaytariladi, avto-import qayta qo'shmaydi.
   «Qo'shish» — odatdagi yo'l: tekshiruv → navbat → admin tasdig'i (js/admin.js).
   ============================================================ */
const rtLib = { tab: 'on', ch: '', q: '', shown: 60, sel: new Set(), busy: false };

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

function renderRtLibrary() {
  const box = $('#rtLib');
  if (!box) return;
  const all = rtLibItems();
  const on = all.filter(x => !isHidden(x.m.id)), off = all.filter(x => isHidden(x.m.id));
  const channels = new Map();
  for (const x of all) {
    const c = channels.get(x.ch) || channels.set(x.ch, { name: x.ch === 'other' ? 'Boshqa' : x.name, on: 0, off: 0 }).get(x.ch);
    if (isHidden(x.m.id)) c.off++; else c.on++;
  }
  box.innerHTML = `
    <div class="adm-sec-head"><span class="adm-sec-icon">${NAV_ICONS.yt}</span><h3>RuTube’dan olingan kinolar</h3><small>saytda ${on.length} ta · olib tashlangan ${off.length} ta</small></div>
    <div class="rtq-tabs">
      <button type="button" class="chip${rtLib.ch ? '' : ' is-active'}" data-lch="">Hamma kanallar (${on.length})</button>
      ${[...channels].sort((a, b) => b[1].on - a[1].on).map(([id, c]) =>
        `<button type="button" class="chip${rtLib.ch === id ? ' is-active' : ''}" data-lch="${esc(id)}">${esc(c.name)} (${c.on})</button>`).join('')}
    </div>
    <form class="rtq-search" id="rtLibAdd">
      <input class="acc-input adm-search" id="rtLibUrl" type="url" placeholder="Video yoki kanal havolasini qo‘ying">
      <button class="btn btn-primary" type="submit">Qo‘shish</button>
    </form>
    <input class="acc-input adm-search" id="rtLibQ" type="search" placeholder="Ro‘yxatdan nomi bo‘yicha qidirish" value="${esc(rtLib.q)}">
    <div class="rtq-tabs">
      <button type="button" class="chip${rtLib.tab === 'on' ? ' is-active' : ''}" data-ltab="on">Saytda</button>
      <button type="button" class="chip${rtLib.tab === 'off' ? ' is-active' : ''}" data-ltab="off">Olib tashlangan (${off.length})</button>
      <span class="rtq-bulk">
        <button type="button" class="btn btn-ghost btn-sm" id="rtLibSelAll">Ko‘ringanlarni tanlash</button>
        <button type="button" class="btn btn-primary btn-sm" id="rtLibBulk"></button>
      </span>
    </div>
    <div id="rtLibList"></div>`;

  let visible = [];
  const drawSel = () => {
    const b = $('#rtLibBulk');
    b.hidden = rtLib.tab !== 'on';
    $('#rtLibSelAll').hidden = rtLib.tab !== 'on';
    b.textContent = `Tanlanganlarni olib tashlash (${rtLib.sel.size})`;
    b.disabled = !rtLib.sel.size;
  };
  const draw = () => {
    const q = rtLib.q.toLowerCase();
    const list = (rtLib.tab === 'on' ? on : off).filter(x => (!rtLib.ch || x.ch === rtLib.ch) &&
      (!q || `${x.m.title?.uz || ''} ${x.m.title?.ru || ''}`.toLowerCase().includes(q)));
    // kanal bo'yicha tartib (chiplar tartibida — ko'p videoli kanal tepada), kanal ichida nom bo'yicha
    const rank = new Map([...channels].sort((a, b) => b[1].on - a[1].on).map(([id], i) => [id, i]));
    list.sort((a, b) => rank.get(a.ch) - rank.get(b.ch) || String(a.m.title?.uz || '').localeCompare(String(b.m.title?.uz || ''), 'ru', { numeric: true }));
    visible = list.slice(0, rtLib.shown);
    $('#rtLibList').innerHTML = !list.length ? '<p class="acc-muted">Bo‘sh.</p>' : `
      <p class="acc-muted">${list.length} ta</p>
      <div class="rtq-grid6">${visible.map(({ m, ch, name }, i) => `${visible[i - 1]?.ch === ch ? '' : `<h4 class="rt-ch">${esc(channels.get(ch).name)} <small>${channels.get(ch)[rtLib.tab]} ta</small></h4>`}
        <div class="rtq-c" data-mid="${m.id}">
          ${rtLib.tab === 'on' ? `<label class="rtq-c-sel" title="Tanlash"><input type="checkbox" data-lsel="${m.id}"${rtLib.sel.has(m.id) ? ' checked' : ''}></label>` : ''}
          <a class="rtq-c-pos" href="${esc(m.video || '#')}" target="_blank" rel="noopener" title="RuTube’da ochish"><img src="${esc(m.poster || m.hposter || '')}" alt="" loading="lazy"></a>
          <b title="${esc(m.title?.uz || '')}">${esc(m.title?.uz || String(m.id))}</b>
          <small>${[m.year, name].filter(Boolean).map(esc).join(' · ')}${m.parts?.length ? ` · ${m.parts.length} qism` : ''}</small>
          <div class="rtq-c-acts">${rtLib.tab === 'on'
            ? '<button class="btn btn-ghost btn-sm" type="button" data-lact="hide">Olib tashlash</button>'
            : '<button class="btn btn-ghost btn-sm" type="button" data-lact="show">Qaytarish</button>'}</div>
        </div>`).join('')}</div>
      ${list.length > visible.length ? '<button class="btn btn-ghost" type="button" id="rtLibMore">Yana ko‘rsatish</button>' : ''}`;
    $('#rtLibMore')?.addEventListener('click', () => { rtLib.shown += 60; draw(); });
    drawSel();
  };
  draw();

  // serial bo'lsa — hamma qismi birga olib tashlanadi / qaytariladi
  const withParts = id => { const x = all.find(y => y.m.id === id); return [id, ...(x?.m.parts || []).filter(p => p !== id)]; };
  const setHidden = async (ids, hide, label, btn) => {
    if (rtLib.busy) return;
    rtLib.busy = true; btn.disabled = true;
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
      ids.forEach(id => rtLib.sel.delete(id));
      commitsCache = null;
      toast(hide ? 'Saytdan olib tashlandi — 1–2 daqiqada ko‘rinadi' : 'Saytga qaytarildi');
    } catch (ex) { toast(friendlyError(ex), true); }
    rtLib.busy = false;
    renderRtLibrary();
  };

  box.querySelectorAll('[data-lch]').forEach(b => b.addEventListener('click', () => { rtLib.ch = b.dataset.lch; rtLib.shown = 60; rtLib.sel.clear(); renderRtLibrary(); }));
  box.querySelectorAll('[data-ltab]').forEach(b => b.addEventListener('click', () => { rtLib.tab = b.dataset.ltab; rtLib.shown = 60; rtLib.sel.clear(); renderRtLibrary(); }));
  $('#rtLibQ').addEventListener('input', e => { rtLib.q = e.target.value.trim(); rtLib.shown = 60; rtLib.sel.clear(); draw(); });
  $('#rtLibList').addEventListener('change', e => {
    const i = e.target.closest('[data-lsel]');
    if (!i) return;
    if (i.checked) rtLib.sel.add(+i.dataset.lsel); else rtLib.sel.delete(+i.dataset.lsel);
    drawSel();
  });
  $('#rtLibList').addEventListener('click', async e => {
    const b = e.target.closest('[data-lact]');
    if (!b) return;
    const id = +b.closest('[data-mid]').dataset.mid;
    const title = all.find(x => x.m.id === id)?.m.title?.uz || String(id);
    const hide = b.dataset.lact === 'hide';
    if (hide && !await dzConfirm(`«${title}» saytdan olib tashlansinmi? (Keyin qaytarish mumkin)`)) return;
    setHidden(withParts(id), hide, title, b);
  });
  $('#rtLibSelAll').addEventListener('click', () => { visible.forEach(x => rtLib.sel.add(x.m.id)); draw(); });
  $('#rtLibBulk').addEventListener('click', async e => {
    const btn = e.currentTarget;
    const ids = [...new Set([...rtLib.sel].flatMap(withParts))];
    if (!ids.length || !await dzConfirm(`${ids.length} ta video saytdan olib tashlansinmi? (Keyin qaytarish mumkin)`)) return;
    setHidden(ids, true, `${ids.length} ta`, btn);
  });

  // havola orqali qo'shish: tekshiruv → «Kutilmoqda» navbati (tasdiqlash pastda, ✓ tugmasi)
  $('#rtLibAdd').addEventListener('submit', async e => {
    e.preventDefault();
    const url = $('#rtLibUrl').value.trim();
    // kanal havolasi ham shu maydondan ulanadi
    if (/rutube\.ru\/(channel|video\/person)\/\d+/.test(url)) {
      const btn = e.target.querySelector('button');
      btn.disabled = true; btn.textContent = 'Tekshirilmoqda…';
      try { if (await rtConnectChannel(url, 'film')) { $('#rtLibUrl').value = ''; renderRtSources(); } }
      catch (ex) { toast(friendlyError(ex), true); }
      btn.disabled = false; btn.textContent = 'Qo‘shish';
      return;
    }
    const rt = /rutube\.ru\//.test(url) ? rtParse(url)?.rt : '';
    if (!rt) return toast('Bu RuTube video havolasi emas (rutube.ru/video/…)', true);
    const same = rtDupes(rt, '', null).same;
    if (same.length) return toast(`Bu video saytda bor: ${same.join(', ')} (olib tashlangan bo‘lsa — «Qaytarish»)`, true);
    if (rtLib.busy) return;
    rtLib.busy = true;
    const btn = e.target.querySelector('button');
    btn.disabled = true; btn.textContent = 'Tekshirilmoqda…';
    try {
      const { c, v } = await rtCheck(rt);
      if (!c.exists) throw new Error('Video RuTube’da topilmadi yoki o‘chirilgan');
      const item = rtqItemFrom(v, c);
      await saveRtQueue(items => items.some(x => x.id === item.id) ? items.map(x => x.id === item.id ? { ...x, status: 'pending', check: c } : x) : [item, ...items], `RuTube navbatiga: ${item.title}`);
      toast(c.ok ? 'Navbatga qo‘shildi — pastda «Kutilmoqda»dan ✓ bosib tasdiqlang' : 'Tekshiruvdan o‘tmadi — tasdiqlab bo‘lmaydi', !c.ok);
      rtqTab = 'pending';
      rtLib.busy = false;
      renderRutubeView();
      return;
    } catch (ex) { toast(friendlyError(ex), true); }
    rtLib.busy = false;
    btn.disabled = false; btn.textContent = 'Qo‘shish';
  });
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
async function rtConnectChannel(url, kind) {
  const ch = await rtChannelFrom(url);
  if ((await loadRtSources()).data.sources.some(s => s.id === ch.id)) throw new Error('Bu kanal allaqachon ulangan');
  if (!ch.name) throw new Error('Kanal topilmadi yoki unda video yo‘q');
  if (!await dzConfirm(`«${ch.name}» kanali ulansinmi?\n\nVideolari ertalabki importda «Kutilmoqda» navbatiga tushadi. Tasdiqlashdan oldin ko‘rsatish huquqi borligini tekshiring.`)) return false;
  await saveRtSources(items => items.some(s => s.id === ch.id) ? items : [...items, { id: ch.id, name: ch.name, kind, rights: 'review', country: 'ru' }], `RuTube kanali ulandi: ${ch.name}`);
  toast('Kanal ulandi — videolari ertalab 06:17 da navbatga tushadi');
  return true;
}

async function renderRtSources() {
  const box = $('#rtSrc');
  if (!box) return;
  let list;
  try { list = (await loadRtSources()).data.sources || []; }
  catch (ex) { box.innerHTML = `<p class="acc-error">${esc(friendlyError(ex))}</p>`; return; }
  box.innerHTML = `
    <div class="adm-sec-head"><span class="adm-sec-icon">${NAV_ICONS.yt}</span><h3>Ulangan kanallar</h3><small>${list.length} ta</small></div>
    <form class="rtq-search" id="rtSrcAdd">
      <input class="acc-input adm-search" id="rtSrcUrl" type="url" placeholder="https://rutube.ru/channel/123456/">
      <select class="acc-input" id="rtSrcKind" style="max-width:150px"><option value="film">Film</option><option value="multfilm">Multfilm</option></select>
      <button class="btn btn-primary" type="submit">Ulash</button>
    </form>
    <p class="acc-muted">Yangi kanal videolari har kuni 06:17 da «Kutilmoqda» navbatiga tushadi — siz tasdiqlamaguningizcha saytga chiqmaydi.</p>
    <details><summary>Kanallar ro‘yxati</summary><ul class="rtq-srcs">${list.map(s => `
      <li><a href="https://rutube.ru/channel/${+s.id}/" target="_blank" rel="noopener"><b>${esc(s.name)}</b></a>
        ${s.rights === 'owner' ? '<span class="rtq-b is-ok">avto</span>' : '<span class="rtq-b is-warn">navbat</span>'} ${s.kind === 'multfilm' ? 'multfilm' : 'film'}
        <button type="button" class="acc-link" data-unsrc="${+s.id}">uzish</button></li>`).join('')}</ul></details>`;

  $('#rtSrcAdd').addEventListener('submit', async e => {
    e.preventDefault();
    const url = $('#rtSrcUrl').value.trim(), kind = $('#rtSrcKind').value;
    if (!url) return;
    const btn = e.target.querySelector('button');
    btn.disabled = true; btn.textContent = 'Tekshirilmoqda…';
    try {
      if (!await rtConnectChannel(url, kind)) { btn.disabled = false; btn.textContent = 'Ulash'; return; }
      renderRtSources();
    } catch (ex) { toast(friendlyError(ex), true); btn.disabled = false; btn.textContent = 'Ulash'; }
  });
  box.querySelectorAll('[data-unsrc]').forEach(b => b.addEventListener('click', async () => {
    const id = +b.dataset.unsrc, s = list.find(x => x.id === id);
    if (!await dzConfirm(`«${s?.name}» kanali uzilsinmi?\n\nYangi videolar olinmaydi. Saytdagi kinolari qoladi — ularni pastdagi ro‘yxatdan olib tashlaysiz.`)) return;
    b.disabled = true;
    try { await saveRtSources(items => items.filter(x => x.id !== id), `RuTube kanali uzildi: ${s?.name}`); toast('Kanal uzildi'); renderRtSources(); }
    catch (ex) { toast(friendlyError(ex), true); b.disabled = false; }
  }));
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
