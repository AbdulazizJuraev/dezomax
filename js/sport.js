/* ============================================================
   DezoMax — Sport / Спорт
   ------------------------------------------------------------
   Ma'lumot ESPN ning ochiq API sidan (kalit kerak emas, CORS ruxsat).
   Har bir sport turi o'z bo'limida: avval jonli o'yinlar, keyin bugungi,
   keyin yaqin kunlardagi. Yangi sport qo'shish — SPORTS ro'yxatiga yozing.
   ============================================================ */

const API = 'https://site.api.espn.com/apis';

const SPORT_ICONS = {
  soccer: ICONS.ball,
  basketball: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="9.2"/><path d="M2.8 12h18.4M12 2.8v18.4M5.6 5.4c2.8 2.3 2.8 10.9 0 13.2M18.4 5.4c-2.8 2.3-2.8 10.9 0 13.2"/></svg>',
  tennis: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="12" cy="12" r="9.2"/><path d="M5.2 5.6c3.4 3.2 3.4 9.6 0 12.8M18.8 5.6c-3.4 3.2-3.4 9.6 0 12.8"/></svg>',
  hockey: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3l6.5 13.5H19a1.5 1.5 0 0 1 0 3h-7.5L3.5 3"/><ellipse cx="7" cy="19.3" rx="3" ry="1.4"/></svg>',
  mma: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10V6.5A2.5 2.5 0 0 1 9.5 4h5A2.5 2.5 0 0 1 17 6.5V13a5 5 0 0 1-5 5 5 5 0 0 1-5-5v-1"/><path d="M7 10H5.5a1.5 1.5 0 0 0 0 3H7M10 18v2.5h4V18M11 8h3"/></svg>',
  f1: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21V4M5 4h13l-2.5 4L18 12H5"/><path d="M9 4v8M13 4v8M5 8h13"/></svg>'
};

/* kind: 'header'  — bitta so'rovda barcha ligalar
         'league'  — aniq liga scoreboard'i
         'f1'      — Formula 1 (poyga bosqichi, jamoalar yo'q) */
const SPORTS = [
  { id: 'soccer',     limit: 12, sources: [{ kind: 'header', sport: 'soccer', days: [0, 1] }] },
  { id: 'basketball', limit: 6,  sources: [{ kind: 'league', path: 'basketball/fiba' },
                                           { kind: 'league', path: 'basketball/nba' },
                                           { kind: 'league', path: 'basketball/wnba' }] },
  { id: 'tennis',     limit: 8,  sources: [{ kind: 'header', sport: 'tennis', days: [0, 1] }] },
  { id: 'hockey',     limit: 6,  sources: [{ kind: 'header', sport: 'hockey', days: [0, 1, null] }] },
  { id: 'mma',        limit: 6,  sources: [{ kind: 'header', sport: 'mma' }, { kind: 'league', path: 'mma/ufc' }] },
  { id: 'f1',         limit: 1,  sources: [{ kind: 'f1' }] }
];

let F1_CAL = [];               // Formula 1 kalendari (keyingi Gran-pri)
const state = {};              // sport id -> { status: 'loading'|'ok'|'error', events: [] }

/* ---------- Vaqt yordamchilari ---------- */

const timeFmt = d => { const x = new Date(d); return String(x.getHours()).padStart(2, '0') + ':' + String(x.getMinutes()).padStart(2, '0'); };

function dayDiff(d) {
  const a = new Date(d); a.setHours(0, 0, 0, 0);
  const b = new Date(); b.setHours(0, 0, 0, 0);
  return Math.round((a - b) / 86400000);
}

const MONTHS = {
  uz: ['yan', 'fev', 'mar', 'apr', 'may', 'iyn', 'iyl', 'avg', 'sen', 'okt', 'noy', 'dek'],
  ru: ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек']
};

const shortDate = d => { const x = new Date(d); return x.getDate() + ' ' + (MONTHS[LANG] || MONTHS.uz)[x.getMonth()]; };

const ymd = offset => {
  const x = new Date(); x.setDate(x.getDate() + offset);
  return x.getFullYear() + String(x.getMonth() + 1).padStart(2, '0') + String(x.getDate()).padStart(2, '0');
};

function dayLabel(d) {
  const n = dayDiff(d);
  if (n === 0) return t('sport.today');
  if (n === 1) return t('sport.tomorrow');
  if (n === -1) return t('sport.yesterday');
  return shortDate(d);
}

/* ---------- Ma'lumotni bir xil ko'rinishga keltirish ---------- */

