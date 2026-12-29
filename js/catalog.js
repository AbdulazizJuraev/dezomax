/* ============================================================
   DezoMax — katalog / каталог
   URL parametrlari: ?q=qidiruv&type=film&genre=action&sort=rating
   ============================================================ */

const params = new URLSearchParams(location.search);
window.CARD_TAGS_BELOW = true;                       // kartochka yozuvlari poster ostida (js/common.js cardHTML)
document.body.classList.add('page-catalog');        // telefonda qatorda 2 ta (css)

const state = {
  q:         params.get('q') || '',
  type:      params.get('type') || 'all',
  genre:     params.get('genre') || 'all',
  franchise: params.get('franchise') || 'all',
  watch:     params.get('watch') || 'all',        // all | uz | trailer
  sort:      params.get('sort') || '',             // bo'sh — standart (defSort)
  lang:      LANG_ROWS[params.get('lang')] ? params.get('lang') : '',   // ru | en — shu tildagi to'liq kinolar
  ch:        params.get('ch') || '',               // YouTube kanali (js/data-channels.js CHANNELS[].key) — faqat shu kanaldagi videolar
  studio:    params.get('studio') || '',           // kinostudiya — faqat rasmiy kanaldan kelgan treylerlar (js/common.js STUDIOS)
  ids:       (params.get('ids') || '').split(',').map(Number).filter(Boolean),   // tanlangan kinolar (bosh sahifadagi kino olami → «Barchasi»)
  year:      params.get('year') || '',             // filtr: '2020-' | '2010-2019' | '-1989'
  rating:    +params.get('rating') || 0,           // filtr: 6 | 7 | 8 (va yuqori)
  dur:       params.get('dur') || ''               // davomiyligi: 's' (<90 daq) | 'm' (90–120) | 'l' (>120)
};

/* Filmlar / Seriallar / Multfilmlar sahifalarida standart tartib — reyting bo'yicha: bali yuqorilar tepada (2026-11-30, foydalanuvchi so'rovi).
   Boshqa sahifalarda (qidiruv, olam, studiya…) — avval yangilari. Foydalanuvchi filtrdan boshqasini tanlasa — o'sha */
const defSort = () => ['film', 'serial', 'multfilm'].includes(state.type) && !state.q && state.franchise === 'all' && !state.studio ? 'rating' : 'new';
const sortOf = () => state.sort || defSort();
const WATCH = [['uz', 'watch.filterUz'], ['trailer', 'watch.filterTrailer']];
const TYPES = ['film', 'serial', 'multfilm'];
const FRANCHISES = ['uzbek', 'konsert', 'tahlil', 'dorama', 'anime', 'hind', 'marvel', 'dc'];
const SORTS = ['new', 'old', 'rating', 'name'];

/* ---------- Filtrlar ---------- */

/* Filtr paneli (2026-11-30, foydalanuvchi so'rovi): qidiruv yonida «Filtr» tugmasi — tur, janr, yil, reyting, til, saralash.
   Tanlov darhol qo'llanadi va URL'da saqlanadi (?type=&genre=&year=&rating=&watch=&lang=&sort=) */
const RU = () => LANG === 'ru';
const FL = (uz, ru) => RU() ? ru : uz;
const YEARS = [['2026-2026', '2026'], ['2020-', '2020+'], ['2010-2019', '2010–2019'], ['2000-2009', '2000–2009'], ['1990-1999', '1990–1999'], ['-1989', FL('1990 gacha', 'до 1990')]];
const inYear = (m, y) => { if (!y) return true; const [a, b] = y.split('-'); const v = +m.year || 0; return !!v && (!a || v >= +a) && (!b || v <= +b); };
function langKey() { return state.watch === 'uz' ? 'uz' : state.lang || ''; }
function activeFilters() {
  return [state.type !== 'all', state.genre !== 'all', !!state.year, !!state.rating, !!state.dur, !!langKey()].filter(Boolean).length;
}
/* Filtr (v3, 2026-12-11, «Film topish» maketi): kompyuterda — chapda doimiy panel, telefonda — bitta pastki oyna.
   Hamma guruh bir joyda (til, tur, janr, yil, davomiylik, reyting); janrni bir nechta tanlash mumkin */
