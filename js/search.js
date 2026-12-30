/* ============================================================
   DezoMax — qidiruv sahifasi (pastki navbardagi "Qidiruv")
   ?q=so'rov — natijalar darhol chiqadi
   ============================================================ */

Object.assign(I18N.uz, {
  'search.title': 'Qidiruv',
  'search.popular': 'Ko‘p qidiriladi',
  'search.recent': 'Oxirgi qidiruvlar',
  'search.clear': 'Tozalash',
  'search.genres': 'Janrlar',
  'search.found': 'Topildi',
  'search.catalog': 'To‘liq katalog'
});
Object.assign(I18N.ru, {
  'search.title': 'Поиск',
  'search.popular': 'Часто ищут',
  'search.recent': 'Недавние запросы',
  'search.clear': 'Очистить',
  'search.genres': 'Жанры',
  'search.found': 'Найдено',
  'search.catalog': 'Весь каталог'
});

const RECENT_KEY = 'dezomax_recent_search';

const getRecent = () => { try { return JSON.parse(localStorage.getItem(RECENT_KEY)) || []; } catch { return []; } };
const addRecent = q => {
  const list = [q, ...getRecent().filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 8);
  localStorage.setItem(RECENT_KEY, JSON.stringify(list));
};

/* Qisqa so'rov faqat butun so'z bo'yicha (katalogdagi kabi) */
function matchesQ(hay, q) {
  if (q.length > 3) return hay.includes(q);
  // RegExp bitta so'rov uchun bir marta yasaladi (har kino uchun emas)
  if (matchesQ.q !== q) {
    const e = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    matchesQ.q = q;
    matchesQ.re = new RegExp('(^|[^a-z0-9])' + e + '([^a-z0-9]|$)');
  }
  return matchesQ.re.test(hay);
}

/* Chiziqcha, ikki nuqta, qo'shtirnoq farqi yo'qoladi: «mumi trolli» = «Муми-тролли» (2026-12-29) */
const sNorm = s => norm(s).replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/* Qidiruv matni har kino uchun bir marta tayyorlanadi (20 000+ kinoda har harfda qayta hisoblash sekin) */
const SEARCH_TEXT = new WeakMap();
function searchTextOf(m) {
  let s = SEARCH_TEXT.get(m);
  if (!s) {
    // serial kartasi ichidagi qismlar nomi bo'yicha ham topiladi (2026-12-29)
    const ids = (m.parts || []).filter(id => id !== m.id);
    const parts = typeof PART_MOVIES === 'undefined' ? [] : ids.map(id => PART_MOVIES.get(id)).filter(Boolean);
    s = {
      eps: sNorm(parts.map(p => p.title.uz + ' ' + p.title.ru).join(' | ')),
      titles: sNorm([m.title.uz, m.title.ru, ...(m.tags || []), window.dzxUzAlias ? dzxUzAlias(m) : ''].join(' ')),
      rest: sNorm([
        m.director || '', String(m.year || ''), m.franchise || '', m.source?.name || '',
        ...(m.cast || []),
        ...m.genres.map(g => { const x = GENRES.find(y => y.id === g); return x ? x.uz + ' ' + x.ru : g; }),
        m.franchise === 'uzbek' ? 'ozbek kino uzbek' : '',
        m.franchise === 'dorama' ? 'dorama koreys korea' : '',
        m.franchise === 'hind' ? 'hind hindiston india bollywood' : ''
      ].join(' '))
    };
    // qismlar hali yuklanmagan bo'lsa — keyingi qidiruvda qayta tayyorlanadi
    if (parts.length === ids.length || (window.dzxData && window.dzxData.done)) SEARCH_TEXT.set(m, s);
  }
  return s;
}

function searchMovies(query) {
  const q = sNorm(query);
  if (!q) return [];
  // 12-23: kino tahlillari (kanal videolari) qidiruvda chiqmaydi — faqat o'z bo'limida («Kino tahlillari»)
  return MOVIES.filter(m => !isTrailerOnly(m) && !isExtraVideo(m)).map(m => {
    const { titles, rest, eps } = searchTextOf(m);
    const score = matchesQ(titles, q) ? (titles.startsWith(q) ? 3 : 2) : matchesQ(rest, q) || (q.length > 3 && eps.includes(q)) ? 1 : 0;
    return { m, score };
  }).filter(x => x.score)
    // kinolar birinchi, kanal videolari (tahlillar) — ulardan keyin
    .sort((a, b) => (isExtraVideo(a.m) - isExtraVideo(b.m)) || b.score - a.score || (!!b.m.poster - !!a.m.poster) || (b.m.year || 0) - (a.m.year || 0))
    .map(x => x.m);
}

