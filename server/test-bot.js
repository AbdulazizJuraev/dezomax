/* server/bot.js sinovi — haqiqiy Telegram chaqirilmaydi (soxta api), katalog: --catalog=fayl yoki kichik namuna.
   node --disable-warning=ExperimentalWarning test-bot.js [--catalog=../bot-catalog.json] */
'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const { DatabaseSync } = require('node:sqlite');
const { createBot } = require('./bot.js');
const { createApp } = require('./server.js');

const file = (process.argv.find(a => a.startsWith('--catalog=')) || '').split('=')[1];
const SAMPLE = {
  genres: { fantasy: 'Fentezi', comedy: 'Komediya', drama: 'Drama' },
  items: [
    { i: 4818, t: 'Garri Potter va Falsafa toshi', r: 'Гарри Поттер и философский камень', k: "Harry Potter and the Philosopher's Stone | Harry Potter", y: 2001, s: 7.9, ty: 'film', g: ['fantasy'], p: 'https://image.tmdb.org/t/p/w500/a.jpg', u: '/film/garri-potter-1-2001-4818.html', a: 1791203815, uz: 1, d: 'Sehrgar bola.' },
    { i: 4817, t: 'Garri Potter va Maxfiy xona', k: 'Harry Potter', y: 2002, s: 7.7, ty: 'film', g: ['fantasy'], p: 'https://image.tmdb.org/t/p/w500/b.jpg', u: '/film/garri-potter-2-2002-4817.html', a: 1791203815, uz: 1 },
    { i: 7, t: 'Yangi yilda to‘y', y: 2024, ty: 'film', g: ['comedy'], p: 'https://i.ytimg.com/vi/x/hq720.jpg', u: '/kino/rn-yangi-yilda-toy.html', a: Math.floor(Date.now() / 1000) - 3600, uz: 1 },
    ...Array.from({ length: 20 }, (_, k) => ({ i: 100 + k, t: 'Drama ' + k, y: 2000 + k, s: 6 + k / 10, ty: 'film', g: ['drama'], p: 'https://x/p.jpg', u: '/film/d-' + k + '.html', a: 1700000000 + k }))
  ]
};
const catalog = file ? JSON.parse(fs.readFileSync(file, 'utf8')) : SAMPLE;

let n = 0;
const ok = name => console.log(`  ✓ ${name} ${++n}`);
const calls = [];
const api = async (method, payload) => { calls.push({ method, payload }); return method === 'getWebhookInfo' ? { ok: true, result: { url: 'https://pay.example/tg/webhook', allowed_updates: ['message'] } } : { ok: true, result: {} }; };
const last = m => calls.filter(c => !m || c.method === m).at(-1);
const db = new DatabaseSync(':memory:');
let clock = Date.parse('2026-12-03T10:00:00Z');
const bot = createBot({ site: 'https://dezomax.uz/', botName: 'dezomaxuserbot', db, api, now: () => clock, webhookSecret: 'shh', fetchCatalog: async () => catalog });
const priv = { id: 42, type: 'private' };

