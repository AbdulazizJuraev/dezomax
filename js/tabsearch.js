/* ============================================================
   Telefon: pastki navbardagi «Qidiruv» bosilganda (2026-12-23)
   Navbardagi tugmalar g'oyib bo'ladi, o'rnida qidiruv maydoni ochiladi (qidiruv navbarning o'zidan),
   natijalar navbar ustida chiqadi. X bosilsa — hammasi joyiga qaytadi.
   js/logo.js birinchi bosishda shu faylni yuklaydi.
   ============================================================ */
(function () {
  if (window.dzxTabSearch) return;
  const SEARCH_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>';
  const X_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  const LANG_RU = () => { try { return typeof LANG !== 'undefined' && LANG === 'ru'; } catch (e) { return false; } };
  const TX = (uz, ru) => LANG_RU() ? ru : uz;

  const css = document.createElement('style');
  css.textContent = `
  html body nav.tabbar.tabbar.tabbar.is-search { left: max(14px, env(safe-area-inset-left)) !important; right: max(14px, env(safe-area-inset-right)) !important; width: auto !important; max-width: none !important; margin: 0 !important; padding: 6px !important; z-index: 1200 !important; }
  html body nav.tabbar.is-search .tabbar-item { display: none !important; }
  /* common.js klaviatura ochilganda .tabbar'ni yashiradi (html.dzx-kb) — qidiruv ochiqligida yashirmaymiz, aks holda maydon fokusni yo'qotadi */
  html.dzx-kb body nav.tabbar.tabbar.tabbar.is-search { display: flex !important; }
  .tb-sf { display: flex; align-items: center; gap: 8px; width: 100%; height: 48px; padding: 0 4px 0 14px; transform-origin: 50% 50%; animation: tbSfIn .28s cubic-bezier(.2, .9, .3, 1) both; }
  .tb-sf.is-out { animation: tbSfOut .18s ease both; }
  .tb-sf > svg { flex: none; width: 21px; height: 21px; fill: none; stroke: #c6ff3d; stroke-width: 2.2; stroke-linecap: round; }
  .tb-sf input { flex: 1; min-width: 0; height: 100%; border: 0; outline: 0; background: none; color: #fff; font: 600 16px 'Manrope', sans-serif; }
  .tb-sf input::placeholder { color: rgba(255, 255, 255, .45); font-weight: 500; }
  .tb-sf input::-webkit-search-cancel-button { display: none; }
  .tb-x { flex: none; display: grid; place-items: center; width: 40px; height: 40px; border: 0; border-radius: 50%; background: #c6ff3d; color: #08110a; cursor: pointer; box-shadow: 0 4px 14px rgba(198, 255, 61, .35); }
  .tb-x svg { width: 19px; height: 19px; fill: none; stroke: #08110a; stroke-width: 2.6; stroke-linecap: round; }
  .tb-x:active { transform: scale(.92); }
  @keyframes tbSfIn { from { opacity: 0; transform: scaleX(.35); } to { opacity: 1; transform: none; } }
  @keyframes tbSfOut { to { opacity: 0; transform: scaleX(.5); } }
  .tb-ov { position: fixed; inset: 0; z-index: 1190; background: rgba(0, 0, 0, .55); animation: tbFade .2s ease both; }
  .tb-ov.is-out { animation: tbFadeOut .18s ease both; }
  @keyframes tbFade { from { opacity: 0; } to { opacity: 1; } }
  @keyframes tbFadeOut { to { opacity: 0; } }
  .tb-res { position: fixed; left: max(14px, env(safe-area-inset-left)); right: max(14px, env(safe-area-inset-right)); z-index: 1195; overflow-y: auto; overscroll-behavior: contain; padding: 8px; border-radius: 22px; background: #171918; border: 1px solid rgba(255, 255, 255, .14); box-shadow: 0 14px 40px rgba(0, 0, 0, .6); animation: tbUp .24s cubic-bezier(.2, .9, .3, 1) both; }
  .tb-res.is-out { animation: tbDown .18s ease both; }
  .tb-res[hidden] { display: none; }
  @keyframes tbUp { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
  @keyframes tbDown { to { opacity: 0; transform: translateY(10px); } }
  .tb-it { display: flex; align-items: center; gap: 12px; padding: 7px; border-radius: 16px; color: #fff; text-decoration: none; }
  .tb-it:active { background: rgba(198, 255, 61, .14); }
  .tb-it img, .tb-it i { flex: none; width: 112px; height: 63px; border-radius: 10px; object-fit: cover; background: #232624; }
  .tb-it span { flex: 1; min-width: 0; }
  .tb-it b { display: block; font: 700 14.5px/1.25 'Manrope', sans-serif; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .tb-it small { display: block; margin-top: 4px; font: 500 12px 'Manrope', sans-serif; color: rgba(255, 255, 255, .55); }
  .tb-it em { flex: none; font: 800 12px 'Manrope', sans-serif; font-style: normal; color: #F5C518; padding-right: 6px; }
  .tb-all { display: block; margin: 4px 0 0; padding: 12px; border-radius: 14px; text-align: center; background: rgba(198, 255, 61, .14); color: #c6ff3d; font: 800 13.5px 'Manrope', sans-serif; text-decoration: none; }
  .tb-hint { padding: 14px 10px 6px; font: 600 13px 'Manrope', sans-serif; color: rgba(255, 255, 255, .5); }
  .tb-chips { display: flex; flex-wrap: wrap; gap: 8px; padding: 6px 4px 8px; }
  .tb-chips a { padding: 9px 15px; border-radius: 999px; background: #232624; border: 1px solid rgba(255, 255, 255, .1); color: #fff; font: 700 13px 'Manrope', sans-serif; text-decoration: none; }
  .tb-chips a:active { background: #c6ff3d; color: #08110a; }
  .tb-empty { padding: 18px 10px; text-align: center; font: 600 14px 'Manrope', sans-serif; color: rgba(255, 255, 255, .55); }
  @media (prefers-reduced-motion: reduce) { .tb-sf, .tb-ov, .tb-res { animation: none !important; } }
  `;
  document.head.appendChild(css);

  let bar, form, input, res, ov, vvFn, timer, isOpen = false, idx = null, idxN = 0, loading = false;

  // tinish belgilari farqi yo'qoladi (search.js dagi kabi): «mumi trolli» = «Муми-тролли»
  const nrm = s => (typeof norm === 'function' ? norm(s) : String(s || '').toLowerCase()).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

  /* To'liq ro'yxat (2026-12-30): bosh sahifada faqat data-home.js bor — RuTube kinolari va boshqalar unda yo'q.
     Qidiruv ochilganda to'liq ro'yxat yuklanadi, kelgach natijalar yangilanadi */
  const partial = () => !!(window.DZX_HOME_PART && window.dzxLoadFull) || !!(window.dzxData && !window.dzxData.done);
  // o'zbekcha nomlar (js/uz-nomlar.js) — kelgach indeks qayta tuziladi
  if (!window.dzxUzAlias) {
    const s = document.createElement('script');
    s.src = 'js/uz-nomlar.js?v=202612310300';
    s.onload = () => { idx = null; if (isOpen) render(); };
    document.head.appendChild(s);
  }

  function loadFull() {
    if (loading || !partial()) return;
    loading = true;
    const job = window.DZX_HOME_PART && window.dzxLoadFull ? window.dzxLoadFull()
      : (window.dzxData.load(), window.dzxData.ready);
    job.catch(() => {}).then(() => { loading = false; idx = null; if (isOpen) render(); });
  }
  const esc2 = s => (typeof esc === 'function' ? esc(s) : String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));

  function build() {
    if (typeof MOVIES === 'undefined' || (idx && idxN === MOVIES.length)) return;
    idxN = MOVIES.length;
    idx = MOVIES.filter(m => !(typeof isExtraVideo === 'function' && isExtraVideo(m)) && !(typeof isTrailerOnly === 'function' && isTrailerOnly(m)) &&
      !(typeof watchStatus === 'function' && watchStatus(m) === 'none')).map(m => ({ m, t: nrm([m.title && m.title.uz, m.title && m.title.ru, ...(m.tags || []), window.dzxUzAlias ? dzxUzAlias(m) : ''].join(' ')) }));
  }
  function find(q) {
    build();
    if (!idx) return [];
    const n = nrm(q);
    if (!n) return [];
    const out = [];
    for (const x of idx) {
      const p = x.t.indexOf(n);
      if (p < 0) continue;
      out.push([x.t.startsWith(n) ? 0 : (p > 0 && x.t[p - 1] === ' ') ? 1 : 2, x.m]);
    }
    out.sort((a, b) => a[0] - b[0] || (!!b[1].poster - !!a[1].poster) || (b[1].year || 0) - (a[1].year || 0));
    return out.slice(0, 20).map(x => x[1]);
  }

  function place() {
    if (!isOpen || !bar) return;
    const vv = window.visualViewport;
    const kb = vv ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0;   // klaviatura balandligi
    bar.style.setProperty('bottom', (kb + 12) + 'px', 'important');
    const top = bar.getBoundingClientRect().top;
    res.style.bottom = (innerHeight - top + 10) + 'px';
    res.style.maxHeight = Math.max(120, top - 70) + 'px';
  }

  function rowHTML(m) {
    // 16:9 rasm: tik (2:3) posterli kinoda gorizontal rasm (bo'lsa), aks holda poster (RuTube/YouTube rasmi o'zi 16:9)
    const wide = (m.hposter && !/dezocloud\.uz/.test(m.hposter) && m.hposter) || (typeof dzxArt === 'function' && dzxArt(m)) ||
      (/image\.tmdb\.org/.test(m.cover || '') && m.cover);
    const img = wide ? String(wide).replace(/(image\.tmdb\.org\/t\/p\/)(w\d+|original)/, '$1w300') : typeof thumbOf === 'function' ? thumbOf(m) : (m.poster || '');
    const ttl = typeof title === 'function' ? title(m) : (m.title && (m.title.uz || m.title.ru)) || '';
    let meta = '';
    try { meta = [m.year, (typeof genreName === 'function' && genreName(m.genres && m.genres[0])) || ''].filter(Boolean).map(esc2).join(' · '); } catch (e) {}
    const href = typeof movieHref === 'function' ? movieHref(m) : 'movie.html?id=' + m.id;
    return `<a class="tb-it" href="${href}">${img ? `<img src="${esc2(img)}" alt="" loading="lazy" decoding="async" onerror="this.outerHTML='<i></i>'">` : '<i></i>'}<span><b>${esc2(ttl)}</b><small>${meta}</small></span>${m.rating ? `<em>★ ${(+m.rating).toFixed(1)}</em>` : ''}</a>`;
  }

  function render() {
    const q = input.value.trim();
    if (!q) {
      res.innerHTML = `<div class="tb-hint">${TX('Kino yoki serial nomini yozing', 'Введите название фильма или сериала')}</div>
        <div class="tb-chips"><a href="catalog.html?type=film">${TX('Filmlar', 'Фильмы')}</a><a href="catalog.html?type=serial">${TX('Seriallar', 'Сериалы')}</a><a href="catalog.html?type=multfilm">${TX('Multfilmlar', 'Мультфильмы')}</a><a href="catalog.html?watch=uz">${TX('O‘zbek tilida', 'На узбекском')}</a><a href="catalog.html?year=2026-2026">${TX('Yangi 2026', 'Новинки 2026')}</a></div>`;
    } else {
      const list = find(q);
      res.innerHTML = list.length
        ? list.slice(0, 8).map(rowHTML).join('') + `<a class="tb-all" href="search.html?q=${encodeURIComponent(q)}">${TX('Hammasini ko‘rish', 'Показать все')} (${list.length}${list.length >= 20 ? '+' : ''}) →</a>`
        : `<div class="tb-empty">${loading ? TX('Qidirilmoqda…', 'Поиск…') : TX('Hech narsa topilmadi', 'Ничего не найдено')}</div>`
          + (loading ? '' : `<a class="tb-all" href="search.html?q=${encodeURIComponent(q)}">${TX('Qidiruv sahifasida izlash', 'Искать на странице поиска')}</a>`);
    }
    res.scrollTop = 0;
    place();
  }

  function open() {
    if (isOpen) { input && input.focus(); return; }
    bar = document.querySelector('nav.tabbar');
    // ro'yxati yo'q sahifalar (sport, tv, efir …) — to'g'ridan-to'g'ri qidiruv sahifasiga
    if (!bar || !(window.dzxData || window.DZX_HOME_PART)) { location.href = 'search.html'; return; }
    isOpen = true;
    bar.classList.add('is-search');
    form = document.createElement('form');
    form.className = 'tb-sf';
    form.setAttribute('role', 'search');
    form.innerHTML = `${SEARCH_SVG}<input type="search" enterkeyhint="search" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Qidiruv"><button type="button" class="tb-x" aria-label="${TX('Yopish', 'Закрыть')}">${X_SVG}</button>`;
    input = form.querySelector('input');
    input.placeholder = typeof t === 'function' ? t('search.placeholder') : 'Kino yoki serial qidirish...';
    bar.appendChild(form);
    ov = document.createElement('div'); ov.className = 'tb-ov';
    res = document.createElement('div'); res.className = 'tb-res';
    document.body.append(ov, res);
    ov.addEventListener('click', close);
    form.querySelector('.tb-x').addEventListener('click', close);
    form.addEventListener('submit', e => { e.preventDefault(); const q = input.value.trim(); if (q) location.href = 'search.html?q=' + encodeURIComponent(q); });
    input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(render, 110); });
    document.addEventListener('keydown', onKey);
    vvFn = place;
    if (window.visualViewport) { visualViewport.addEventListener('resize', vvFn); visualViewport.addEventListener('scroll', vvFn); }
    loadFull();
    render();
    input.focus();
  }

  function onKey(e) { if (e.key === 'Escape') close(); }

  function close() {
    if (!isOpen) return;
    isOpen = false;
    clearTimeout(timer);
    document.removeEventListener('keydown', onKey);
    if (window.visualViewport && vvFn) { visualViewport.removeEventListener('resize', vvFn); visualViewport.removeEventListener('scroll', vvFn); }
    const f = form, r = res, o = ov, b = bar;
    try { input.blur(); } catch (e) {}
    [f, r, o].forEach(el => el && el.classList.add('is-out'));
    setTimeout(() => {
      [f, r, o].forEach(el => el && el.remove());
      b.classList.remove('is-search');
      b.style.removeProperty('bottom');
    }, 180);
  }

  window.dzxTabSearch = { open, close };
})();
