/* Filmlarning byudjeti va kassa tushumini TMDB'dan olib js/data-money.json ga yozadi: { "<saytdagi id>": [byudjet, tushum] }.
   Kalit: TMDB_KEY yoki hisobot/tmdb.key (git'ga kirmaydi). Natija keshda (hisobot/money-cache.json) — qayta ishga tushirsa davom etadi.
   Faqat nomi aynan mos va yili ±1 bo'lgan film olinadi: taxminiy moslik yozilmaydi.
   Ishlatish:  node tools/fetch-money.js [nechta] */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const rd = f => fs.readFileSync(path.join(root, f), 'utf8');
const RAW = (process.env.TMDB_KEY || rd('hisobot/tmdb.key')).trim();
const KEY = RAW.replace(/^TMDB_KEY\s*=\s*/i, '');   // faylda «TMDB_KEY=...» ko'rinishida ham bo'lishi mumkin
const V4 = KEY.length > 40;
const OUT = path.join(root, 'js', 'data-money.json');
const CACHE = path.join(root, 'hisobot', 'money-cache.json');
const LIMIT = +process.argv[2] || Infinity;

// sayt katalogi (brauzerdagidek yig'iladi)
function catalog() {
  const noop = () => {};
  const c = { console, location: { search: '', pathname: '/', hostname: 'x', href: '' }, localStorage: { getItem: () => null, setItem: noop },
    navigator: { userAgent: 'node', language: 'uz' }, setTimeout: noop, URLSearchParams, URL,
    document: { write: noop, querySelector: () => null, documentElement: { classList: { contains: () => false, add: noop } }, createElement: () => ({}), head: { appendChild: noop }, addEventListener: noop } };
  c.window = c;
  vm.createContext(c);
  for (const f of ['data', 'data-channels', 'data-rutube', 'seo-pages', 'thumbs', 'data-lib-gate', 'data-site']) {
    try { vm.runInContext(rd(`js/${f}.js`), c); } catch (e) { console.error(f, e.message); }
  }
  const all = [...vm.runInContext('MOVIES', c)];
  for (const f of fs.readdirSync(path.join(root, 'js')).filter(f => /^data-site-\d+\.json$/.test(f))) all.push(...JSON.parse(rd('js/' + f)));
  return [...new Map(all.filter(m => m && m.id).map(m => [m.id, m])).values()];
}

const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\p{N}]/gu, '');
const sleep = ms => new Promise(ok => setTimeout(ok, ms));

async function api(p, params) {
  const u = new URL('https://api.themoviedb.org/3' + p);
  Object.entries(params || {}).forEach(([k, v]) => u.searchParams.set(k, v));
  if (!V4) u.searchParams.set('api_key', KEY);
  for (let i = 0; i < 4; i++) {
    const r = await fetch(u, V4 ? { headers: { Authorization: 'Bearer ' + KEY } } : {}).catch(() => null);
    if (r && r.status === 401) { console.error('Kalit qabul qilinmadi'); process.exit(1); }
    if (r && r.ok) return r.json();
    await sleep(1500 * (i + 1));
  }
  return null;
}

async function money(m) {
  const names = [...new Set([m.title?.en, m.title?.ru, m.title?.uz, m.orig].filter(Boolean))];
  const want = new Set(names.map(norm));
  for (const q of names.slice(0, 2)) {
    const j = await api('/search/movie', { query: q, language: 'ru-RU' });
    if (!j) return undefined;   // tarmoq xatosi — keshga yozilmaydi
    const hit = j.results
      .filter(x => Math.abs(+String(x.release_date || '0').slice(0, 4) - m.year) <= 1 && (want.has(norm(x.title)) || want.has(norm(x.original_title))))
      .sort((a, b) => b.vote_count - a.vote_count)[0];
    if (!hit) continue;
    const d = await api('/movie/' + hit.id);
    if (!d) return undefined;
    const ok = n => (n >= 10000 ? n : 0);
    return [ok(d.budget), ok(d.revenue)];
  }
  return 0;
}

(async () => {
  const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, 'utf8')) : {};
  const films = catalog().filter(m => m.franchise !== 'tahlil' && (m.type === 'film' || m.type === 'multfilm') && m.year >= 1970)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0));
  const todo = films.filter(m => !(m.id in cache)).slice(0, LIMIT);
  console.log(`filmlar: ${films.length}, qoldi: ${todo.length}`);
  const save = () => {
    fs.writeFileSync(CACHE, JSON.stringify(cache));
    const out = Object.fromEntries(Object.entries(cache).filter(([, v]) => v && (v[0] || v[1])));
    fs.writeFileSync(OUT, JSON.stringify(out));
    return Object.keys(out).length;
  };
  let i = 0, done = 0;
  const memo = new Map();
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (i < todo.length) {
      const m = todo[i++];
      const k = `${norm(m.title?.en || m.title?.ru || m.title?.uz)}|${m.year}`;   // bir xil film bir necha id bilan — bir marta so'raladi
      if (!memo.has(k)) memo.set(k, money(m));
      const v = await memo.get(k);
      if (v !== undefined) cache[m.id] = v;
      if (++done % 500 === 0) console.log(`${done}/${todo.length}, raqam bor: ${save()}`);
    }
  }));
  console.log(`tayyor. byudjet/tushum bor filmlar: ${save()}`);
})();
