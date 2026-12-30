/* ============================================================
   DezoMax — Telegram kanalga avtomatik post (@dezomaxuz)
   ------------------------------------------------------------
   GitHub Actions kuniga 3 marta ishga tushiradi (.github/workflows/tg-post.yml).
   Token faqat GitHub secret'da: TG_BOT_TOKEN (kodda/faylda hech qachon yo'q). Bot kanalda admin bo'lishi kerak.
   Har ishda N ta kino: avval yangi qo'shilganlar, ular tugasa — saytdagi boshqa kinolar (kanal bo'sh qolmasin).
   Faqat o'z sahifasi bor (kino/<sahifa>.html — rasmiy manbadagi) va posterli kinolar. Bir kino ikki marta post qilinmaydi.
   Holat: data/tg-posted.json. Lokal sinov: node tools/tg-post.js --dry
   ============================================================ */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.join(__dirname, '..');
const SITE = 'https://dezomax.uz/';
const CHANNEL = process.env.TG_CHANNEL || '@dezomaxuz';
const TOKEN = process.env.TG_BOT_TOKEN || '';
const DRY = process.argv.includes('--dry') || !TOKEN;
const STATE = path.join(root, 'data', 'tg-posted.json');
const state = (() => { try { return JSON.parse(fs.readFileSync(STATE, 'utf8')); } catch { return { posted: {} }; } })();
const ARG = k => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1];
/* Kuniga N ta post. Faqat Toshkent vaqti bilan 09:00–21:00 (2026-12-30, egasi so'rovi: tunda post chiqmasin).
   tg-post.yml shu oraliqda har 20 daqiqada chaqiradi; bir chaqiruvda ko'pi bilan 3 ta — to'da bo'lib chiqmaydi. */
const DAILY = Number(ARG('daily')) || 0;
const START = 4 * 60, END = 16 * 60, STEP = 20;   // UTC 04:00–16:00 = Toshkent 09:00–21:00
const SLOTS = (END - START) / STEP + 1;
const nowMin = new Date().getUTCHours() * 60 + new Date().getUTCMinutes();
const COUNT = Number(ARG('count')) || (DAILY ? (() => {
  const now = new Date(), today = now.toISOString().slice(0, 10);
  const done = Object.values(state.posted).filter(d => d === today).length;
  if (nowMin < START || nowMin > END) return 0;   // tunda post yo'q (GitHub ishni kechiktirsa ham)
  const mins = nowMin - START;
  const slot = Math.min(SLOTS, Math.max(1, Math.floor(mins / STEP) + 1));
  const due = Math.ceil(DAILY * slot / SLOTS);
  console.log(`kunlik reja: ${DAILY} · bugun chiqqan: ${done} · shu vaqtgacha kerak: ${due}`);
  return Math.max(0, Math.min(3, due - done));
})() : 3);