/* ESPN logolari 500×500 PNG (~45 KB) — ekranda kichik belgi. ESPN o'zi kichraytirib beradi (combiner): ~13 KB, tezroq */
const espnSmall = (u, w = 128) => {
  const m = /^https?:\/\/a\.espncdn\.com(\/i\/[^?#]+\.(?:png|jpe?g))$/i.exec(String(u || ''));
  return m ? `https://a.espncdn.com/combiner/i?img=${m[1]}&w=${w}&h=${w}` : u;
};

function side(c) {
  if (!c) return { name: '?', logo: null, score: '', winner: false };
  const team = c.team || {};
  return {
    id: c.id || team.id || null,
    name: c.shortDisplayName || c.displayName || c.name || team.shortDisplayName || team.displayName || c.athlete?.displayName || '?',
    full: c.displayName || team.displayName || c.name || '',
    logo: espnSmall(c.logo || team.logo || c.athlete?.flag?.href || null),
    score: c.score ?? '',
    winner: !!c.winner,
    form: c.form || '',
    abbr: c.abbreviation || team.abbreviation || '',
    lines: (c.linescores || []).map(l => l.displayValue ?? l.value),   // davrlar bo'yicha hisob
    record: typeof c.record === 'string' ? c.record : (c.records?.[0]?.summary || ''),
    color: c.color || team.color || '',
    alt: c.alternateColor || team.alternateColor || ''
  };
}

function orderPair(list) {
  const home = list.find(x => x.homeAway === 'home');
  const away = list.find(x => x.homeAway === 'away');
  return home && away ? [home, away] : [list[0], list[1]];
}

/* header endpointidagi tadbir */
function fromHeader(ev, lg, sport) {
  const [a, b] = orderPair(ev.competitors || []);
  if (!a || !b) return null;
  const st = ev.fullStatus?.type || {};
  return {
    id: ev.id, date: ev.date,
    path: sport && lg.slug ? `${sport}/${lg.slug}` : null,
    league: lg.shortName || lg.abbreviation || lg.name,
    a: side(a), b: side(b),
    state: st.state || ev.status || 'pre',
    clock: ev.fullStatus?.displayClock || '',
    detail: st.shortDetail || ''
  };
}

/* liga scoreboard'idagi tadbir */
function fromLeague(ev, lgName, path) {
  const c = ev.competitions?.[0];
  if (!c) return null;
  const [a, b] = orderPair(c.competitors || []);
  if (!a || !b) return null;
  const st = ev.status?.type || {};
  return {
    id: ev.id, date: ev.date, league: lgName, path,
    a: side(a), b: side(b),
    state: st.state || 'pre',
    clock: ev.status?.displayClock || '',
    detail: st.shortDetail || ''
  };
}

/* ESPN so'rovlari — avval dezomax.uz/_e/ orqali (Cloudflare'ning yaqin serverida keshlangan — tez), ishlamasa — to'g'ridan ESPN */
const ESPN_EDGE = 'https://dezomax.uz/_e/';
let edgeOk = !/^(localhost|127\.)/.test(location.hostname);
async function getJSON(url) {
  if (edgeOk && url.startsWith(API + '/')) {
    try {
      const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 5000);
      const r = await fetch(ESPN_EDGE + url.slice(API.length + 1), { signal: ctl.signal });
      clearTimeout(tm);
      if (r.ok) return r.json();
      if (r.status >= 500) edgeOk = false;
    } catch { edgeOk = false; }
  }
  const r = await fetch(url);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
/* Sportchi surati (ESPN headshot, ~260 KB PNG) — ESPN'ning o'zida kichraytirilgan nusxa (~90 KB) */
const espnPhoto = u => {
  const m = String(u || '').match(/^https:\/\/a\.espncdn\.com(\/i\/headshots\/[^?]+\.png)$/);
  return m ? `https://a.espncdn.com/combiner/i?img=${m[1]}&w=300&h=218` : u;
};

async function loadSource(src) {
  if (src.kind === 'header') {
    // days: [0, 1] — bugun va ertaga (sanasiz so'rov ko'pincha kechagi o'yinlarni qaytaradi)
    const urls = (src.days || [null]).map(d =>
      `${API}/v2/scoreboard/header?sport=${src.sport}${d === null ? '' : '&dates=' + ymd(d)}`);
    const res = await Promise.allSettled(urls.map(getJSON));
    if (!res.some(r => r.status === 'fulfilled')) throw new Error('header failed');
    const out = [];
    for (const r of res) {
      if (r.status !== 'fulfilled') continue;
      for (const lg of (r.value.sports?.[0]?.leagues || [])) {
        for (const ev of (lg.events || [])) {
          const e = fromHeader(ev, lg, src.sport);
          if (e) out.push(e);
        }
      }
    }
    return out;
  }

  if (src.kind === 'league') {
    const j = await getJSON(`${API}/site/v2/sports/${src.path}/scoreboard`);
    const lgName = j.leagues?.[0]?.abbreviation || j.leagues?.[0]?.name || '';
    return (j.events || []).map(ev => fromLeague(ev, lgName, src.path)).filter(Boolean);
  }

  if (src.kind === 'f1') {
    const j = await getJSON(`${API}/site/v2/sports/racing/f1/scoreboard`);
    F1_CAL = j.leagues?.[0]?.calendar || [];   // keyingi Gran-pri (slayder uchun)
    return (j.events || []).map(ev => ({
      id: ev.id, date: ev.date, f1: true,
      name: ev.name,
      state: ev.status?.type?.state || 'pre',
      sessions: (ev.competitions || []).map(c => ({
        type: c.type?.abbreviation || '',
        date: c.date,
        state: c.status?.type?.state || 'pre',
        top: (c.competitors || [])
          .filter(x => x.order)
          .sort((x, y) => x.order - y.order)
          .slice(0, 3)
          .map(x => ({ name: x.athlete?.displayName || '?', flag: espnSmall(x.athlete?.flag?.href || null, 64) }))
      }))
    }));
  }
  return [];
}

/* Tartib: jonli → bugun boshlanadigan → yaqinda tugagan → keyingi kunlar */
function arrange(events) {
  const now = Date.now();
  const keep = events.filter(e => {
    const t0 = new Date(e.date).getTime();
    return e.state === 'in' || (t0 > now - 30 * 3600e3 && t0 < now + 14 * 86400e3);
  });
  if (!keep.length) {
    keep.push(...events.filter(e => new Date(e.date).getTime() > now)
      .sort((x, y) => new Date(x.date) - new Date(y.date)).slice(0, 3));
  }

  const rank = e => {
    if (e.state === 'in') return 0;
    if (e.state === 'pre' && dayDiff(e.date) <= 0) return 1;
    if (e.state === 'post') return 2;
    return 3;
  };

  // bir xil tadbir ikki manbadan kelsa — bittasini qoldiramiz
  const seen = new Set();
  return keep
    .filter(e => (seen.has(e.id) ? false : seen.add(e.id)))
    .sort((x, y) => {
      const r = rank(x) - rank(y);
      if (r) return r;
      const dx = new Date(x.date), dy = new Date(y.date);
      return rank(x) === 2 ? dy - dx : dx - dy;   // tugaganlar — eng yangisi birinchi
    });
}

/* Oxirgi natijalar telefonda saqlanadi (6 soat): keyingi ochilishda sahifa DARROV chiqadi, yangilari fonda keladi */
const SP_CACHE = 'dzxSpState';
function spCache(id, events) {
  try {
    const all = JSON.parse(localStorage.getItem(SP_CACHE) || '{}');
    if (events) { all[id] = { at: Date.now(), events }; localStorage.setItem(SP_CACHE, JSON.stringify(all)); }
    return all[id] || null;
  } catch { return null; }
}

async function loadSport(sp) {
  const c = spCache(sp.id);
  const cached = c && Date.now() - c.at < 6 * 3600e3 && Array.isArray(c.events) ? c.events : null;
  state[sp.id] = cached ? { status: 'ok', events: cached } : { status: 'loading', events: [] };
  renderSport(sp);
  try {
    const parts = await Promise.allSettled(sp.sources.map(loadSource));
    const ok = parts.filter(p => p.status === 'fulfilled');
    if (!ok.length) throw new Error('all failed');
    const all = ok.flatMap(p => p.value);
    const events = sp.id === 'f1' ? all : arrange(all);
    state[sp.id] = { status: 'ok', events };
    spCache(sp.id, events);
  } catch {
    if (!cached) state[sp.id] = { status: 'error', events: [] };
  }
  renderSport(sp);
}

/* ================= Chizish — Sport 2.0 (2026-12-11, Figma «V2» dizayni) =================
   1) Katta ekranli slayder: surat, jamoa logolari, yirik hisob, davrlar bo'yicha natija; ostida boshqa o'yinlar lentasi
   2) Sport turi va holat filtri
   3) «Kunning asosiy o'yinlari» — suratli afishalar
   4) O'yinlar markazi (ro'yxat) + turnir jadvali
   5) Formula 1 banneri, 6) yangiliklar
   Uslublar — css/sport.css */

const SP_TXT = {
  uz: { upcoming: 'Kutilmoqda', liveSt: 'Jonli', allSt: 'Barchasi', top: 'Kunning asosiy o‘yinlari', topEye: 'YAQIN SOATLARDA', centre: 'Natijalar va jadval', centreEye: 'O‘YINLAR MARKAZI',
        table: 'Turnir jadvali', tableEye: 'REYTING', more: 'Yana {n} ta o‘yin', less: 'Yig‘ish', air: 'Efir', team: 'JAMOA', g: 'O', gd: 'TF', pts: 'OCH', w: 'G‘', l: 'M', pct: '%',
        newsEye: 'YANGILIKLAR', days: 'KUN', hours: 'SOAT', mins: 'DAQIQA', total: 'JAMI', none: 'Bu filtr bo‘yicha o‘yin yo‘q', nextF1: 'FORMULA 1 · KEYINGI BOSQICH', nowF1: 'FORMULA 1' },
  ru: { upcoming: 'Скоро', liveSt: 'Live', allSt: 'Все', top: 'Главные матчи дня', topEye: 'В БЛИЖАЙШИЕ ЧАСЫ', centre: 'Результаты и расписание', centreEye: 'МАТЧ-ЦЕНТР',
        table: 'Турнирная таблица', tableEye: 'РЕЙТИНГ', more: 'Ещё матчей: {n}', less: 'Свернуть', air: 'Эфир', team: 'КОМАНДА', g: 'И', gd: 'РМ', pts: 'О', w: 'В', l: 'П', pct: '%',
        newsEye: 'НОВОСТИ', days: 'ДНЕЙ', hours: 'ЧАСОВ', mins: 'МИНУТ', total: 'ИТОГ', none: 'По этому фильтру матчей нет', nextF1: 'ФОРМУЛА 1 · СЛЕДУЮЩИЙ ЭТАП', nowF1: 'ФОРМУЛА 1' }
};
const T = k => (SP_TXT[LANG] || SP_TXT.uz)[k];

const PHOTOS = { soccer: 1, basketball: 1, hockey: 1, mma: 1, f1: 1 };
const photo = (id, small) => (PHOTOS[id] ? `images/sport/photo/${id}${small ? '-s' : ''}.webp` : '');
// slayderga birinchi chiqadigan ligalar (ESPN slug yoki nom bo'lagi)
const TOP_LEAGUES = /uefa\.champions|uefa\.europa|eng\.1|esp\.1|ita\.1|ger\.1|fra\.1|fifa\.world|uefa\.nations|uzb|nba|ufc|euroleague|nhl|atp|wta/i;
const SPORT_TILE = { soccer: '#1fb94a', mma: '#e3202d', basketball: '#f2661c', tennis: '#a9bd12', hockey: '#1f6fe0', f1: '#a3101f' };
const hexOk = h => /^[0-9a-f]{6}$/i.test(h || '') && !/^(ffffff|000000)$/i.test(h);
const teamColor = (s, fb) => '#' + (hexOk(s.color) ? s.color : hexOk(s.alt) ? s.alt : fb);

let spFilter = 'all';   // sport turi
let spStatus = 'all';   // all | in | pre | post
const spOpen = new Set();   // «Yana …» ochilgan bo'limlar

const logoHTML = s => s.logo
  ? `<img class="m-logo" src="${esc(s.logo)}" alt="" loading="lazy" onerror="this.remove()">`
  : `<span class="m-logo m-logo-empty">${esc((s.name || '?').slice(0, 1))}</span>`;

const SESSION_LABEL = type => {
  if (/^FP/.test(type)) return `${t('sport.practice')} ${type.slice(2)}`;
  if (/^Qual/i.test(type)) return t('sport.qual');
  if (/^Race/i.test(type)) return t('sport.race');
  if (/^(Sprint|SS|SR)/i.test(type)) return t('sport.sprint');
  return type;
};

const hasScore = e => e.state !== 'pre' && (String(e.a.score) !== '' || String(e.b.score) !== '');
const evName = x => (x.e.path || '') + ' ' + (x.e.league || '');
const lowTier = x => /ncaa|college|usl|friendly.w|liga de expansi/i.test(evName(x));
const rankEv = x => (x.e.state === 'in' ? 0 : 10) + (TOP_LEAGUES.test(evName(x)) ? 0 : 5) + (x.sportId === 'soccer' ? 0 : 2) + (x.e.a.logo && x.e.b.logo ? 0 : 1) + (lowTier(x) ? 8 : 0);

function allEvents() {
  return SPORTS.flatMap(sp => (state[sp.id]?.status === 'ok' && sp.id !== 'f1' ? state[sp.id].events : [])
    .map(e => ({ e, sportId: sp.id })))
    .filter(x => spFilter === 'all' || x.sportId === spFilter);
}

const keyOf = ({ e, sportId }) => { const key = `${sportId}:${e.id}`; EVENT_INDEX.set(key, { e, sportId }); return esc(key); };

function whenText(e) {
  if (e.state === 'in') return t('sport.live');
  if (e.state === 'post') return t('sport.finished');
  return `${dayLabel(e.date)}, ${timeFmt(e.date)}`;
}

/* o'zgarmagan bo'lsa qayta chizilmaydi (rasmlar miltillamasin; har 60 s yangilanish) */
function setHTML(el, html) {
  if (!el || el._html === html) return false;
  el._html = html;
  el.innerHTML = html;
  return true;
}

/* ---------- 1. Slayder ---------- */
function periodsHTML(e) {
  const a = e.a.lines || [], b = e.b.lines || [];
  if (!a.length || a.length !== b.length || a.length > 5) return '';
  const row = (n, l, s, head) => `<tr${head ? ' class="is-head"' : ''}><th>${esc(n)}</th>${l.map(v => `<td>${esc(v)}</td>`).join('')}<td class="sum">${esc(s)}</td></tr>`;
  const ab = s => String(s.abbr || s.name || '').slice(0, 4).toUpperCase();
  return `<table class="s2-periods">${row('', a.map((_, i) => i + 1), T('total'), true)}${row(ab(e.a), a, e.a.score)}${row(ab(e.b), b, e.b.score)}</table>`;
}

function slideHTML(x) {
  const { e, sportId } = x;
  const live = e.state === 'in';
  const pic = photo(sportId), small = photo(sportId, true);
  const team = (s, cls) => `<div class="s2-team ${cls}">${logoHTML(s)}<b>${esc(s.name)}</b></div>`;
  const score = hasScore(e)
    ? `<div class="s2-score${String(e.a.score).length + String(e.b.score).length > 6 ? ' is-long' : ''}"><span>${esc(e.a.score)}</span><i></i><span>${esc(e.b.score)}</span></div>`
    : `<div class="s2-score is-time"><span>${timeFmt(e.date)}</span></div>`;
  return `
  <article class="s2-slide" style="--ca:${teamColor(e.a, SPORT_TILE[sportId].slice(1))};--cb:${teamColor(e.b, '0b2a6b')}">
    ${pic ? `<picture class="s2-bg"><source media="(max-width: 700px)" srcset="${small}"><img src="${pic}" alt="" decoding="async"></picture>` : ''}
    <div class="s2-in">
      <div class="s2-tag">${live ? `<span class="s2-live"><i></i>${t('sport.live')}</span>` : ''}<span>${esc(t('sport.' + sportId))}${e.league ? ' · ' + esc(e.league) : ''}</span></div>
      <div class="s2-board">${team(e.a, 'is-a')}<div class="s2-mid">${score}<small>${esc(live ? (e.detail || e.clock || '') : whenText(e))}</small></div>${team(e.b, 'is-b')}</div>
      ${periodsHTML(e)}
      <button class="s2-btn${live ? ' is-main' : ''}" type="button" data-ev="${keyOf(x)}">${live ? ICONS.play + t('sport.watchLive') : t('sport.details')}</button>
    </div>
  </article>`;
}

function tickHTML(x) {
  const { e } = x;
  const row = (s, o) => `<span class="s2-tr${hasScore(e) && +s.score < +o.score ? ' is-low' : ''}"><b>${esc(s.name)}</b>${hasScore(e) ? `<em>${esc(s.score)}</em>` : ''}</span>`;
  return `
  <button type="button" class="s2-tick${e.state === 'in' ? ' is-live' : ''}" data-ev="${keyOf(x)}">
    <span class="s2-th"><small>${esc(e.league || '')}</small><small class="w">${esc(e.state === 'in' ? (e.detail || t('sport.live')) : whenText(e))}</small></span>
    ${row(e.a, e.b)}${row(e.b, e.a)}
  </button>`;
}

let heroKeys = '';
function renderHero(evs) {
  const box = document.getElementById('spHero');
  const now = Date.now();
  const soon = evs.filter(x => x.e.a.logo && x.e.b.logo)
    .filter(x => x.e.state === 'in' || (x.e.state === 'pre' && new Date(x.e.date) - now < 3 * 86400e3))
    .sort((x, y) => rankEv(x) - rankEv(y) || new Date(x.e.date) - new Date(y.e.date));
  const hero = soon.slice(0, 5);
  box.hidden = !hero.length;
  document.body.classList.toggle('s2-nohero', !hero.length);
  setHTML(document.getElementById('spTicker'), soon.slice(1, 5).map(tickHTML).join(''));

  const track = box.querySelector('.s2-track');
  if (!hero.length) { heroKeys = ''; setHTML(track, ''); return; }
  if ((track._busy || 0) > Date.now()) { scheduleTop(900); return; }   // surilayotganda tegmaymiz
  const keys = hero.map(x => x.sportId + x.e.id).join('|');
  const keep = keys === heroKeys ? track.scrollLeft : 0;
  heroKeys = keys;
  if (setHTML(track, hero.map(slideHTML).join(''))) track.scrollLeft = keep;
  setHTML(box.querySelector('.s2-dots'), hero.length > 1 ? hero.map((_, i) => `<button type="button" data-dot="${i}" aria-label="${i + 1}"></button>`).join('') : '');
  markDot();
}

function slideNo() { const tr = document.querySelector('.s2-track'); return tr && tr.clientWidth ? Math.round(tr.scrollLeft / tr.clientWidth) : 0; }
function goSlide(i) { const tr = document.querySelector('.s2-track'); if (tr) tr.scrollTo({ left: i * tr.clientWidth, behavior: 'smooth' }); }
function markDot() { const n = slideNo(); document.querySelectorAll('.s2-dots [data-dot]').forEach((d, i) => d.classList.toggle('is-on', i === n)); }

/* ---------- 2. Filtr ---------- */
function renderBar() {
  const ids = ['all', ...SPORTS.map(x => x.id)];
  const n = id => (state[id]?.events || []).filter(e => e.state === 'in').length;
  setHTML(document.getElementById('spBar'), `
    <div class="s2-sports">${ids.map(id => `<button type="button" class="${spFilter === id ? 'is-on' : ''}" data-f="${id}">${SPORT_ICONS[id] || ''}<span>${id === 'all' ? t('sport.all') : esc(t('sport.' + id))}</span>${id !== 'all' && id !== 'f1' && n(id) ? `<em>${n(id)}</em>` : ''}</button>`).join('')}</div>
    <div class="s2-status">${[['all', T('allSt')], ['in', T('liveSt')], ['pre', T('upcoming')], ['post', t('sport.finished')]].map(([k, l]) => `<button type="button" class="${spStatus === k ? 'is-on' : ''}" data-st="${k}">${esc(l)}</button>`).join('')}</div>`);
}

const headHTML = (eye, title) => `<div class="s2-h"><small>${esc(eye)}</small><h2>${esc(title)}</h2></div>`;

/* ---------- 3. Afishalar ---------- */
function renderPosters(evs) {
  const now = Date.now();
  const pool = evs.filter(x => x.e.state === 'pre' && new Date(x.e.date) > now && new Date(x.e.date) - now < 48 * 3600e3)
    .sort((x, y) => (!photo(x.sportId) - !photo(y.sportId)) || (rankEv(x) - rankEv(y)) || new Date(x.e.date) - new Date(y.e.date));
  // avval har xil sport turidan bittadan
  const pick = [], seen = new Set();
  for (const x of pool) if (pick.length < 3 && !seen.has(x.sportId)) { pick.push(x); seen.add(x.sportId); }
  for (const x of pool) if (pick.length < 3 && !pick.includes(x)) pick.push(x);
  const show = pick.length === 3 && spStatus !== 'post' && spStatus !== 'in';
  setHTML(document.getElementById('spPosters'), !show ? '' : `
    ${headHTML(T('topEye'), T('top'))}
    <div class="s2-posters">${pick.map(x => {
      const { e, sportId } = x, pic = photo(sportId, true);
      return `<button type="button" class="s2-poster" data-ev="${keyOf(x)}" style="--tc:${SPORT_TILE[sportId]}">
        ${pic ? `<img class="bg" src="${pic}" alt="" loading="lazy">` : ''}
        <span class="top"><small>${esc(t('sport.' + sportId))}${e.league ? ' · ' + esc(e.league) : ''}</small><b>${timeFmt(e.date)}</b></span>
        <span class="bot">
          <span class="tm">${logoHTML(e.a)}<b>${esc(e.a.name)}</b></span>
          <span class="tm">${logoHTML(e.b)}<b>${esc(e.b.name)}</b></span>
          <span class="go"><span>${esc(dayLabel(e.date))} · ${t('sport.details')}</span><span>→</span></span>
        </span>
      </button>`;
    }).join('')}</div>`);
}

/* ---------- 4. O'yinlar markazi ---------- */
function rowHTML(e, sportId) {
  const live = e.state === 'in';
  const sc = hasScore(e);
  const team = (s, o) => `<span class="s2-rt${sc && !live && o.winner && !s.winner ? ' is-low' : ''}">${logoHTML(s)}<b>${esc(s.name)}</b><em>${sc ? esc(s.score) : '–'}</em></span>`;
  const when = live ? (e.clock && e.clock !== '0:00' ? e.clock : '●')
    : e.state === 'post' ? shortDate(e.date) : timeFmt(e.date);
  const sub = live ? t('sport.live') : e.state === 'post' ? t('sport.finished') : dayLabel(e.date);
  return `
  <button type="button" class="s2-row${live ? ' is-live' : ''}" data-ev="${keyOf({ e, sportId })}">
    <span class="s2-when"><b>${esc(when)}</b><small>${esc(sub)}</small></span>
    <span class="s2-teams"><small>${esc(e.league || '')}</small>${team(e.a, e.b)}${team(e.b, e.a)}</span>
    <span class="s2-act">${live ? ICONS.play + `<span>${T('air')}</span>` : `<span>${t('sport.details')}</span>`}</span>
  </button>`;
}

function groupHTML(sp) {
  const st = state[sp.id] || { status: 'loading', events: [] };
  const order = { in: 0, pre: 1, post: 2 };
  const imp = e => rankEv({ e: { ...e, state: 'pre' }, sportId: sp.id });
  const list = st.events.filter(e => spStatus === 'all' || e.state === spStatus)
    .sort((x, y) => order[x.state] - order[y.state] || (dayDiff(x.date) > 1) - (dayDiff(y.date) > 1) || imp(x) - imp(y));   // bir xil holatda — katta ligalar tepada
  const liveN = st.events.filter(e => e.state === 'in').length;
  let body;
  if (st.status === 'loading') body = `<p class="s2-msg">${t('sport.loading')}</p>`;
  else if (st.status === 'error') body = `<p class="s2-msg">${t('sport.error')} <button type="button" data-retry="${sp.id}">${t('sport.retry')}</button></p>`;
  else if (!list.length) {
    if (spFilter === 'all') return '';
    body = `<p class="s2-msg">${spStatus === 'all' ? t('sport.noEvents') : T('none')}</p>`;
  } else {
    const max = spFilter === 'all' ? 4 : 10, open = spOpen.has(sp.id);
    body = list.slice(0, open ? 40 : max).map(e => rowHTML(e, sp.id)).join('')
      + (list.length > max ? `<button type="button" class="s2-more" data-more="${sp.id}">${open ? T('less') : T('more').replace('{n}', Math.min(list.length, 40) - max)}</button>` : '');
  }
  return `<section class="s2-group" id="sp-${sp.id}"><header>${SPORT_ICONS[sp.id]}<h3>${t('sport.' + sp.id)}</h3>${liveN ? `<span class="s2-live"><i></i>${liveN}</span>` : ''}</header>${body}</section>`;
}

function renderCentre() {
  const box = document.getElementById('spCentre');
  const sports = SPORTS.filter(sp => sp.id !== 'f1' && (spFilter === 'all' || spFilter === sp.id));
  box.hidden = !sports.length;
  setHTML(box.querySelector('.s2-list-h'), headHTML(T('centreEye'), T('centre')));
  setHTML(box.querySelector('.s2-list'), sports.map(groupHTML).join('') || `<p class="s2-msg">${T('none')}</p>`);
}

/* ---------- Turnir jadvali (ESPN) ---------- */
const TABLES = [['eng', 'APL', 'soccer/eng.1'], ['esp', 'La Liga', 'soccer/esp.1'], ['ita', 'Seriya A', 'soccer/ita.1'], ['nba', 'NBA', 'basketball/nba']];
let tableId = 'eng';
const tableData = {}, tableBusy = new Set();

async function loadTable(id) {
  const c = tableData[id];
  if (tableBusy.has(id) || (c && Date.now() - c.at < 3600e3)) return;
  tableBusy.add(id);
  const def = TABLES.find(x => x[0] === id);
  try {
    const j = await getJSON(`${API}/v2/sports/${def[2]}/standings`);
    const stat = (r, n) => (r.stats || []).find(s => s.name === n)?.displayValue ?? '';
    const rows = (j.children || []).flatMap(ch => ch.standings?.entries || []).map(r => ({
      name: r.team?.shortDisplayName || r.team?.displayName || '?',
      logo: espnSmall(r.team?.logos?.[0]?.href || null, 64),
      rank: +stat(r, 'rank') || 0,
      cols: id === 'nba' ? [stat(r, 'wins'), stat(r, 'losses'), stat(r, 'winPercent')] : [stat(r, 'gamesPlayed'), stat(r, 'pointDifferential'), stat(r, 'points')]
    }));
    rows.sort(id === 'nba' ? (x, y) => parseFloat(y.cols[2]) - parseFloat(x.cols[2]) : (x, y) => x.rank - y.rank);
    tableData[id] = { at: Date.now(), rows };
  } catch { tableData[id] = { at: Date.now() - 3540e3, rows: [] }; }   // 1 daqiqadan keyin qayta urinadi
  tableBusy.delete(id);
  renderTable();
}

function renderTable() {
  const box = document.getElementById('spTable');
  if (spFilter === 'basketball') tableId = 'nba';
  else if (spFilter === 'soccer' && tableId === 'nba') tableId = 'eng';
  box.hidden = !['all', 'soccer', 'basketball'].includes(spFilter);
  if (box.hidden) return;
  loadTable(tableId);
  const d = tableData[tableId];
  const cols = tableId === 'nba' ? [T('w'), T('l'), T('pct')] : [T('g'), T('gd'), T('pts')];
  setHTML(box, `
    ${headHTML(T('tableEye'), T('table'))}
    <div class="s2-table">
      <div class="s2-tabs">${TABLES.map(x => `<button type="button" class="${x[0] === tableId ? 'is-on' : ''}" data-tb="${x[0]}">${x[1]}</button>`).join('')}</div>
      ${!d ? `<p class="s2-msg">${t('sport.loading')}</p>` : !d.rows.length ? `<p class="s2-msg">${t('sport.error')}</p>` : `
      <table><thead><tr><th>#</th><th>${T('team')}</th>${cols.map(c => `<th>${c}</th>`).join('')}</tr></thead>
      <tbody>${d.rows.slice(0, 10).map((r, i) => `<tr><td>${i + 1}</td><td><span>${logoHTML(r)}<b>${esc(r.name)}</b></span></td>${r.cols.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`}
    </div>`);
}

/* ---------- 5. Formula 1 ---------- */
let f1Leaders = null;
async function loadF1Leaders() {
  if (f1Leaders) return;
  f1Leaders = [];
  try {
    const j = await getJSON(`${API}/v2/sports/racing/f1/standings`);
    f1Leaders = (j.children?.[0]?.standings?.entries || []).slice(0, 3).map(r => ({
      name: r.athlete?.displayName || '',
      pts: (r.stats || []).find(x => x.name === 'championshipPts')?.displayValue || ''
    })).filter(x => x.name);
    scheduleTop();
  } catch { /* yetakchilarsiz ham banner chiqadi */ }
}

function countdownHTML(date) {
  const left = Math.max(0, new Date(date) - Date.now());
  const parts = [[Math.floor(left / 86400e3), T('days')], [Math.floor(left / 3600e3) % 24, T('hours')], [Math.floor(left / 60e3) % 60, T('mins')]];
  return `<div class="s2-count">${parts.map(([v, l]) => `<span><b>${String(v).padStart(2, '0')}</b><small>${l}</small></span>`).join('')}</div>`;
}

function renderF1() {
  const box = document.getElementById('sp-f1');
  const ev = state.f1?.status === 'ok' ? state.f1.events[0] : null;
  box.hidden = !ev || (spFilter !== 'all' && spFilter !== 'f1');
  if (box.hidden) return;
  loadF1Leaders();
  const live = ev.sessions.find(x => x.state === 'in');
  const next = live || ev.sessions.find(x => x.state === 'pre');
  const nextGp = !next ? F1_CAL.find(c => new Date(c.startDate) > Date.now()) : null;
  const name = nextGp ? nextGp.label : ev.name;
  const target = live ? null : next ? next.date : nextGp?.startDate;
  const race = ev.sessions.find(s => /^Race/i.test(s.type));
  const podium = !next && !nextGp && race?.top?.length ? race.top : null;
  const lead = f1Leaders || [];
  setHTML(box, `
    <img class="bg" src="${photo('f1')}" alt="" loading="lazy">
    <div class="s2-f1-l">
      <small>${live ? `<span class="s2-live"><i></i>${t('sport.live')}</span> ${T('nowF1')}` : podium ? `${T('nowF1')} · ${t('sport.finished')}` : T('nextF1')}</small>
      <h2>${esc(name)}</h2>
      ${target ? countdownHTML(target) : ''}
      ${lead.length ? `<p>${t('sport.f1Leaders')}: ${lead.map(x => esc(x.name) + (x.pts ? ` (${esc(x.pts)})` : '')).join(' · ')}</p>` : ''}
    </div>
    <div class="s2-f1-r">${podium
      ? `<h3>${t('sport.podium')}</h3>${podium.map((p, i) => `<div><b>${i + 1}</b><span>${esc(p.name)}</span></div>`).join('')}`
      : nextGp ? `<div class="is-next"><b>${esc(dayLabel(nextGp.startDate))}</b><span>${timeFmt(nextGp.startDate)}</span></div>`
      : ev.sessions.map(s => `<div class="${s === next ? 'is-next' : ''}${s.state === 'post' ? ' is-done' : ''}"><b>${esc(SESSION_LABEL(s.type))}</b><span>${s.state === 'in' ? t('sport.live') : `${esc(dayLabel(s.date))} · ${timeFmt(s.date)}`}</span></div>`).join('')}</div>`);
}

/* ---------- Hammasini yig'ish ---------- */
let topT = null;
function scheduleTop(ms = 120) { clearTimeout(topT); topT = setTimeout(renderAll, ms); }
function renderAll() {
  const evs = allEvents();
  renderHero(evs);
  renderBar();
  renderPosters(evs);
  renderCentre();
  renderTable();
  renderF1();
}
function renderSport() { scheduleTop(); }

/* ---------- 6. Yangiliklar ---------- */
/* O'zbekcha (ruscha) sport yangiliklari — Sports.uz RSS (tools/fetch-news-uz.js har 30 daqiqada yangilaydi;
   dezomax.uz/_n/ orqali beriladi — cloudflare/worker.js). Faqat sarlavha, qisqa tavsif va rasm — bosilsa maqola Sports.uz'ning o'zida ochiladi. */
const NEWS_UZ_URL = 'https://dezomax.uz/_n/news-uz.json';
let newsUz = null, newsEn = null;

const newsCard = (x, cls) => `
  <a class="s2-news ${cls}" href="${esc(x.link || '#')}" target="_blank" rel="noopener">
    <span class="img">${x.img ? `<img src="${esc(x.img)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}</span>
    <span class="txt"><small>${esc(x.src)}</small><b>${esc(x.title)}</b><span>${esc(x.date ? shortDate(x.date) : '')}</span></span>
  </a>`;

function drawNews(list) {
  const box = document.getElementById('news');
  box.closest('.s2-sec').hidden = !list.length;
  box.innerHTML = !list.length ? '' : `
    <div class="s2-newsgrid">${newsCard(list[0], 'is-big')}<div class="s2-newslist">${list.slice(1, 4).map(x => newsCard(x, 'is-row')).join('')}</div></div>
    ${list.length > 4 ? `<div class="s2-newsrail">${list.slice(4, 12).map(x => newsCard(x, 'is-card')).join('')}</div>` : ''}`;
}

async function loadNews() {
  document.getElementById('spNewsH').innerHTML = headHTML(T('newsEye'), t('sport.news'));
  try {
    if (!newsUz) newsUz = await getJSON(`${NEWS_UZ_URL}?t=${Math.floor(Date.now() / 600000)}`);
    const list = (newsUz && (newsUz[LANG] || newsUz.uz)) || [];
    if (list.length) return drawNews(list.map(x => ({ ...x, src: 'Sports.uz' })));
  } catch { newsUz = {}; }
  // zaxira — ESPN (inglizcha)
  try {
    if (!newsEn) newsEn = (await getJSON(`${API}/site/v2/sports/soccer/eng.1/news`)).articles || [];
    drawNews(newsEn.map(a => ({ link: a.links?.web?.href || a.links?.mobile?.href, img: a.images?.[0]?.url, title: a.headline || '', date: a.published, src: 'ESPN' })));
  } catch { drawNews([]); }
}

/* ---------- Bosishlar ---------- */
document.addEventListener('click', e => {
  const q = s => e.target.closest('.s2 ' + s);
  let b;
  if ((b = q('[data-ev]'))) return openMatch(EVENT_INDEX.get(b.dataset.ev));
  if ((b = q('[data-f]'))) {
    spFilter = b.dataset.f;
    const tr = document.querySelector('.s2-track'); if (tr) { tr.scrollLeft = 0; tr._busy = 0; }
    renderAll();
    if (spFilter === 'f1') document.getElementById('sp-f1').scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  if ((b = q('[data-st]'))) { spStatus = b.dataset.st; return renderAll(); }
  if ((b = q('[data-tb]'))) { tableId = b.dataset.tb; return renderTable(); }
  if ((b = q('[data-more]'))) { spOpen.has(b.dataset.more) ? spOpen.delete(b.dataset.more) : spOpen.add(b.dataset.more); return renderCentre(); }
  if ((b = q('[data-retry]'))) return loadSport(SPORTS.find(x => x.id === b.dataset.retry));
  if ((b = q('[data-dot]'))) goSlide(+b.dataset.dot);
});

/* ---------- Ishga tushirish ---------- */

initLayout();
(() => {
  const tr = document.querySelector('.s2-track');
  let hold = 0;
  const pause = () => { hold = Date.now() + 10000; tr._busy = Date.now() + 1500; };
  tr.addEventListener('scroll', () => { tr._busy = Date.now() + 600; markDot(); }, { passive: true });
  tr.addEventListener('pointerdown', pause, { passive: true });
  tr.addEventListener('touchstart', pause, { passive: true });
  tr.addEventListener('mouseenter', pause);
  setInterval(() => {
    const n = tr.children.length;
    if (!document.hidden && Date.now() >= hold && n > 1) goSlide((slideNo() + 1) % n);
  }, 8000);
})();
SPORTS.forEach(loadSport);
loadNews();
document.getElementById('year').textContent = new Date().getFullYear();

// Jonli hisob yangilanib tursin — har 60 soniyada, sahifa ko'rinib turgan bo'lsa
setInterval(() => {
  if (document.hidden) return;
  SPORTS.forEach(sp => { if (state[sp.id]?.status !== 'loading') loadSportQuiet(sp); });
}, 60000);

/* Yuklash xabarini ko'rsatmasdan yangilash (sahifa sakramasin) */
async function loadSportQuiet(sp) {
  try {
    const parts = await Promise.allSettled(sp.sources.map(loadSource));
    const ok = parts.filter(p => p.status === 'fulfilled');
    if (!ok.length) return;
    const all = ok.flatMap(p => p.value);
    state[sp.id] = { status: 'ok', events: sp.id === 'f1' ? all : arrange(all) };
    renderSport();
  } catch { /* keyingi safar */ }
}

document.addEventListener('langchange', () => {
  scheduleTop();
  loadNews();
  applyI18n();
});
