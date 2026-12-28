/* Avtomatik sinov: node server/test.js
   Haqiqiy kalit ishlatilmaydi — sinov uchun uydirma kalit. Google tekshiruvi soxta (faqat sinovda). */
'use strict';
const http = require('node:http');
const assert = require('node:assert/strict');
const { createApp, md5 } = require('./server.js');

const sent = [];   // botdan yuborilgan xabarlar (sinovda haqiqiy Telegram chaqirilmaydi)
const cfg = { serviceId: '1', merchantId: '2', secretKey: 'TEST_SECRET_NOT_REAL', googleClientId: 'x', origins: ['http://localhost:5577'],
  returnUrl: 'https://example.test/back', tgBotToken: 'TEST_BOT_TOKEN', tgBotName: 'DezoTestBot', tgWebhookSecret: 'shh', adminUids: ['google_adm'] };
// Google Play API soxtasi: tokenlar shu jadvaldan o'qiladi, tasdiqlashlar yoziladi
const playSubs = {}, playAcks = [];
const fakePlay = { get: async t => { if (!playSubs[t]) throw new Error('Play 404'); return playSubs[t]; }, ack: async (p, t) => { playAcks.push(t); } };
const app = createApp(cfg, { play: fakePlay, tgSend: async (chatId, text) => { sent.push({ chatId, text }); }, verifyGithub: async t => t === 'ghp_TESTADMINTOKEN_0000000000', verifyGoogle: async t => { if (!t.startsWith('ok:')) throw new Error('bad'); return { sub: t.slice(3), email: t.slice(3) + '@x.test', name: 'T' }; } });
const server = http.createServer(app.handler);

let base;
const call = async (method, path, { body, token, form, origin } = {}) => {
  const headers = {};
  if (token) headers.authorization = 'Bearer ' + token;
  if (origin) headers.origin = origin;
  let data;
  if (form) { headers['content-type'] = 'application/x-www-form-urlencoded'; data = new URLSearchParams(form).toString(); }
  else if (body) { headers['content-type'] = 'application/json'; data = JSON.stringify(body); }
  const r = await fetch(base + path, { method, headers, body: data });
  return { status: r.status, json: await r.json().catch(() => null), headers: r.headers };
};

const S = cfg.secretKey;
const prep = (o, amount, extra = {}) => {
  const p = { click_trans_id: '111', service_id: '1', click_paydoc_id: '9', merchant_trans_id: String(o), amount, action: '0', error: '0', error_note: '', sign_time: '2026-09-19 12:00:00', ...extra };
  p.sign_string = extra.sign_string || md5(`${p.click_trans_id}${p.service_id}${S}${p.merchant_trans_id}${p.amount}${p.action}${p.sign_time}`);
  return p;
};
const comp = (o, prepId, amount, extra = {}) => {
  const p = { click_trans_id: '111', service_id: '1', click_paydoc_id: '9', merchant_trans_id: String(o), merchant_prepare_id: String(prepId), amount, action: '1', error: '0', error_note: '', sign_time: '2026-09-19 12:01:00', ...extra };
  p.sign_string = extra.sign_string || md5(`${p.click_trans_id}${p.service_id}${S}${p.merchant_trans_id}${p.merchant_prepare_id}${p.amount}${p.action}${p.sign_time}`);
  return p;
};