(async () => {
  assert.ok(await bot.loadCatalog() > 2); ok('katalog yuklandi (' + bot.size + ' ta)');

  await bot.handle({ message: { chat: priv, from: { first_name: 'Ali' }, text: '/start' } });
  const menu = last('sendMessage').payload;
  assert.ok(/Ali/.test(menu.text) && menu.reply_markup.inline_keyboard[0][0].web_app.url === 'https://dezomax.uz/'); ok('/start: salom va Mini App tugmasi');

  await bot.handle({ message: { chat: priv, text: 'harry potter' } });
  const lst = last('sendMessage').payload;
  assert.ok(/natija/.test(lst.text) && lst.reply_markup.inline_keyboard.some(r => /Garri Potter/.test(r[0].text))); ok('qidiruv: «harry potter» → Garri Potter ro‘yxati');

  calls.length = 0;
  await bot.handle({ message: { chat: priv, text: 'Garri Potter va Falsafa toshi' } });
  const card = calls.find(c => c.method === 'sendPhoto').payload;
  assert.ok(card.photo && /Falsafa toshi/.test(card.caption) && card.reply_markup.inline_keyboard[0][0].web_app); ok('aniq nom → poster kartasi + «Ko‘rish» (Mini App)');
  assert.ok(/dezomax\.uz\/film\/garri-potter-1-2001-4818\.html/.test(card.reply_markup.inline_keyboard[1][0].url)); ok('karta havolasi — saytdagi kino sahifasi');

  await bot.handle({ message: { chat: priv, text: 'qwertyzxcv' } });
  assert.ok(/topilmadi/.test(last('sendMessage').payload.text)); ok('topilmasa — saytda qidirish taklifi');

  await bot.handle({ message: { chat: { id: -100, type: 'supergroup' }, text: 'harry potter' } });
  assert.ok(!/harry/.test(JSON.stringify(last()))) ; ok('guruhda oddiy matnga javob yo‘q');

  await bot.handle({ callback_query: { id: 'c1', data: 'm:4818', message: { message_id: 5, chat: priv } } });
  assert.equal(last('sendPhoto').payload.photo, catalog.items.find(x => x.i === 4818)?.p); ok('ro‘yxatdan tanlash → karta');

  await bot.handle({ callback_query: { id: 'c2', data: 'l:new:0', message: { message_id: 6, chat: priv } } });
  const ed = last('editMessageText').payload;
  assert.ok(/Yangi/.test(ed.text) && ed.reply_markup.inline_keyboard.length >= 2); ok('«Yangi kinolar» ro‘yxati (sahifalab)');

  await bot.handle({ callback_query: { id: 'c3', data: 'genres', message: { message_id: 6, chat: priv } } });
  const gk = last('editMessageText').payload.reply_markup.inline_keyboard.flat();
  assert.ok(gk.some(b => /^l:g\./.test(b.callback_data))); ok('janrlar tugmalari');

  await bot.handle({ callback_query: { id: 'c4', data: 'rand', message: { message_id: 6, chat: priv } } });
  assert.ok(['sendPhoto', 'sendMessage'].includes(last().method)); ok('tasodifiy kino');

  await bot.handle({ message: { chat: priv, text: '/start film-4818' } });
  assert.ok(/Falsafa/.test(last('sendPhoto').payload.caption)); ok('/start film-ID (ulashilgan havola) → karta');

  await bot.handle({ inline_query: { id: 'iq', query: 'harry potter' } });
  const iq = last('answerInlineQuery').payload;
  assert.ok(iq.results.length >= 2 && iq.results.every(r => r.type === 'article' && r.reply_markup.inline_keyboard[0][0].url)); ok('inline rejim: natijalar + havola tugmasi');

  // obuna va kechki yangiliklar
  await bot.handle({ callback_query: { id: 'c5', data: 'sub', from: { first_name: 'Ali' }, message: { message_id: 7, chat: priv } } });
  assert.ok(/Obuna/.test(last('answerCallbackQuery').payload.text)); ok('yangiliklarga obuna');
  assert.equal(await bot.dailyTick(), 0); ok('18:00 dan oldin yangilik yuborilmaydi');
  clock = Date.parse('2026-12-03T13:05:00Z');   // Toshkent 18:05
  assert.equal(await bot.dailyTick(), 1); ok('18:00 dan keyin obunachiga yuborildi');
  assert.equal(await bot.dailyTick(), 0); ok('bir kunda bir marta');
  await bot.handle({ message: { chat: priv, text: '/news' } });
  assert.ok(/o‘chirildi/.test(last('sendMessage').payload.text)); ok('/news — obunani o‘chirish');

  calls.length = 0;
  await bot.setup();
  assert.ok(calls.some(c => c.method === 'setWebhook' && c.payload.allowed_updates.includes('inline_query'))); ok('setup: webhook tugma va inline uchun yangilandi');
  assert.ok(calls.some(c => c.method === 'setChatMenuButton' && c.payload.menu_button.web_app)); ok('setup: menyu tugmasi — Mini App');

  // server orqali: kirish chiptasi buzilmagan, boshqa xabarlar botga
  const sent = [], tcalls = [];
  const app = createApp({ serviceId: '1', merchantId: '1', secretKey: 'k', googleClientId: 'g', tgBotToken: 'T', tgBotName: 'dezomaxuserbot' },
    { tgSend: async (chatId, text) => sent.push(text), tgApi: async (m, p) => { tcalls.push(m); return { ok: true }; }, fetchCatalog: async () => catalog, log: () => {} });
  await app.bot.loadCatalog();
  const req = body => new Promise(res => {
    const r = { method: 'POST', url: '/tg/webhook', headers: { 'content-type': 'application/json' }, on: (ev, f) => { if (ev === 'data') f(Buffer.from(JSON.stringify(body))); if (ev === 'end') f(); return r; } };
    app.handler(Object.assign(require('node:stream').Readable.from([Buffer.from(JSON.stringify(body))]), { method: 'POST', url: '/tg/webhook', headers: { 'content-type': 'application/json', host: 'x' } }),
      { setHeader() {}, writeHead() {}, end: d => res(d), statusCode: 200 });
  });
  await req({ message: { chat: priv, text: 'harry potter' } });
  assert.ok(tcalls.includes('sendMessage')); ok('server webhook: oddiy matn → bot qidiruvi');

  console.log(`\nHAMMASI O‘TDI — ${n} ta tekshiruv`);
})().catch(e => { console.error('XATO:', e); process.exit(1); });
