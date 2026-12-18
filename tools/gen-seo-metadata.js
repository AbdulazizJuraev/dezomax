'use strict';

/*
 * Cloudflare Workers static assets uchun kino metama'lumotlari indeksi.
 * Ishlatish: node tools/gen-seo-metadata.js --out _site/_seo
 * Manba faqat mavjud kino bazasi; bo'sh faktlar taxmin bilan to'ldirilmaydi.
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { SITE, moviePath, primaryMovies, seoName, episodeSkip, sitemapMovies, similarMovies } = require('./movie-seo.js');
const { cleanDesc } = require('./clean-desc.js');

const SHARD_COUNT = 128;
const root = path.join(__dirname, '..');

function loadDatabase() {
  const ctx = { window: {}, document: { body: null, write() {} }, localStorage: { getItem: () => null, setItem() {} }, location: { pathname: '/', search: '' }, console };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const file of ['data.js', 'data-channels.js', 'data-rutube.js', 'data-custom.js']) {
    const source = fs.readFileSync(path.join(root, 'js', file), 'utf8').replace(/^(const|let) /gm, 'var ');
    vm.runInContext(source, ctx, { filename: file });
  }
  if (!Array.isArray(ctx.MOVIES)) throw new Error('MOVIES bazasi yuklanmadi');
  return { movies: ctx.MOVIES, hidden: new Set(ctx.HIDDEN_MOVIES || []), genres: ctx.GENRES || [] };
}

function loadSeoPages() {
  const src = fs.readFileSync(path.join(root, 'js', 'seo-pages.js'), 'utf8');
  const match = src.match(/var\s+SEO_PAGES\s*=\s*(\{[\s\S]*\})\s*;?/);
  if (!match) throw new Error('js/seo-pages.js ichidan SEO_PAGES olinmadi');
  return JSON.parse(match[1]);
}

function cleanText(value) {
  return String(value == null ? '' : value).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

/* Telegram post shablonidan qolgan tavsif: «🎬 Nomi 🌍 Davlat: 🎭 Janr: 🎞 Sifat: BluRay 🔢 Film kodi: 144 ▶️ da ko'ring»
   — emoji va bo'sh maydonlar olib tashlanadi; mazmunli matn qolmasa — tavsif yo'q deb hisoblanadi (fakt asosidagi tavsif ishlaydi). 2026-12-04 */
function junkFree(text, title) {
  if (!/(?:Film|Kino)\s*kodi\s*:|🌍|🎭|🎞/u.test(text)) return echoFree(text, title);
  const FIELD = String.raw`(?:Davlat|Janr|Sifati?|Til|Tarjima|Film\s*kodi|Kino\s*kodi|Yil|Davomiyligi)`;
  let d = text.replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{2BFF}\u{FE0F}\u{200D}]/gu, ' ');
  d = d.replace(new RegExp(String.raw`${FIELD}\s*:\s*[^:]*?(?=${FIELD}\s*:|$)`, 'gi'), ' ');
  d = d.replace(/\s+/g, ' ').trim();
  if (title && d.toLowerCase().startsWith(title.toLowerCase())) d = d.slice(title.length).replace(/^[\s.,:;—-]+/, '');
  return (d.match(/\p{L}/gu) || []).length >= 40 ? echoFree(d, title) : '';
}
/* Tavsif faqat nomni takrorlasa («Наруто 109 серия (2026). 🚸Наруто 109 серия🚸») — tavsif yo'q deb hisoblanadi
   (janr/til faktlariga asoslangan tavsif ishlaydi); emoji har doim olib tashlanadi. 2026-12-05 */
function echoFree(text, title) {
  const d = String(text || '').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{200B}]/gu, ' ').replace(/\s+/g, ' ').trim();
  let rest = d;
  if (title) rest = rest.split(title).join(' ').split(title.toLowerCase()).join(' ');
  rest = rest.replace(/\(?\b(?:19|20)\d{2}\b\)?/g, ' ');
  return (rest.match(/\p{L}/gu) || []).length >= 25 ? d : '';
}

function absoluteImage(value) {
  if (!value) return '';
  try {
    const url = new URL(String(value), SITE);
    return /^https?:$/.test(url.protocol) ? url.href : '';
  } catch { return ''; }
}

// film sahifasidan janr/tur sahifalariga ichki havolalar (teg/ — tools/gen-sitemap.js yasaydi), 2026-12-05
const TEG = new Set(fs.existsSync(path.join(root, 'teg')) ? fs.readdirSync(path.join(root, 'teg')) : []);
function tegLinks(movie, genres) {
  const out = [];
  const add = (file, label) => { if (TEG.has(file) && !out.some(l => l[1] === '/teg/' + file)) out.push([label, '/teg/' + file]); };
  for (const code of Array.isArray(movie.genres) ? movie.genres : []) {
    const found = genres.find(x => x.id === code);
    add(`janr-${code}.html`, `${cleanText(found?.uz || code)} kinolar`);
  }
  const type = ({ film: 'film', serial: 'serial', multfilm: 'multfilm' })[movie.type] || 'film';
  const lang = String(movie.audio || movie.language || movie.lang || '').toLowerCase();
  if (lang === 'uz') add(`ozbek-tilida-${type}.html`, `O‘zbek tilida ${type}lar`);
  add(`tur-${type}.html`, `Barcha ${type}lar`);
  return out;
}

