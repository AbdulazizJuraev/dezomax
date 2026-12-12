#!/usr/bin/env node
/* Qiziqarli: video davomiyligi (soniya). Manba: YouTube watch sahifasidagi "lengthSeconds".
   data/fun-feed.json + data/fun-<kanal>.json dagi uzun videolar (lf, lv) → data/fun-dur.json { "<id>": soniya }.
   Faqat yangi videolar so'raladi (eskilari saqlanib qoladi); xato bo'lsa o'tkazib yuboriladi. Ishlatish: node tools/fetch-fun-dur.js */
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const OUT = path.join(root, 'data', 'fun-dur.json');
const read = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const ids = new Set();
const feed = read(path.join(root, 'data', 'fun-feed.json')) || {};
for (const c of Object.values(feed)) for (const k of ['lf', 'lv']) for (const r of c[k] || []) ids.add(r[0]);
for (const f of fs.readdirSync(path.join(root, 'data'))) if (/^fun-(?!feed|dur)[\w-]+\.json$/.test(f)) {
  const a = read(path.join(root, 'data', f)) || {};
  for (const k of ['lf', 'lv']) for (const r of a[k] || []) ids.add(r[0]);
}
const dur = read(OUT) || {};
const todo = [...ids].filter(id => !(id in dur));
(async () => {
  let ok = 0, fail = 0, i = 0;
  const one = async id => {
    try {
      const r = await fetch('https://www.youtube.com/watch?v=' + id, { headers: { 'user-agent': 'Mozilla/5.0', 'accept-language': 'en' } });
      const m = r.ok && (await r.text()).match(/"lengthSeconds":"(\d+)"/);
      if (m) { dur[id] = +m[1]; ok++; } else fail++;
    } catch { fail++; }
  };
  const worker = async () => { while (i < todo.length) { await one(todo[i++]); if (i % 200 === 0) fs.writeFileSync(OUT, JSON.stringify(dur)); } };
  await Promise.all(Array.from({ length: 8 }, worker));
  fs.writeFileSync(OUT, JSON.stringify(dur));
  console.log(`fetch-fun-dur: yangi ${ok}, xato ${fail}, jami ${Object.keys(dur).length}`);
})();