const FSVG = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const F_X = FSVG('<path d="M6 6l12 12M18 6L6 18"/>'), F_ICON = FSVG('<path d="M4 6h16M7 12h10M10 18h4"/>');
/* Filmlar | Seriallar tugmalari ko'rinadigan holat — bunda «tur» alohida filtr sanalmaydi */
const tabsOn = () => (state.type === 'film' || state.type === 'serial') && !state.q && state.franchise === 'all' && !state.studio && !state.lang && state.watch === 'all';
const sortList = () => [['rating', FL('Reyting', 'Рейтинг')], ['new', FL('Yangi', 'Новые')], ['old', FL('Eski', 'Старые')], ['name', FL('Nomi', 'Название')]];
const genreList = () => state.genre === 'all' ? [] : state.genre.split(',');
function filterGroups() {
  return [
    { k: 'lang', name: FL('Til', 'Язык'), sel: [langKey()], opts: [['uz', FL('O‘zbek tilida', 'На узбекском')], ['ru', FL('Rus tilida', 'На русском')], ['en', FL('Ingliz tilida', 'На английском')]] },
    { k: 'type', name: FL('Turi', 'Тип'), sel: [state.type], opts: TYPES.map(x => [x, typeName(x)]) },
    { k: 'genre', name: FL('Janr', 'Жанр'), sel: genreList(), opts: GENRES.map(g => [g.id, RU() ? g.ru : g.uz]) },
    { k: 'year', name: FL('Yil', 'Год'), sel: [state.year], opts: YEARS },
    { k: 'dur', name: FL('Davomiyligi', 'Длительность'), sel: [state.dur], opts: [['s', FL('90 daqiqagacha', 'до 90 минут')], ['m', FL('1,5–2 soat', '1,5–2 часа')], ['l', FL('2 soatdan uzun', 'дольше 2 часов')]] },
    { k: 'rating', name: FL('Reyting', 'Рейтинг'), sel: [state.rating ? String(state.rating) : ''], opts: [['6', '6+'], ['7', '7+'], ['8', '8+']] }
  ];
}
/* Tanlangan chip qayta bosilsa — bekor bo'ladi; janrlar qo'shilib boradi */
function setFilter(k, v) {
  if (k === 'genre') {
    const cur = genreList(), next = cur.includes(v) ? cur.filter(x => x !== v) : [...cur, v];
    state.genre = next.join(',') || 'all';
    return;
  }
  const g = filterGroups().find(x => x.k === k);
  const val = g && g.sel.includes(v) ? '' : v;
  if (k === 'lang') { state.watch = val === 'uz' ? 'uz' : 'all'; state.lang = val === 'ru' || val === 'en' ? val : ''; }
  else if (k === 'rating') state.rating = +val || 0;
  else if (k === 'type') state.type = val || 'all';
  else state[k] = val;
}
function resetFilters() { Object.assign(state, { type: 'all', genre: 'all', year: '', rating: 0, dur: '', watch: 'all', lang: '', sort: '' }); }
/* Rasm shakli kartaga mos kelmasa (tik kartada yotiq rasm yoki aksincha) — kesilmaydi, butun ko'rsatiladi (css: .is-odd) */
document.getElementById('grid')?.addEventListener('load', e => {
  const i = e.target, card = i.classList?.contains('poster-img') && i.closest('.card');
  if (card && i.naturalWidth) card.classList.toggle('is-odd', card.classList.contains('is-wide') !== i.naturalWidth > i.naturalHeight * 1.05);
}, true);
const groupsHTML = () => filterGroups().map(g => `<div class="fd-g"><h4>${esc(g.name)}</h4><div class="fd-cs">${g.opts.map(([v, l]) =>
  `<button type="button" class="fd-chip${g.sel.includes(v) ? ' is-on' : ''}" aria-pressed="${g.sel.includes(v)}" data-k="${g.k}" data-v="${v}">${esc(l)}</button>`).join('')}</div></div>`).join('');
const filterHead = () => `<div class="fd-fh"><b>${FL('Filtr', 'Фильтр')}</b>${activeFilters() ? `<button type="button" data-freset>${FL('Tozalash', 'Сбросить')}</button>` : ''}</div>`;

let sheetOpen = params.get('filtr') === '1';
function onFilterClick(e) {
  const c = e.target.closest('[data-v]');
  const x = e.target.closest('[data-fx]');
  const so = e.target.closest('[data-so]');
  if (c) setFilter(c.dataset.k, c.dataset.v);
  else if (x) setFilter(x.dataset.fx, x.dataset.val);
  else if (so) state.sort = so.dataset.so;
  else if (e.target.closest('[data-gall]')) state.genre = 'all';
  else if (e.target.closest('[data-freset]')) { const keep = tabsOn() ? state.type : 'all'; resetFilters(); state.type = keep; }
  else if (e.target.closest('[data-fopen]')) { sheetOpen = true; renderFilters(); return; }
  else if (e.target.closest('[data-fclose]') || e.target.classList.contains('fd-sheet')) { sheetOpen = false; renderFilters(); return; }
  else return;
  renderFilters(); renderTabs(); update();
}
function renderFilters() {
  const box = document.querySelector('.cat-search');
  if (!box) return;
  let bar = document.getElementById('fltBar'), side = document.getElementById('fltSide'), sheet = document.getElementById('fltSheet');
  if (!bar) {
    box.querySelector('.search').insertAdjacentHTML('afterend', '<div class="fd-bar" id="fltBar" role="toolbar"></div>');
    box.closest('main').insertAdjacentHTML('afterbegin', '<aside class="fd-side" id="fltSide"></aside>');
    document.body.insertAdjacentHTML('beforeend', '<div class="fd-sheet" id="fltSheet" hidden></div>');
    bar = document.getElementById('fltBar'); side = document.getElementById('fltSide'); sheet = document.getElementById('fltSheet');
    [bar, side, sheet].forEach(el => el.addEventListener('click', onFilterClick));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && sheetOpen) { sheetOpen = false; renderFilters(); } });
  }
  const tabbed = tabsOn();
  const n = activeFilters() - (tabbed ? 1 : 0);
  const on = filterGroups().filter(g => !(tabbed && g.k === 'type')).flatMap(g => g.opts.filter(([v]) => g.sel.includes(v)).map(([v, l]) => ({ k: g.k, v, l })));
  const sorts = sortList();
  const gsel = genreList();
  // telefonda bir qatorli janrlar; tanlangani oldinga chiqadi
  const genres = [...GENRES].sort((a, b) => gsel.includes(b.id) - gsel.includes(a.id));
  const keepX = bar.querySelector('.fd-genres')?.scrollLeft || 0;
  bar.innerHTML = `<button type="button" class="fd-open${n ? ' is-on' : ''}" data-fopen>${F_ICON}${FL('Filtr', 'Фильтр')}${n ? ` <i>${n}</i>` : ''}</button>`
    + `<div class="fd-genres"><button type="button" class="fd-chip${gsel.length ? '' : ' is-on'}" data-gall>${FL('Hammasi', 'Все')}</button>${genres.map(g => `<button type="button" class="fd-chip${gsel.includes(g.id) ? ' is-on' : ''}" aria-pressed="${gsel.includes(g.id)}" data-k="genre" data-v="${g.id}">${esc(RU() ? g.ru : g.uz)}</button>`).join('')}</div>`
    + on.map(o => `<button type="button" class="fd-chip fd-act${o.k === 'genre' ? ' fd-act-g' : ''}" data-fx="${o.k}" data-val="${o.v}">${esc(o.l)}${F_X}</button>`).join('')
    + `<button type="button" class="fd-sortbtn" data-fopen>${FSVG('<path d="M8 4v16m0 0-4-4m4 4 4-4M16 20V4m0 0-4 4m4-4 4 4"/>')}${esc((sorts.find(([v]) => v === sortOf()) || sorts[0])[1])}</button>`
    + `<span class="fd-sorts">${sorts.map(([v, l]) => `<button type="button" class="fd-chip${sortOf() === v ? ' is-on' : ''}" data-so="${v}">${esc(l)}</button>`).join('')}</span>`;
  bar.querySelector('.fd-genres').scrollLeft = keepX;
  side.innerHTML = filterHead() + groupsHTML();
  const wide = matchMedia('(min-width: 1100px)').matches;
  const show = sheetOpen && !wide;
  const scroll = sheet.querySelector('.fd-sheet-b')?.scrollTop || 0;
  sheet.hidden = !show;
  document.documentElement.classList.toggle('fd-lock', show);
  if (show) {
    sheet.innerHTML = `<div class="fd-sheet-p" role="dialog" aria-label="${FL('Filtr', 'Фильтр')}">${filterHead()}<div class="fd-sheet-b"><div class="fd-g"><h4>${FL('Saralash', 'Сортировка')}</h4><div class="fd-cs">${sorts.map(([v, l]) => `<button type="button" class="fd-chip${sortOf() === v ? ' is-on' : ''}" data-so="${v}">${esc(l)}</button>`).join('')}</div></div>${groupsHTML()}</div>
      <button type="button" class="fd-show" data-fclose>${resultsText(filtered().length)} — ${FL('ko‘rsatish', 'показать')}</button></div>`;
    sheet.querySelector('.fd-sheet-b').scrollTop = scroll;
  }
}