/* ---------- Janr kartalari: saytdagi shu janr kinolarining posterlari ---------- */

const GENRE_STYLE = {
  action:    ['#e0522d', '🔥'], drama:     ['#8b5cf6', '🎭'], comedy:    ['#f5b82e', '😂'],
  scifi:     ['#0ea5e9', '🚀'], thriller:  ['#64748b', '🔪'], crime:     ['#dc2626', '🕵️'],
  fantasy:   ['#a855f7', '🐉'], horror:    ['#7f1d1d', '👻'], animation: ['#22c55e', '🎨'],
  adventure: ['#f97316', '🧭'], romance:   ['#ec4899', '❤️'], biography: ['#14b8a6', '📖'],
  war:       ['#65743a', '🎖️'], detective: ['#6366f1', '🔍'], family:    ['#10b981', '👨‍👩‍👧'],
  history:   ['#b45309', '🏛️']
};

function genreTileHTML(g) {
  const list = MOVIES.filter(m => m.genres.includes(g.id));
  // posteri bor, avval yuqori reytingli / yangi kinolar; tik (2:3) posterlar yelpig'ichga yaxshi tushadi
  const posters = list
    .filter(m => m.poster)
    .sort((a, b) => (a.poster.startsWith('images/uz/') - b.poster.startsWith('images/uz/')) || (b.rating || 0) - (a.rating || 0) || (b.year || 0) - (a.year || 0))
    .slice(0, 6);      // zaxira bilan: yotiq posterlar yuklangach olib tashlanadi, CSS birinchi 3 tasini ko'rsatadi
  const [color, emoji] = GENRE_STYLE[g.id] || ['#0a93dc', '🎬'];
  return `
    <a class="s-genre" style="--gc:${color}" href="catalog.html?genre=${g.id}">
      <span class="s-genre-posters">
        ${posters.map(m => `<img src="${esc(m.poster)}" alt="" loading="lazy" onload="if(this.naturalWidth>this.naturalHeight)this.remove()" onerror="this.remove()">`).join('')}
      </span>
      <span class="s-genre-info">
        <span class="s-genre-emoji">${emoji}</span>
        <b>${esc(g[LANG] || g.uz)}</b>
        <small>${list.length} ${LANG === 'ru' ? 'фильмов' : 'ta kino'}</small>
      </span>
    </a>`;
}

const input = document.getElementById('searchInput');
const clearBtn = document.getElementById('searchClear');
const SL = (uz, ru) => LANG === 'ru' ? ru : uz;

/* ---------- Kichik rasm: tik poster bo'lsa — u ---------- */
const thumbOf = m => {
  const v = m.vposter || (/image\.tmdb\.org/.test(m.poster || '') ? m.poster : '');
  if (v) return String(v).replace(/(image\.tmdb\.org\/t\/p\/)(w\d+|original)\//, '$1w185/');
  return m.poster ? imgSmall(m.poster) || m.poster : '';
};

/* ---------- Bosh holat: tez tugmalar, kayfiyat, tanlab berish, oxirgi qidiruvlar, mashhurlar (2026-12-11) ---------- */
const QUICK = () => [['catalog.html?watch=uz', SL('O‘zbek tilida', 'На узбекском')], ['catalog.html?year=2026-2026', SL('Yangi 2026', 'Новинки 2026')],
  ['catalog.html?type=serial', SL('Seriallar', 'Сериалы')], ['catalog.html?type=multfilm', SL('Multfilm', 'Мультфильмы')]];
const MOODS = [
  { g: 'comedy', c: '#6B4A00', t: ['Kulib dam olish', 'Посмеяться'], s: ['Komediya', 'Комедии'] },
  { g: 'action,thriller', c: '#5A1220', t: ['Hayajon', 'Адреналин'], s: ['Jangari, triller', 'Боевики, триллеры'] },
  { g: 'family,animation', c: '#123F5A', t: ['Oila bilan', 'Всей семьёй'], s: ['Multfilm, oilaviy', 'Мультики, семейное'] },
  { g: 'drama,scifi', c: '#26205A', t: ['O‘ylantiradigan', 'Подумать'], s: ['Drama, fantastika', 'Драмы, фантастика'] }
];
const goodFilm = m => m.type === 'film' && !isExtraVideo(m) && !isDupCopy(m) && watchStatus(m) === 'uz' && /image\.tmdb\.org/.test(m.poster || '');
const popular = () => MOVIES.filter(m => goodFilm(m) && (m.rating || 0) >= 7 && (m.year || 0) >= 2019)
  .sort((a, b) => (b.year || 0) - (a.year || 0) || (b.rating || 0) - (a.rating || 0)).slice(0, 10);
const moodArt = g => {
  const ids = g.split(',');
  const m = MOVIES.filter(x => goodFilm(x) && x.genres.includes(ids[0])).sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.year || 0) - (a.year || 0))[0];
  return m ? thumbOf(m) : '';
};
function pickRandom() {
  let pool = MOVIES.filter(m => goodFilm(m) && (m.rating || 0) >= 7);
  if (!pool.length) pool = MOVIES.filter(m => m.video && !isExtraVideo(m));
  const m = pool[Math.floor(Math.random() * pool.length)];
  if (m) location.href = movieHref(m);
}

