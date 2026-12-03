/* ============================================================
   DezoMax Telegram bot (@dezomaxuserbot) — saytga ulangan (2026-12-03)
   ------------------------------------------------------------
   - Kino qidirish: nom yozilsa — natijalar; bittasi tanlansa — poster, ma'lumot, «Ko'rish» tugmasi
   - Mini App: «Ko'rish» / «DezoMax'ni ochish» — sayt Telegram ichida ochiladi (web_app)
   - Inline rejim: istalgan chatda «@dezomaxuserbot nom» — kino kartasini do'stga yuborish
   - Menyu: Yangi kinolar, Top, O'zbek kinolari, Janrlar, Tasodifiy kino; /new /top /random /genres /news
   - Yangiliklar: obuna bo'lganlarga har kuni kechqurun yangi qo'shilgan kinolar
   Katalog: https://dezomax.uz/bot-catalog.json (tools/gen-bot-catalog.js, sayt yangilanganda yangilanadi) — har soatda.
   Tashqi kutubxonasiz; Telegram API chaqiruvi deps.api orqali (sinovda soxta).
   ============================================================ */
'use strict';

const PAGE = 8;                       // ro'yxatda bir sahifada nechta kino
const TYPE = { film: 'Film', serial: 'Serial', multfilm: 'Multfilm', anime: 'Anime' };

