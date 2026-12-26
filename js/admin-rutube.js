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
      <input class="acc-input adm-search" id="rtLibUrl" type="url" placeholder="Qo‘shish: https://rutube.ru/video/… havolasini qo‘ying">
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
    visible = list.slice(0, rtLib.shown);
    $('#rtLibList').innerHTML = !list.length ? '<p class="acc-muted">Bo‘sh.</p>' : `
      <p class="acc-muted">${list.length} ta</p>
      <div class="rtq-grid6">${visible.map(({ m, name }) => `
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
  $('#rtLibList').addEventListener('click', e => {
    const b = e.target.closest('[data-lact]');
    if (!b) return;
    const id = +b.closest('[data-mid]').dataset.mid;
    const title = all.find(x => x.m.id === id)?.m.title?.uz || String(id);
    const hide = b.dataset.lact === 'hide';
    if (hide && !confirm(`«${title}» saytdan olib tashlansinmi? (Keyin qaytarish mumkin)`)) return;
    setHidden(withParts(id), hide, title, b);
  });
  $('#rtLibSelAll').addEventListener('click', () => { visible.forEach(x => rtLib.sel.add(x.m.id)); draw(); });
  $('#rtLibBulk').addEventListener('click', e => {
    const ids = [...new Set([...rtLib.sel].flatMap(withParts))];
    if (!ids.length || !confirm(`${ids.length} ta video saytdan olib tashlansinmi? (Keyin qaytarish mumkin)`)) return;
    setHidden(ids, true, `${ids.length} ta`, e.currentTarget);
  });

  // havola orqali qo'shish: tekshiruv → «Kutilmoqda» navbati (tasdiqlash pastda, ✓ tugmasi)
  $('#rtLibAdd').addEventListener('submit', async e => {
    e.preventDefault();
    const url = $('#rtLibUrl').value.trim();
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
