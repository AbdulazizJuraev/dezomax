/* Yotiq (16:9) rasmi yo'q kinolarga TMDB'dan nomli yotiq poster topib, js/common.js dagi DZ_WIDE ro'yxatiga yozadi.
   Ro'yxat: tools/wide-art-ids.json — [saytdagi id, TMDB id, "movie" | "tv"].
   Ishlatish (PowerShell):  $env:TMDB_KEY = '...'; node tools/fetch-wide-art.js      (kalit hech qayerga yozilmaydi) */
const fs = require('fs');
const path = require('path');
const KEY = process.env.TMDB_KEY;
if (!KEY) { console.error('TMDB_KEY kerak'); process.exit(1); }
const root = path.join(__dirname, '..');
const FILE = path.join(root, 'js', 'common.js');
const RX = /\/\*WIDE\*\/([\s\S]*?)\/\*END\*\//;

(async () => {
  const ids = JSON.parse(fs.readFileSync(path.join(__dirname, 'wide-art-ids.json'), 'utf8'));
  const src = fs.readFileSync(FILE, 'utf8');
  const art = JSON.parse(src.match(RX)[1]);
  let added = 0, none = 0, failed = 0;
  for (const [id, tmdb, kind] of ids) {
    if (art[id]) continue;
    // v4 «Read Access Token» (uzun) ham, v3 API kaliti ham ishlaydi
    const v4 = KEY.length > 40;
    const r = await fetch(`https://api.themoviedb.org/3/${kind}/${tmdb}/images?include_image_language=en,ru${v4 ? '' : '&api_key=' + KEY}`, v4 ? { headers: { Authorization: 'Bearer ' + KEY } } : {}).catch(() => null);
    if (r && r.status === 401) { console.error('Kalit qabul qilinmadi'); process.exit(1); }
    if (!r || !r.ok) { failed++; continue; }
    const j = await r.json();
    // faqat nomi yozilgan rasmiy yotiq poster (til belgisi bor): avval inglizcha, keyin ruscha. Oddiy kadr olinmaydi
    const p = ['en', 'ru'].map(l => (j.backdrops || []).find(b => b.iso_639_1 === l)).find(Boolean);
    if (p) { art[id] = p.file_path; added++; } else none++;
    await new Promise(ok => setTimeout(ok, 60));
  }
  fs.writeFileSync(FILE, src.replace(RX, () => `/*WIDE*/${JSON.stringify(art)}/*END*/`));
  console.log(`Qo'shildi: ${added}, TMDB'da nomli yotiq poster yo'q: ${none}, xato: ${failed}, jami: ${Object.keys(art).length}`);
})();
