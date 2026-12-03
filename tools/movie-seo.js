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
  return list.filter(m => best.get(dupKey(m)) === m);
}

module.exports = { SITE, movieSlug, moviePath, dupKey, primaryMovies };