function renderIdle() {
  const recent = getRecent(), pop = popular();
  document.getElementById('searchIdle').innerHTML = `
    <div class="fd-quick">${QUICK().map(([h, l]) => `<a class="fd-chip" href="${h}">${esc(l)}</a>`).join('')}</div>
    <div class="s-block">
      <div class="s-head"><h3>${SL('Bugun nima ko‘ramiz?', 'Что посмотрим сегодня?')}</h3></div>
      <div class="fd-moods">${MOODS.map(x => { const img = moodArt(x.g); return `<a class="fd-mood" style="--mc:${x.c}" href="catalog.html?genre=${x.g}">
        ${img ? `<img src="${esc(img)}" alt="" loading="lazy" onerror="this.remove()">` : ''}<span><b>${esc(SL(x.t[0], x.t[1]))}</b><small>${esc(SL(x.s[0], x.s[1]))}</small></span></a>`; }).join('')}</div>
      <button class="fd-random" type="button" id="fdRandom">🎲 ${SL('Menga film tanlab ber', 'Выбери мне фильм')}</button>
    </div>
    ${recent.length ? `
      <div class="s-block">
        <div class="s-head"><h3>${t('search.recent')}</h3><button class="acc-link" type="button" id="clearRecent">${t('search.clear')}</button></div>
        <div class="fd-recent">${recent.slice(0, 5).map(r => `<button type="button" data-q="${esc(r)}">${ICONS.search}<span>${esc(r)}</span></button>`).join('')}</div>
      </div>` : ''}
    ${pop.length ? `
      <div class="s-block">
        <div class="s-head"><h3>${SL('Hozir mashhur', 'Сейчас популярно')}</h3></div>
        <div class="fd-pop">${pop.map((m, i) => `<a href="${movieHref(m)}" aria-label="${esc(title(m))}"><img src="${esc(thumbOf(m))}" alt="" loading="lazy" onerror="this.remove()"><b>${i + 1}</b></a>`).join('')}</div>
      </div>` : ''}
    <div class="s-block">
      <div class="s-head"><h3>${t('search.genres')}</h3><a class="acc-link" href="catalog.html">${t('search.catalog')}</a></div>
      <div class="s-genres">${GENRES.map(genreTileHTML).join('')}</div>
    </div>`;

  document.querySelectorAll('#searchIdle [data-q]').forEach(b => b.addEventListener('click', () => {
    input.value = b.dataset.q;
    run(true);
  }));
  document.getElementById('fdRandom')?.addEventListener('click', pickRandom);
  document.getElementById('clearRecent')?.addEventListener('click', () => {
    localStorage.removeItem(RECENT_KEY);
    renderIdle();
  });
}

/* ---------- Xato yozilgan so'zni tuzatish ----------
   Nomlardagi so'zlardan eng yaqini: 1 ta harf farqi (uzun so'zda 2 ta) */