const ctx = { window: {}, localStorage: { getItem: () => null }, location: { pathname: '/', search: '' }, console };
ctx.window = ctx;
vm.createContext(ctx);
for (const f of ['data.js', 'data-channels.js', 'data-rutube.js', 'data-custom.js', 'seo-pages.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, 'js', f), 'utf8').replace(/^(const|let) /gm, 'var '), ctx, { filename: f });
}
const PAGES = ctx.SEO_PAGES || {};
const GENRES = Object.fromEntries((ctx.GENRES || []).map(g => [g.id, g.uz]));

const esc = s => String(s || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const abs = p => /^https?:\/\//.test(p) ? p : SITE + String(p).replace(/^\//, '');
const typeName = { film: 'Film', serial: 'Serial', multfilm: 'Multfilm' };

/* 2026-12-06: avval faqat SEO_PAGES (kino/<slug>.html, ~3 800 ta qo'lda yasalgan sahifa) dagi kinolar olinardi — Telegram'dan
   yangi yuklangan kinolar u ro'yxatda yo'q, shuning uchun kanalga umuman chiqmay qolgan edi. Endi sitemap'dagi kabi:
   har ko'rinadigan kino (takroriy nusxa va guruh qismlarisiz), manzil — kino/<slug>.html bo'lsa o'sha, bo'lmasa /film/<slug>-<id>.html */
const { moviePath, primaryMovies } = require('./movie-seo.js');
const urlOf = m => SITE + moviePath(m, PAGES).replace(/^\//, '');
const ELIGIBLE = (() => {
  const byId = new Map((ctx.MOVIES || []).filter(m => m && m.id != null).map(m => [m.id, m]));
  for (const m of [...byId.values()]) if (Array.isArray(m.parts) && m.parts.length > 1) for (const id of m.parts) if (id !== m.id) byId.delete(id);
  return new Set(primaryMovies([...byId.values()]).map(m => m.id));
})();
const pool = (ctx.MOVIES || []).filter(m => m && ELIGIBLE.has(m.id) && m.poster && !state.posted[m.id] && m.type !== 'tahlil');
// kanal o'zbek auditoriyasi uchun: har ishda ~2/3 — o'zbek tilidagi kinolar, qolgani — boshqa filmlar (multserial qismlari emas).
// Har guruhda avval yangi qo'shilganlar (7 kun), keyin — aralash (har kuni har xil)
const isUz = m => m.audio === 'uz' || m.lang === 'uz' || m.franchise === 'uzbek';
const order = list => {
  // yangi kinolar (Telegram/admin) — YouTube kanal sinxronidan kelgan videolardan (m.ch) oldin
  const fresh = list.filter(m => m.addedAt && Date.now() - m.addedAt < 7 * 86400000).sort((a, b) => (!b.ch - !a.ch) || b.addedAt - a.addedAt);
  return [...fresh, ...list.filter(m => !fresh.includes(m)).sort(() => Math.random() - 0.5)];
};
const uz = order(pool.filter(isUz));
const other = order(pool.filter(m => !isUz(m) && m.type !== 'multfilm' && !/\d+\s*(?:серия|seriya|-qism)/i.test(m.title?.uz || '')));
const nUz = Math.ceil(COUNT * 2 / 3);
const ONLY = (process.argv.find(a => a.startsWith('--only=')) || '').split('=')[1];   // sinov: aniq bir kino (ID)
const pick = ONLY ? (ctx.MOVIES || []).filter(m => String(m.id) === ONLY)
  : [...uz.slice(0, nUz), ...other.slice(0, COUNT - Math.min(nUz, uz.length))].slice(0, COUNT);

/* ---------- Post ko'rinishi (2026-11-28): bezakli matn, rasm — kinoning o'z posteri ----------
   Premium (custom) emoji yo'q: bot uchun Fragment username kerak. Oddiy emoji va HTML (qalin, kursiv, iqtibos). */
const FRESH = m => m.addedAt && Date.now() - m.addedAt < 7 * 86400000;
const HOOKS = {
  comedy: 'Kulgi va yaxshi kayfiyat kafolatlangan!', romance: 'Sevgi va sadoqat haqida ta’sirli hikoya!',
  action: 'Boshidan oxirigacha hayajon va jang sahnalari!', thriller: 'Sirli voqealar va kutilmagan burilishlar!',
  crime: 'Jinoyat olamidagi keskin voqealar!', detective: 'Sirni oxirigacha topa olasizmi?',
  horror: 'Yuraksizlar uchun emas!', scifi: 'Fantastik olamga sayohat!', fantasy: 'Sehrli olamga sayohat!',
  family: 'Butun oila bilan tomosha qilish uchun!', animation: 'Butun oila bilan tomosha qilish uchun!',
  adventure: 'Unutilmas sarguzashtlar sizni kutmoqda!', war: 'Jasorat va qahramonlik haqida!',
  history: 'Tarixning muhim sahifalari ekranda!', biography: 'Haqiqiy hayot hikoyasi!', drama: 'Hayotiy voqealar va kuchli his-tuyg‘ular!'
};
// kanal nomi qo'shimchasi olib tashlanadi: «Baxt hikoyasi & Sevimli TV!» → «Baxt hikoyasi»
const cleanTitle = m => String(m.title?.uz || m.title?.ru || '').replace(/#\S+/g, '')
  .replace(/[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}‍️]/gu, '')   // emoji — rasmda ☐ bo'lib chiqardi
  .replace(/\s*(?:&|\||-|—)\s*[^&|—-]*\bTV\b!?\s*$/i, '').replace(/\s{2,}/g, ' ').trim();
const langOf = m => isUz(m) ? 'uz' : m.lang === 'ru' || m.audio === 'ru' ? 'ru' : '';
const kindOf = m => m.type === 'serial' ? 'serial' : m.type === 'multfilm' ? 'multfilm' : 'film';
const partsOf = m => (Array.isArray(m.parts) && m.parts.length > 1 ? m.parts.length : 0)
  || +((String(m.desc?.uz || '').match(/(\d+)\s*qism/) || [])[1] || 0);
const genericDesc = d => /to.liq versiyasi|rasmiy .*kanal|kanalidagi o.zbek/i.test(d);
const durText = min => !min ? '' : min >= 60 ? `${Math.floor(min / 60)} soat${min % 60 ? ` ${min % 60} daqiqa` : ''}` : `${min} daqiqa`;
const genreList = m => (m.genres || []).slice(0, 2).map(g => GENRES[g] || g);

// Android ilova — Google Play'dagi sahifasi (2026-11-28: «Ilovamiz» bosilganda Play Market ochilsin)
const PLAY_URL = 'https://play.google.com/store/apps/details?id=uz.dezomax.app';

function caption(m) {
  const url = urlOf(m);
  const k = kindOf(m), lang = langOf(m), title = cleanTitle(m), n = partsOf(m);
  const hook = (m.genres || []).map(g => HOOKS[g]).find(Boolean)
    || (k === 'serial' ? 'Qiziqarli voqealar sizni kutmoqda!' : k === 'multfilm' ? 'Butun oila bilan tomosha qilish uchun!' : 'Kechki tomosha uchun ajoyib tanlov!');
  const head = FRESH(m) ? `🔥 <b>YANGI ${k.toUpperCase()}!</b>` : '⭐ <b>TAVSIYA QILAMIZ!</b>';
  const done = k === 'serial' ? (n ? `✅ <b>${n} ta qismi DezoMax’ga joylandi!</b>` : '✅ <b>Barcha qismlari DezoMax’da!</b>')
    : k === 'multfilm' ? '✅ <b>Multfilm DezoMax’ga joylandi!</b>' : '✅ <b>Filmning to‘liq versiyasi DezoMax’ga joylandi!</b>';
  let d = String(m.desc?.uz || (lang === 'ru' ? m.desc?.ru : '') || '').replace(/\s+/g, ' ').trim();
  if (genericDesc(d)) d = '';
  if (d.length > 300) d = d.slice(0, 297).replace(/\s+\S*$/, '') + '…';
  const info = [
    d ? `🎞 ${esc(d)}` : '',
    m.director ? `🎬 Rejissyor: ${esc(Array.isArray(m.director) ? m.director.join(', ') : m.director)}` : '',
    (m.cast || []).length ? `👥 Rollarda: ${esc(m.cast.slice(0, 3).join(', '))}` : '',
    [m.year ? `📅 ${m.year}` : '', genreList(m).length ? `🎭 ${esc(genreList(m).join(', '))}` : ''].filter(Boolean).join(' · '),
    [durText(m.duration) ? `⏱ ${durText(m.duration)}` : '', lang === 'uz' ? '🇺🇿 O‘zbek tilida' : lang === 'ru' ? '🇷🇺 Rus tilida' : ''].filter(Boolean).join(' · ')
  ].filter(Boolean);
  return `${head}\n\n🎬 <b>«${esc(title)}»</b>\n<i>${esc(hook)}</i>\n\n${done}\n\n` +
    (info.length ? `<blockquote>${info.join('\n')}</blockquote>\n\n` : '') +
    // tugmalar yo'q (2026-11-28) — kino sahifasiga shu qator olib boradi
    `▶️ <b><a href="${url}">Hoziroq DezoMax’da bepul tomosha qiling!</a></b>\n\n` +
    `📲 Ilovamiz: <a href="${PLAY_URL}">Google Play</a> | 🌐 <a href="${SITE}">dezomax.uz</a>\n📣 Kanalimiz: ${esc(CHANNEL)}`;
}

/* Repodagi .webp poster → JPEG bufer (Python Pillow; tg-post.yml o'rnatadi). Boshqa holatda null — havola bilan yuboriladi */
function webpToJpeg(src) {
  if (!src || /^https?:/.test(src) || !/\.webp$/i.test(src)) return null;
  const file = path.join(root, String(src).replace(/^\//, ''));
  if (!fs.existsSync(file)) return null;
  const { execFileSync } = require('child_process');
  const code = 'import sys,io;from PIL import Image;b=io.BytesIO();Image.open(sys.argv[1]).convert("RGB").save(b,"JPEG",quality=92);sys.stdout.buffer.write(b.getvalue())';
  for (const py of process.platform === 'win32' ? ['python', 'py'] : ['python3', 'python']) {
    try { return execFileSync(py, ['-c', code, file], { maxBuffer: 1 << 26, timeout: 30000, stdio: ['ignore', 'pipe', 'ignore'] }); }
    catch (e) { if (e.code !== 'ENOENT') return null; }
  }
  return null;
}

async function send(m) {
  const url = urlOf(m);
  // rasm — faqat kinoning o'z posteri, qo'shimcha bezaksiz (2026-11-28, foydalanuvchi so'rovi)
  const body = {
    chat_id: CHANNEL, photo: abs(m.vposter || m.hposter || m.poster), caption: caption(m), parse_mode: 'HTML'
  };
  if (DRY) { console.log('— (sinov) —\n' + body.caption + '\n' + url + '\nrasm: ' + body.photo + '\n'); return true; }
  const call = (method, b) => fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  const jpg = webpToJpeg(m.vposter || m.hposter || m.poster);
  let r;
  if (jpg) {   // saytdagi WebP poster — o'sha rasmning o'zi, JPEG qilib yuklanadi (Telegram WebP havolani har doim ham olmaydi)
    const fd = new FormData();
    fd.append('chat_id', CHANNEL); fd.append('caption', body.caption); fd.append('parse_mode', 'HTML');
    fd.append('photo', new Blob([jpg], { type: 'image/jpeg' }), 'poster.jpg');
    r = await fetch(`https://api.telegram.org/bot${TOKEN}/sendPhoto`, { method: 'POST', body: fd });
    if (!(await r.clone().json().catch(() => ({}))).ok) r = await call('sendPhoto', body);
  } else r = await call('sendPhoto', body);
  let j = await r.json().catch(() => ({}));
  // Telegram posterni yuklay olmasa (masalan RuTube rasm serveri) — rasmsiz: matn + sahifa havolasi (oldindan ko'rinishi bilan)
  if (!j.ok && /HTTP URL content|wrong file|IMAGE_PROCESS|photo/i.test(j.description || '')) {
    r = await call('sendMessage', { chat_id: CHANNEL, text: `${body.caption}\n\n${url}`, parse_mode: 'HTML' });
    j = await r.json().catch(() => ({}));
  }
  if (!j.ok) {
    console.log(`✗ ${m.title?.uz}: ${j.description || r.status}`);
    // diagnostika (bir marta): token qaysi botniki, kanal topiladimi — token chiqarilmaydi
    if (!send.diag) {
      send.diag = true;
      const me = await fetch(`https://api.telegram.org/bot${TOKEN}/getMe`).then(x => x.json()).catch(() => ({}));
      const ch = await fetch(`https://api.telegram.org/bot${TOKEN}/getChat?chat_id=${encodeURIComponent(CHANNEL)}`).then(x => x.json()).catch(() => ({}));
      console.log(`  diagnostika: token — @${me.result?.username || '?'} (${me.result?.first_name || ''}); kanal ${CHANNEL}: ${ch.ok ? `${ch.result.title} (${ch.result.type})` : ch.description}`);
    }
    return false;
  }
  console.log(`✓ ${m.title?.uz}`);
  return true;
}

// tools/tg-refresh.js eski postlarni shu matn bilan yangilaydi (2026-11-28)
module.exports = { caption, webpToJpeg, MOVIES: ctx.MOVIES || [], PAGES, abs, CHANNEL, TOKEN };

if (require.main === module) (async () => {
  if (!COUNT) { console.log('bu soatga post kerak emas (kunlik reja bajarilgan)'); return; }
  if (!TOKEN) console.log('TG_BOT_TOKEN yo‘q — sinov rejimi (hech narsa yuborilmaydi)');
  let ok = 0;
  // tarmoq uzilishi (GitHub runner → api.telegram.org ETIMEDOUT, 2026-12-06) butun ishni to'xtatmasin: 3 marta urinish,
  // holat har postdan keyin yoziladi (yarmida tushsa ham chiqqanlari takrorlanmaydi)
  const trySend = async m => { for (let i = 1; i <= 3; i++) { try { return await send(m); } catch (e) { console.log(`  tarmoq xatosi (${i}/3): ${e.cause?.code || e.message}`); await new Promise(r => setTimeout(r, 10000 * i)); } } return false; };
  for (const m of pick) {
    if (await trySend(m)) { ok++; if (!DRY) { state.posted[m.id] = new Date().toISOString().slice(0, 10); fs.writeFileSync(STATE, JSON.stringify(state) + '\n'); } }
    await new Promise(r => setTimeout(r, 1500));
  }
  if (!DRY) fs.writeFileSync(STATE, JSON.stringify(state) + '\n');
  console.log(`${ok}/${pick.length} ta post · navbatda yana ${pool.length - pick.length} ta kino`);
  if (!DRY && pick.length && !ok) process.exit(1);
})();