/* ---------- Filtrlash + saralash ---------- */

/* Uzun so'rov — oddiy substring. Qisqa so'rov ("dc", "bak") esa faqat
   butun so'z sifatida qidiriladi, aks holda "Radcliffe" ham "dc" ga mos kelib qoladi. */
function matcher(q) {
  if (q.length > 3) return hay => hay.includes(q);
  const esc = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp('(^|[^a-z0-9])' + esc + '([^a-z0-9]|$)');
  return hay => re.test(hay);
}

/* Qidiruv matni har kino uchun bir marta tayyorlanadi (20 000+ kinoda har harfda qayta hisoblash sekin) */
const HAY = new WeakMap();
function hayOf(m) {
  let h = HAY.get(m);
  if (h === undefined) {
    h = norm([
      m.title.uz, m.title.ru, m.director || '', String(m.year || ''), m.source?.name || '',
      m.franchise || '',
      ...(m.tags || []),
      ...(m.cast || []),
      ...m.genres.map(g => { const x = GENRES.find(y => y.id === g); return x ? x.uz + ' ' + x.ru : g; })
    ].join(' '));
    HAY.set(m, h);
  }
  return h;
}

/* Multfilm — turi «multfilm», yoki janri animatsiya (animatsion seriallar), yoki nomida «multfilm/мультфильм» (YouTube'dagi Buba,
   Prostokvashino…: ular «film» turida yozilgan). «Multfilmlar» sahifasida hammasi, «Filmlar»da esa bunday videolar yo'q (2026-11-30) */
const CARTOON_RX = /multfilm|мультфильм|мульт/i;
const CART = new WeakMap();
function isCartoon(m) {
  let v = CART.get(m);
  if (v === undefined) {
    v = m.type === 'multfilm' || (m.type !== 'tahlil' && ((m.genres || []).includes('animation') || CARTOON_RX.test(title(m)) || CARTOON_RX.test(String(m.slug || ''))));
    CART.set(m, v);
  }
  return v;
}

function filtered() {
  const q = norm(state.q);
  const hit = q ? matcher(q) : null;

  let list = MOVIES.filter(m => {
    if (state.ids.length && !state.ids.includes(m.id)) return false;
    if (state.type === 'multfilm' ? !isCartoon(m) : state.type !== 'all' && (m.type !== state.type || (state.type === 'film' && isCartoon(m)))) return false;
    if (state.genre !== 'all' && !state.genre.split(',').some(g => m.genres.includes(g))) return false;
    if (state.dur) {
      const d = +m.duration || 0;
      if (m.type === 'serial' || d < 5 || (state.dur === 's' ? d >= 90 : state.dur === 'm' ? d < 90 || d > 120 : d <= 120)) return false;
    }
    if (state.franchise !== 'all' && m.franchise !== state.franchise) return false;
    if (state.franchise !== 'tahlil' && isExtraVideo(m)) return false;      // katalog — kinolar (tahlillar o'z bo'limida)
    if (!q && isDupCopy(m)) return false;                                     // bitta filmning takror yozuvlari — faqat eng yaxshisi (js/common.js); qidiruvda hammasi topiladi
    if (state.ch && m.ch !== state.ch) return false;
    if (state.studio && (m.franchise !== state.studio || !m.ch)) return false;
    if (state.watch !== 'trailer' && !state.studio && isTrailerOnly(m)) return false;
    if (state.lang && (audioLang(m) !== state.lang || !m.video || m.type === 'serial')) return false;
    if (state.watch !== 'all' && watchStatus(m) !== state.watch) return false;
    if (state.year && !inYear(m, state.year)) return false;
    if (state.rating && !((+m.rating || 0) >= state.rating)) return false;
    return !hit || hit(hayOf(m));
  });

  const sorters = {
    new:    (a, b) => (b.year || 0) - (a.year || 0),
    old:    (a, b) => (a.year || 9999) - (b.year || 9999),
    rating: (a, b) => (b.rating || 0) - (a.rating || 0),
    name:   (a, b) => title(a).localeCompare(title(b), LANG === 'ru' ? 'ru' : 'uz')
  };

  // posteri borlar oldinda (kutubxonadagi ba'zi kinolarda muqova yo'q)
  // kanal videolari (kino tahlillari) — kanaldagi tartibda, yangisi birinchi
  const sk = sortOf();
  // reyting bo'yicha — reytingning o'zi birinchi (poster sifati faqat teng reytinglarda), reytingsizlar oxirida
  if (sk === 'rating') return list.sort((a, b) => ((+b.rating || 0) - (+a.rating || 0)) || (posterQ(b) - posterQ(a)) || ((b.year || 0) - (a.year || 0)));
  const by = state.franchise === 'tahlil' && sk === 'new' ? (a, b) => (b.addedAt || 0) - (a.addedAt || 0)
    : sorters[sk] || sorters.new;
  // sifatli posterlilar oldinda (2026-11-20): TMDB/Wikimedia/saytdagi rasm → YouTube → Telegram kichik rasmi → postersiz;
  // serialning alohida qo'yilgan qismlari («9-qism», «7 серия») — bir pog'ona pastroqda
  // ma'lumoti bor (reyting yoki TMDB) kinolar oldinda — arxiv videolari birinchi sahifani egallamasin (2026-12-11)
  const known = m => (m.rating || (m.tmdb && m.tmdb.id) ? 3 : 0);
  return list.sort((a, b) => (posterQ(b) + known(b) - posterQ(a) - known(a)) || by(a, b));
}

