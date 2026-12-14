#!/usr/bin/env node
/* Qiziqarli: videoning aniq ko'rishlar soni. Manba: rasmiy YouTube Data API (videos.list, part=statistics) —
   sahifalarni qirib olish YouTube qoidalariga zid (Developer Policies III.E.6).
   data/fun-*.json dagi videolar → data/fun-views.json { "<id>": son }.
   Kalit: Google Cloud'da «YouTube Data API v3» kaliti, muhit o'zgaruvchisi YT_API_KEY (faylga yozilmaydi).
   Ishlatish: node tools/fetch-fun-views.js  — hammasini yangilaydi (qoida: saqlangan son 30 kundan eskirmasin). */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const OUT = path.join(root, 'data', 'fun-views.json');
const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const ids = new Map();   // id → sana (yangilari birinchi so'raladi)
const add = r => ids.set(r[0], String(r[3] || ids.get(r[0]) || ''));
const feed = read(path.join(root, 'data', 'fun-feed.json')) || {};
for (const c of Object.values(feed)) for (const k of ['lf', 'lv', 'sh']) for (const r of c[k] || []) add(r);
for (const f of fs.readdirSync(path.join(root, 'data'))) if (/^fun-(?!feed|dur|views)[\w-]+\.json$/.test(f)) {
  const a = read(path.join(root, 'data', f)) || {};
  for (const k of ['lf', 'lv', 'sh']) for (const r of a[k] || []) add(r);
}
const views = read(OUT) || {};
const KEY = process.env.YT_API_KEY;

(async () => {
  if (!KEY) { console.log('YT_API_KEY berilmagan — hech narsa o‘zgarmadi'); process.exitCode = 1; return; }
  const all = [...ids.keys()];
  for (let i = 0; i < all.length; i += 50) {   // bitta so'rovda 50 ta video
    const r = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${all.slice(i, i + 50).join(',')}`, { headers: { 'x-goog-api-key': KEY } });
    if (!r.ok) { console.log('API xatosi:', r.status); process.exitCode = 1; break; }
    for (const v of (await r.json()).items || []) if (v.statistics?.viewCount) views[v.id] = +v.statistics.viewCount;
  }
  fs.writeFileSync(OUT, JSON.stringify(views));
  console.log(`fetch-fun-views: jami ${Object.keys(views).length}/${ids.size}`);
})();