const norm = s => String(s || '').toLowerCase().replace(/['‘’ʻʼ`´]/g, '').normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/ё/g, 'е').replace(/[^a-z0-9Ѐ-ӿ]+/g, ' ').trim();
const esc = s => String(s == null ? '' : s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const cut = (s, n) => { s = String(s || ''); return s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s; };

function createBot(opts = {}) {
  const site = String(opts.site || 'https://dezomax.uz/').replace(/\/?$/, '/');
  const botName = opts.botName || 'dezomaxuserbot';
  const now = opts.now || (() => Date.now());
  const api = opts.api || (async () => ({ ok: false }));
  const db = opts.db || null;
  const log = opts.log || (() => {});
  let C = { items: [], byId: new Map(), genres: {}, at: 0 };

  /* ---------- obunachilar (yangiliklar) ---------- */
  if (db) {
    db.exec(`CREATE TABLE IF NOT EXISTS tg_subs (chat_id TEXT PRIMARY KEY, name TEXT, created_at INTEGER);
             CREATE TABLE IF NOT EXISTS tg_meta (k TEXT PRIMARY KEY, v TEXT);`);
  }
  const S = db ? {
    has: db.prepare('SELECT 1 FROM tg_subs WHERE chat_id = ?'),
    add: db.prepare('INSERT OR IGNORE INTO tg_subs (chat_id, name, created_at) VALUES (?, ?, ?)'),
    del: db.prepare('DELETE FROM tg_subs WHERE chat_id = ?'),
    all: db.prepare('SELECT chat_id FROM tg_subs'),
    getMeta: db.prepare('SELECT v FROM tg_meta WHERE k = ?'),
    setMeta: db.prepare('INSERT OR REPLACE INTO tg_meta (k, v) VALUES (?, ?)')
  } : null;
  const subscribed = id => !!(S && S.has.get(String(id)));

  /* ---------- katalog ---------- */
  function setCatalog(data) {
    const items = (data && Array.isArray(data.items) ? data.items : []).filter(x => x && x.i && x.t && x.u);
    for (const x of items) {
      x.n = norm(x.t);
      x.h = ' ' + norm([x.t, x.r, x.k, x.y].filter(Boolean).join(' ')) + ' ';
    }
    C = { items, byId: new Map(items.map(x => [x.i, x])), genres: (data && data.genres) || {}, at: now() };
    return items.length;
  }
  async function loadCatalog() {
    try {
      const data = await opts.fetchCatalog();
      const n = setCatalog(data);
      log(`bot: katalog yuklandi — ${n} ta kino`);
      return n;
    } catch (e) { log('bot: katalog yuklanmadi — ' + e.message); return 0; }
  }

  const url = x => site + String(x.u).replace(/^\//, '');
  const genreNames = x => (x.g || []).map(g => C.genres[g]).filter(Boolean);
  const label = x => cut(`${x.uz ? '🇺🇿 ' : ''}${x.t}${x.y ? ` (${x.y})` : ''}${x.s ? ` ⭐${x.s}` : ''}`, 60);

  function search(q, limit = 20) {
    const n = norm(q);
    if (!n) return [];
    const words = n.split(' ').filter(Boolean);
    const out = [];
    for (const x of C.items) {
      if (!words.every(w => x.h.includes(w))) continue;
      const score = (x.n === n ? 100 : 0) + (x.n.startsWith(n) ? 40 : 0) + (x.h.includes(' ' + n) ? 15 : 0) + (x.p ? 5 : 0) + (x.s || 0);
      out.push([score, x]);
    }
    // hech biri to'liq mos kelmasa (masalan «marvel qasoskorlar») — so'zlarning ko'pi mos kelganlari
    if (!out.length && words.length > 1) {
      const need = Math.ceil(words.length / 2);
      for (const x of C.items) {
        const hit = words.filter(w => w.length > 2 && x.h.includes(' ' + w)).length;   // so'z boshidan
        if (hit >= need) out.push([hit * 10 + (x.p ? 5 : 0) + (x.s || 0), x]);
      }
    }
    return out.sort((a, b) => b[0] - a[0] || (b[1].a || 0) - (a[1].a || 0)).slice(0, limit).map(e => e[1]);
  }
  const LISTS = {
    new: () => C.items.filter(x => x.p).sort((a, b) => (b.a || 0) - (a.a || 0)).slice(0, 80),
    top: () => C.items.filter(x => x.p && x.s && x.y && x.s < 9.6).sort((a, b) => b.s - a.s || (b.a || 0) - (a.a || 0)).slice(0, 80),
    uz: () => C.items.filter(x => x.uz && x.p).sort((a, b) => (b.a || 0) - (a.a || 0)).slice(0, 80)
  };
  const genreList = g => C.items.filter(x => x.p && (x.g || []).includes(g)).sort((a, b) => (b.s || 0) - (a.s || 0) || (b.a || 0) - (a.a || 0)).slice(0, 80);
  const listOf = key => key.startsWith('g.') ? genreList(key.slice(2)) : (LISTS[key] ? LISTS[key]() : []);
  const TITLES = { new: '🆕 Yangi qo‘shilgan kinolar', top: '🔥 Eng yuqori reytingli kinolar', uz: '🇺🇿 O‘zbek tilidagi kinolar' };
  const listTitle = key => key.startsWith('g.') ? `🎭 ${C.genres[key.slice(2)] || 'Janr'}` : TITLES[key] || 'Kinolar';

  /* ---------- ko'rinishlar ---------- */
  function caption(x) {
    const meta = [x.s ? `⭐ <b>${x.s}</b>` : '', TYPE[x.ty] || '', genreNames(x).slice(0, 2).join(', ')].filter(Boolean).join(' · ');
    return [
      `🎬 <b>${esc(x.t)}</b>${x.y ? ` (${x.y})` : ''}`,
      x.r && x.r !== x.t ? `<i>${esc(x.r)}</i>` : '',
      meta,
      x.uz ? '🇺🇿 O‘zbek tilida' : '',
      x.d ? `\n${esc(cut(x.d, 300))}` : '',
      `\n👉 <a href="${url(x)}">DezoMax’da ko‘rish</a>`
    ].filter(Boolean).join('\n');
  }
  // web_app (Mini App) faqat shaxsiy chatda ishlaydi; guruh/inline — oddiy havola
  function cardKb(x, priv) {
    return { inline_keyboard: [
      [priv ? { text: '▶️ Ko‘rish', web_app: { url: url(x) } } : { text: '▶️ Ko‘rish', url: url(x) }],
      [{ text: '🌐 Brauzerda ochish', url: url(x) }, { text: '📤 Ulashish', switch_inline_query: x.t }]
    ] };
  }
  function listKb(items, key, page) {
    const pages = Math.max(1, Math.ceil(items.length / PAGE));
    page = Math.min(Math.max(0, page), pages - 1);
    const rows = items.slice(page * PAGE, page * PAGE + PAGE).map(x => [{ text: label(x), callback_data: 'm:' + x.i }]);
    if (pages > 1 && key) {
      const nav = [];
      if (page > 0) nav.push({ text: '◀️', callback_data: `l:${key}:${page - 1}` });
      nav.push({ text: `${page + 1}/${pages}`, callback_data: 'noop' });
      if (page < pages - 1) nav.push({ text: '▶️', callback_data: `l:${key}:${page + 1}` });
      rows.push(nav);
    }
    rows.push([{ text: '🏠 Menyu', callback_data: 'menu' }]);
    return { inline_keyboard: rows };
  }
  function menuKb(chatId) {
    return { inline_keyboard: [
      [{ text: '🎬 DezoMax’ni ochish', web_app: { url: site } }],
      [{ text: '🆕 Yangi kinolar', callback_data: 'l:new:0' }, { text: '🔥 Top kinolar', callback_data: 'l:top:0' }],
      [{ text: '🇺🇿 O‘zbek kinolari', callback_data: 'l:uz:0' }, { text: '🎭 Janrlar', callback_data: 'genres' }],
      [{ text: '🎲 Tasodifiy kino', callback_data: 'rand' }, { text: subscribed(chatId) ? '🔕 Yangiliklarni o‘chirish' : '🔔 Yangiliklarga obuna', callback_data: 'sub' }]
    ] };
  }
  function genresKb() {
    const ids = Object.keys(C.genres).filter(g => C.items.some(x => (x.g || []).includes(g)));
    const rows = [];
    for (let i = 0; i < ids.length; i += 2) rows.push(ids.slice(i, i + 2).map(g => ({ text: C.genres[g], callback_data: `l:g.${g}:0` })));
    rows.push([{ text: '🏠 Menyu', callback_data: 'menu' }]);
    return { inline_keyboard: rows };
  }
  const MENU_TEXT = name => `👋 Assalomu alaykum${name ? ', <b>' + esc(name) + '</b>' : ''}!\n\n` +
    `Men — <b>DezoMax</b> boti. ${C.items.length ? `${C.items.length.toLocaleString('ru-RU')} ta ` : ''}kino, serial va multfilm — o‘zbek tilida va bepul.\n\n` +
    `🔎 Kino nomini yozing — topib beraman.\n🎬 Saytni shu yerning o‘zida ochish uchun pastdagi tugmani bosing.\n` +
    `📤 Istalgan chatda <code>@${botName} nom</code> deb yozib, kinoni do‘stingizga yuboring.`;

  /* ---------- yuborish ---------- */
  const send = (chat_id, text, reply_markup) => api('sendMessage', { chat_id, text, parse_mode: 'HTML', reply_markup, link_preview_options: { is_disabled: true } });
  async function sendCard(chat, x) {
    const priv = !chat.type || chat.type === 'private';
    if (x.p) {
      const r = await api('sendPhoto', { chat_id: chat.id, photo: x.p, caption: cut(caption(x), 1024), parse_mode: 'HTML', reply_markup: cardKb(x, priv) });
      if (r && r.ok) return r;
    }
    return api('sendMessage', { chat_id: chat.id, text: caption(x), parse_mode: 'HTML', reply_markup: cardKb(x, priv),
      link_preview_options: { url: url(x), prefer_large_media: true } });
  }
  async function showList(chat, key, page, editMsg) {
    const items = listOf(key);
    if (!items.length) return send(chat.id, 'Hozircha bu bo‘limda kino yo‘q.', menuKb(chat.id));
    const text = `${listTitle(key)}\n<i>Kinoni tanlang:</i>`;
    if (editMsg) return api('editMessageText', { chat_id: chat.id, message_id: editMsg, text, parse_mode: 'HTML', reply_markup: listKb(items, key, page) });
    return send(chat.id, text, listKb(items, key, page));
  }
  const random = () => { const pool = C.items.filter(x => x.p && (x.s || 0) >= 6.5); const p = pool.length ? pool : C.items; return p[Math.floor(Math.random() * p.length)]; };
  function toggleSub(chat, from) {
    if (!S) return false;
    const id = String(chat.id);
    if (S.has.get(id)) { S.del.run(id); return false; }
    S.add.run(id, [from?.first_name, from?.last_name].filter(Boolean).join(' ').slice(0, 60), now());
    return true;
  }

  /* ---------- xabarlar ---------- */
  async function onMessage(msg) {
    const chat = msg.chat, text = String(msg.text || '').trim();
    if (!chat || !text) return;
    const priv = chat.type === 'private';
    const cmd = (/^\/(\w+)(?:@(\w+))?(?:\s+(.*))?$/s.exec(text) || []);
    if (cmd[2] && cmd[2].toLowerCase() !== botName.toLowerCase()) return;   // boshqa botga buyruq
    const c = (cmd[1] || '').toLowerCase(), arg = (cmd[3] || '').trim();
    if (c === 'start') {
      const film = /^film-(\d+)$/.exec(arg);
      if (film && C.byId.get(+film[1])) return sendCard(chat, C.byId.get(+film[1]));
      return send(chat.id, MENU_TEXT(msg.from?.first_name), menuKb(chat.id));
    }
    if (c === 'help' || c === 'menu') return send(chat.id, MENU_TEXT(msg.from?.first_name), menuKb(chat.id));
    if (c === 'new' || c === 'top' || c === 'uz') return showList(chat, c, 0);
    if (c === 'genres') return send(chat.id, '🎭 Janrni tanlang:', genresKb());
    if (c === 'random') { const x = random(); return x ? sendCard(chat, x) : send(chat.id, 'Katalog hali yuklanmadi, birozdan so‘ng urinib ko‘ring.'); }
    if (c === 'news' || c === 'subscribe') {
      const on = toggleSub(chat, msg.from);
      return send(chat.id, on ? '🔔 Obuna bo‘ldingiz! Har kuni kechqurun yangi qo‘shilgan kinolar haqida xabar yuboraman.' : '🔕 Yangiliklar o‘chirildi.', menuKb(chat.id));
    }
    if (c === 'search' || c === 'q') return doSearch(chat, arg);
    if (c) return;                                   // noma'lum buyruq
    if (!priv) return;                               // guruhlarda oddiy matnga javob bermaymiz
    return doSearch(chat, text);
  }
  async function doSearch(chat, q) {
    if (!q || q.length < 2) return send(chat.id, '🔎 Kino nomini yozing (kamida 2 harf).');
    if (!C.items.length) return send(chat.id, 'Katalog hali yuklanmadi, birozdan so‘ng urinib ko‘ring.');
    const res = search(q, 40);
    if (!res.length) {
      return send(chat.id, `😕 «${esc(cut(q, 60))}» bo‘yicha hech narsa topilmadi.\n\nNomini boshqacha yozib ko‘ring (masalan, o‘zbekcha, ruscha yoki inglizcha) yoki saytda qidiring.`,
        { inline_keyboard: [[{ text: '🔎 Saytda qidirish', url: site + 'search.html?q=' + encodeURIComponent(q) }], [{ text: '🏠 Menyu', callback_data: 'menu' }]] });
    }
    if (res.length === 1 || res[0].n === norm(q) && (res.length < 2 || res[1].n !== res[0].n)) await sendCard(chat, res[0]);
    if (res.length === 1) return;
    return send(chat.id, `🔎 «${esc(cut(q, 60))}» bo‘yicha ${res.length >= 40 ? '40+' : res.length} ta natija:`, listKb(res.slice(0, PAGE * 2), null, 0));
  }

  async function onCallback(cb) {
    const data = String(cb.data || ''), msg = cb.message, chat = msg && msg.chat;
    const answer = (text, alert) => api('answerCallbackQuery', { callback_query_id: cb.id, text, show_alert: !!alert });
    if (!chat) return answer();
    let m;
    if ((m = /^m:(\d+)$/.exec(data))) {
      const x = C.byId.get(+m[1]);
      await answer(x ? undefined : 'Bu kino topilmadi');
      return x && sendCard(chat, x);
    }
    if ((m = /^l:([\w.-]+):(\d+)$/.exec(data))) { await answer(); return showList(chat, m[1], +m[2], msg.message_id); }
    if (data === 'genres') { await answer(); return api('editMessageText', { chat_id: chat.id, message_id: msg.message_id, text: '🎭 Janrni tanlang:', reply_markup: genresKb() }); }
    if (data === 'menu') {
      await answer();
      return api('editMessageText', { chat_id: chat.id, message_id: msg.message_id, text: MENU_TEXT(cb.from?.first_name), parse_mode: 'HTML', reply_markup: menuKb(chat.id) });
    }
    if (data === 'rand') { await answer('🎲'); const x = random(); return x && sendCard(chat, x); }
    if (data === 'sub') {
      const on = toggleSub(chat, cb.from);
      await answer(on ? '🔔 Obuna bo‘ldingiz — har kuni yangi kinolar' : '🔕 Yangiliklar o‘chirildi', true);
      return api('editMessageReplyMarkup', { chat_id: chat.id, message_id: msg.message_id, reply_markup: menuKb(chat.id) });
    }
    return answer();
  }

  async function onInline(iq) {
    const q = String(iq.query || '').trim();
    const list = q.length >= 2 ? search(q, 20) : LISTS.new().slice(0, 20);
    const results = list.map(x => ({
      type: 'article', id: String(x.i),
      title: `${x.t}${x.y ? ` (${x.y})` : ''}`,
      description: [x.s ? `⭐ ${x.s}` : '', TYPE[x.ty] || '', genreNames(x).slice(0, 2).join(', '), x.uz ? 'O‘zbek tilida' : ''].filter(Boolean).join(' · '),
      ...(x.p ? { thumbnail_url: x.p } : {}),
      input_message_content: { message_text: caption(x), parse_mode: 'HTML', link_preview_options: { url: x.p || url(x), prefer_large_media: true, show_above_text: true } },
      reply_markup: { inline_keyboard: [[{ text: '▶️ DezoMax’da ko‘rish', url: url(x) }], [{ text: '🤖 Botda qidirish', url: `https://t.me/${botName}?start=film-${x.i}` }]] }
    }));
    return api('answerInlineQuery', { inline_query_id: iq.id, results, cache_time: 300, is_personal: false,
      button: { text: '🎬 DezoMax’ni ochish', web_app: { url: site } } });
  }

  async function handle(update) {
    try {
      if (update.callback_query) return await onCallback(update.callback_query);
      if (update.inline_query) return await onInline(update.inline_query);
      const msg = update.message;
      if (msg) return await onMessage(msg);
    } catch (e) { log('bot: xato — ' + e.message); }
  }

  /* ---------- bir martalik sozlash: buyruqlar ro'yxati va menyu tugmasi (Mini App) ---------- */
  async function setup() {
    // webhook avval faqat xabarlar uchun sozlangan bo'lishi mumkin — tugmalar (callback) va inline so'rovlar ham kelsin
    const info = await api('getWebhookInfo', {});
    const hook = info && info.ok && info.result;
    if (hook && hook.url && opts.webhookSecret) {
      const want = ['message', 'callback_query', 'inline_query'];
      const have = hook.allowed_updates || [];
      if (have.length && !want.every(u => have.includes(u))) {
        await api('setWebhook', { url: hook.url, secret_token: opts.webhookSecret, allowed_updates: want });
      }
    }
    await api('setMyCommands', { commands: [
      { command: 'start', description: 'Bosh menyu' }, { command: 'new', description: 'Yangi kinolar' },
      { command: 'top', description: 'Eng yaxshi kinolar' }, { command: 'uz', description: 'O‘zbek tilidagi kinolar' },
      { command: 'genres', description: 'Janrlar' }, { command: 'random', description: 'Tasodifiy kino' },
      { command: 'news', description: 'Yangiliklarga obuna / o‘chirish' }
    ] });
    await api('setChatMenuButton', { menu_button: { type: 'web_app', text: 'DezoMax', web_app: { url: site } } });
    await api('setMyShortDescription', { short_description: 'DezoMax — o‘zbek tilida kinolar, seriallar va multfilmlar. Kino nomini yozing!' });
  }

  /* ---------- kundalik yangiliklar: har kuni 18:00 (Toshkent, UTC+5) dan keyin bir marta ---------- */
  async function dailyTick() {
    if (!S || !C.items.length) return 0;
    const t = new Date(now() + 5 * 3600000);
    if (t.getUTCHours() < 18) return 0;
    const day = t.toISOString().slice(0, 10);
    const last = (S.getMeta.get('news_day') || {}).v;
    if (last === day) return 0;
    S.setMeta.run('news_day', day);
    const since = Math.floor(now() / 1000) - 86400;
    let fresh = C.items.filter(x => x.p && (x.a || 0) >= since).sort((a, b) => (b.s || 0) - (a.s || 0)).slice(0, 8);
    const head = fresh.length ? `🆕 <b>Bugun DezoMax’ga ${fresh.length} ta yangi kino qo‘shildi!</b>` : '🍿 <b>Bugun kechqurun nima ko‘ramiz?</b>';
    if (!fresh.length) fresh = LISTS.top().sort(() => Math.random() - 0.5).slice(0, 5);
    const kb = { inline_keyboard: [...fresh.map(x => [{ text: label(x), callback_data: 'm:' + x.i }]),
      [{ text: '🎬 DezoMax’ni ochish', web_app: { url: site } }], [{ text: '🔕 Obunani o‘chirish', callback_data: 'sub' }]] };
    let n = 0;
    for (const { chat_id } of S.all.all()) {
      const r = await send(chat_id, head + '\n\nKinoni tanlang:', kb);
      if (r && r.ok) n++;
      else if (r && (r.error_code === 403 || r.error_code === 400)) S.del.run(chat_id);   // botni bloklagan
      await new Promise(res => setTimeout(res, 60));                                       // Telegram: ~30 xabar/soniya
    }
    log(`bot: yangiliklar ${n} ta obunachiga yuborildi`);
    return n;
  }

  return { handle, setup, loadCatalog, setCatalog, dailyTick, search, get size() { return C.items.length; } };
}

module.exports = { createBot, norm };
