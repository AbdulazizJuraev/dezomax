/* Bosh posterga chiqadigan kinolar uchun YOZUVSIZ keng kadr (TMDB, image_language=xx) yig'adi va
   js/home5.js dagi /*HERO*\/.../*END*\/ ro'yxatiga yozadi. Rasmiy TMDB API (kalit hech qayerga yozilmaydi).
   Ishlatish (PowerShell):  $env:TMDB_KEY = '...'; node tools/fetch-hero-art.js */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const root = path.join(__dirname, '..');
const FILE = path.join(root, 'js', 'home5.js');
const RX = /\/\*HERO\*\/([\s\S]*?)\/\*END\*\//;

const KEY = process.env.TMDB_KEY;
if (!KEY) { console.error('TMDB_KEY kerak'); process.exit(1); }

const ctx = { window: {}, console };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['data.js', 'data-home.js', 'site-config.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, 'js', f), 'utf8') + '\n;if (typeof MOVIES !== "undefined") this.__M = MOVIES; if (typeof SITE_CONFIG !== "undefined") this.__C = SITE_CONFIG;', ctx);
}
const admin = new Set((((ctx.__C || ctx.SITE_CONFIG || {}).hero || {}).ids) || []);

(async () => {
  const src = fs.readFileSync(FILE, 'utf8');
  const art = JSON.parse(src.match(RX)[1]);
  const list = ctx.__M.filter(m => m.tmdb && m.tmdb.id && !art[m.id] && (admin.has(m.id)
    || ((+m.rating || 0) >= 6.5 && /image\.tmdb\.org/.test(m.poster || '') && m.type !== 'tahlil')));
  let added = 0, none = 0, failed = 0;
  for (const m of list) {
    const kind = m.tmdb.type === 'tv' ? 'tv' : 'movie';
    // v4 «Read Access Token» (uzun) ham, v3 API kaliti ham ishlaydi
    const v4 = KEY.length > 40;
    const r = await fetch(`https://api.themoviedb.org/3/${kind}/${m.tmdb.id}/images?include_image_language=null${v4 ? '' : '&api_key=' + KEY}`, v4 ? { headers: { Authorization: 'Bearer ' + KEY } } : {}).catch(() => null);
    if (r && r.status === 401) { console.error('Kalit qabul qilinmadi'); process.exit(1); }
    if (!r || !r.ok) { failed++; continue; }
    const b = ((await r.json()).backdrops || []).find(x => !x.iso_639_1);
    if (b) { art[m.id] = b.file_path.replace(/^\/|\.\w+$/g, ''); added++; } else none++;
    await new Promise(ok => setTimeout(ok, 60));
  }
  fs.writeFileSync(FILE, src.replace(RX, () => `/*HERO*/${JSON.stringify(art)}/*END*/`));
  console.log(`Nomzod: ${list.length}, qo'shildi: ${added}, yozuvsiz kadr yo'q: ${none}, xato: ${failed}, jami: ${Object.keys(art).length}`);
})();