(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  base = 'http://127.0.0.1:' + server.address().port;
  let n = 0; const ok = (name) => console.log('  ✓', name, ++n);

  // --- kirish ---
  assert.equal((await call('POST', '/api/login', { body: { idToken: 'bad' } })).status, 401); ok('soxta Google token rad etildi');
  assert.equal((await call('GET', '/api/me')).status, 401); ok('tokensiz /api/me rad etildi');
  const login = (await call('POST', '/api/login', { body: { idToken: 'ok:u1' } })).json;
  assert.ok(login.token && login.balance === 0); ok('kirish, balans 0');
  const tk = login.token;

  // --- buyurtma ---
  assert.equal((await call('POST', '/api/order', { token: tk, body: { amount: 10 } })).status, 400); ok('kichik summa rad etildi');
  assert.equal((await call('POST', '/api/order', { token: tk, body: { amount: 99999999 } })).status, 400); ok('juda katta summa rad etildi');
  const order = (await call('POST', '/api/order', { token: tk, body: { amount: 29000 } })).json;
  const u = new URL(order.url);
  assert.equal(u.hostname, 'my.click.uz'); assert.equal(u.searchParams.get('transaction_param'), String(order.orderId));
  assert.equal(u.searchParams.get('service_id'), '1'); assert.equal(u.searchParams.get('amount'), '29000'); ok('Click havolasi to‘g‘ri');
  assert.ok(!order.url.includes(S)); ok('havolada maxfiy kalit yo‘q');
  const id = order.orderId;

  // --- Click Prepare ---
  const bad = await call('POST', '/click/prepare', { form: prep(id, '29000.00', { sign_string: 'x'.repeat(32) }) });
  assert.equal(bad.json.error, -1); ok('noto‘g‘ri imzo → -1');
  assert.equal((await call('POST', '/click/prepare', { form: prep(id, '1000.00') })).json.error, -2); ok('noto‘g‘ri summa → -2');
  assert.equal((await call('POST', '/click/prepare', { form: prep(999, '29000.00') })).json.error, -5); ok('yo‘q buyurtma → -5');
  assert.equal((await call('POST', '/click/prepare', { form: prep(id, '29000.00', { action: '5' }) })).json.error, -3); ok('noto‘g‘ri action → -3');
  const p1 = (await call('POST', '/click/prepare', { form: prep(id, '29000.00') })).json;
  assert.equal(p1.error, 0); assert.equal(p1.merchant_prepare_id, id); ok('Prepare muvaffaqiyatli');
  assert.equal((await call('POST', '/click/prepare', { form: prep(id, '29000.00') })).json.error, 0); ok('Prepare takrori xavfsiz');
  assert.equal((await call('GET', '/api/me', { token: tk })).json.balance, 0); ok('Prepare balansni o‘zgartirmadi');

  // --- Click Complete ---
  assert.equal((await call('POST', '/click/complete', { form: comp(id, id, '29000.00', { sign_string: 'y'.repeat(32) }) })).json.error, -1); ok('Complete: noto‘g‘ri imzo → -1');
  assert.equal((await call('POST', '/click/complete', { form: comp(id, 77, '29000.00') })).json.error, -6); ok('Complete: noto‘g‘ri prepare_id → -6');
  assert.equal((await call('POST', '/click/complete', { form: comp(id, id, '5000.00') })).json.error, -2); ok('Complete: noto‘g‘ri summa → -2');
  const c1 = (await call('POST', '/click/complete', { form: comp(id, id, '29000.00') })).json;
  assert.equal(c1.error, 0); assert.equal(c1.merchant_confirm_id, id); ok('Complete muvaffaqiyatli');
  assert.equal((await call('POST', '/click/complete', { form: comp(id, id, '29000.00') })).json.error, -4); ok('Complete takrori → -4 (pul ikki marta qo‘shilmaydi)');
  assert.equal((await call('POST', '/click/prepare', { form: prep(id, '29000.00') })).json.error, -4); ok('to‘langan buyurtmaga Prepare → -4');
  const me = (await call('GET', '/api/me', { token: tk })).json;
  assert.equal(me.balance, 29000); assert.equal(me.payments.length, 1); assert.equal(me.payments[0].kind, 'topup'); ok('balans 29 000, to‘lov tarixda');

  // --- Click bekor qilsa ---
  const o2 = (await call('POST', '/api/order', { token: tk, body: { amount: 10000 } })).json.orderId;
  await call('POST', '/click/prepare', { form: prep(o2, '10000.00', { click_trans_id: '222' }) });
  const cc = (await call('POST', '/click/complete', { form: comp(o2, o2, '10000.00', { click_trans_id: '222', error: '-5017' }) })).json;
  assert.equal(cc.error, -9); assert.equal((await call('GET', '/api/me', { token: tk })).json.balance, 29000); ok('Click bekor qilsa → -9, pul qo‘shilmadi');

  // --- sarflash ---
  assert.equal((await call('POST', '/api/spend', { token: tk, body: { amount: 49000, kind: 'plan', plan: 'premium', days: 30 } })).status, 402); ok('yetarli bo‘lmasa sarflash rad etildi');
  const sp = (await call('POST', '/api/spend', { token: tk, body: { amount: 29000, kind: 'plan', plan: 'standard', days: 30 } })).json;
  assert.equal(sp.balance, 0); ok('sarflash: balans 0');
  assert.equal((await call('POST', '/api/spend', { token: tk, body: { amount: 1 } })).status, 402); ok('manfiy balansga tushmaydi');
  const hist = (await call('GET', '/api/me', { token: tk })).json.payments;
  assert.equal(hist.length, 2); assert.equal(hist[0].amount, -29000); ok('tarixda sarf ko‘rinadi');

  // --- boshqa foydalanuvchi ---
  const t2 = (await call('POST', '/api/login', { body: { idToken: 'ok:u2' } })).json.token;
  assert.equal((await call('GET', '/api/me', { token: t2 })).json.balance, 0); ok('boshqa foydalanuvchi balansini ko‘rmaydi');

  // --- CORS ---
  const c = await call('GET', '/health', { origin: 'http://localhost:5577' });
  assert.equal(c.headers.get('access-control-allow-origin'), 'http://localhost:5577'); ok('CORS: ruxsat etilgan manzil');
  const c2 = await call('GET', '/health', { origin: 'https://evil.test' });
  assert.equal(c2.headers.get('access-control-allow-origin'), null); ok('CORS: begona manzil rad etildi');

  // --- Telegram orqali tasdiqlash ---
  const st = (await call('POST', '/api/tg/start')).json;
  assert.ok(st.ticket && st.link === 'https://t.me/DezoTestBot?start=' + st.ticket); ok('Telegram: chipta va bot havolasi');
  assert.equal((await call('POST', '/tg/webhook', { body: { message: { chat: { id: 55 }, text: '/start ' + st.ticket } } })).status, 401); ok('webhook: maxfiy kalitsiz rad etildi');

  const hook = body => fetch(base + '/tg/webhook', { method: 'POST', headers: { 'content-type': 'application/json', 'x-telegram-bot-api-secret-token': 'shh' }, body: JSON.stringify(body) }).then(r => r.json());
  await hook({ message: { chat: { id: 55 }, from: { first_name: 'Ali' }, text: '/start ' + st.ticket } });
  const code = (sent.at(-1).text.match(/(\d{6})/) || [])[1];
  assert.ok(code && code.length === 6); ok('bot 6 xonali kod yubordi');
  assert.equal((await call('POST', '/api/tg/verify', { body: { ticket: st.ticket, code: code === '000000' ? '111111' : '000000' } })).status, 400); ok('notogri kod rad etildi');
  const v = (await call('POST', '/api/tg/verify', { body: { ticket: st.ticket, code } })).json;
  assert.ok(v.token && v.uid === 'tg_55' && v.balance === 0); ok('togri kod -> sessiya ochildi');
  assert.equal((await call('POST', '/api/tg/verify', { body: { ticket: st.ticket, code } })).status, 400); ok('kod ikkinchi marta ishlamaydi');
  assert.equal((await call('GET', '/api/me', { token: v.token })).json.uid, 'tg_55'); ok('Telegram sessiyasi bilan /api/me ishlaydi');
  const st2 = (await call('POST', '/api/tg/start')).json;
  await hook({ message: { chat: { id: 77 }, from: { first_name: 'B' }, text: '/start ' + st2.ticket } });
  const code2 = (sent.at(-1).text.match(/(\d{6})/) || [])[1];
  for (let i = 0; i < 5; i++) await call('POST', '/api/tg/verify', { body: { ticket: st2.ticket, code: code2 === '999999' ? '888888' : '999999' } });
  assert.equal((await call('POST', '/api/tg/verify', { body: { ticket: st2.ticket, code: code2 } })).status, 400); ok('5 marta xato -> chipta bloklandi');
  assert.ok(!sent.some(m => /TEST_BOT_TOKEN/.test(m.text))); ok('bot xabarida token yoq');


  // --- televizorga QR bilan kirish ---
  const tv = (await call('POST', '/api/tv/start', { body: {} })).json;
  assert.ok(/^[A-Z2-9]{8}$/.test(tv.code) && tv.secret); ok('TV: kod berildi');
  assert.equal((await call('POST', '/api/tv/poll', { body: { secret: tv.secret } })).json.pending, true); ok('TV: tasdiqlanmaguncha kutadi');
  assert.equal((await call('POST', '/api/tv/approve', { body: { code: tv.code } })).status, 401); ok('TV: tokensiz tasdiqlab bo‘lmaydi');
  assert.equal((await call('POST', '/api/tv/approve', { token: tk, body: { code: tv.code } })).status, 200); ok('TV: telefon tasdiqladi');
  assert.equal((await call('POST', '/api/tv/approve', { token: tk, body: { code: tv.code } })).status, 404); ok('TV: kod ikkinchi marta o‘tmaydi');
  const tvs = (await call('POST', '/api/tv/poll', { body: { secret: tv.secret } })).json;
  assert.equal((await call('GET', '/api/me', { token: tvs.token })).json.uid, tvs.uid); ok('TV: sessiya ochildi');
  assert.equal((await call('POST', '/api/tv/poll', { body: { secret: tv.secret } })).status, 410); ok('TV: token bir marta beriladi');

  // --- like/dislike va izohlar ---
  const s0 = (await call('GET', '/social?movie=42')).json;
  assert.deepEqual([s0.likes, s0.dislikes, s0.mine, s0.total, s0.comments.length], [0, 0, 0, 0, 0]); ok('ijtimoiy: bo‘sh holat, tokensiz ochiq');
  assert.equal((await call('GET', '/social?movie=abc')).status, 400); ok('ijtimoiy: noto‘g‘ri kino ID rad etildi');
  assert.equal((await call('POST', '/api/react', { body: { movie: 42, value: 1 } })).status, 401); ok('like: tokensiz rad etildi');
  const gid = 'a'.repeat(32);
  let g = (await call('POST', '/api/react', { body: { movie: 77, value: 1, guest: gid } }));
  assert.equal(g.status, 200); assert.equal(g.json.likes, 1);
  g = (await call('POST', '/api/react', { body: { movie: 77, value: 1, guest: gid } })); assert.equal(g.json.likes, 1);
  g = (await call('POST', '/api/react', { body: { movie: 77, value: 0, guest: gid } })); assert.equal(g.json.likes, 0);
  assert.equal((await call('POST', '/api/comment', { body: { movie: 77, text: 'salom', guest: gid } })).status, 401);
  ok('like: mehmon qo‘ydi va bekor qildi, izoh yoza olmaydi');
  assert.equal((await call('POST', '/api/react', { token: tk, body: { movie: 42, value: 5 } })).status, 400); ok('like: noto‘g‘ri qiymat rad etildi');
  let rr = (await call('POST', '/api/react', { token: tk, body: { movie: 42, value: 1 } })).json;
  assert.deepEqual([rr.likes, rr.dislikes, rr.mine], [1, 0, 1]); ok('like qo‘yildi');
  rr = (await call('POST', '/api/react', { token: v.token, body: { movie: 42, value: -1 } })).json;
  assert.deepEqual([rr.likes, rr.dislikes], [1, 1]); ok('boshqa foydalanuvchi dislike');
  rr = (await call('POST', '/api/react', { token: tk, body: { movie: 42, value: -1 } })).json;
  assert.deepEqual([rr.likes, rr.dislikes], [0, 2]); ok('like → dislike ga almashdi (ikki marta sanalmaydi)');
  rr = (await call('POST', '/api/react', { token: tk, body: { movie: 42, value: 0 } })).json;
  assert.deepEqual([rr.likes, rr.dislikes], [0, 1]); ok('baho bekor qilindi');
  assert.equal((await call('GET', '/social?movie=42', { token: v.token })).json.mine, -1); ok('o‘z bahosi qaytadi');

  assert.equal((await call('POST', '/api/comment', { body: { movie: 42, text: 'salom' } })).status, 401); ok('izoh: tokensiz rad etildi');
  assert.equal((await call('POST', '/api/comment', { token: tk, body: { movie: 42, text: ' ' } })).status, 400); ok('izoh: bo‘sh matn rad etildi');
  const cm = (await call('POST', '/api/comment', { token: tk, body: { movie: 42, text: 'Zo‘r kino!\n\n\n\n<b>a</b>​' } })).json;
  assert.equal(cm.text, 'Zo‘r kino!\n\n<b>a</b>'); assert.equal(cm.name, 'T'); ok('izoh saqlandi, ortiqcha qator/ko‘rinmas belgi tozalandi');
  const longc = (await call('POST', '/api/comment', { token: v.token, body: { movie: 42, text: 'x'.repeat(5000) } })).json;
  assert.equal(longc.text.length, 1000); ok('izoh 1000 belgigacha qisqartirildi');
  const sc = (await call('GET', '/social?movie=42', { token: v.token })).json;
  assert.equal(sc.total, 2); assert.equal(sc.comments[0].id, longc.id);
  assert.ok(sc.comments.find(c => c.id === cm.id && !c.mine && !c.canDelete)); ok('izohlar yangi birinchi, begona izohni o‘chira olmaydi');
  assert.equal((await call('POST', '/api/comment/delete', { token: v.token, body: { id: cm.id } })).status, 403); ok('begona izohni o‘chirish rad etildi');
  assert.equal((await call('POST', '/api/comment/delete', { token: tk, body: { id: cm.id } })).status, 200); ok('o‘z izohini o‘chirdi');
  const adm = (await call('POST', '/api/login', { body: { idToken: 'ok:adm' } })).json.token;
  assert.equal((await call('GET', '/social?movie=42', { token: adm })).json.comments[0].canDelete, true); ok('admin istalgan izohni o‘chira oladi');
  assert.equal((await call('POST', '/api/comment/delete', { token: adm, body: { id: longc.id } })).status, 200);
  assert.equal((await call('GET', '/social?movie=42')).json.total, 0); ok('admin o‘chirdi, ro‘yxat bo‘sh');
  assert.equal((await call('GET', '/social?movie=43')).json.likes, 0); ok('baholar kino bo‘yicha alohida');

  // --- ko'rishlar ---
  assert.equal((await call('POST', '/view', { body: { movie: 'x' } })).status, 400); ok('ko‘rish: noto‘g‘ri kino ID rad etildi');
  assert.equal((await call('POST', '/view', { body: { movie: 77 } })).json.views, 1); ok('ko‘rish sanaldi (tokensiz)');
  assert.equal((await call('POST', '/view', { body: { movie: 77 } })).json.views, 1); ok('o‘sha IP 6 soat ichida qayta sanalmaydi');
  assert.equal((await call('GET', '/social?movie=77')).json.views, 1); ok('ko‘rishlar /social da qaytadi');
  // --- TOP (kunlik / haftalik / oylik) ---
  let top = (await call('GET', '/top?days=1')).json;
  assert.equal(top.days, 1); assert.deepEqual(top.items[0], { movie: 77, views: 1 }); ok('TOP kunlik: bugungi ko‘rish bor');
  assert.deepEqual((await call('GET', '/top?days=30')).json.items[0], { movie: 77, views: 1 }); ok('TOP oylik');
  assert.equal((await call('GET', '/top?days=all')).json.days, 'all'); ok('TOP hamma vaqt');
  assert.equal((await call('GET', '/top?days=5')).json.days, 1); ok('TOP: noma’lum davr — kunlik');
  // --- qurilmalar ---
  const pc = (await call('POST', '/api/login', { body: { idToken: 'ok:dv', device: { id: 'dpc0001', os: 'Windows', app: 'Chrome', type: 'desktop' } } })).json.token;
  const ph = (await call('POST', '/api/login', { body: { idToken: 'ok:dv', device: { id: 'dph0001', os: 'Android', app: 'DezoMax App<script>', type: 'phone' } } })).json.token;
  let dl = (await call('GET', '/api/devices', { token: pc })).json.devices;
  assert.equal(dl.length, 2); assert.ok(dl[0].current && dl[0].id === 'dpc0001'); assert.equal(dl[1].app, 'DezoMax Appscript'); ok('ikki qurilma ko‘rinadi, joriysi birinchi, nom tozalangan');
  const ph2 = (await call('POST', '/api/login', { body: { idToken: 'ok:dv', device: { id: 'dph0001', os: 'Android', app: 'DezoMax App', type: 'phone' } } })).json.token;
  assert.equal((await call('GET', '/api/devices', { token: ph2 })).json.devices.length, 2); ok('o‘sha qurilmadan qayta kirish — yangi qator emas');
  assert.equal((await call('GET', '/api/me', { token: ph })).status, 401); ok('qayta kirishda shu qurilmaning eski sessiyasi yopildi');
  assert.equal((await call('POST', '/api/devices/remove', { token: pc, body: { id: 'dpc0001' } })).status, 400); ok('joriy qurilmani o‘chirib bo‘lmaydi');
  dl = (await call('POST', '/api/devices/remove', { token: pc, body: { id: 'dph0001' } })).json.devices;
  assert.equal(dl.length, 1); assert.equal((await call('GET', '/api/me', { token: ph2 })).status, 401); ok('telefon akkauntdan chiqarildi');
  const old = (await call('POST', '/api/login', { body: { idToken: 'ok:dv' } })).json.token;   // qurilma ma'lumotisiz (eski sayt)
  dl = (await call('POST', '/api/device', { token: old, body: { device: { id: 'dtab001', os: 'iOS', app: 'Safari', type: 'phone' } } })).json.devices;
  assert.ok(dl.find(d => d.current && d.id === 'dtab001' && d.os === 'iOS')); ok('eski sessiya qurilmasini keyin yozish mumkin');
  assert.equal((await call('GET', '/api/devices', { token: tk })).json.devices.every(d => d.id !== 'dpc0001'), true); ok('boshqa akkaunt qurilmalari ko‘rinmaydi');
  dl = (await call('POST', '/api/device', { token: old, body: { device: { id: 'dtab001', os: 'Android', app: 'Chrome', model: 'SM-A515F', type: 'phone' } } })).json.devices;
  const old2 = (await call('POST', '/api/login', { body: { idToken: 'ok:dv' } })).json.token;   // yana bitta «eski kirish»
  dl = (await call('GET', '/api/devices', { token: old })).json.devices;
  const oldRow = dl.find(d => /^s[0-9a-f]{12}$/.test(d.id));
  assert.ok(oldRow);
  dl = (await call('POST', '/api/devices/remove', { token: old, body: { id: oldRow.id } })).json.devices;
  assert.ok(!dl.find(d => d.id === oldRow.id)); assert.equal((await call('GET', '/api/me', { token: old2 })).status, 401); ok('«eski kirish» qatorini chiqarish ishlaydi');
  dl = (await call('POST', '/api/device', { token: old, body: { device: { id: 'dtab001', os: 'Android', app: 'Chrome', model: 'SM-A515F', type: 'phone' } } })).json.devices;
  const me1 = dl.find(d => d.current);
  assert.equal(me1.model, 'SM-A515F'); assert.ok(me1.ip && me1.lastSeen); ok('qurilma modeli, IP va oxirgi faollik saqlanadi');
  // --- Admin: izohlarni boshqarish (GitHub token bilan) ---
  const gh = async (method, path, body, tok = 'ghp_TESTADMINTOKEN_0000000000') => {
    const r = await fetch(base + path, { method, headers: { authorization: 'GitHub ' + tok, 'content-type': 'application/json', origin: 'https://dezocloud.uz' }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, json: await r.json().catch(() => null), headers: r.headers };
  };
  assert.equal((await call('GET', '/admin/comments')).status, 401); ok('admin izohlar: tokensiz rad etildi');
  assert.equal((await gh('GET', '/admin/comments', null, 'ghp_BOSHQA_TOKEN_000000000000')).status, 401); ok('admin izohlar: yozish huquqisiz token rad etildi');
  const ac1 = (await call('POST', '/api/comment', { token: tk, body: { movie: 77, text: 'Admin sinovi uchun izoh' } })).json;
  const ac2 = (await call('POST', '/api/comment', { token: tk, body: { movie: 77, text: 'Reklama t.me/xxx' } })).json;
  let al = await gh('GET', '/admin/comments');
  assert.equal(al.status, 200); assert.equal(al.headers.get('access-control-allow-origin'), '*');
  assert.ok(al.json.items.find(c => c.id === ac2.id && c.movie === 77 && !c.hidden)); assert.ok(al.json.counts.all >= 2 && al.json.counts.new >= 2);
  assert.ok(al.json.top.find(t => t.movie === 77 && t.n === 2)); ok('admin izohlar: ro‘yxat, sonlar va top');
  assert.equal((await gh('GET', '/admin/comments?q=' + encodeURIComponent('t.me'))).json.items.length, 1); ok('admin izohlar: qidiruv');
  { const it = al.json.items.find(c => c.id === ac2.id);
    assert.ok(it.ip && it.device && typeof it.device.os === 'string' && it.approx === false); ok('admin izohlar: IP va qurilma yozildi'); }
  assert.equal((await gh('POST', '/admin/comment', { id: ac2.id, action: 'hide' })).status, 200);
  assert.ok(!(await call('GET', '/social?movie=77')).json.comments.find(c => c.id === ac2.id));
  assert.ok((await gh('GET', '/admin/comments?f=hidden')).json.items.find(c => c.id === ac2.id)); ok('admin izohni yashirdi — saytda ko‘rinmaydi');
  await gh('POST', '/admin/comment', { id: ac2.id, action: 'show' });
  assert.ok((await call('GET', '/social?movie=77&u=1')).json.comments.find(c => c.id === ac2.id)); ok('admin izohni qaytardi');
  assert.equal((await gh('POST', '/admin/comment', { id: ac1.id, action: 'delete' })).status, 200);
  assert.equal((await gh('POST', '/admin/comment', { id: ac1.id, action: 'hide' })).status, 404); ok('admin izohni butunlay o‘chirdi');
  assert.equal((await gh('POST', '/admin/comment', { id: ac2.id, action: 'xyz' })).status, 400); ok('admin: noto‘g‘ri amal — 400');
  // --- DezoMax haqida fikr (fikr.html) ---
  const fb = (body, token) => fetch(base + '/feedback', { method: 'POST', headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) }).then(async r => ({ status: r.status, json: await r.json(), cors: r.headers.get('access-control-allow-origin') }));
  assert.equal((await fb({ text: 'ab' })).status, 400); ok('fikr: juda qisqa matn rad etildi');
  const f1 = await fb({ text: 'Sayt juda zo‘r, lekin qidiruv sekin', kind: 'taklif', rating: 4, name: 'Ali', contact: '@ali', src: 'app' });
  assert.equal(f1.status, 200); assert.equal(f1.cors, '*'); ok('fikr: kirmagan foydalanuvchi yubordi');
  await new Promise(r => setTimeout(r, 5));
  const f2 = await fb({ text: 'Pleyer ba’zan qotadi', kind: 'yomon', rating: 9, name: 'boshqa ism' }, tk);
  assert.equal(f2.status, 200);
  assert.equal((await fb({ text: 'uchinchi fikr shu daqiqada' })).status, 429); ok('fikr: daqiqada 3 tadan ko‘p — 429');
  const fl = (await gh('GET', '/admin/comments?f=feedback')).json;
  const g1 = fl.items.find(c => c.id === f1.json.id), g2 = fl.items.find(c => c.id === f2.json.id);
  assert.ok(g1 && g1.movie === 0 && g1.kind === 'taklif' && g1.rating === 4 && g1.contact === '@ali' && g1.src === 'app' && g1.name === 'Ali' && g1.uid === 'guest');
  assert.ok(g2 && g2.kind === 'boshqa' && g2.rating === null && g2.src === 'web' && g2.name !== 'boshqa ism');
  assert.equal(fl.items.every(c => c.movie === 0), true); assert.ok(fl.counts.feedback >= 2 && fl.counts.feedbackNew >= 2); ok('fikr: admin «Fikrlar»da, noto‘g‘ri tur/baho tozalandi, kirgan foydalanuvchi ismi');
  assert.ok(!(await gh('GET', '/admin/comments')).json.top.find(t => t.movie === 0)); ok('fikr «Ko‘p muhokama qilingan»ga kirmaydi');
  // --- kino shikoyati: Google kirish + skrinshot + telefon modeli ---
  {
    const post = (body, token, ip) => fetch(base + '/feedback', { method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip, ...(token ? { authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) }).then(async r => ({ status: r.status, json: await r.json() }));
    const jpg = Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xE0]), Buffer.alloc(40000, 7)]);
    const body = { text: 'Shikoyat: Nomaqbul kontent\nKino: X (#5)', kind: 'xato', report: true, shot: 'data:image/jpeg;base64,' + jpg.toString('base64'), device: { id: 'dabc12345', os: 'Android', app: 'Chrome', model: 'SM-A155F', type: 'phone' } };
    assert.equal((await post(body, null, '10.9.0.1')).status, 401); ok('shikoyat: kirmagan — 401');
    assert.equal((await post({ ...body, shot: '' }, tk, '10.9.0.2')).status, 400); ok('shikoyat: skrinshotsiz — 400');
    const r = await post(body, tk, '10.9.0.3');
    assert.equal(r.status, 200);
    const it = (await gh('GET', '/admin/comments?f=feedback')).json.items.find(c => c.id === r.json.id);
    assert.ok(it.shot && it.device.model === 'SM-A155F' && it.uid !== 'guest'); ok('shikoyat: skrinshot va model adminda');
    const adm = () => fetch(base + '/admin/shot?id=' + r.json.id, { headers: { authorization: 'GitHub ghp_TESTADMINTOKEN_0000000000' } });
    const img = await adm();
    assert.equal(img.status, 200); assert.ok(Buffer.from(await img.arrayBuffer()).equals(jpg)); ok('shikoyat rasmini admin oladi');
    assert.equal((await fetch(base + '/admin/shot?id=' + r.json.id)).status, 401); ok('shikoyat rasmi tokensiz ochilmaydi');
    await gh('POST', '/admin/comment', { id: r.json.id, action: 'delete' });
    assert.equal((await adm()).status, 404); ok('shikoyat o‘chsa rasm ham o‘chadi');
  }
  assert.equal((await call('GET', '/social?movie=0')).status, 400); ok('fikrlar saytda ochiq ko‘rinmaydi');
  const pre = await fetch(base + '/admin/comments', { method: 'OPTIONS', headers: { origin: 'https://dezocloud.uz' } });
  assert.equal(pre.status, 204); assert.equal(pre.headers.get('access-control-allow-origin'), '*'); ok('admin API: CORS preflight');
  // --- DezoSignal narx proksisi (tarmoqqa chiqmasdan — faqat tekshiruv) ---
  assert.equal((await call('GET', '/api/candles?symbol=AAPL&tf=2h')).status, 400); ok('narx proksisi: noto‘g‘ri tf — 400');
  assert.equal((await call('GET', '/api/candles?symbol=%3Cx%3E&tf=1h')).status, 400); ok('narx proksisi: noto‘g‘ri symbol — 400');
  // --- Ilovaga push (FCM): data/notifications.json → «dezomax» mavzusi ---
  {
    const pushed = [];
    const send = async d => { pushed.push(d); };
    const iso = ms => new Date(ms).toISOString();
    const T = Date.now();
    const old = [{ id: 'old1', title: 'Eski', body: 'b', at: null, created: iso(T - 3 * 86400000) }, { id: 'now0', title: 'Yangi', body: 'b', at: null, created: iso(T - 60000) }];
    assert.deepEqual(await app.pushTick(old, send), []); assert.equal(pushed.length, 0); ok('push: birinchi ishga tushishda eski xabarlar yuborilmaydi');
    const list = [...old,
      { id: 'n1', title: 'Yangi kino', body: '«Shrek 5» endi DezoMax’da', at: null, created: iso(T - 5000), url: 'movie.html?id=150', image: 'images/uz/shrek.webp' },
      { id: 'n2', title: 'Kechagi', body: 'b', at: null, created: iso(T - 2 * 86400000) },
      { id: 'n3', title: 'Futbol', body: 'b', at: iso(T + 3600000), created: iso(T) },
      { id: 'n4', title: 'Vaqti keldi', body: 'b', at: iso(T - 60000), created: iso(T - 7200000) },
      { id: 'n5', title: 'Kechikkan', body: 'b', at: iso(T - 3 * 3600000), created: iso(T - 5 * 3600000) }];
    assert.deepEqual(await app.pushTick(list, send), ['n1', 'n4']);
    assert.equal(pushed[0].url, 'movie.html?id=150'); assert.equal(pushed[0].image, 'https://dezomax.uz/images/uz/shrek.webp'); assert.equal(pushed[0].body, '«Shrek 5» endi DezoMax’da');
    ok('push: yangi va vaqti kelgan yuborildi; eski, kechikkan va kelajakdagisi — yo‘q; rasm manzili to‘liq');
    assert.deepEqual(await app.pushTick(list, send), []); ok('push: bir xabar ikki marta ketmaydi');
    let fail = true;
    const flaky = async d => { if (fail) throw new Error('tarmoq'); pushed.push(d); };
    const more = [{ id: 'n6', title: 'Qayta', body: 'b', at: null, created: iso(T) }];
    assert.deepEqual(await app.pushTick(more, flaky), []); fail = false;
    assert.deepEqual(await app.pushTick(more, flaky), ['n6']); ok('push: xato bo‘lsa keyingi safar qayta yuboriladi');
  }
  // --- Google Play obunalari ---
  {
    const DAY = 86400000, T = Date.now();
    const lg = async who => (await call('POST', '/api/login', { body: { idToken: 'ok:' + who } })).json.token;
    const a = await lg('play1'), b = await lg('play2');
    const me = (await call('GET', '/api/me', { token: a })).json;
    assert.ok(/^[0-9a-f]{40}$/.test(me.playAcct) && me.play.plan === null); ok('play: /api/me — akkaunt kodi, obuna yo‘q');
    const sub = (st, exp, acct, ack = 'ACKNOWLEDGEMENT_STATE_PENDING', prod = 'dezomax_standard') => ({ subscriptionState: st, acknowledgementState: ack,
      lineItems: [{ productId: prod, expiryTime: new Date(exp).toISOString(), offerDetails: { basePlanId: 'monthly' } }],
      externalAccountIdentifiers: acct ? { obfuscatedExternalAccountId: acct } : undefined });
    const tok1 = 'tok_' + 'a'.repeat(40);
    playSubs[tok1] = sub('SUBSCRIPTION_STATE_ACTIVE', T + 30 * DAY, me.playAcct);
    assert.equal((await call('POST', '/api/play/verify', { body: { productId: 'dezomax_standard', purchaseToken: tok1 } })).status, 401); ok('play: tokensiz rad etildi');
    assert.equal((await call('POST', '/api/play/verify', { token: a, body: { productId: 'boshqa', purchaseToken: tok1 } })).status, 400); ok('play: noma’lum mahsulot rad etildi');
    const v = await call('POST', '/api/play/verify', { token: a, body: { productId: 'dezomax_standard', purchaseToken: tok1 } });
    assert.equal(v.status, 200); assert.equal(v.json.plan, 'standard'); assert.ok(v.json.until > T + 29 * DAY);
    assert.deepEqual(playAcks, [tok1]); ok('play: faol obuna → Standart tarif, xarid Google’da tasdiqlandi');
    const pays = (await call('GET', '/api/me', { token: a })).json.payments.filter(p => p.method === 'google_play');
    assert.equal(pays.length, 1); assert.equal(pays[0].plan, 'standard'); assert.equal(pays[0].days, 30); ok('play: to‘lovlar tarixida bitta yozuv');
    await call('POST', '/api/play/verify', { token: a, body: { productId: 'dezomax_standard', purchaseToken: tok1 } });
    assert.equal((await call('GET', '/api/me', { token: a })).json.payments.filter(p => p.method === 'google_play').length, 1); ok('play: qayta tekshirish yozuvni ko‘paytirmaydi');
    assert.equal((await call('POST', '/api/play/verify', { token: b, body: { productId: 'dezomax_standard', purchaseToken: tok1 } })).status, 409); ok('play: bir obunani boshqa akkaunt ola olmaydi');
    const tok2 = 'tok_' + 'b'.repeat(40);
    playSubs[tok2] = sub('SUBSCRIPTION_STATE_ACTIVE', T + 30 * DAY, me.playAcct);   // a ning kodi bilan sotib olingan
    assert.equal((await call('POST', '/api/play/verify', { token: b, body: { productId: 'dezomax_standard', purchaseToken: tok2 } })).status, 409); ok('play: boshqa akkaunt kodi bilan olingan obuna rad etildi');
    const tok3 = 'tok_' + 'c'.repeat(40);
    playSubs[tok3] = sub('SUBSCRIPTION_STATE_EXPIRED', T - DAY, null);
    assert.equal((await call('POST', '/api/play/verify', { token: b, body: { productId: 'dezomax_standard', purchaseToken: tok3 } })).status, 402); ok('play: muddati o‘tgan obuna tarif bermaydi');
    const tok4 = 'tok_' + 'd'.repeat(40);
    playSubs[tok4] = sub('SUBSCRIPTION_STATE_PENDING', T + 30 * DAY, null);
    assert.equal((await call('POST', '/api/play/verify', { token: b, body: { productId: 'dezomax_standard', purchaseToken: tok4 } })).status, 202); ok('play: kutilayotgan to‘lov — hali tarif yo‘q');
    assert.equal((await call('POST', '/api/play/verify', { token: b, body: { productId: 'dezomax_standard', purchaseToken: 'tok_' + 'z'.repeat(40) } })).status, 502); ok('play: Google xatosi — 502');
    playSubs[tok1] = sub('SUBSCRIPTION_STATE_EXPIRED', T - 1000, me.playAcct, 'ACKNOWLEDGEMENT_STATE_ACKNOWLEDGED');
    const synced = await call('POST', '/api/play/sync', { token: a });
    assert.equal(synced.json.plan, 'standard'); ok('play: yaqinda tekshirilgan obuna qayta so‘ralmaydi');
    app.db.exec('UPDATE play_subs SET checked_at = 0');
    assert.equal((await call('POST', '/api/play/sync', { token: a })).json.plan, null); ok('play: sync — bekor qilingan/muddati o‘tgan obuna tarifni o‘chiradi');
  }
  // --- promokodlar (2026-12-15) ---
  {
    const gh2 = (method, path, body) => fetch(base + path, { method, headers: { authorization: 'GitHub ghp_TESTADMINTOKEN_0000000000', 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }).then(async r => ({ status: r.status, json: await r.json().catch(() => null) }));
    const pa = (await call('POST', '/api/login', { body: { idToken: 'ok:promoA' } })).json.token;
    const pb = (await call('POST', '/api/login', { body: { idToken: 'ok:promoB' } })).json.token;
    assert.equal((await call('POST', '/admin/promo', { body: { action: 'create', days: 30 } })).status, 401); ok('promo: tokensiz yaratib bo‘lmaydi');
    const c1 = (await gh2('POST', '/admin/promo', { action: 'create', days: 30, maxUses: 1, note: 'sinov' })).json;
    assert.ok(/^[A-Z2-9]{8}$/.test(c1.code)); ok('promo: admin kod yaratdi');
    assert.equal((await call('POST', '/api/promo/redeem', { body: { code: c1.code } })).status, 401); ok('promo: tokensiz faollashtirib bo‘lmaydi');
    assert.equal((await call('POST', '/api/promo/redeem', { token: pa, body: { code: 'YOQ-KOD-1' } })).status, 404); ok('promo: noma’lum kod — 404');
    const r1 = await call('POST', '/api/promo/redeem', { token: pa, body: { code: c1.code.toLowerCase().replace(/^(.{4})/, '$1-') } });
    assert.equal(r1.status, 200); assert.equal(r1.json.plan, 'standard'); assert.ok(Math.abs(r1.json.until - (Date.now() + 30 * 86400000)) < 60000); ok('promo: kod faollashdi (kichik harf/tire e’tiborga olinmaydi), 30 kun');
    assert.equal((await call('POST', '/api/promo/redeem', { token: pa, body: { code: c1.code } })).status, 409); ok('promo: bir akkaunt bir kodni ikki marta ishlata olmaydi');
    assert.equal((await call('POST', '/api/promo/redeem', { token: pb, body: { code: c1.code } })).status, 410); ok('promo: 1 kishilik kod boshqasiga o‘tmaydi');
    assert.equal((await call('GET', '/api/me', { token: pa })).json.promo.plan, 'standard'); ok('promo: /api/me tarifni qaytaradi');
    assert.equal((await call('GET', '/api/me', { token: pb })).json.promo.plan, null); ok('promo: boshqa akkauntda tarif yo‘q');
    const c2 = (await gh2('POST', '/admin/promo', { action: 'create', code: 'DEZO30', days: 10, maxUses: 0 })).json;
    assert.equal(c2.code, 'DEZO30'); ok('promo: o‘z kodi, cheksiz');
    assert.equal((await gh2('POST', '/admin/promo', { action: 'create', code: 'dezo-30', days: 10, maxUses: 0 })).status, 409); ok('promo: takroriy kod rad etildi');
    const r2 = await call('POST', '/api/promo/redeem', { token: pa, body: { code: 'DEZO30' } });
    assert.ok(Math.abs(r2.json.until - (Date.now() + 40 * 86400000)) < 60000); ok('promo: yangi kod mavjud muddatga qo‘shiladi (30+10 kun)');
    assert.equal((await call('POST', '/api/promo/redeem', { token: pb, body: { code: 'DEZO30' } })).status, 200); ok('promo: cheksiz kod boshqalarga ham ishlaydi');
    const c3 = (await gh2('POST', '/admin/promo', { action: 'create', code: 'OLDKOD1', days: 5, maxUses: 5 })).json;
    app.db.exec("UPDATE promo_codes SET expires_at = 1000 WHERE code = 'OLDKOD1'");
    assert.equal((await call('POST', '/api/promo/redeem', { token: pb, body: { code: c3.code } })).status, 410); ok('promo: muddati o‘tgan kod rad etildi');
    assert.equal((await gh2('POST', '/admin/promo', { action: 'create', days: 0 })).status, 400); ok('promo: noto‘g‘ri kunlar rad etildi');
    const list = (await gh2('GET', '/admin/promos')).json.items;
    assert.equal(list.find(x => x.code === 'DEZO30').uses, 2); ok('promo: ro‘yxatda ishlatilishlar soni');
    assert.equal((await gh2('POST', '/admin/promo', { action: 'delete', code: 'DEZO30' })).status, 200);
    assert.ok(!(await gh2('GET', '/admin/promos')).json.items.find(x => x.code === 'DEZO30')); ok('promo: admin kodni o‘chirdi');
  }
  console.log('\nHAMMASI O‘TDI —', n, 'ta tekshiruv');
  server.close();
})().catch(er => { console.error('\nSINOV YIQILDI:', er.message); console.error(er.stack.split('\n').slice(1, 4).join('\n')); server.close(); process.exit(1); });