let VOCAB = null, VOCAB_N = -1;
function vocab() {
  if (VOCAB_N === MOVIES.length) return VOCAB;
  VOCAB_N = MOVIES.length; VOCAB = new Map();
  for (const m of MOVIES) for (const t of [m.title.uz, m.title.ru, ...(m.tags || [])]) {
    for (const raw of String(t || '').toLowerCase().split(/[^\p{L}\p{N}‘’'ʻ]+/u)) {
      const k = norm(raw);
      if (k.length < 4 || k.length > 24) continue;
      const v = VOCAB.get(k);
      if (v) v.n++; else VOCAB.set(k, { w: raw, n: 1 });
    }
  }
  return VOCAB;
}
function editDist(a, b, max) {
  let prev2 = null, prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]; let best = i;
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
      cur[j] = v; if (v < best) best = v;
    }
    if (best > max) return max + 1;
    prev2 = prev; prev = cur;
  }
  return prev[b.length];
}
function correct(query) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  let changed = false;
  const out = words.map(raw => {
    const k = norm(raw);
    if (k.length < 4 || vocab().has(k)) return raw;
    const max = k.length > 6 ? 2 : 1;
    let best = null, bd = max + 1;
    for (const [w, v] of vocab()) {
      if (Math.abs(w.length - k.length) > max) continue;
      // so'z boshi yozilayotgan bo'lsa (masalan «qasosk») — tuzatish shart emas
      if (w.startsWith(k)) return raw;
      const d = editDist(k, w, max);
      if (d < bd || (d === bd && best && v.n > best.n)) { bd = d; best = v; }
    }
    if (!best) return raw;
    changed = true;
    return best.w;
  });
  return changed ? out.join(' ') : '';
}