const PQ = new WeakMap();
const EP_RX = /(^|[\s«"(])\d+\s*[-–]?\s*(qism|qisim|seriya|серия|серии)|(^|\s)(qism|серия|seriya)\s*\d+/i;
function posterQ(m) {
  let q = PQ.get(m);
  if (q !== undefined) return q;
  const p = String(m.hposter || m.poster || '');
  q = !p ? 0 : /dezocloud\.uz\/t\//.test(p) ? 2 : /i\.ytimg\.com|img\.youtube\.com/.test(p) ? 4 : 6;
  if (EP_RX.test(title(m))) q -= 1;
  PQ.set(m, q);
  return q;
}

/* Film | Serial tugmalari — tepada (2026-11-20) */
function renderTabs() {
  let el = document.getElementById('catTabs');
  const show = tabsOn();
  document.body.classList.toggle('has-cat-tabs', show);
  if (!show) { el?.remove(); return; }
  if (!el) {
    el = document.createElement('div');
    el.id = 'catTabs';
    el.className = 'cat-tabs';
    el.setAttribute('role', 'tablist');
    document.querySelector('.cat-search').before(el);
    el.addEventListener('click', e => {
      const b = e.target.closest('[data-type]');
      if (!b || b.dataset.type === state.type) return;
      state.type = b.dataset.type;
      renderTabs();
      renderFilters();
      update();
      window.scrollTo({ top: 0 });
    });
  }
  el.innerHTML = ['film', 'serial'].map(k => `<button type="button" role="tab" data-type="${k}" aria-selected="${state.type === k}" class="${state.type === k ? 'is-on' : ''}">${k === 'film' ? (LANG === 'ru' ? 'Фильмы' : 'Filmlar') : (LANG === 'ru' ? 'Сериалы' : 'Seriallar')}</button>`).join('');
}

/* ---------- Janr sahifasi (2026-11-26) ----------
   catalog.html?genre=crime — faqat janr tanlangan bo'lsa (qidiruv/tur/olam yo'q): tepada janrning o'z banneri
   (rangi bosh sahifadagi plitka bilan bir xil, kinolar soni, o'rtacha reyting, tavsif, eng yaxshi 5 ta poster,
   «Tasodifiy kino»), ostida boshqa janrlar tugmalari va saralash; pastda — shu janrdagi barcha kinolar (odatdagi panjara). */
const GENRE_HUE = { comedy: 38, action: 2, drama: 265, scifi: 190, animation: 320, history: 95, thriller: 225, crime: 18, fantasy: 290, adventure: 140, romance: 340, family: 165, horror: 0, war: 80, detective: 210, biography: 30 };
const GENRE_DESC = {
  crime: ['Jinoyat olami, tergov va qasos: o‘g‘rilar, mafiya va ularni ta’qib qilayotgan detektivlar haqidagi filmlar.', 'Мир преступности, расследования и мести: фильмы о грабителях, мафии и детективах.'],
  action: ['Ta’qiblar, janglar va portlashlar — nafasni ichga yuttiradigan jangari filmlar.', 'Погони, драки и взрывы — фильмы, от которых захватывает дух.'],
  comedy: ['Kayfiyatni ko‘taradigan, butun oila bilan kulib ko‘riladigan komediyalar.', 'Комедии, которые поднимают настроение — смотреть всей семьёй.'],
  drama: ['Hayotiy voqealar, kuchli his-tuyg‘ular va esda qoladigan taqdirlar.', 'Жизненные истории, сильные эмоции и запоминающиеся судьбы.'],
  scifi: ['Kelajak, koinot va texnologiyalar — fantastik olamlarga sayohat.', 'Будущее, космос и технологии — путешествие в фантастические миры.'],
  thriller: ['Oxirigacha taranglik: sirlar, xavf va kutilmagan burilishlar.', 'Напряжение до последней минуты: тайны, опасность и неожиданные повороты.'],
  fantasy: ['Sehr, afsonaviy mavjudotlar va qahramonlarning buyuk sarguzashtlari.', 'Магия, мифические существа и великие приключения героев.'],
  adventure: ['Uzoq safarlar, xazinalar va xavfli sarguzashtlar.', 'Далёкие путешествия, сокровища и опасные приключения.'],
  romance: ['Sevgi, ayriliq va uchrashuvlar haqidagi ta’sirli hikoyalar.', 'Трогательные истории о любви, разлуке и встречах.'],
  family: ['Kattayu kichik birga ko‘radigan iliq va mehribon filmlar.', 'Тёплые и добрые фильмы для просмотра всей семьёй.'],
  history: ['Tarixning muhim voqealari va buyuk shaxslar haqida filmlar.', 'Фильмы о важных событиях истории и великих личностях.'],
  animation: ['Bolalar va kattalar uchun eng yaxshi multfilmlar.', 'Лучшие мультфильмы для детей и взрослых.']
};
const isGenrePage = () => state.genre !== 'all' && !state.q && state.type === 'all' && state.franchise === 'all' && !state.studio && !state.lang && state.watch === 'all' && !state.year && !state.rating && !state.dur && !state.genre.includes(',');
const ghPoster = m => { const p = String(m.vposter || m.poster || ''); return /image\.tmdb\.org/.test(p) ? p.replace(/\/w\d+\//, '/w342/') : /^images\//.test(p) ? p : ''; };

function renderGenreHero(list) {
  const on = isGenrePage();
  document.body.classList.toggle('is-genre', on);
  let box = document.getElementById('genreHero');
  if (!on) { box?.remove(); return; }
  if (!box) {
    box = document.createElement('div');
    box.id = 'genreHero';
    document.querySelector('.cat-search').before(box);
    box.addEventListener('click', e => {
      const g = e.target.closest('[data-genre]');
      if (g) { state.genre = g.dataset.genre; update(); window.scrollTo({ top: 0 }); return; }
      const s = e.target.closest('[data-sort]');
      if (s) { state.sort = s.dataset.sort; update(); return; }
      const r = e.target.closest('[data-random]');
      if (r) {
        const pool = filtered().filter(m => m.video && watchStatus(m) !== 'trailer');
        if (pool.length) { e.preventDefault(); location.href = movieHref(pool[Math.floor(Math.random() * pool.length)]); }
      }
    });
  }
  const ru = LANG === 'ru', g = state.genre, h = GENRE_HUE[g] ?? 150;
  const rated = list.filter(m => m.rating);
  const avg = rated.length ? (rated.reduce((s, m) => s + +m.rating, 0) / rated.length).toFixed(1) : '';
  const top = list.filter(m => ghPoster(m) && m.rating).sort((a, b) => b.rating - a.rating).slice(0, 5);
  const desc = (GENRE_DESC[g] || [])[ru ? 1 : 0] || (ru ? 'Все фильмы этого жанра на DezoMax.' : 'Shu janrdagi barcha kinolar — DezoMax’da.');
  const sorts = [['new', ru ? 'Новые' : 'Yangilari'], ['rating', ru ? 'По рейтингу' : 'Reyting'], ['name', 'A–Z']];
  box.innerHTML = `
    <section class="gh" style="--h:${h}">
      <div class="gh-tx">
        <span class="gh-kick">${ru ? 'Жанр' : 'Janr'}</span>
        <h1>${esc(genreName(g))}</h1>
        <p class="gh-meta"><b>${list.length.toLocaleString(ru ? 'ru' : 'uz').replace(/,/g, ' ')}</b> ${ru ? 'фильмов' : 'ta kino'}${avg ? ` · <span class="gh-rt">★ ${avg}</span> ${ru ? 'средний рейтинг' : 'o‘rtacha reyting'}` : ''}</p>
        <p class="gh-desc">${esc(desc)}</p>
        <div class="gh-acts">
          <a class="gh-go" href="#" data-random>${ICONS.play}${ru ? 'Случайный фильм' : 'Tasodifiy kino'}</a>
          <button type="button" class="gh-top${sortOf() === 'rating' ? ' is-on' : ''}" data-sort="rating">★ ${ru ? 'Лучшие' : 'Eng yaxshilari'}</button>
        </div>
      </div>
      <div class="gh-fan" aria-hidden="true">${top.map(m => `<img src="${esc(ghPoster(m))}" alt="" loading="lazy" decoding="async" onerror="this.remove()">`).join('')}</div>
    </section>
    <div class="gh-genres" role="tablist">${GENRES.map(x => `<button type="button" role="tab" data-genre="${x.id}" class="${x.id === g ? 'is-on' : ''}" aria-selected="${x.id === g}" style="--h:${GENRE_HUE[x.id] ?? 150}">${esc(ru ? x.ru : x.uz)}</button>`).join('')}</div>
    <div class="gh-sort"><span>${ru ? 'Сортировка:' : 'Saralash:'}</span>${sorts.map(([k, l]) => `<button type="button" data-sort="${k}" class="${sortOf() === k ? 'is-on' : ''}">${l}</button>`).join('')}</div>`;
  // tanlangan janr tugmasi qatorning o'rtasida ko'rinsin (faqat qator suriladi, sahifa emas)
  const row = box.querySelector('.gh-genres'), cur = row.querySelector('.is-on');
  if (cur) row.scrollLeft = cur.offsetLeft - row.clientWidth / 2 + cur.offsetWidth / 2;
}

/* ---------- Til sahifasi (catalog.html?lang=ru|en) — «kinozal» dizayni (2026-12-04) ----------
   Tepada banner (kadrlar kollaji, soni, reyting, tasodifiy kino), janr tugmalari, saralash.
   Ostida hamma kartalar bir xil 16:9 — nomi va yili rasm ustida doim ko'rinadi (.grid.is-uni, css/style.css). */
const isLangPage = () => !!state.lang && !state.q && !state.ch && !state.studio;
const LANG_DESC = {
  ru: ['Rus tilida to‘liq ko‘rish mumkin bo‘lgan filmlar — sovet klassikasidan bugungi kinolargacha.', 'Фильмы, которые можно смотреть целиком на русском, — от советской классики до новинок.'],
  en: ['Ingliz tilida, asl ovozda to‘liq ko‘rish mumkin bo‘lgan filmlar.', 'Фильмы целиком на английском — в оригинальной озвучке.']
};
const LANG_HUE = { ru: 352, en: 214 };
function langWide(m) {
  const hp = m.hposter && !/dezocloud\.uz/.test(m.hposter) ? m.hposter : null;
  const yt = (String(m.video || '').match(/(?:[?&]v=|youtu\.be\/|embed\/)([\w-]{11})/) || [])[1];
  const u = hp || m.cover || (landPoster(m) ? m.poster : null) || (yt ? `https://i.ytimg.com/vi/${yt}/hq720.jpg` : null);
  return u ? String(u).replace(/(image\.tmdb\.org\/t\/p\/)(w\d+|original)\//, '$1w780/') : '';
}

function renderLangHero(list) {
  const on = isLangPage();
  document.body.classList.toggle('is-langpg', on);
  let box = document.getElementById('langHero');
  if (!on) { box?.remove(); return; }
  if (!box) {
    box = document.createElement('div');
    box.id = 'langHero';
    document.querySelector('.cat-search').before(box);
    box.addEventListener('click', e => {
      const g = e.target.closest('[data-lgenre]');
      if (g) { state.genre = g.dataset.lgenre; update(); window.scrollTo({ top: 0 }); return; }
      const s = e.target.closest('[data-sort]');
      if (s) { state.sort = s.dataset.sort; update(); return; }
      const r = e.target.closest('[data-random]');
      if (r) {
        e.preventDefault();
        const pool = filtered().filter(m => m.video);
        if (pool.length) location.href = movieHref(pool[Math.floor(Math.random() * pool.length)]);
      }
    });
  }
  const ru = LANG === 'ru', L = state.lang;
  // janr tugmalari — shu tildagi barcha kinolar bo'yicha (tanlangan janrdan qat'i nazar)
  const g0 = state.genre; state.genre = 'all';
  const all = filtered(); state.genre = g0;
  const cnt = {};
  all.forEach(m => (m.genres || []).forEach(x => { cnt[x] = (cnt[x] || 0) + 1; }));
  const genres = GENRES.filter(x => x.id !== 'all' && cnt[x.id] >= 3).sort((a, b) => cnt[b.id] - cnt[a.id]);
  const rated = list.filter(m => m.rating);
  // o'rtacha reyting — faqat yetarlicha reytingli kino bo'lsa (bitta-ikkitasi bo'yicha chalg'ituvchi)
  const avg = rated.length >= 10 ? (rated.reduce((s, m) => s + +m.rating, 0) / rated.length).toFixed(1) : '';
  const shots = [], seen = new Set();
  // kollaj — janri bor haqiqiy kinolar (konferensiya/ko'rsatuv videolari emas), reytingi baland va yangilari oldin
  for (const m of list.filter(m => (m.genres || []).length).sort((a, b) => ((+b.rating || 0) - (+a.rating || 0)) || ((b.year || 0) - (a.year || 0)))) {
    const u = langWide(m);
    if (u && !seen.has(u)) { seen.add(u); shots.push([u, title(m)]); }
    if (shots.length >= 3) break;
  }
  const sorts = [['new', ru ? 'Новые' : 'Yangilari'], ['rating', ru ? 'По рейтингу' : 'Reyting'], ['name', 'A–Z']];
  const n = list.length.toLocaleString(ru ? 'ru' : 'uz').replace(/,/g, ' ');
  box.innerHTML = `
    <section class="gh lh" style="--h:${LANG_HUE[L] ?? 352}">
      <div class="gh-tx">
        <span class="gh-kick">🎬 ${ru ? 'Язык' : 'Til'} · ${L === 'ru' ? 'Русский' : 'English'}</span>
        <h1>${esc(LANG_ROWS[L][ru ? 1 : 0])}</h1>
        <p class="gh-meta"><b>${n}</b> ${ru ? 'фильмов' : 'ta kino'}${avg ? ` · <span class="gh-rt">★ ${avg}</span> ${ru ? 'средний рейтинг' : 'o‘rtacha reyting'}` : ''}</p>
        <p class="gh-desc">${esc((LANG_DESC[L] || ['', ''])[ru ? 1 : 0])}</p>
        <div class="gh-acts">
          <a class="gh-go" href="#" data-random>${ICONS.play}${ru ? 'Случайный фильм' : 'Tasodifiy kino'}</a>
          <button type="button" class="gh-top${sortOf() === 'rating' ? ' is-on' : ''}" data-sort="rating">★ ${ru ? 'Лучшие' : 'Eng yaxshilari'}</button>
        </div>
      </div>
      <div class="lh-shots" aria-hidden="true">${shots.map(([u, t]) => `<figure><img src="${esc(u)}" alt="" loading="lazy" decoding="async" onerror="this.parentNode.remove()"><figcaption>${esc(t)}</figcaption></figure>`).join('')}</div>
    </section>
    <div class="gh-genres" role="tablist">${[{ id: 'all', uz: 'Hammasi', ru: 'Все' }, ...genres].map(x => `<button type="button" role="tab" data-lgenre="${x.id}" class="${x.id === state.genre ? 'is-on' : ''}" aria-selected="${x.id === state.genre}">${esc(ru ? x.ru : x.uz)}${x.id !== 'all' ? ` <small>${cnt[x.id]}</small>` : ''}</button>`).join('')}</div>
    <div class="gh-sort"><span>${ru ? 'Сортировка:' : 'Saralash:'}</span>${sorts.map(([k, l]) => `<button type="button" data-sort="${k}" class="${sortOf() === k ? 'is-on' : ''}">${l}</button>`).join('')}</div>`;
  const row = box.querySelector('.gh-genres'), cur = row.querySelector('.is-on');
  if (cur) row.scrollLeft = cur.offsetLeft - row.clientWidth / 2 + cur.offsetWidth / 2;
}

/* ---------- Chizish ---------- */

function update(pushUrl = true, keep = 0) {
  const list = filtered();
  renderGenreHero(list);
  renderLangHero(list);
  const grid = document.getElementById('grid');

  if (list.length) {
    grid.className = (isLangPage() ? 'grid is-uni' : 'grid') + (state.type === 'multfilm' || state.type === 'film' || state.type === 'serial' ? ' is-two' : '');
    renderCards(grid, list, keep);
  } else {
    grid.className = '';
    // ro'yxat hali to'liq emas (bo'laklar yuklanmoqda) — «topilmadi» demaymiz, to'liq kelgach qayta chiziladi
    grid.innerHTML = window.dzxData && !dzxData.done ? '' : emptyHTML('search.empty', 'search.emptyHint');
  }

  document.getElementById('count').textContent = resultsText(list.length);

  // «Seriallar» sahifasi — kartalar 16:9 (css: .is-serials); boshqa sahifalar odatdagidek
  document.body.classList.toggle('is-serials', state.type === 'serial');

  // Sarlavha
  const h = document.getElementById('pageTitle');
  if (state.q)                      h.textContent = `${t('search.results')}: "${state.q}"`;
  else if (state.ch)                h.textContent = (typeof CHANNELS !== 'undefined' && (CHANNELS.find(x => x.key === state.ch) || {}).name) || state.ch;
  else if (state.lang)              h.textContent = LANG_ROWS[state.lang][LANG === 'ru' ? 1 : 0];
  else if (state.watch !== 'all')   h.textContent = t(state.watch === 'uz' ? 'watch.filterUz' : 'watch.filterTrailer');
  else if (state.studio && typeof studioOf === 'function' && studioOf(state.studio)) h.textContent = studioOf(state.studio).name + (LANG === 'ru' ? ' — официальные трейлеры' : ' — rasmiy treylerlar');
  else if (state.ids.length && params.get('title')) h.textContent = params.get('title').slice(0, 60);
  else if (state.franchise !== 'all') h.textContent = t('row.' + state.franchise);
  else if (state.type !== 'all')    h.textContent = typeName(state.type);
  else if (state.genre !== 'all')   h.textContent = state.genre.split(',').map(genreName).join(', ');
  else                              h.textContent = t('catalog.title');
  // qidiruv matni tanlangan turga mos: «Multfilm qidirish...»
  { const qi = document.getElementById('q'); if (qi) qi.placeholder = state.type !== 'all' ? (LANG === 'ru' ? 'Поиск: ' + typeName(state.type).toLowerCase() + '...' : typeName(state.type) + ' qidirish...') : t('search.placeholder'); }
  // kanal ko'rinishi: kanalning BARCHA videolari (kino/serial bo'lmaganlari, Shorts, jonli efirlar ham) — qiziqarli.html#yt&c=UC… (2026-12-06)
  {
    let a = document.getElementById('chAll');
    const c = state.ch && !state.q && typeof CHANNELS !== 'undefined' && CHANNELS.find(x => x.key === state.ch);
    if (c && c.id) {
      if (!a) { a = document.createElement('a'); a.id = 'chAll'; a.style.cssText = 'display:inline-block;margin:6px 0 4px;font-weight:600;color:var(--accent,#C6FF3D)'; h.after(a); }
      a.href = 'qiziqarli.html#yt&c=' + c.id;
      a.textContent = LANG === 'ru' ? 'Все видео канала →' : 'Kanalning barcha videolari →';
    } else if (a) a.remove();
  }

  if (pushUrl) {
    const p = new URLSearchParams();
    if (state.q) p.set('q', state.q);
    if (state.type !== 'all') p.set('type', state.type);
    if (state.genre !== 'all') p.set('genre', state.genre);
    if (state.franchise !== 'all') p.set('franchise', state.franchise);
    if (state.ch) p.set('ch', state.ch);
    if (state.studio) p.set('studio', state.studio);
    if (state.ids.length) { p.set('ids', state.ids.join(',')); if (params.get('title')) p.set('title', params.get('title')); }
    if (state.lang) p.set('lang', state.lang);
    if (state.watch !== 'all') p.set('watch', state.watch);
    if (state.sort && state.sort !== defSort()) p.set('sort', state.sort);
    if (state.year) p.set('year', state.year);
    if (state.rating) p.set('rating', state.rating);
    if (state.dur) p.set('dur', state.dur);
    const url = p.toString() ? '?' + p : location.pathname;
    history.replaceState(null, '', url);
  }
}

/* ---------- Ishga tushirish ---------- */

initLayout();
renderFilters();
renderTabs();

const input = document.getElementById('q');
input.value = state.q;

let debounce;
input.addEventListener('keydown', e => { if (e.key === 'Enter') input.blur(); });
input.addEventListener('input', () => {
  clearTimeout(debounce);
  debounce = setTimeout(() => { state.q = input.value.trim(); update(); }, 180);
});

update(false);
document.getElementById('year').textContent = new Date().getFullYear();

// kinolarning qolgan bo'laklari yuklandi (js/data-site.js) — ro'yxat to'liq, ko'rilgan joy saqlanadi
document.addEventListener('dzx:full', () => { update(false, document.querySelectorAll('#grid > .card, #grid > *').length); if (sheetOpen) renderFilters(); });

document.addEventListener('langchange', () => {
  renderFilters();
  renderTabs();
  update(false);
  applyI18n();
});

/* ---------- Kartochka bosilsa (telefon va kompyuter) — qator tagida kino paneli (bosh sahifadagidek, 2026-11-30) ----------
   Kartochka ostida yozuv yo'q (css); bosilganda nom, ma'lumot, tavsif va «Ko'rish» shu yerda ochiladi. */
(function () {
  const FL = (uz, r) => LANG === 'ru' ? r : uz;
  const ic = d => `<svg viewBox="0 0 24 24">${d}</svg>`;
  const PLAY = '<svg viewBox="0 0 16 16"><path d="M4 2.5v11l9-5.5z" fill="#04160B"/></svg>';
  const MARK = ic('<path d="M6 3.5h12v17l-6-4-6 4z"/>'), INFO = ic('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>'), X = ic('<path d="M6 6l12 12M18 6L6 18"/>');
  const descOf = m => String((m.desc && (m.desc[LANG] || m.desc.uz)) || '').replace(/\s+/g, ' ').trim();
  const okDesc = m => { const d = descOf(m); return d.length > 50 && !/obuna|kanal|t\.me|@\w|http|720p|1080p/i.test(d) ? d : ''; };
  function loadDesc(m) {
    if (okDesc(m)) return Promise.resolve(okDesc(m));
    const D = window.dzxData;
    if (!D || !D.S || !D.S.desc || !D.keyOf) return Promise.resolve('');
    const k = D.keyOf(m.id), h = D.S.desc[k];
    if (!h) return Promise.resolve('');
    return fetch(`js/data-desc-${k}.json?h=${h}`).then(r => r.json()).then(map => { if (map[m.id]) m.desc = map[m.id]; return okDesc(m); }).catch(() => '');
  }
  function wideArt(m) {
    const hp = m.hposter && !/dezocloud\.uz/.test(m.hposter) ? m.hposter : null;
    const u = hp || m.cover || (typeof dzxTwinWide === 'function' && dzxTwinWide(m)) || (landPoster(m) ? m.poster : null);
    return u ? String(u).replace(/(image\.tmdb\.org\/t\/p\/)(w\d+|original)\//, '$1w780/') : null;
  }
  function lenText(m) {
    const n = typeof partsOf === 'function' ? partsOf(m).length : 0;
    if (n > 1) return `${n} ${FL('qism', 'серий')}`;
    const d = Math.round(+m.duration || 0);
    return !d ? '' : d >= 60 ? `${Math.floor(d / 60)} ${FL('soat', 'ч')}${d % 60 ? ' ' + (d % 60) + FL(' daq', ' мин') : ''}` : `${d} ${FL('daq', 'мин')}`;
  }
  function panelHTML(m) {
    const st = watchStatus(m), art = wideArt(m) || m.poster;
    const country = m.country && (m.country[LANG] || m.country.uz);
    const info = [m.year, (m.genres || []).slice(0, 2).map(genreName).filter(Boolean).join(', ') || typeName(m.type), country && country !== '—' ? country : '', lenText(m)].filter(Boolean);
    const play = st === 'none' ? null : { href: `movie.html?id=${m.id}&play=1`, text: st === 'trailer' ? FL('Treylerni ko‘rish', 'Смотреть трейлер') : FL('Ko‘rish', 'Смотреть') };
    return `<div class="kp-x cp-grid" style="--c1:${esc((m.colors || ['#17402B'])[0])}" role="region" aria-label="${esc(title(m))}">
      ${art ? `<img class="kp-art" src="${esc(art)}" alt="" decoding="async" onerror="this.remove()">` : ''}<span class="kp-fade"></span>
      <button type="button" class="kp-close" data-cp-close aria-label="${FL('Yopish', 'Закрыть')}">${X}</button>
      <div class="kp-body">
        <h3 class="kp-t${title(m).length > 22 ? ' is-long' : ''}">${esc(title(m))}</h3>
        <div class="kp-meta">${m.rating ? `<b class="kp-rt">★ ${(+m.rating).toFixed(1)}</b>` : ''}${esc(info.join(', '))}</div>
        <div class="kp-chips">${st === 'uz' ? `<span class="kp-chip">UZ</span><span class="kp-snd">${FL('O‘zbek tilida', 'На узбекском')}</span>` : ''}</div>
        <p class="kp-desc">${esc(okDesc(m))}</p>
        <div class="kp-acts">${play ? `<a class="kp-btn is-go" href="${play.href}">${PLAY}${esc(play.text)}</a>` : ''}
          <button class="kp-btn is-ic${isFav(m.id) ? ' is-on' : ''}" type="button" data-cp-fav="${m.id}" aria-label="${FL('Ro‘yxatga', 'В список')}">${MARK}</button>
          <a class="kp-btn is-ic" href="${movieHref(m)}" aria-label="${FL('Batafsil', 'Подробнее')}">${INFO}</a></div>
      </div></div>`;
  }
  function close() {
    document.querySelectorAll('#grid .card.is-cp').forEach(c => c.classList.remove('is-cp'));
    document.querySelector('#grid .cp-grid')?.remove();
  }
  function open(card, m) {
    close();
    card.classList.add('is-cp');
    // qatordagi oxirgi kartochka — panel undan keyin (butun qator kengligida)
    let last = card;
    for (let n = card.nextElementSibling; n && n.classList.contains('card') && Math.abs(n.offsetTop - card.offsetTop) < 4; n = n.nextElementSibling) last = n;
    last.insertAdjacentHTML('afterend', panelHTML(m));
    const x = last.nextElementSibling;
    void x.offsetHeight; x.classList.add('is-in');
    if (!okDesc(m)) loadDesc(m).then(d => { const p = x.querySelector('.kp-desc'); if (p && d) p.textContent = d; });
    setTimeout(() => {
      const top = card.getBoundingClientRect().top, r = x.getBoundingClientRect();
      if (r.bottom > innerHeight || top < 70) scrollBy({ top: Math.min(top - 80, r.bottom - innerHeight + 16), behavior: 'smooth' });
    }, 320);
  }
  document.addEventListener('click', e => {
    if (e.target.closest('[data-cp-close]')) { close(); return; }
    const f = e.target.closest('[data-cp-fav]');
    if (f) { f.classList.toggle('is-on', toggleFav(f.dataset.cpFav)); return; }
    const card = e.target.closest('#grid > .card[data-id]');
    if (!card || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const m = MOVIES.find(x => x.id === +card.dataset.id);
    if (!m) return;
    e.preventDefault();
    if (card.classList.contains('is-cp')) close(); else open(card, m);
  }, true);
})();
