/* Telegram bot (@dezomaxuserbot, server/bot.js) uchun yengil katalog: bot-catalog.json
   Server uni har soatda https://dezomax.uz/bot-catalog.json dan oladi (qidiruv, yangi kinolar, Top, janrlar, inline rejim).
   Faqat ko'rsa bo'ladigan, yashirilmagan, takrorsiz kinolar. .github/workflows/cf-site.yml chaqiradi:
     node tools/gen-bot-catalog.js --out _site/bot-catalog.json            2026-12-03 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { SITE, moviePath, primaryMovies } = require('./movie-seo.js');

const root = path.join(__dirname, '..');
const out = (process.argv.find(a => a.startsWith('--out=')) || '').split('=')[1]
  || (process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : path.join(root, 'bot-catalog.json'));

const ctx = { window: {}, document: { body: null, write() {} }, localStorage: { getItem: () => null, setItem() {} }, location: { pathname: '/', search: '' }, console };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['data.js', 'data-channels.js', 'data-rutube.js', 'data-custom.js', 'seo-pages.js']) {
  const p = path.join(root, 'js', f);
  if (fs.existsSync(p)) vm.runInContext(fs.readFileSync(p, 'utf8').replace(/^(const|let) /gm, 'var '), ctx, { filename: f });
}
if (!Array.isArray(ctx.MOVIES)) throw new Error('MOVIES bazasi yuklanmadi');
const hidden = new Set(ctx.HIDDEN_MOVIES || []);
const SEO = ctx.SEO_PAGES || {};

// serial qismlari (boshqa kinoning parts ro'yxatida) — alohida chiqmaydi
const ids = new Set(ctx.MOVIES.map(m => m.id));
const partOf = new Set();
for (const m of ctx.MOVIES) if (Array.isArray(m.parts) && m.parts.length > 1) m.parts.forEach(id => { if (id !== m.id && ids.has(id)) partOf.add(id); });

const watchable = m => !!((m.video && String(m.video).trim()) || (Array.isArray(m.eps) && m.eps.length) || (Array.isArray(m.parts) && m.parts.length));
const abs = p => !p ? '' : /^https?:\/\//.test(p) ? p : SITE + String(p).replace(/^\//, '');
const clean = s => String(s || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const short = s => { s = clean(s); return s.length > 220 ? s.slice(0, 220).replace(/\s+\S*$/, '') + '…' : s; };

const list = primaryMovies(ctx.MOVIES.filter(m => m && m.id && !hidden.has(m.id) && !partOf.has(m.id) && m.title && m.franchise !== 'tahlil' && watchable(m)));
const items = list.map(m => {
  const o = { i: m.id, t: clean(m.title.uz || m.title.ru) };
  if (m.title.ru && m.title.ru !== m.title.uz) o.r = clean(m.title.ru);
  if (Array.isArray(m.tags) && m.tags.length) o.k = m.tags.slice(0, 6).map(clean).join(' | ');
  if (m.year) o.y = m.year;
  if (m.rating) o.s = Math.round(m.rating * 10) / 10;
  o.ty = m.type || 'film';
  if (Array.isArray(m.genres) && m.genres.length) o.g = m.genres.slice(0, 3);
  const p = abs(m.poster);
  if (p) o.p = p;
  o.u = moviePath(m, SEO);
  if (m.addedAt) o.a = Math.floor(m.addedAt / 1000);
  if (m.audio === 'uz' || m.lang === 'uz' || m.franchise === 'uzbek') o.uz = 1;
  const d = short(m.desc && (m.desc.uz || m.desc.ru));
  if (d && d !== o.t) o.d = d;
  return o;
});
const genres = Object.fromEntries((ctx.GENRES || []).map(g => [g.id, g.uz]));
const json = JSON.stringify({ v: 1, at: Date.now(), site: SITE, genres, items });
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, json);
console.log(`bot-catalog.json: ${items.length} ta kino, ${(json.length / 1048576).toFixed(1)} MB → ${out}`);
