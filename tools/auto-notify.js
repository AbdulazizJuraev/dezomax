/* ============================================================
   Ilovaga kuniga 4 ta avtomatik bildirishnoma (Toshkent: 09:00, 13:00, 17:00, 21:00).
   Bugungi qolgan va ertangi xabarlarni vaqti (`at`) bilan data/notifications.json ga yozadi —
   yuborishni mavjud tizim bajaradi: server/server.js (pushTick → FCM) va mobile/native/notify-runner.js.
   Qayta ishga tushirsa takror yozmaydi (id = auto-YYYYMMDD-HH). Admin yozgan xabarlarga tegmaydi.
   .github/workflows/auto-notify.yml chaqiradi.  Sinov: node tools/auto-notify.js --dry
   ============================================================ */

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const FILE = path.join(root, 'data', 'notifications.json');
const TZ = 5 * 3600000;   // Toshkent UTC+5 (yozgi vaqt yo'q)
const DAY = 86400000;
const MIN_RATING = 7;   // faqat reytingi baland kinolar
const SLOTS = [
  { h: 9, title: 'Xayrli tong! ☀️' },
  { h: 13, title: 'Tushlikka kino 🍿' },
  { h: 17, title: 'Bugun nima ko‘ramiz? 🎬' },
  { h: 21, title: 'Kechki kino vaqti 🌙' },
];

/* Tavsiya qilinadigan kinolar: reytingi baland, ko'rinadigan, videosi va posteri bor, nomi o'zbekcha (lotin) yozilgan */
function loadPool() {
  const ctx = { console, window: {}, document: { write() {} }, location: { pathname: '/' } };
  vm.createContext(ctx);
  for (const f of ['js/data.js', 'js/data-channels.js', 'js/data-rutube.js', 'js/data-custom.js']) {
    const src = fs.readFileSync(path.join(root, f), 'utf8').replace(/^(const|let) /gm, 'var ');
    try { vm.runInContext(src, ctx, { filename: f }); } catch (e) { console.warn(`${f}: ${e.message}`); }
  }
  const hidden = new Set(ctx.HIDDEN_MOVIES || []);
  const names = new Set();
  // reyting: yozuvning o'zida yoki shu TMDB filmining boshqa yozuvida
  const byTmdb = new Map();
  for (const m of ctx.MOVIES || []) if (m && m.tmdb && m.rating) byTmdb.set(`${m.tmdb.type}:${m.tmdb.id}`, +m.rating);
  return (ctx.MOVIES || []).filter(m => {
    if (!m || m.id == null || hidden.has(m.id)) return false;
    // faqat saralangan kinolar: o'zbekcha, TMDB bilan moslangan (posteri va keng muqovasi bor) film/multfilm
    if (m.audio !== 'uz' || (m.type !== 'film' && m.type !== 'multfilm') || !m.tmdb || !m.cover) return false;
    if (!String(m.video || '').trim() || !/image\.tmdb\.org/.test(m.poster || '') || !(m.year >= 2000 && m.year <= 2025)) return false;
    const t = String((m.title && m.title.uz) || '').trim();
    if (/qism|fasl|tili|video|^kino|premyera|treyler|admin|nomi|\bHD\b/i.test(t) || !/^[A-Za-z0-9 ‘’ʻʼ'`.,:!?&–—-]{2,50}$/.test(t) || names.has(t.toLowerCase())) return false;
    const rating = +m.rating || byTmdb.get(`${m.tmdb.type}:${m.tmdb.id}`) || 0;
    if (rating < MIN_RATING) return false;
    m.rating = rating;
    names.add(t.toLowerCase());
    return true;
  });
}

const img = u => /^https:\/\//.test(u || '') || /^images\//.test(u || '') ? u : '';

/* Kinolar aralash, lekin barqaror tartibda — hammasi chiqib bo'lmaguncha takrorlanmaydi */
function shuffle(pool) {
  const key = m => crypto.createHash('md5').update('dz' + m.id).digest('hex');
  return pool.slice().sort((a, b) => key(a).localeCompare(key(b)));
}

function build(items, pool, now) {
  const list = shuffle(pool);
  const have = new Set(items.map(n => n.id));
  const today = Math.floor((now + TZ) / DAY);   // Toshkent kuni
  const added = [];
  for (const day of [today, today + 1]) {
    SLOTS.forEach((slot, i) => {
      const at = day * DAY + slot.h * 3600000 - TZ;
      const id = `auto-${new Date(day * DAY).toISOString().slice(0, 10).replace(/-/g, '')}-${String(slot.h).padStart(2, '0')}`;
      if (at <= now || have.has(id)) return;
      const m = list[(day * SLOTS.length + i) % list.length];
      added.push({
        id,
        title: slot.title,
        body: `«${m.title.uz.trim()}» (${m.year}) · ★ ${m.rating.toFixed(1)}. Hoziroq DezoMax’da tomosha qiling!`,
        at: new Date(at).toISOString(),
        url: `movie.html?id=${m.id}`,
        image: img(m.cover || m.hposter),   // yotiq rasm: tik poster berilsa ilova uni muqova ustiga yopishtiradi
        cover: img(m.cover || m.hposter),
        created: new Date(now).toISOString(),
      });
    });
  }
  // eski avtomatik xabarlar 2 kundan keyin o'chiriladi; admin yozganlari qoladi
  const keep = items.filter(n => !String(n.id).startsWith('auto-') || Date.parse(n.at) > now - 2 * DAY);
  return { items: keep.concat(added), added };
}

const data = JSON.parse(fs.readFileSync(FILE, 'utf8'));
const pool = loadPool();
if (pool.length < 20) { console.error(`Kinolar juda kam (${pool.length}) — yozilmadi`); process.exit(1); }
const res = build(data.items || [], pool, Date.now());
console.log(`Kinolar: ${pool.length}; yangi xabarlar: ${res.added.length}`);
for (const n of res.added) console.log(' ', new Date(Date.parse(n.at) + TZ).toISOString().slice(0, 16).replace('T', ' '), '|', n.title, n.body);
if (res.added.length && !process.argv.includes('--dry')) {
  fs.writeFileSync(FILE, JSON.stringify({ updated: new Date().toISOString(), items: res.items }, null, 2) + '\n');
}
