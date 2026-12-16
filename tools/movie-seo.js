'use strict';

const SITE = 'https://dezomax.uz/';

// manzildagi shovqin: fayl/sifat belgilari, boshqa saytlar nomi, «o'zbek tilida» (sarlavhada bor), 2026-12-03
const NOISE = [
  /-(?:o?zbek|uzbek|ozbekcha|uzbekcha)-(?:tilida|tili|tarjima|tarjimada)(?=-)/g,
  /-(?:asilmedia|uzmovi|uzmovii|kinoxit|tasix|ziyouz|uzhd|uzbekfilmshd)(?:-(?:net|com|uz|tv|org))?(?=-)/g,
  /-(?:\d{3,4}p|hd|full-?hd|fhd|4k|mp4|mkv|avi|webrip|bdrip|hdrip|tarjima|skachat|yuklab-olish|premyera|ozbekcha|uzbekcha)(?=-)/g
];

function movieSlug(movie) {
  const source = String(movie.slug || movie.title?.uz || movie.title?.ru || 'kino');
  const raw = source.replace(/['‘’ʻʼ`]/g, '').normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  let clean = '-' + raw + '-';
  for (let i = 0; i < 2; i++) for (const re of NOISE) clean = clean.replace(re, '-');
  clean = clean.replace(/-+/g, '-').replace(/^-|-$/g, '');
  let slug = clean.length >= 3 ? clean : raw;
  if (slug.length > 80) slug = slug.slice(0, 80).replace(/-[^-]*$/, '');
  return `${slug || 'kino'}-${Number(movie.id)}.html`;
}

function moviePath(movie, seoPages = {}) {
  const seoSlug = seoPages[movie.id] || seoPages[String(movie.id)];
  return seoSlug ? `/kino/${seoSlug}.html` : `/film/${movieSlug(movie)}`;
}

// Bir xil kino/qism bir necha marta qo'shilgan bo'lsa (Telegram avto-import takrorlari) — sitemap'ga faqat bittasi:
// nomi + yili + turi bir xil yozuvlardan posteri va tavsifi borini, bo'lmasa eng kichik ID'lisini olamiz. 2026-12-03
function dupKey(m) {
  const t = String((m.title && (m.title.uz || m.title.ru)) || '').toLowerCase().replace(/[^a-z0-9Ѐ-ӿ]+/g, ' ').trim();
  return t ? `${t}|${m.year || ''}|${m.type || ''}` : 'id:' + m.id;
}
function primaryMovies(list) {
  const best = new Map();
  const score = m => (m.poster ? 2 : 0) + (m.desc && (m.desc.uz || m.desc.ru) ? 1 : 0);
  for (const m of list) {
    const k = dupKey(m), cur = best.get(k);
    if (!cur || score(m) > score(cur) || (score(m) === score(cur) && Number(m.id) < Number(cur.id))) best.set(k, m);
  }
  const skip = episodeSkip(list);
  return list.filter(m => best.get(dupKey(m)) === m && !skip.has(Number(m.id)));
}

/* ---------- Qidiruv uchun nom va qism sahifalari (2026-12-05) ----------
   seoName: Google sarlavhasi uchun Telegram axlati olib tashlangan nom (emoji, «kanalni kuzatib boring», boshqa sayt nomlari,
   «720p», «HD online»). Bazadagi nom o'zgarmaydi — faqat <title>/tavsifda ishlatiladi. */
const SEO_JUNK = [
  /[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{200B}✓•►▶]/gu,
  /(?:keyingi\s+qismlar?(?:\s+ham)?\s+shu\s+kanalda\s+joylanadi|kanal(?:ni|imizni)?\s+kuzatib\s+boring|kanal(?:ga|imizga)\s+obuna\s+bo['‘’`]?ling)[.!]*/giu,
  /(?<![\p{L}])(?:asilmedia|uzmovi|uzmovii|kinoxit|tasix|ziyouz|uzhd|uzbekfilmshd)(?:[\s.]+(?:net|com|uz|tv|org))?(?![\p{L}])/giu,
  /(?<![\p{L}\p{N}])(?:(?:240|360|480|720|1080|2160)p|full\s*hd|hd\s*online|online\s*hd|hd)(?![\p{L}\p{N}])/giu,
  /@\w+|https?:\/\/\S+|t\.me\/\S+/giu
];
function seoName(title) {
  let s = String(title || '');
  for (const re of SEO_JUNK) s = s.replace(re, ' ');
  s = s.replace(/\(\s*\)|\[\s*\]/g, ' ').replace(/\s*[-–—|](?:\s*[-–—|])+\s*/g, ' — ')
    .replace(/\s{2,}/g, ' ').replace(/^[\s:;,.\-–—|]+|[\s:;,.\-–—|]+$/g, '').trim();
  return s.replace(/[^\p{L}]/gu, '').length >= 2 ? s : String(title || '').trim();
}

/* Guruhlanmagan qism sahifalari: «Qashqirlar makoni 22-qism», «Наруто 109 серия». Har serialdan faqat eng kichik raqamli
   qism qidiruvga (sitemap) beriladi, qolganlari — noindex (sahifa ishlayveradi). Serial nomisiz «64-Qism» — hammasi noindex. */
const EPISODE = /(?:^|[\s.,(\-–—])(\d{1,4})\s*[-–]?\s*(?:qism|qisim|kism|seriya|seriyasi|seria|серия|серии|bölüm|bolum|epizod|эпизод|часть)(?![\p{L}])/iu;
function episodeOf(m) {
  const t = String((m && m.title && (m.title.uz || m.title.ru)) || '');
  const hit = EPISODE.exec(t);
  if (!hit) return null;
  const base = seoName(t.replace(hit[0], ' ')).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return { n: Number(hit[1]), base: base.replace(/[^\p{L}]/gu, '').length >= 2 ? base : '' };
}
function episodeSkip(list) {
  const skip = new Set(), first = new Map();
  for (const m of list) {
    const ep = m && episodeOf(m);
    if (!ep) continue;
    if (!ep.base) { skip.add(Number(m.id)); continue; }
    const cur = first.get(ep.base);
    if (!cur) { first.set(ep.base, { m, n: ep.n }); continue; }
    const better = ep.n < cur.n || (ep.n === cur.n && Number(m.id) < Number(cur.m.id));
    skip.add(Number((better ? cur.m : m).id));
    if (better) first.set(ep.base, { m, n: ep.n });
  }
  return skip;
}

module.exports = { SITE, movieSlug, moviePath, dupKey, primaryMovies, seoName, episodeOf, episodeSkip };

/* Sitemap'ga faqat sifatli kino sahifalari (2026-12-14: Google ~100 ming manzildan 198 tasini olgan edi):
   to'liq filmi o'z serverimizda, posteri bor, tavsifi kamida 200 belgi va boshqa kinolarda takrorlanmaydi. */
function sitemapMovies(list) {
  const desc = m => String((m.desc && (m.desc.uz || m.desc)) || '').trim();
  const shape = m => desc(m).replace(/«[^»]*»/g, '').replace(/\d+/g, '').toLowerCase().slice(0, 80);
  const seen = new Map();
  for (const m of list) seen.set(shape(m), (seen.get(shape(m)) || 0) + 1);
  return list.filter(m => /dezocloud/.test(m.video || '') && m.poster && desc(m).length >= 200 && seen.get(shape(m)) < 3);
}
module.exports.sitemapMovies = sitemapMovies;

/* «O‘xshash kinolar» — kino sahifasining HTML'idagi ichki havolalar (2026-12-16: Google kino sahifalariga sayt ichidan yo'l topolmasdi).
   pool — sitemap'dagi kinolar, id bo'yicha saralangan. Avval ro'yxatdagi keyingi 2 tasi (halqa: har bir kinoga kamida
   2 ta havola tushadi, «yetim» sahifa qolmaydi), so'ng janri va yili yaqinlari. */
function similarMovies(movie, pool, count = 10) {
  const n = pool.length;
  if (!n) return [];
  const at = pool.findIndex(m => m.id === movie.id);
  const start = at >= 0 ? at : Number(movie.id) % n;
  const out = [];
  for (let i = 1; i <= n && out.length < 2; i++) { const m = pool[(start + i) % n]; if (m.id !== movie.id) out.push(m); }
  const genres = new Set(movie.genres || []);
  const near = m => Math.abs((Number(m.year) || 0) - (Number(movie.year) || 0));
  const rest = pool.filter(m => m.id !== movie.id && !out.includes(m))
    .map(m => ({ m, s: (m.genres || []).filter(g => genres.has(g)).length }))
    .filter(o => o.s > 0)
    // bir xil yaqinlikdagilar har sahifada har xil tartibda — havolalar hamma kinoga taqsimlansin
    .sort((a, b) => b.s - a.s || near(a.m) - near(b.m) || ((a.m.id * 31 + Number(movie.id)) % 997) - ((b.m.id * 31 + Number(movie.id)) % 997));
  return out.concat(rest.slice(0, count - out.length).map(o => o.m));
}
module.exports.similarMovies = similarMovies;