/* ---------- Natijalar: har film bir marta, tillari yonida ---------- */
const langsOf = m => [audioLang(m), ...Object.keys(m.langs || {}).map(k => k.replace(/\d+$/, ''))].filter(l => /^(uz|ru|en|tr|hi)$/.test(l));
function groupResults(list) {
  const groups = new Map();
  for (const m of list) {
    const key = m.type === 'film' && !DUP_PART_RX.test(title(m))
      ? (m.tmdb && m.tmdb.id ? 't' + m.tmdb.id : 'n' + norm(m.title.ru || m.title.uz).replace(/[^a-z0-9]+/g, '') + (m.year || 'x' + m.id))
      : 'i' + m.id;
    const g = groups.get(key);
    if (!g) groups.set(key, { best: m, langs: new Set(langsOf(m)) });
    else { langsOf(m).forEach(l => g.langs.add(l)); if (dupScore(m) > dupScore(g.best)) g.best = m; }
  }
  return [...groups.values()];
}
function rowHTML({ best: m, langs }) {
  const meta = [m.year, genreName(m.genres[0]) || typeName(m.type), durShort(m)].filter(Boolean).map(esc).join(' · ');
  const img = thumbOf(m);
  // yotiq rasmli kino (video kadri) — yotiq katakda; tik katakka yotiq rasm solinmaydi
  const wide = !m.vposter && !/image\.tmdb\.org/.test(m.poster || '') && landPoster(m);
  return `<a class="fd-row${wide ? ' is-wide' : ''}" href="${movieHref(m)}">
    <span class="fd-th">${img ? `<img src="${esc(img)}" alt="" loading="lazy" decoding="async" onload="this.classList.toggle('is-odd', ${wide} !== this.naturalWidth > this.naturalHeight * 1.05)" onerror="this.remove()">` : ''}</span>
    <span class="fd-tx"><b>${esc(title(m))}</b><small>${meta}</small>
      <span class="fd-tags">${['uz', 'ru', 'en', 'tr', 'hi'].filter(l => langs.has(l)).map(l => `<i class="dz-lg">${l.toUpperCase()}</i>`).join('')}${m.rating ? `<em>★ ${(+m.rating).toFixed(1)}</em>` : ''}</span></span></a>`;
}
function actorsFor(q, list) {
  const k = norm(q), n = new Map();
  if (k.length < 3) return [];
  for (const m of list) for (const a of m.cast || []) if (norm(a).includes(k)) n.set(a, (n.get(a) || 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).slice(0, 3);
}

const FD_TABS = () => [['all', SL('Hammasi', 'Все')], ['film', SL('Filmlar', 'Фильмы')], ['serial', SL('Seriallar', 'Сериалы')], ['multfilm', SL('Multfilm', 'Мультфильмы')]];
let tab = 'all', shownN = 30, lastQ = '';

function run(remember = false, keep = 0) {
  const q = input.value.trim();
  clearBtn.hidden = !q;
  document.getElementById('searchIdle').hidden = !!q;
  const box = document.getElementById('searchResults');
  box.hidden = !q;
  history.replaceState(null, '', q ? '?q=' + encodeURIComponent(q) : location.pathname);
  if (!q) { lastQ = ''; renderIdle(); return; }
  if (q !== lastQ) { lastQ = q; tab = 'all'; shownN = 30; }

  const complete = !(window.dzxData && !dzxData.done);
  let list = searchMovies(q), used = q;
  // natija yo'q yoki juda kam — xato yozilgan bo'lishi mumkin (faqat to'liq ro'yxatda)
  if (complete && list.length < 3) {
    const fix = correct(q);
    if (fix) { const alt = searchMovies(fix); if (alt.length > list.length) { list = alt; used = fix; } }
  }
  if (remember && list.length) addRecent(used);

  const all = groupResults(list);
  const rows = tab === 'all' ? all : all.filter(g => g.best.type === tab);
  const actors = tab === 'all' ? actorsFor(used, list) : [];
  document.getElementById('searchCount').innerHTML = [
    used !== q ? `<span class="fd-fix">${SL(`«${esc(used)}» bo‘yicha natijalar`, `Результаты по «${esc(used)}»`)}</span>` : '',
    all.length ? `${t('search.found')}: ${resultsText(all.length)}` : ''
  ].join('');
  const grid = document.getElementById('grid');
  grid.className = 'fd-results';
  const tabs = all.length ? `<div class="fd-quick">${FD_TABS().map(([k, l]) => `<button type="button" class="fd-chip${tab === k ? ' is-on' : ''}" data-tab="${k}">${esc(l)}</button>`).join('')}</div>` : '';
  const foot = complete ? `<a class="fd-miss" href="fikr.html"><b>${SL('Topilmadimi?', 'Не нашли?')}</b><small>${SL('Film nomini yozib qoldiring — qo‘shib beramiz →', 'Напишите название фильма — добавим →')}</small></a>` : '';
  grid.innerHTML = tabs
    + (rows.length ? `<div class="fd-list">${rows.slice(0, shownN).map(rowHTML).join('')}</div>`
      : complete ? emptyHTML('search.empty', 'search.emptyHint') : '')
    + (rows.length > shownN ? `<button type="button" class="fd-more" data-more>${SL('Yana ko‘rsatish', 'Показать ещё')}</button>` : '')
    + (actors.length ? `<div class="s-head"><h3>${SL('Aktyorlar', 'Актёры')}</h3></div><div class="fd-actors">${actors.map(([a, n]) => `<button type="button" data-actor="${esc(a)}"><i>${esc(a.split(/\s+/).map(x => x[0]).slice(0, 2).join(''))}</i><span><b>${esc(a)}</b><small>${resultsText(n)} →</small></span></button>`).join('')}</div>` : '')
    + foot;
}

document.getElementById('grid').addEventListener('click', e => {
  const tb = e.target.closest('[data-tab]');
  if (tb) { tab = tb.dataset.tab; shownN = 30; run(); return; }
  if (e.target.closest('[data-more]')) { shownN += 30; run(); return; }
  const a = e.target.closest('[data-actor]');
  if (a) { input.value = a.dataset.actor; run(true); scrollTo(0, 0); return; }
  if (e.target.closest('.fd-row') && input.value.trim()) addRecent(input.value.trim());
});

initLayout();
document.querySelector('.s-field-icon').innerHTML = ICONS.search;
clearBtn.innerHTML = ICONS.close;
document.getElementById('year').textContent = new Date().getFullYear();

input.value = new URLSearchParams(location.search).get('q') || '';
let timer;
input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => run(), 180); });
input.addEventListener('keydown', e => { if (e.key === 'Enter') { input.blur(); run(true); } });
clearBtn.addEventListener('click', () => { input.value = ''; run(); input.focus(); });

renderIdle();
run();
// klaviatura o'zi ochilmaydi — foydalanuvchi qidiruv maydoniga bosgandagina chiqadi

document.addEventListener('langchange', () => { applyI18n(); renderIdle(); run(); });
// kinolarning qolgan bo'laklari yuklandi (js/data-site.js) — natijalar va janr sonlari to'liq
// qidiruv matni 4000 tadan bo'lib tayyorlanadi (birdaniga 50 000+ kino — telefonda yarim soniya qotish)
document.addEventListener('dzx:full', () => {
  let i = 0;
  const step = () => {
    const end = Math.min(i + 4000, MOVIES.length);
    for (; i < end; i++) searchTextOf(MOVIES[i]);
    if (i < MOVIES.length) return setTimeout(step, 0);
    if (input.value.trim()) run(); else renderIdle();
  };
  step();
});