function buildRecord(movie, seoPages, genres) {
  const id = Number(movie.id);
  const title = seoName(cleanText(movie.title?.uz || movie.title?.ru));   // Google uchun Telegram axlatisiz nom (2026-12-05)
  if (!Number.isSafeInteger(id) || id <= 0 || !title) return null;
  const originalTitle = cleanText(movie.originalTitle || movie.original_title || movie.title?.original);
  const alternateTitle = cleanText(movie.title?.ru && movie.title.ru !== title ? movie.title.ru : '');
  const year = Number.isInteger(Number(movie.year)) && Number(movie.year) > 1800 && Number(movie.year) < 2200 ? Number(movie.year) : null;
  const genreNames = (Array.isArray(movie.genres) ? movie.genres : []).map(code => {
    const found = genres.find(g => g.id === code);
    return cleanText(found?.uz || found?.ru || code);
  }).filter(Boolean);
  const actualDescription = junkFree(cleanText(cleanDesc(movie.desc?.uz || movie.desc?.ru || '')), title);
  const language = cleanText(movie.audio || movie.language || movie.lang || '');
  const languageLabel = ({ uz: 'O‘zbek tilida', ru: 'Rus tilida', en: 'Ingliz tilida', kk: 'Qozoq tilida', tr: 'Turk tilida' })[language.toLowerCase()] || '';
  const kind = ({ film: 'film', serial: 'serial', multfilm: 'multfilm', tahlil: 'tahlil', konsert: 'konsert' })[movie.type] || 'film';
  // «The Marvels (2023) (2023)» bo'lmasin; nomida boshqa yil bo'lsa ham qo'shilmaydi: «Zolushka… (2021) (2026)» (2026-12-05)
  const yearText = year && !/(?<!\d)(?:19|20)\d{2}(?!\d)/.test(title) ? ` (${year})` : '';
  const originalText = originalTitle ? ` / ${originalTitle}` : alternateTitle ? ` / ${alternateTitle}` : '';
  // sarlavha — odamlar qidiradigan ibora bilan: «… — o‘zbek tilida onlayn ko‘rish» (2026-12-03; avval «— Film | DezoMax» edi)
  const saysUz = /o[‘’'ʻ`]?zbek|uzbek/i.test(title);
  const action = kind === 'tahlil' ? 'kino tahlili' : kind === 'konsert' ? 'konsertni onlayn ko‘rish'
    : language.toLowerCase() === 'uz' && !saysUz ? 'o‘zbek tilida onlayn ko‘rish' : 'onlayn ko‘rish';
  let pageTitle = `${title}${yearText} — ${action} | DezoMax`;
  const actualPoster = absoluteImage(movie.poster);
  const shareImage = actualPoster || `${SITE}images/no-poster.svg`;
  const facts = [genreNames.length ? `Janr: ${genreNames.join(', ')}.` : '', languageLabel ? `Til: ${languageLabel}.` : ''].filter(Boolean).join(' ');
  const descriptionCore = actualDescription
    ? `${title}${yearText}${originalText}. ${actualDescription}`
    : `${title}${yearText}${originalText} — DezoMax katalogidagi ${kind}.${facts ? ` ${facts}` : ''}`;
  // «Kino ID» endi faqat bir xil tavsifli yozuvlarga qo'shiladi (buildIndex) — qolganlarida toza matn, 2026-12-03
  const description = Array.from(descriptionCore).slice(0, 300).join('').trim();
  const canonicalPath = moviePath(movie, seoPages);
  const canonical = new URL(canonicalPath, SITE).href;
  const duration = Number(movie.duration);
  const director = movie.director ? String(movie.director).split(/,\s*/).map(cleanText).filter(Boolean) : [];
  const cast = Array.isArray(movie.cast) ? movie.cast.map(cleanText).filter(Boolean).slice(0, 20) : [];
  return {
    id, title: pageTitle, altTitle: originalText ? `${title}${yearText}${originalText} — ${action} | DezoMax` : '', name: title, alternateName: originalTitle || alternateTitle,
    description, hasDescription: Boolean(actualDescription), year, genres: genreNames, language,
    type: movie.type === 'serial' ? 'TVSeries' : ['tahlil', 'konsert'].includes(movie.type) ? 'VideoObject' : 'Movie', poster: actualPoster, shareImage,
    canonicalPath, canonical, director, cast, links: tegLinks(movie, genres),
    duration: movie.type !== 'serial' && Number.isFinite(duration) && duration > 0 ? duration : null
  };
}

function buildIndex({ movies, hidden, genres, seoPages }) {
  const rows = new Map();
  for (const movie of movies) {
    if (!movie || hidden.has(Number(movie.id))) continue;
    const row = buildRecord(movie, seoPages, genres);
    if (row) rows.set(String(row.id), row);
  }
  // asosiy yozuvlar (sitemap'dagilar) — takror guruhda toza sarlavha/tavsif ular uchun qoladi, ID faqat nusxalarga
  const visible = movies.filter(m => m && rows.has(String(m.id)));
  const primary = new Set(primaryMovies(visible).map(m => String(m.id)));
  // takroriy qism sahifalari — qidiruvdan yashiriladi (worker: <meta name="robots" content="noindex, follow">), 2026-12-05
  // (guruh qismlari hisobga olinmaydi — ular guruh sahifasiga tegishli, sitemap ham shunday: tools/gen-sitemap.js)
  const inGroup = new Set();
  for (const m of visible) if (Array.isArray(m.parts) && m.parts.length > 1) for (const id of m.parts) if (id !== m.id) inGroup.add(Number(id));
  for (const id of episodeSkip(visible.filter(m => !inGroup.has(Number(m.id))))) { const row = rows.get(String(id)); if (row) row.noindex = true; }
  // tavsifsiz (ingichka) sahifalar ham noindex — Google 99,6 ming manzildan 191 tasini olgan; kuch sifatli sahifalarga ketsin (2026-12-18)
  for (const row of rows.values()) if (!row.hasDescription) row.noindex = true;
  // key bo'yicha guruhda ID qo'shiladigan yozuvlar: guruhda bitta asosiy bo'lsa — qolganlari, aks holda hammasi
  const clashing = key => {
    const groups = new Map();
    for (const row of rows.values()) { const g = groups.get(row[key]) || []; g.push(row); groups.set(row[key], g); }
    const out = new Set();
    for (const g of groups.values()) if (g.length > 1) {
      const prim = g.filter(r => primary.has(String(r.id)));
      for (const r of g) if (!(prim.length === 1 && prim[0] === r)) out.add(r);
    }
    return out;
  };
  // takror sarlavha — avval asl nom bilan farqlaymiz (« / Железный человек 3»), baribir takror bo'lsa — ID
  for (const row of clashing('title')) if (row.altTitle) row.title = row.altTitle;
  for (const row of clashing('title')) row.title = row.title.replace(' | DezoMax', ` · ID ${row.id} | DezoMax`);
  for (const row of rows.values()) delete row.altTitle;
  // bir xil tavsif — oxiriga ID (Google takror tavsifni yoqtirmaydi), 300 belgidan oshmasin
  for (const row of clashing('description')) {
    const suffix = ` Kino ID: ${row.id}.`;
    row.description = Array.from(row.description).slice(0, 300 - suffix.length).join('').trim() + suffix;
  }
  // «O‘xshash kinolar» havolalari — faqat sitemap'dagi kinolarga (worker sahifa HTML'iga yozadi), 2026-12-16
  const pool = sitemapMovies(primaryMovies(visible.filter(m => !inGroup.has(Number(m.id))))).sort((a, b) => a.id - b.id);
  for (const movie of visible) {
    const row = rows.get(String(movie.id));
    row.similar = similarMovies(movie, pool).map(m => rows.get(String(m.id))).map(r => [r.year && !r.name.includes(String(r.year)) ? `${r.name} (${r.year})` : r.name, r.canonicalPath]);
  }
  const shards = Array.from({ length: SHARD_COUNT }, () => ({}));
  for (const [id, row] of rows) shards[Number(id) % SHARD_COUNT][id] = row;
  return { rows, shards };
}

function writeShards(outDir, shards) {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  let count = 0, bytes = 0;
  shards.forEach((shard, i) => {
    if (!Object.keys(shard).length) return;
    const data = JSON.stringify(shard);
    const file = path.join(outDir, `${String(i).padStart(3, '0')}.json`);
    fs.writeFileSync(file, data);
    count += Object.keys(shard).length;
    bytes += Buffer.byteLength(data);
  });
  return { count, bytes };
}

function run(outDir) {
  const db = loadDatabase();
  const { rows, shards } = buildIndex({ ...db, seoPages: loadSeoPages() });
  const result = writeShards(outDir, shards);
  const noPoster = [...rows.values()].filter(row => !row.poster).length;
  const noDescription = [...rows.values()].filter(row => !row.hasDescription).length;
  const noIndex = [...rows.values()].filter(row => row.noindex).length;
  console.log(`SEO metadata: ${result.count} kino/serial; ${SHARD_COUNT} shard; ${(result.bytes / 1024 / 1024).toFixed(2)} MB; postersiz: ${noPoster}; tavsifsiz: ${noDescription}; noindex (takror qism + tavsifsiz): ${noIndex}`);
  return result;
}

if (require.main === module) {
  const outArg = process.argv.indexOf('--out');
  if (outArg < 0 || !process.argv[outArg + 1]) throw new Error('--out <papka> ko‘rsatilishi shart');
  run(path.resolve(process.argv[outArg + 1]));
}

module.exports = { SHARD_COUNT, loadDatabase, loadSeoPages, buildRecord, buildIndex, writeShards, run };
