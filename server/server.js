/* ============================================================
   DezoMax — to'lov serveri (Click Shop API) + balans
   ------------------------------------------------------------
   Nodejs 22+, tashqi kutubxonasiz (faqat node:sqlite). Statik IP'li serverda ishlaydi.
   Maxfiy kalitlar FAQAT muhit o'zgaruvchilarida (server/.env.example) — kodda va GitHub'da YO'Q.

   Yo'llar:
     POST /api/login    {idToken}           Google token → sessiya tokeni, balans
     POST /api/tg/start                     Telegram bot havolasi + chipta (ticket)
     POST /api/tg/verify {ticket, code}     botdagi 6 xonali kod → sessiya tokeni
     POST /tg/webhook                       Telegram botdan xabar (kod yuboriladi)
     GET  /api/me                           balans + to'lovlar tarixi            (Bearer token)
     POST /api/order    {amount}            Click to'lov havolasi                (Bearer token)
     POST /api/spend    {amount, plan,days} balansdan yechish (tarif sotib olish) (Bearer token)
     POST /click/prepare, /click/complete   Click chaqiradi (Shop API, imzo MD5)
     GET  /social?movie=ID                  ko'rishlar, like/dislike soni + izohlar (ochiq; token bo'lsa — o'z bahosi)
     POST /view {movie}                     ko'rishni sanash (bir IP — 6 soatda bir marta)
     POST /api/react   {movie, value}       1 — like, -1 — dislike, 0 — bekor qilish   (Bearer token)
     POST /api/comment {movie, text}        izoh yozish                                 (Bearer token)
     POST /api/comment/delete {id}          o'z izohini (admin — istalganini) o'chirish (Bearer token)
     POST /api/device {device}              shu qurilmani akkauntga yozish + qurilmalar ro'yxati (Bearer token)
     GET  /api/devices                      akkauntga kirgan barcha qurilmalar                  (Bearer token)
     POST /api/devices/remove {id}          boshqa qurilmani akkauntdan chiqarish               (Bearer token)
     POST /api/play/verify {productId, purchaseToken}  Google Play obunasini Google'dan tekshirish → tarif (Bearer token)
     POST /api/play/sync                    foydalanuvchining Play obunalari holati (uzaytirildimi/bekor qilindimi) (Bearer token)
     POST /api/promo/redeem {code}          promokodni faollashtirish → «Reklamasiz» tarifi N kunga (Bearer token); /api/me da ham promo holati
     GET  /admin/promos, POST /admin/promo {action: create|delete, code?, days, maxUses, expiresDays, note}   promokodlar (GitHub token)
     GET  /health
   ============================================================ */

'use strict';
const http = require('node:http');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const { createBot } = require('./bot.js');   // Telegram bot: qidiruv, menyu, Mini App, inline, yangiliklar (2026-12-03)

const md5 = s => crypto.createHash('md5').update(s).digest('hex');
const sha256 = s => crypto.createHash('sha256').update(s).digest('hex');

/* ---------- Baza ---------- */
function openDb(file) {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS users (
      uid TEXT PRIMARY KEY, email TEXT, name TEXT, balance INTEGER NOT NULL DEFAULT 0 CHECK (balance >= 0), created_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES users(uid), expires_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL REFERENCES users(uid), amount INTEGER NOT NULL,
      status TEXT NOT NULL DEFAULT 'new',            -- new | prepared | paid | cancelled
      click_trans_id TEXT, click_paydoc_id TEXT, created_at INTEGER NOT NULL, paid_at INTEGER);
    CREATE TABLE IF NOT EXISTS tg_tickets (
      ticket TEXT PRIMARY KEY, code_hash TEXT, tg_id TEXT, tg_name TEXT,
      created_at INTEGER NOT NULL, expires_at INTEGER NOT NULL, tries INTEGER NOT NULL DEFAULT 0, used INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS tv_codes (
      code TEXT PRIMARY KEY, secret_hash TEXT NOT NULL UNIQUE, uid TEXT, device TEXT, expires_at INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT, uid TEXT NOT NULL REFERENCES users(uid), at INTEGER NOT NULL,
      amount INTEGER NOT NULL, kind TEXT NOT NULL, method TEXT, ref TEXT, plan TEXT, days INTEGER);
    CREATE INDEX IF NOT EXISTS payments_uid ON payments(uid, at DESC);
    CREATE TABLE IF NOT EXISTS reactions (
      movie_id INTEGER NOT NULL, uid TEXT NOT NULL REFERENCES users(uid), value INTEGER NOT NULL CHECK (value IN (-1, 1)),
      at INTEGER NOT NULL, PRIMARY KEY (movie_id, uid));
    -- mehmon (akkauntsiz) baholari: gid — brauzerdagi tasodifiy 32 belgili ID (2026-12-11)
    CREATE TABLE IF NOT EXISTS guest_reactions (
      movie_id INTEGER NOT NULL, gid TEXT NOT NULL, value INTEGER NOT NULL CHECK (value IN (-1, 1)),
      at INTEGER NOT NULL, PRIMARY KEY (movie_id, gid));
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT, movie_id INTEGER NOT NULL, uid TEXT NOT NULL REFERENCES users(uid),
      name TEXT, text TEXT NOT NULL, at INTEGER NOT NULL, hidden INTEGER NOT NULL DEFAULT 0);
    CREATE INDEX IF NOT EXISTS comments_movie ON comments(movie_id, hidden, at DESC);
    -- kino shikoyatiga biriktirilgan skrinshot (faqat admin ko'radi)
    CREATE TABLE IF NOT EXISTS feedback_shots (id INTEGER PRIMARY KEY, img BLOB NOT NULL);
    CREATE TABLE IF NOT EXISTS views (movie_id INTEGER PRIMARY KEY, n INTEGER NOT NULL DEFAULT 0);
    -- kunlik ko'rishlar (TOP 10: kunlik / haftalik / oylik); day — 1970-yildan beri kun (UTC+5, Toshkent)
    CREATE TABLE IF NOT EXISTS views_daily (movie_id INTEGER NOT NULL, day INTEGER NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (movie_id, day));
    CREATE INDEX IF NOT EXISTS views_daily_day ON views_daily(day);
    -- jonli efirlarga shikoyatlar (live.html): 3 ta foydalanuvchi yoki 1 ta admin shikoyat qilsa — efir ro'yxatdan chiqadi
    CREATE TABLE IF NOT EXISTS live_reports (video TEXT NOT NULL, uid TEXT NOT NULL, reason TEXT, admin INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, PRIMARY KEY (video, uid));
    -- ilovaga yuborilgan push bildirishnomalar (data/notifications.json id'lari) — bir xabar bir marta ketadi
    CREATE TABLE IF NOT EXISTS push_sent (id TEXT PRIMARY KEY, at INTEGER NOT NULL, ok INTEGER NOT NULL DEFAULT 1);
    -- Google Play obunalari (ilovada sotib olingan tariflar): bitta xarid tokeni — bitta akkaunt
    CREATE TABLE IF NOT EXISTS play_subs (token TEXT PRIMARY KEY, uid TEXT NOT NULL REFERENCES users(uid), product TEXT NOT NULL,
      plan TEXT NOT NULL, base TEXT, state TEXT, expiry INTEGER NOT NULL, created_at INTEGER NOT NULL, checked_at INTEGER NOT NULL);
    CREATE INDEX IF NOT EXISTS play_subs_uid ON play_subs(uid);
    -- Promokodlar (2026-12-15): kod → "Reklamasiz" tarifi necha kunga; max_uses = 0 — cheksiz; expires_at = 0 — muddatsiz
    CREATE TABLE IF NOT EXISTS promo_codes (code TEXT PRIMARY KEY, days INTEGER NOT NULL, max_uses INTEGER NOT NULL DEFAULT 1,
      uses INTEGER NOT NULL DEFAULT 0, expires_at INTEGER NOT NULL DEFAULT 0, note TEXT, created_at INTEGER NOT NULL);
    -- kim qaysi kodni ishlatgan: bitta akkaunt bitta kodni faqat bir marta
    CREATE TABLE IF NOT EXISTS promo_grants (code TEXT NOT NULL REFERENCES promo_codes(code) ON DELETE CASCADE, uid TEXT NOT NULL REFERENCES users(uid),
      at INTEGER NOT NULL, until INTEGER NOT NULL, PRIMARY KEY (code, uid));
    CREATE INDEX IF NOT EXISTS promo_grants_uid ON promo_grants(uid);
  `);
  // qurilmalar: har bir sessiya — bitta qurilma (eski bazalarga ustunlar qo'shiladi)
  for (const col of ['device_id TEXT', 'device TEXT', 'created_at INTEGER', 'last_seen INTEGER', 'ip TEXT']) {
    try { db.exec(`ALTER TABLE sessions ADD COLUMN ${col}`); } catch { /* ustun allaqachon bor */ }
  }
  // «DezoMax haqida fikr» (fikr.html): izohlar jadvalida movie_id = 0 bo'lib turadi, saytda hech qayerda ko'rinmaydi — faqat admin «Sharhlar»da.
  // kind — taklif | xato | maqtov | boshqa, rating — 1..5, contact — javob uchun (ixtiyoriy), src — sayt | ilova
  // ip, device (JSON: os/app/model/type), ua — admin «Sharhlar»da kim qaysi qurilmadan yozganini ko'rish uchun (2026-12-05)
  for (const col of ['kind TEXT', 'rating INTEGER', 'contact TEXT', 'src TEXT', 'ip TEXT', 'device TEXT', 'ua TEXT']) {
    try { db.exec(`ALTER TABLE comments ADD COLUMN ${col}`); } catch { /* ustun allaqachon bor */ }
  }
  db.prepare("INSERT OR IGNORE INTO users (uid, name, created_at) VALUES ('guest', 'Mehmon', 0)").run();   // kirmagan foydalanuvchi fikri uchun
  return db;
}

/* ---------- Google ID token tekshiruvi (haqiqiy) ---------- */
function googleVerifier(clientId) {
  return async idToken => {
    const r = await fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(idToken));
    if (!r.ok) throw new Error('google token yaroqsiz');
    const p = await r.json();
    if (p.aud !== clientId) throw new Error('aud mos emas');
    if (!/^(https:\/\/)?accounts\.google\.com$/.test(p.iss)) throw new Error('iss mos emas');
    if (Number(p.exp) * 1000 < Date.now()) throw new Error('token eskirgan');
    if (String(p.email_verified) !== 'true') throw new Error('email tasdiqlanmagan');
    return { sub: p.sub, email: p.email, name: p.name || '' };
  };
}

/* ---------- Ilova ---------- */
/* ---------- YouTube: ruxsat berilgan kanallar uchun (DezoMax admin → «Kanallar») ----------
   /api/yt/playlist?list=PL…  — playlist videolari [{ id, title, len }]
   /api/yt/meta?v=ID          — kanal egasi video ostiga yozgan tavsifdan: mazmun, rejissyor, ssenariy, rollarda,
                                 janrlar (nomidagi «| Drama | Detektiv»), yil. Faqat ochiq sahifa o'qiladi, video yuklanmaydi. */
const YT_HEAD = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36',
  'Accept-Language': 'en-US,en;q=0.9',
  Cookie: 'SOCS=CAI; CONSENT=YES+1',
};
function ytPageJson(html, name) {
  const i = html.indexOf(name + ' = ');
  if (i < 0) return null;
  const s = i + name.length + 3;
  for (const end of [';</script>', ';var ']) {
    const e = html.indexOf(end, s);
    if (e > 0) { try { return JSON.parse(html.slice(s, e)); } catch { /* keyingisi */ } }
  }
  return null;
}
// hl — sarlavhalar tili: ruscha kanallar (Кинохиты) inglizcha tarjima sarlavha ham beradi — admin «ru» so'raydi (2026-11-19)
// all — kanalning hamma yuklamalari (tools/yt-channel-all.js, masalan Marvel ~10 ming video): 150 sahifagacha; oddiy so'rov — 10 sahifa (~1100)
async function ytPlaylist(listId, hl = 'en', all = false) {
  if (!/^(PL|UU|OL)[\w-]{10,60}$/.test(String(listId || ''))) return { error: 'list noto‘g‘ri', status: 400 };
  if (!['en', 'ru', 'uz'].includes(hl)) hl = 'en';
  // sarlavha tilini hl emas, Accept-Language belgilaydi
  const head = hl === 'en' ? YT_HEAD : { ...YT_HEAD, 'Accept-Language': `${hl};q=1, en;q=0.5` };
  const html = await (await fetch(`https://www.youtube.com/playlist?list=${listId}&hl=${hl}`, { headers: head, signal: AbortSignal.timeout(20000) })).text();
  const cfg = { key: html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1], ver: html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/)?.[1] };
  const take = d => {
    const out = [];
    (function walk(o) {
      if (!o || typeof o !== 'object') return;
      if (o.playlistVideoRenderer) {
        const r = o.playlistVideoRenderer;
        out.push({ id: r.videoId, title: r.title?.runs?.[0]?.text || r.title?.simpleText || '', len: r.lengthText?.simpleText || '' });
        return;
      }
      if (o.lockupViewModel && o.lockupViewModel.contentId) {
        const l = o.lockupViewModel, img = JSON.stringify(l.contentImage || {});
        out.push({ id: l.contentId, title: l.metadata?.lockupMetadataViewModel?.title?.content || '', len: img.match(/"text":"(\d+:\d\d(?::\d\d)?)"/)?.[1] || '' });
        return;
      }
      for (const k in o) walk(o[k]);
    })(d);
    return out;
  };
  const data = ytPageJson(html, 'ytInitialData');
  if (!data) return { error: 'Playlist topilmadi', status: 404 };
  const items = take(data);
  let tok = JSON.stringify(data).match(/"continuationCommand":\{"token":"([^"]+)"/)?.[1], n = 0;
  while (tok && cfg.key && n++ < (all ? 150 : 10)) {
    const r = await fetch(`https://www.youtube.com/youtubei/v1/browse?key=${cfg.key}`, {
      method: 'POST', headers: { ...head, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(20000),
      body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: cfg.ver, hl } }, continuation: tok }),
    });
    if (!r.ok) break;
    const j = await r.json(), add = take(j);
    if (!add.length) break;
    items.push(...add);
    tok = JSON.stringify(j).match(/"continuationCommand":\{"token":"([^"]+)"/)?.[1];
  }
  const seen = new Set();
  return { list: listId, items: items.filter(x => x.id && !/^\[(private|deleted)/i.test(x.title) && !seen.has(x.id) && seen.add(x.id)) };
}
/* Kanalning «Shorts» bo'limi (haqiqiy tik shortslar) — [{ id, title }], yangisi birinchi */
async function ytShorts(channelId) {
  if (!/^UC[\w-]{22}$/.test(String(channelId || ''))) return { error: 'ch noto‘g‘ri', status: 400 };
  const html = await (await fetch(`https://www.youtube.com/channel/${channelId}/shorts?hl=en`, { headers: YT_HEAD, signal: AbortSignal.timeout(20000) })).text();
  const cfg = { key: html.match(/"INNERTUBE_API_KEY":"([^"]+)"/)?.[1], ver: html.match(/"INNERTUBE_CLIENT_VERSION":"([^"]+)"/)?.[1] };
  const take = d => {
    const out = [];
    (function walk(o) {
      if (!o || typeof o !== 'object') return;
      if (o.shortsLockupViewModel) {
        const s = o.shortsLockupViewModel, js = JSON.stringify(s);
        const id = js.match(/"videoId":"([\w-]{11})"/)?.[1];
        if (id) out.push({ id, title: s.overlayMetadata?.primaryText?.content || s.accessibilityText || '' });
        return;
      }
      if (o.reelItemRenderer) { out.push({ id: o.reelItemRenderer.videoId, title: o.reelItemRenderer.headline?.simpleText || '' }); return; }
      for (const k in o) walk(o[k]);
    })(d);
    return out;
  };
  const data = ytPageJson(html, 'ytInitialData');
  if (!data) return { error: 'Kanal topilmadi', status: 404 };
  const items = take(data);
  let tok = JSON.stringify(data).match(/"continuationCommand":\{"token":"([^"]+)"/)?.[1], n = 0;
  while (tok && cfg.key && n++ < 20) {
    const r = await fetch(`https://www.youtube.com/youtubei/v1/browse?key=${cfg.key}`, {
      method: 'POST', headers: { ...YT_HEAD, 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(20000),
      body: JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: cfg.ver, hl: 'en' } }, continuation: tok }),
    });
    if (!r.ok) break;
    const j = await r.json(), add = take(j);
    if (!add.length) break;
    items.push(...add);
    tok = JSON.stringify(j).match(/"continuationCommand":\{"token":"([^"]+)"/)?.[1];
  }
  const seen = new Set();
  return { channel: channelId, items: items.filter(x => x.id && !seen.has(x.id) && seen.add(x.id)) };
}
const YT_GENRES = [[/melodrama/i, 'romance'], [/drama/i, 'drama'], [/komediya|comedy/i, 'comedy'], [/detektiv|detective/i, 'detective'],
  [/triller|thriller/i, 'thriller'], [/jangari|boevik|action/i, 'action'], [/oilaviy|family/i, 'family'], [/tarixiy|histor/i, 'history'],
  [/fantastik|fantasy/i, 'fantasy'], [/qo['‘’]rqinchli|horror|uzhas/i, 'horror'], [/sarguzasht|adventure/i, 'adventure']];
async function ytMeta(id) {
  if (!/^[\w-]{11}$/.test(String(id || ''))) return { error: 'v noto‘g‘ri', status: 400 };
  const html = await (await fetch(`https://www.youtube.com/watch?v=${id}&hl=en`, { headers: YT_HEAD, signal: AbortSignal.timeout(20000) })).text();
  const pr = ytPageJson(html, 'ytInitialPlayerResponse');
  const d = pr && pr.videoDetails;
  if (!d) return { error: 'Video topilmadi', status: 404 };
  const text = String(d.shortDescription || '');
  const line = re => (text.match(re) || [])[1];
  const clean = s => String(s || '').replace(/https?:\/\/\S+/g, '').replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200B}]/gu, '').replace(/\s+/g, ' ').trim();
  const people = s => clean(s).split(/\s*[,;]\s*/).map(x => x.replace(/\s*(va boshqalar|и другие)\.?$/i, '').trim()).filter(x => x && x.length < 40).slice(0, 10);
  // mazmun — rollar/ijodkorlar/havolalardan oldingi qism
  const stop = text.search(/^\s*(ssenariy|rejiss|postanovkachi|rollarda|bosh rollarda|operator|prodyuser|obuna|subscribe|ilovani|instagram|telegram|#)/im);
  const summary = clean((stop > 0 ? text.slice(0, stop) : text.split(/\n\s*\n/)[0]).replace(/#\S+/g, '')).slice(0, 700);
  const titleParts = String(d.title || '').split(/\s*[|]\s*/).slice(1).join(' ');
  const pub = pr.microformat?.playerMicroformatRenderer?.publishDate || '';
  // yil — faqat nomda yoki tavsifda aniq yozilgan bo'lsa («(2012)», «2012-yil», «Yili: 2012»).
  // Yuklangan sana kinoning yili emas (eski filmlar kanalga keyin yuklanadi) — published alohida qaytadi.
  const year = +(String(d.title).match(/\b(19[5-9]\d|20[0-3]\d)\b/) || [])[1]
    || +(text.match(/\((19[5-9]\d|20[0-3]\d)\)|\b(19[5-9]\d|20[0-3]\d)\s*-?\s*(?:yil|йил|год)|(?:yili|йили|год)\s*[:\-–]?\s*(19[5-9]\d|20[0-3]\d)/i) || []).slice(1).find(Boolean) || 0;
  // avtomatik import (tools/rutube-import.js) uchun: o'ynaydimi, boshqa saytga joylash (embed) mumkinmi, O'zbekistonda ochiqmi
  const ps = pr.playabilityStatus || {}, countries = pr.microformat?.playerMicroformatRenderer?.availableCountries;
  const thumbs = d.thumbnail?.thumbnails || [];
  return {
    id, title: d.title || '', channel: d.author || '', channelId: d.channelId || '', duration: Math.round((+d.lengthSeconds || 0) / 60),
    status: ps.status || '', embed: ps.playableInEmbed === true, uz: Array.isArray(countries) ? countries.includes('UZ') : true,
    live: !!d.isLiveContent, thumb: (thumbs[thumbs.length - 1] || {}).url || '',
    summary, year, published: pub,
    director: people(line(/(?:postanovkachi-)?rejiss[eyo]+r[i]?\s*[:\-–]\s*(.+)/i)).join(', '),
    writer: people(line(/ssenariy(?:\s*muallifi)?\s*[:\-–]\s*(.+)/i)).join(', '),
    cast: people(line(/(?:bosh\s+)?rollarda\s*[:\-–]\s*(.+)/i)),
    genres: [...new Set(YT_GENRES.filter(([re]) => re.test(titleParts)).map(([, g]) => g))].slice(0, 3),
  };
}
/* ---------- Jonli efirlar (DezoMax «Jonli efir», tv.html) ----------
   /api/yt/live — YouTube'da HOZIR efirda bo'lgan o'zbekcha jonli efirlar (qidiruvning «Live» filtri, API kalitsiz).
   Faqat saytga joylash (embed) mumkin bo'lganlari; qimor/18+ so'zlari bo'lganlari chiqarilmaydi. 5 daqiqa kesh.
   Javob: { at, items: [{ id, title, channel, channelId, viewers, thumb, avatar }] } — tomoshabin soni bo'yicha. */
const LIVE_QUERIES = ['jonli efir', "o'zbekcha jonli efir", 'uzbek stream', "o'zbekcha stream", 'pubg mobile uzbek live', 'стрим узбекча', 'efirda', 'jonli translyatsiya'];
const LIVE_BAD = /kazino|casino|1xbet|melbet|mostbet|bet ?winner|stavka|ставк|казино|слот|slot|18\+|xxx|porn|onlyfans|aviator|lucky ?jet/i;
// o'zbekcha belgisi: o‘/g‘ harflari, o'zbekcha so'zlar yoki kirill o'zbek harflari (ў қ ғ ҳ)
const LIVE_UZ = /[oOgG][‘'’`ʻ][a-zA-Z]|[ўқғҳЎҚҒҲ]|(va|bilan|keldi|qildik|bizda|bugungi|o'?yin|turnir|lobbi\S*|do'?stlar|jonli|efir|efirda|o'?zbek(cha)?|uzbek(cha)?|toshkent|tashkent|uchun|bilan|bugun|yangiliklar|ko'?rsatuv|qism|узбек\S*|ташкент|жонли|эфир)/i;
let liveCache = null;
const liveEmbed = new Map();   // video id → joylash mumkinmi (oEmbed)
const numOf = t => { const m = String(t || '').replace(/[,\s ]/g, '').match(/([\d.]+)([KkMm]?)/); if (!m) return 0; return Math.round(parseFloat(m[1]) * (/k/i.test(m[2]) ? 1e3 : /m/i.test(m[2]) ? 1e6 : 1)); };
async function ytLiveSearch(q) {
  // sp=EgJAAQ%3D%3D — faqat jonli efirlar; gl=UZ — O'zbekiston uchun
  const html = await (await fetch(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&sp=EgJAAQ%253D%253D&gl=UZ&hl=en`, { headers: YT_HEAD, signal: AbortSignal.timeout(20000) })).text();
  const data = ytPageJson(html, 'ytInitialData');
  const out = [];
  (function walk(o) {
    if (!o || typeof o !== 'object') return;
    if (o.videoRenderer) {
      const v = o.videoRenderer, js = JSON.stringify(v);
      const live = /BADGE_STYLE_TYPE_LIVE_NOW|"style":"LIVE"|watching/i.test(js);
      if (live && v.videoId) out.push({
        id: v.videoId,
        title: v.title?.runs?.map(r => r.text).join('') || '',
        channel: v.ownerText?.runs?.[0]?.text || v.longBylineText?.runs?.[0]?.text || '',
        channelId: v.ownerText?.runs?.[0]?.navigationEndpoint?.browseEndpoint?.browseId || '',
        viewers: numOf(v.viewCountText?.runs?.map(r => r.text).join('') || v.viewCountText?.simpleText || ''),
        avatar: v.channelThumbnailSupportedRenderers?.channelThumbnailWithLinkRenderer?.thumbnail?.thumbnails?.[0]?.url || '',
      });
      return;
    }
    for (const k in o) walk(o[k]);
  })(data);
  return out;
}
async function ytLive() {
  if (liveCache && Date.now() - liveCache.at < 5 * 60000) return liveCache.data;
  const lists = await Promise.all(LIVE_QUERIES.map(q => ytLiveSearch(q).catch(() => [])));
  const raw = lists.reduce((n, l) => n + l.length, 0);
  const seen = new Set();
  let items = lists.flat().filter(x => x.id && !seen.has(x.id) && seen.add(x.id))
    .filter(x => !LIVE_BAD.test(x.title + ' ' + x.channel) && LIVE_UZ.test(x.title + ' ' + x.channel))
    .sort((a, b) => b.viewers - a.viewers);
  const perCh = new Set();   // bitta kanaldan bittasi (bir kanal butun ro'yxatni egallamasin)
  items = items.filter(x => { const k = x.channelId || x.channel; return !perCh.has(k) && perCh.add(k); }).slice(0, 30);
  const found = items.length;
  // saytga joylab bo'lmaydigan (embed o'chirilgan) efirlar chiqmasin. Server (data-markaz IP) jonli efir sahifasini ololmaydi —
  // shuning uchun YouTube oEmbed: 401/403 — joylash o'chirilgan, 404 — video yo'q; tarmoq xatosida efir qoldiriladi.
  const ok = await Promise.all(items.map(async x => {
    const hit = liveEmbed.get(x.id);
    if (hit !== undefined) return hit;
    let v = true;
    try {
      const r = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${x.id}`, { headers: YT_HEAD, signal: AbortSignal.timeout(10000) });
      if ([401, 403, 404].includes(r.status)) v = false;
    } catch { /* tarmoq xatosi — qoldiramiz */ }
    liveEmbed.set(x.id, v); if (liveEmbed.size > 3000) liveEmbed.delete(liveEmbed.keys().next().value);
    return v;
  }));
  items = items.filter((_, i) => ok[i]).slice(0, 24).map(x => ({ ...x, thumb: `https://i.ytimg.com/vi/${x.id}/hqdefault_live.jpg` }));
  const data = { at: Date.now(), items, n: { raw, found, ok: items.length } };
  if (items.length || !liveCache) liveCache = { at: Date.now(), data };
  return liveCache.data;
}
const ytCache = new Map();
async function ytCached(key, fn) {
  const hit = ytCache.get(key);
  if (hit && Date.now() - hit.at < 6 * 3600000) return hit.data;
  let data;
  try { data = await fn(); } catch { data = { error: 'YouTube javob bermadi', status: 502 }; }
  if (!data.error) { ytCache.set(key, { at: Date.now(), data }); if (ytCache.size > 2000) ytCache.delete(ytCache.keys().next().value); }
  return data;
}

/* ---------- DezoSignal: Yahoo narx proksisi (/api/candles?symbol=EURUSD=X&tf=1h) ----------
   Javob: { symbol, tf, candles: [[vaqt(ms), open, high, low, close, volume], ...] }, 30 s kesh. */
const YAHOO_TF = { '15m': ['15m', '60d'], '1h': ['60m', '730d'], '4h': ['60m', '730d'], '1d': ['1d', '10y'] };
const candleCache = new Map();
async function yahooCandles(q) {
  const symbol = String(q.get('symbol') || ''), tf = String(q.get('tf') || '1h');
  if (!YAHOO_TF[tf]) return { error: 'tf: 15m, 1h, 4h yoki 1d', status: 400 };
  if (!/^[A-Z0-9=.^-]{1,20}$/i.test(symbol)) return { error: 'symbol noto‘g‘ri', status: 400 };
  const key = symbol + ':' + tf, hit = candleCache.get(key);
  if (hit && Date.now() - hit.at < 30000) return hit.data;
  const [interval, range] = YAHOO_TF[tf];
  let j;
  try {
    const r = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${interval}&range=${range}`,
      { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) return { error: 'Yahoo ' + r.status, status: 502 };
    j = await r.json();
  } catch { return { error: 'Narx manbasi javob bermadi', status: 502 }; }
  const res = j && j.chart && j.chart.result && j.chart.result[0];
  if (!res || !res.timestamp) return { error: 'Ma’lumot topilmadi', status: 404 };
  const qt = res.indicators.quote[0];
  let rows = [];
  res.timestamp.forEach((t, i) => {
    if ([qt.open[i], qt.high[i], qt.low[i], qt.close[i]].some(v => v == null)) return;
    rows.push([t * 1000, qt.open[i], qt.high[i], qt.low[i], qt.close[i], qt.volume[i] || 0]);
  });
  if (tf === '4h') {             // Yahoo'da 4 soatlik yo'q — soatlikdan yig'iladi
    const ms = 4 * 3600000, out = [];
    for (const c of rows) {
      const t = Math.floor(c[0] / ms) * ms, last = out[out.length - 1];
      if (last && last[0] === t) { last[2] = Math.max(last[2], c[2]); last[3] = Math.min(last[3], c[3]); last[4] = c[4]; last[5] += c[5]; }
      else out.push([t, c[1], c[2], c[3], c[4], c[5]]);
    }
    rows = out;
  }
  const data = { symbol, tf, candles: rows.slice(-1000) };
  candleCache.set(key, { at: Date.now(), data });
  if (candleCache.size > 300) candleCache.delete(candleCache.keys().next().value);
  return data;
}

function createApp(cfg, deps = {}) {
  const db = deps.db || openDb(cfg.dbFile || ':memory:');
  const verifyGoogle = deps.verifyGoogle || googleVerifier(cfg.googleClientId);
  const now = deps.now || (() => Date.now());
  const MIN = cfg.minAmount || 1000, MAX = cfg.maxAmount || 5000000;
  const SESSION_MS = 60 * 86400000;
  const TV_CODE_MS = 5 * 60000;             // TV kirish kodi (QR) 5 daqiqa yashaydi

  const q = {
    user: db.prepare('SELECT * FROM users WHERE uid = ?'),
    addReport: db.prepare('INSERT OR REPLACE INTO live_reports (video, uid, reason, admin, at) VALUES (?, ?, ?, ?, ?)'),
    blockedLive: db.prepare('SELECT video FROM live_reports GROUP BY video HAVING COUNT(*) >= 3 OR SUM(admin) > 0'),
    upsertUser: db.prepare(`INSERT INTO users (uid, email, name, balance, created_at) VALUES (?, ?, ?, 0, ?)
                            ON CONFLICT(uid) DO UPDATE SET email = excluded.email, name = excluded.name`),
    addSession: db.prepare('INSERT INTO sessions (token_hash, uid, expires_at) VALUES (?, ?, ?)'),
    session: db.prepare('SELECT uid, last_seen, ip FROM sessions WHERE token_hash = ? AND expires_at > ?'),
    setDevice: db.prepare('UPDATE sessions SET device_id = ?, device = ?, created_at = COALESCE(created_at, ?), last_seen = ? WHERE token_hash = ?'),
    seen: db.prepare('UPDATE sessions SET last_seen = ?, ip = ? WHERE token_hash = ?'),
    devices: db.prepare('SELECT token_hash, device_id, device, created_at, last_seen, ip FROM sessions WHERE uid = ? AND expires_at > ? ORDER BY last_seen DESC'),
    dropDevice: db.prepare('DELETE FROM sessions WHERE uid = ? AND (device_id = ? OR substr(token_hash, 1, 12) = ?) AND token_hash <> ?'),
    dropOld: db.prepare('DELETE FROM sessions WHERE expires_at <= ?'),
    addOrder: db.prepare('INSERT INTO orders (uid, amount, created_at) VALUES (?, ?, ?)'),
    order: db.prepare('SELECT * FROM orders WHERE id = ?'),
    setPrepared: db.prepare("UPDATE orders SET status = 'prepared', click_trans_id = ?, click_paydoc_id = ? WHERE id = ?"),
    setPaid: db.prepare("UPDATE orders SET status = 'paid', paid_at = ? WHERE id = ?"),
    setCancelled: db.prepare("UPDATE orders SET status = 'cancelled' WHERE id = ?"),
    credit: db.prepare('UPDATE users SET balance = balance + ? WHERE uid = ?'),
    debit: db.prepare('UPDATE users SET balance = balance - ? WHERE uid = ? AND balance >= ?'),
    playSub: db.prepare('SELECT * FROM play_subs WHERE token = ?'),
    playSubsOf: db.prepare('SELECT * FROM play_subs WHERE uid = ? ORDER BY expiry DESC'),
    promo: db.prepare('SELECT * FROM promo_codes WHERE code = ?'),
    promoList: db.prepare('SELECT * FROM promo_codes ORDER BY created_at DESC LIMIT 500'),
    addPromo: db.prepare('INSERT INTO promo_codes (code, days, max_uses, uses, expires_at, note, created_at) VALUES (?, ?, ?, 0, ?, ?, ?)'),
    delPromo: db.prepare('DELETE FROM promo_codes WHERE code = ?'),
    delPromoGrants: db.prepare('DELETE FROM promo_grants WHERE code = ?'),
    promoGrant: db.prepare('SELECT * FROM promo_grants WHERE code = ? AND uid = ?'),
    addPromoGrant: db.prepare('INSERT INTO promo_grants (code, uid, at, until) VALUES (?, ?, ?, ?)'),
    promoGrantsOf: db.prepare('SELECT code, at, until FROM promo_grants WHERE uid = ? ORDER BY at DESC'),
    promoUse: db.prepare('UPDATE promo_codes SET uses = uses + 1 WHERE code = ?'),
    addPlaySub: db.prepare('INSERT INTO play_subs (token, uid, product, plan, base, state, expiry, created_at, checked_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'),
    updPlaySub: db.prepare('UPDATE play_subs SET product = ?, plan = ?, base = ?, state = ?, expiry = ?, checked_at = ? WHERE token = ?'),
    addPayment: db.prepare('INSERT INTO payments (uid, at, amount, kind, method, ref, plan, days) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'),
    payments: db.prepare('SELECT id, at, amount, kind, method, plan, days FROM payments WHERE uid = ? ORDER BY at DESC, id DESC LIMIT 100'),
    addTicket: db.prepare('INSERT INTO tg_tickets (ticket, created_at, expires_at) VALUES (?, ?, ?)'),
    ticket: db.prepare('SELECT * FROM tg_tickets WHERE ticket = ?'),
    setTicketCode: db.prepare('UPDATE tg_tickets SET code_hash = ?, tg_id = ?, tg_name = ?, expires_at = ? WHERE ticket = ?'),
    ticketTry: db.prepare('UPDATE tg_tickets SET tries = tries + 1 WHERE ticket = ?'),
    ticketUsed: db.prepare("UPDATE tg_tickets SET used = 1 WHERE ticket = ?"),
    dropTickets: db.prepare('DELETE FROM tg_tickets WHERE expires_at <= ?'),
    addTv: db.prepare('INSERT INTO tv_codes (code, secret_hash, device, expires_at) VALUES (?, ?, ?, ?)'),
    tvBySecret: db.prepare('SELECT * FROM tv_codes WHERE secret_hash = ? AND expires_at > ?'),
    approveTv: db.prepare('UPDATE tv_codes SET uid = ? WHERE code = ? AND uid IS NULL AND expires_at > ?'),
    dropTv: db.prepare('DELETE FROM tv_codes WHERE code = ?'),
    dropOldTv: db.prepare('DELETE FROM tv_codes WHERE expires_at <= ?'),
    reactCounts: db.prepare('SELECT SUM(value = 1) AS likes, SUM(value = -1) AS dislikes FROM (SELECT value FROM reactions WHERE movie_id = ? UNION ALL SELECT value FROM guest_reactions WHERE movie_id = ?)'),
    myGuest: db.prepare('SELECT value FROM guest_reactions WHERE movie_id = ? AND gid = ?'),
    setGuest: db.prepare('INSERT INTO guest_reactions (movie_id, gid, value, at) VALUES (?, ?, ?, ?) ON CONFLICT(movie_id, gid) DO UPDATE SET value = excluded.value, at = excluded.at'),
    delGuest: db.prepare('DELETE FROM guest_reactions WHERE movie_id = ? AND gid = ?'),
    myReaction: db.prepare('SELECT value FROM reactions WHERE movie_id = ? AND uid = ?'),
    setReaction: db.prepare(`INSERT INTO reactions (movie_id, uid, value, at) VALUES (?, ?, ?, ?)
                             ON CONFLICT(movie_id, uid) DO UPDATE SET value = excluded.value, at = excluded.at`),
    delReaction: db.prepare('DELETE FROM reactions WHERE movie_id = ? AND uid = ?'),
    comments: db.prepare('SELECT id, uid, name, text, at FROM comments WHERE movie_id = ? AND hidden = 0 ORDER BY at DESC, id DESC LIMIT 200'),
    commentCount: db.prepare('SELECT COUNT(*) AS n FROM comments WHERE movie_id = ? AND hidden = 0'),
    addComment: db.prepare('INSERT INTO comments (movie_id, uid, name, text, at) VALUES (?, ?, ?, ?, ?)'),
    comment: db.prepare('SELECT * FROM comments WHERE id = ?'),
    hideComment: db.prepare('UPDATE comments SET hidden = 1 WHERE id = ?'),
    showComment: db.prepare('UPDATE comments SET hidden = 0 WHERE id = ?'),
    delComment: db.prepare('DELETE FROM comments WHERE id = ?'),
    addFeedback: db.prepare('INSERT INTO comments (movie_id, uid, name, text, at, kind, rating, contact, src) VALUES (0, ?, ?, ?, ?, ?, ?, ?, ?)'),
    adminCounts: db.prepare('SELECT SUM(hidden = 0) AS "all", SUM(hidden = 1) AS hidden, SUM(hidden = 0 AND at > ?) AS day, SUM(hidden = 0 AND at > ?) AS week, SUM(hidden = 0 AND movie_id = 0) AS fb, SUM(hidden = 0 AND movie_id = 0 AND at > ?) AS fbday FROM comments'),
    adminTop: db.prepare('SELECT movie_id AS movie, COUNT(*) AS n FROM comments WHERE hidden = 0 AND movie_id > 0 AND at > ? GROUP BY movie_id ORDER BY n DESC LIMIT 8'),
    addShot: db.prepare('INSERT INTO feedback_shots (id, img) VALUES (?, ?)'),
    shot: db.prepare('SELECT img FROM feedback_shots WHERE id = ?'),
    delShot: db.prepare('DELETE FROM feedback_shots WHERE id = ?'),
    setCommentMeta: db.prepare('UPDATE comments SET ip = ?, device = ?, ua = ? WHERE id = ?'),
    sessionDevice: db.prepare('SELECT device FROM sessions WHERE token_hash = ?'),
    lastSessionOf: db.prepare('SELECT ip, device FROM sessions WHERE uid = ? ORDER BY last_seen DESC LIMIT 1'),
    recentByUser: db.prepare('SELECT COUNT(*) AS n FROM comments WHERE uid = ? AND at > ?'),
    views: db.prepare('SELECT n FROM views WHERE movie_id = ?'),
    addView: db.prepare('INSERT INTO views (movie_id, n) VALUES (?, 1) ON CONFLICT(movie_id) DO UPDATE SET n = n + 1'),
    addViewDay: db.prepare('INSERT INTO views_daily (movie_id, day, n) VALUES (?, ?, 1) ON CONFLICT(movie_id, day) DO UPDATE SET n = n + 1'),
    topSince: db.prepare('SELECT movie_id, SUM(n) AS n FROM views_daily WHERE day >= ? GROUP BY movie_id ORDER BY n DESC, movie_id LIMIT ?'),
    topAll: db.prepare('SELECT movie_id, n FROM views ORDER BY n DESC, movie_id LIMIT ?')
  };

  /* --- Like/dislike va izohlar --- */
  const admins = new Set(cfg.adminUids || []);
  /* Admin panel uchun: so'rovdagi GitHub token sayt omboriga yozish huquqiga egami (api.github.com → permissions.push).
     Javob 10 daqiqa xotirada turadi (token o'zi saqlanmaydi — faqat sha256 xeshi). */
  const DAY = 86400000;
  const ghRepo = cfg.ghRepo || 'AbdulazizJuraev/dezomax';
  const ghOk = new Map();
  const fbHits = new Map();   // fikr: IP → { soat, son }
  const checkGithub = deps.verifyGithub || (async tok => {
    const r = await fetch('https://api.github.com/repos/' + ghRepo, { headers: { authorization: 'Bearer ' + tok, accept: 'application/vnd.github+json', 'user-agent': 'dezomax-pay' }, signal: AbortSignal.timeout(10000) });
    if (!r.ok) return false;
    const j = await r.json();
    return !!(j.permissions && (j.permissions.push || j.permissions.admin));
  });
  async function isRepoAdmin(req) {
    const m = /^GitHub\s+(\S{20,200})$/i.exec(req.headers.authorization || '');
    if (!m) return false;
    const key = crypto.createHash('sha256').update(m[1]).digest('hex');
    const hit = ghOk.get(key);
    if (hit && hit.until > now()) return hit.ok;
    let ok = false;
    try { ok = await checkGithub(m[1]); } catch { ok = false; }
    if (ghOk.size > 500) ghOk.clear();
    ghOk.set(key, { ok, until: now() + (ok ? 600000 : 60000) });
    return ok;
  }
  const movieIdOf = v => { const n = Number(v); return Number.isInteger(n) && n > 0 && n < 1e12 ? n : 0; };
  function socialOf(movie, user) {
    const c = q.reactCounts.get(movie, movie) || {};
    return {
      views: q.views.get(movie)?.n || 0,
      likes: Number(c.likes) || 0,
      dislikes: Number(c.dislikes) || 0,
      mine: user ? (q.myReaction.get(movie, user.uid)?.value || 0) : 0,
      total: q.commentCount.get(movie).n,
      comments: q.comments.all(movie).map(r => ({
        id: r.id, name: r.name || 'Tomoshabin', text: r.text, at: r.at,
        mine: !!user && r.uid === user.uid, canDelete: !!user && (r.uid === user.uid || admins.has(user.uid))
      })),
      admin: !!user && admins.has(user.uid)
    };
  }
  // ko'rishlar: bir IP bir kinoni 6 soat ichida faqat bir marta sanaydi (xotirada, server qayta ishga tushsa tozalanadi)
  const seen = new Map();
  const VIEW_MS = 6 * 3600000;
  function addView(req, movie) {
    const k = ipOf(req) + '|' + movie, t = now();
    if ((seen.get(k) || 0) > t - VIEW_MS) return false;
    if (seen.size > 100000) for (const [kk, tt] of seen) { if (tt <= t - VIEW_MS) seen.delete(kk); }
    if (seen.size > 100000) seen.clear();
    seen.set(k, t);
    q.addView.run(movie);
    q.addViewDay.run(movie, dayOf(t));
    return true;
  }
  // Toshkent vaqti bo'yicha kun raqami (yarim tunda yangi kun boshlanadi)
  const dayOf = t => Math.floor((t + 5 * 3600000) / 86400000);
  // TOP: so'nggi 1 / 7 / 30 kun yoki hamma vaqt; natija 1 daqiqa keshlanadi
  const topCache = new Map();
  function topOf(days, limit) {
    const key = days + ':' + limit, c = topCache.get(key), t = now();
    if (c && c.at > t - 60000) return c.items;
    const rows = days ? q.topSince.all(dayOf(t) - days + 1, limit) : q.topAll.all(limit);
    const items = rows.map(r => ({ movie: Number(r.movie_id), views: Number(r.n) }));
    topCache.set(key, { at: t, items });
    return items;
  }
  // izoh matni: boshqaruv va ko'rinmas belgilarsiz, 2 tadan ortiq bo'sh qatorsiz, 1000 belgigacha
  const cleanText = t => String(t || '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F​-‏‪-‮]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim().slice(0, 1000);

  const tx = fn => { db.exec('BEGIN IMMEDIATE'); try { const r = fn(); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; } };

  /* --- Click (Shop API) --- */
  const fail = (p, code, note, extra = {}) => ({ click_trans_id: p.click_trans_id, merchant_trans_id: p.merchant_trans_id, ...extra, error: code, error_note: note });
  const ERR = { sign: [-1, 'SIGN CHECK FAILED!'], amount: [-2, 'Incorrect parameter amount'], action: [-3, 'Action not found'],
                paid: [-4, 'Already paid'], noUser: [-5, 'User does not exist'], noTx: [-6, 'Transaction does not exist'],
                req: [-8, 'Error in request from click'], cancelled: [-9, 'Transaction cancelled'] };
  const e = (p, k, extra) => fail(p, ERR[k][0], ERR[k][1], extra);
  const timingSafe = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
  const sameAmount = (clickAmount, so) => Math.round(Number(clickAmount) * 100) === so * 100;

  function clickPrepare(p) {
    for (const k of ['click_trans_id', 'service_id', 'merchant_trans_id', 'amount', 'action', 'sign_time', 'sign_string']) {
      if (p[k] === undefined || p[k] === '') return e(p, 'req');
    }
    if (String(p.service_id) !== String(cfg.serviceId)) return e(p, 'req');
    const sign = md5(`${p.click_trans_id}${p.service_id}${cfg.secretKey}${p.merchant_trans_id}${p.amount}${p.action}${p.sign_time}`);
    if (!timingSafe(sign, String(p.sign_string))) return e(p, 'sign');
    if (Number(p.action) !== 0) return e(p, 'action');
    const order = /^\d+$/.test(String(p.merchant_trans_id)) ? q.order.get(Number(p.merchant_trans_id)) : null;
    if (!order) return e(p, 'noUser');
    if (!sameAmount(p.amount, order.amount)) return e(p, 'amount');
    if (order.status === 'paid') return e(p, 'paid');
    if (order.status === 'cancelled') return e(p, 'cancelled');
    q.setPrepared.run(String(p.click_trans_id), String(p.click_paydoc_id || ''), order.id);
    return { click_trans_id: p.click_trans_id, merchant_trans_id: p.merchant_trans_id, merchant_prepare_id: order.id, error: 0, error_note: 'Success' };
  }

  function clickComplete(p) {
    for (const k of ['click_trans_id', 'service_id', 'merchant_trans_id', 'merchant_prepare_id', 'amount', 'action', 'sign_time', 'sign_string']) {
      if (p[k] === undefined || p[k] === '') return e(p, 'req');
    }
    if (String(p.service_id) !== String(cfg.serviceId)) return e(p, 'req');
    const sign = md5(`${p.click_trans_id}${p.service_id}${cfg.secretKey}${p.merchant_trans_id}${p.merchant_prepare_id}${p.amount}${p.action}${p.sign_time}`);
    if (!timingSafe(sign, String(p.sign_string))) return e(p, 'sign');
    if (Number(p.action) !== 1) return e(p, 'action');
    const order = /^\d+$/.test(String(p.merchant_trans_id)) ? q.order.get(Number(p.merchant_trans_id)) : null;
    if (!order) return e(p, 'noUser');
    if (String(order.id) !== String(p.merchant_prepare_id) || order.click_trans_id !== String(p.click_trans_id)) return e(p, 'noTx');
    if (!sameAmount(p.amount, order.amount)) return e(p, 'amount');
    if (order.status === 'paid') return e(p, 'paid');
    if (order.status === 'cancelled') return e(p, 'cancelled');
    if (order.status !== 'prepared') return e(p, 'noTx');
    if (Number(p.error) < 0) { q.setCancelled.run(order.id); return e(p, 'cancelled'); }   // Click to'lovni bekor qildi
    tx(() => {
      q.setPaid.run(now(), order.id);
      q.credit.run(order.amount, order.uid);
      q.addPayment.run(order.uid, now(), order.amount, 'topup', 'Click', String(order.id), null, null);
    });
    return { click_trans_id: p.click_trans_id, merchant_trans_id: p.merchant_trans_id, merchant_confirm_id: order.id, error: 0, error_note: 'Success' };
  }

  /* --- Telegram orqali tasdiqlash ---
     1) sayt /api/tg/start → chipta (ticket) va t.me havolasi
     2) foydalanuvchi botni ochadi → Telegram /tg/webhook ga "/start <ticket>" yuboradi
     3) server 6 xonali kod yaratib, botdan foydalanuvchiga yuboradi (kod bazada faqat xesh holida)
     4) sayt /api/tg/verify {ticket, code} → sessiya tokeni */
  const TICKET_MS = 10 * 60000;             // chipta 10 daqiqa yashaydi
  const tgOn = () => !!(cfg.tgBotToken && cfg.tgBotName);
  const tgSend = deps.tgSend || (async (chatId, text) => {
    await fetch(`https://api.telegram.org/bot${cfg.tgBotToken}/sendMessage`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text, parse_mode: 'HTML' })
    });
  });

  function tgStart() {
    q.dropTickets.run(now());
    const ticket = crypto.randomBytes(16).toString('base64url');
    q.addTicket.run(ticket, now(), now() + TICKET_MS);
    return { ticket, link: `https://t.me/${cfg.tgBotName}?start=${ticket}` };
  }

  // Bot (server/bot.js): kino qidirish, menyu, Mini App, inline rejim, yangiliklar — kirish kodidan boshqa hamma xabarlar
  const tgApi = deps.tgApi || (async (method, payload) => {
    try {
      const r = await fetch(`https://api.telegram.org/bot${cfg.tgBotToken}/${method}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload || {}), signal: AbortSignal.timeout(20000)
      });
      return await r.json();
    } catch (e) { return { ok: false, description: e.message }; }
  });
  const bot = tgOn() ? createBot({
    site: cfg.siteUrl || 'https://dezomax.uz/', botName: cfg.tgBotName, db, api: tgApi, now, webhookSecret: cfg.tgWebhookSecret,
    fetchCatalog: deps.fetchCatalog || (async () => {
      const r = await fetch(cfg.botCatalogUrl || 'https://dezomax.uz/bot-catalog.json', { signal: AbortSignal.timeout(60000) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }),
    log: deps.log || (m => console.log(m))
  }) : null;

  async function tgWebhook(update) {
    const msg = update && (update.message || update.edited_message);
    const text = msg && msg.text ? String(msg.text).trim() : '';
    const chat = msg && msg.chat ? msg.chat : null;
    // saytdagi «Telegram orqali tasdiqlash» chiptasi: /start <ticket> (film-123 — bot havolasi, chipta emas)
    const m = /^\/start\s+(?!film-)([\w-]{10,64})$/.exec(text);
    if (!chat || !m) {
      if (bot) await bot.handle(update);
      return { ok: true };
    }
    const tkt = q.ticket.get(m[1]);
    if (!tkt || tkt.used || tkt.expires_at <= now()) {
      await tgSend(chat.id, 'Havola eskirgan. Saytda tugmani qayta bosing.');
      return { ok: true };
    }
    const code = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    const name = [msg.from?.first_name, msg.from?.last_name].filter(Boolean).join(' ').slice(0, 60);
    q.setTicketCode.run(sha256(code), String(chat.id), name, now() + TICKET_MS, tkt.ticket);
    await tgSend(chat.id, `DezoMax tasdiqlash kodi: <b>${code}</b>\n\nKodni saytdagi oynaga yozing. Kod 10 daqiqa amal qiladi.\nAgar buni siz so'ramagan bo'lsangiz — kodni hech kimga bermang.`);
    return { ok: true };
  }

  function tgVerify(ticket, code) {
    const tkt = q.ticket.get(String(ticket || ''));
    if (!tkt || tkt.used || !tkt.code_hash || tkt.expires_at <= now()) return { error: 'Kod eskirgan, qaytadan urining' };
    if (tkt.tries >= 5) return { error: 'Juda ko\'p urinish. Botni qayta oching.' };
    q.ticketTry.run(tkt.ticket);
    if (!timingSafe(sha256(String(code || '')), tkt.code_hash)) return { error: 'Kod noto\'g\'ri' };
    q.ticketUsed.run(tkt.ticket);
    const uid = 'tg_' + tkt.tg_id;
    q.upsertUser.run(uid, '', tkt.tg_name || '', now());
    const token = crypto.randomBytes(32).toString('base64url');
    q.addSession.run(sha256(token), uid, now() + SESSION_MS);
    return { token, uid, name: tkt.tg_name || '', balance: q.user.get(uid).balance };
  }

  /* --- Sessiya --- */
  // Mijoz IP'si: CF-Connecting-IP ni Cloudflare o'zi yozadi. X-Forwarded-For ning BOSHIDAGI qiymatlarni mijoz o'zi
  // yozib yuborishi mumkin, shuning uchun zaxirada faqat oxirgisi (proksi qo'shgani) olinadi.
  const ipOf = req => String(req.headers['cf-connecting-ip'] || String(req.headers['x-forwarded-for'] || '').split(',').pop().trim()
    || req.socket?.remoteAddress || '').trim().replace(/^::ffff:/, '').slice(0, 45);
  const authUser = req => {
    const m = /^Bearer\s+([\w-]{20,})$/.exec(req.headers.authorization || '');
    if (!m) return null;
    const th = sha256(m[1]);
    const s = q.session.get(th, now());
    if (!s) return null;
    const ip = ipOf(req);
    if (!s.last_seen || now() - s.last_seen > 300000 || (ip && ip !== s.ip)) q.seen.run(now(), ip || s.ip || null, th);
    const u = q.user.get(s.uid);
    return u ? Object.assign(u, { th }) : null;
  };

  /* --- Google Play obunalari (2026-11-27) ---
     Ilova (BillingPlugin.java) xariddan keyin purchaseToken yuboradi. Server uni Google Play Developer API orqali
     tekshiradi (subscriptionsv2), akkauntga bog'laydi va tasdiqlaydi (acknowledge). Tasdiqlanmagan xaridni Google 3 kunda qaytaradi. */
  const play = deps.play || null;
  const PLAY_PRODUCTS = { dezomax_standard: 'standard', dezomax_premium: 'premium' };
  const PLAY_OK = ['SUBSCRIPTION_STATE_ACTIVE', 'SUBSCRIPTION_STATE_IN_GRACE_PERIOD', 'SUBSCRIPTION_STATE_CANCELED'];
  const playAcct = uid => sha256('dzx-play:' + uid).slice(0, 40);      // obfuscatedAccountId: Google'ga uid ochiq ketmaydi
  const playParse = sub => {
    const li = (sub.lineItems || []).find(l => PLAY_PRODUCTS[l.productId]);
    if (!li) return null;
    return { product: li.productId, plan: PLAY_PRODUCTS[li.productId], base: li.offerDetails?.basePlanId || '',
      state: String(sub.subscriptionState || ''), expiry: Date.parse(li.expiryTime) || 0,
      acct: sub.externalAccountIdentifiers?.obfuscatedExternalAccountId || '',
      needAck: sub.acknowledgementState === 'ACKNOWLEDGEMENT_STATE_PENDING' };
  };
  const playActive = (p, t) => PLAY_OK.includes(p.state) && p.expiry > t;
  const playStatus = uid => {
    const best = q.playSubsOf.all(uid).find(r => PLAY_OK.includes(r.state) && r.expiry > now());
    return best ? { plan: best.plan, until: best.expiry, base: best.base, state: best.state } : { plan: null };
  };

  /* --- Promokodlar (2026-12-15): kod → "Reklamasiz" ('standard') tarifi. Kodlar va kim ishlatgani serverda; mijoz ularni ko'rmaydi --- */
  const PROMO_PLAN = 'standard';
  const promoNorm = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24);
  const promoStatus = uid => {
    const t = now(), g = q.promoGrantsOf.all(uid);
    const until = g.reduce((m, r) => Math.max(m, r.until), 0);
    return { plan: until > t ? PROMO_PLAN : null, until: until > t ? until : 0, codes: g.map(r => ({ code: r.code, at: r.at, until: r.until })) };
  };

  /* --- Qurilmalar (akkauntga kirgan joylar) --- */
  const deviceOf = d => {
    if (!d || typeof d !== 'object' || !/^d[a-z0-9]{4,40}$/.test(String(d.id || ''))) return null;
    const clean = v => String(v || '').replace(/[^\w .\-]/g, '').trim().slice(0, 30);
    return { id: String(d.id), os: clean(d.os), app: clean(d.app), model: clean(d.model), type: ['desktop', 'tablet'].includes(d.type) ? d.type : 'phone' };
  };
  // bir qurilmadagi bir nechta sessiya — bitta qator (eng yangisi)
  const devicesOf = user => {
    const seen = new Set(), out = [];
    for (const r of q.devices.all(user.uid, now())) {
      const key = r.device_id || 's' + r.token_hash.slice(0, 12);
      if (seen.has(key)) continue;
      seen.add(key);
      let d = {}; try { d = JSON.parse(r.device || '{}'); } catch {}
      out.push({ id: key, os: d.os || '', app: d.app || '', model: d.model || '', type: d.type || 'phone', current: r.token_hash === user.th, addedAt: r.created_at || null, lastSeen: r.last_seen || null, ip: r.ip || '' });
    }
    return out.sort((a, b) => b.current - a.current || (b.lastSeen || 0) - (a.lastSeen || 0));
  };

  /* --- Sharh yozilgan IP va qurilma (2026-12-05) ---
     IP — ipOf (yuqorida). Qurilma — akkauntga kirilgan sessiyadagi ma'lumot (model Chrome'ning
     getHighEntropyValues'idan), bo'lmasa User-Agent'dan taxmin. */
  const uaDevice = ua => {
    ua = String(ua || '');
    let os = '', model = '', type = /Mobi|iPhone|Android/.test(ua) ? 'phone' : 'desktop';
    let m;
    if ((m = /Android ([\d.]+)(?:; ([^;)]+?))?(?: Build|[;)])/.exec(ua))) { os = 'Android ' + m[1]; if (m[2] && m[2] !== 'K' && !/^wv$|Linux/.test(m[2])) model = m[2].trim(); }
    else if ((m = /(iPhone|iPad); CPU (?:iPhone )?OS ([\d_]+)/.exec(ua))) { os = 'iOS ' + m[2].replace(/_/g, '.'); model = m[1]; if (m[1] === 'iPad') type = 'tablet'; }
    else if (/Windows NT/.test(ua)) os = 'Windows';
    else if (/Mac OS X/.test(ua)) os = 'macOS';
    else if (/Linux/.test(ua)) os = 'Linux';
    if (/Tablet|iPad/.test(ua)) type = 'tablet';
    if ((m = /DezoMaxApp \(([^)]+)\)/.exec(ua))) { os = os.startsWith('Android') ? os : 'Android'; model = m[1].replace(/[^\w .\-]/g, '').slice(0, 30); type = 'phone'; }
    const app = /DezoMaxApp/.test(ua) ? 'DezoMax App' : /YaBrowser/.test(ua) ? 'Yandex' : /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /SamsungBrowser/.test(ua) ? 'Samsung Internet' : /Firefox\//.test(ua) ? 'Firefox' : /CriOS|Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : '';
    return { os, app, model, type };
  };
  const commentMeta = (id, req, user, sent) => {
    try {
      const ua = String(req.headers['user-agent'] || '').slice(0, 300);
      let d = null;
      if (user && user.th) { try { d = JSON.parse(q.sessionDevice.get(user.th)?.device || 'null'); } catch {} }
      const u = uaDevice(ua);
      if (!d || !d.os) d = u; else if (!d.model && u.model) d.model = u.model;
      if (sent) d = { ...sent, model: sent.model || d.model };   // shikoyat yuborilayotgan qurilmaning o'zi aytgan model
      q.setCommentMeta.run(ipOf(req) || null, JSON.stringify({ os: d.os || '', app: d.app || '', model: d.model || '', type: d.type || 'phone' }), ua, id);
    } catch (e) { console.error('commentMeta', e.message); }
  };

  /* --- Oddiy tezlik cheklovi (IP bo'yicha, daqiqada) --- */
  const hits = new Map();
  const limited = (req, key, max) => {
    const k = key + '|' + ipOf(req), t = Math.floor(now() / 60000), h = hits.get(k);
    if (!h || h.t !== t) { hits.set(k, { t, n: 1 }); if (hits.size > 5000) hits.clear(); return false; }
    return ++h.n > max;
  };

  const guestHits = new Map();
  const guestFlood = (req, movie) => {
    const k = ipOf(req) + '|' + movie, t = Math.floor(now() / 3600000), h = guestHits.get(k);
    if (!h || h.t !== t) { guestHits.set(k, { t, n: 1 }); if (guestHits.size > 5000) guestHits.clear(); return false; }
    return ++h.n > 20;
  };
  const origins = new Set(cfg.origins || []);
  const cors = (req, res) => {
    const o = req.headers.origin;
    if (o && origins.has(o)) {
      res.setHeader('Access-Control-Allow-Origin', o);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Max-Age', '86400');
    }
  };
  // Ommaviy javob (2026-11-20, 50 ming kishiga tayyorgarlik): pay.dezomax.uz Cloudflare orqali — bunday javoblar
  // Cloudflare keshida turadi va serverga kelmaydi. Kesh Origin bo'yicha ajratilmaydi, shuning uchun hamma manzilga ruxsat (*):
  // ma'lumot baribir ochiq (ko'rishlar, layklar, izohlar). Shaxsiy javoblar (kirgan foydalanuvchi) — private, no-store.
  const pub = (res, sec) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.removeHeader('Vary');
    res.setHeader('Cache-Control', `public, max-age=${sec}, s-maxage=${sec}`);
  };
  const ytInfoCache = new Map();
  const send = (res, code, obj) => { res.statusCode = code; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(obj)); };

  const readBody = (req, max = 16384) => new Promise((resolve, reject) => {
    let n = 0; const chunks = [];
    req.on('data', c => { n += c.length; if (n > max) { reject(new Error('body katta')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8');
      try {
        if (/json/.test(req.headers['content-type'] || '')) resolve(raw ? JSON.parse(raw) : {});
        else resolve(Object.fromEntries(new URLSearchParams(raw)));
      } catch (er) { reject(er); }
    });
    req.on('error', reject);
  });

  const handler = async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const path = url.pathname;
    cors(req, res);
    // admin API (DezoMax admin — github.io va dezocloud.uz/dezomax-admin'dan): kirish faqat GitHub token bilan, cookie yo'q — har qanday manzilga ruxsat
    if (path.startsWith('/admin/') || path === '/feedback') {   // fikr — sayt, ilova (capacitor) va admin'dan
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Max-Age', '86400');
      res.setHeader('Cache-Control', 'private, no-store');
    }
    if (req.method === 'OPTIONS') { res.statusCode = 204; return res.end(); }
    try {
      if (path === '/health') return send(res, 200, { ok: true });

      // DezoSignal (abdulazizjuraev.github.io/dezosignal): forex, oltin, aksiyalar narxi.
      // Yahoo brauzerga to'g'ridan-to'g'ri bermaydi (CORS) — shu yerdan o'tadi. Faqat ochiq narx o'qiladi.
      if ((path === '/api/yt/playlist' || path === '/api/yt/meta' || path === '/api/yt/shorts') && req.method === 'GET') {
        if (limited(req, 'ytmeta', 90)) return send(res, 429, { error: 'Ko‘p so‘rov' });
        const all = path.endsWith('playlist') && url.searchParams.get('all') === '1';
        if (all && limited(req, 'ytall', 2)) return send(res, 429, { error: 'Ko‘p so‘rov' });   // 150 sahifa — og'ir so'rov
        const r = path.endsWith('playlist')
          ? await ytCached('pl:' + url.searchParams.get('list') + ':' + (url.searchParams.get('hl') || 'en') + (all ? ':all' : ''), () => ytPlaylist(url.searchParams.get('list'), url.searchParams.get('hl') || 'en', all))
          : path.endsWith('shorts')
          ? await ytCached('sh:' + url.searchParams.get('ch'), () => ytShorts(url.searchParams.get('ch')))
          : await ytCached('v:' + url.searchParams.get('v'), () => ytMeta(url.searchParams.get('v')));
        if (!r.error) pub(res, 600);
        return send(res, r.error ? r.status || 502 : 200, r.error ? { error: r.error } : r);
      }
      // Shorts va kino sahifasidagi YouTube raqamlari (ko'rishlar, layklar, izohlar) — DezoCloud'dan (shu serverning o'zida),
      // 30 daqiqa kesh. Avval brauzer to'g'ridan-to'g'ri dezocloud.uz ga so'rardi — u Cloudflare'siz.
      if (path === '/api/yt/info' && req.method === 'GET') {
        if (limited(req, 'ytinfo', 120)) return send(res, 429, { error: 'Ko‘p so‘rov' });
        const v = url.searchParams.get('v') || '';
        if (!/^[\w-]{11}$/.test(v)) return send(res, 400, { error: 'v kerak' });
        const hit = ytInfoCache.get(v);
        let r = hit && Date.now() - hit.at < 1800e3 ? hit.data : null;
        if (!r) {
          try { const x = await fetch('http://127.0.0.1:3000/api/yt/info?v=' + v, { signal: AbortSignal.timeout(15000) }); r = x.ok ? await x.json() : null; } catch { r = null; }
          if (r) { ytInfoCache.set(v, { at: Date.now(), data: r }); if (ytInfoCache.size > 3000) ytInfoCache.delete(ytInfoCache.keys().next().value); }
        }
        if (!r) return send(res, 502, { error: 'YouTube javob bermadi' });
        pub(res, 1800);
        return send(res, 200, r);
      }
      if (path === '/api/yt/live' && req.method === 'GET') {
        if (limited(req, 'ytlive', 60)) return send(res, 429, { error: 'Ko‘p so‘rov' });
        let r;
        try { r = await ytLive(); } catch { r = { at: Date.now(), items: [] }; }
        // shikoyat qilinganlar chiqmaydi
        try { const bad = new Set(q.blockedLive.all().map(x => x.video)); if (bad.size) r = { ...r, items: r.items.filter(x => !bad.has(x.id)) }; } catch { /* jadval hali yo'q */ }
        pub(res, 120);
        return send(res, 200, r);
      }
      if (path === '/api/candles' && req.method === 'GET') {
        if (limited(req, 'candles', 120)) return send(res, 429, { error: 'Ko‘p so‘rov' });
        const r = await (deps.candles || yahooCandles)(url.searchParams);
        if (!r.error) res.setHeader('Cache-Control', 'public, max-age=20');
        return send(res, r.error ? r.status || 502 : 200, r.error ? { error: r.error } : r);
      }

      if (path === '/click/prepare' || path === '/click/complete') {
        if (req.method !== 'POST') return send(res, 405, { error: 'POST kerak' });
        let p = {};
        try { p = await readBody(req); } catch { return send(res, 200, e({}, 'req')); }
        const out = path.endsWith('prepare') ? clickPrepare(p) : clickComplete(p);
        // maxfiy kalit va imzo yozilmaydi
        console.log(JSON.stringify({ t: new Date().toISOString(), click: path.slice(7), trans: p.click_trans_id, order: p.merchant_trans_id, amount: p.amount, error: out.error }));
        return send(res, 200, out);
      }

      if (path === '/tg/webhook' && req.method === 'POST') {
        // Telegram faqat maxfiy yo'l bilan chaqiradi (setWebhook'da secret_token beriladi)
        if (cfg.tgWebhookSecret && req.headers['x-telegram-bot-api-secret-token'] !== cfg.tgWebhookSecret) return send(res, 401, { ok: false });
        if (!tgOn()) return send(res, 200, { ok: true });
        let u = {};
        try { u = await readBody(req); } catch { return send(res, 200, { ok: true }); }
        return send(res, 200, await tgWebhook(u));
      }
      if (path === '/api/tg/start' && req.method === 'POST') {
        if (!tgOn()) return send(res, 503, { error: 'Telegram ulanmagan' });
        if (limited(req, 'tgstart', 20)) return send(res, 429, { error: 'Ko\'p urinish' });
        return send(res, 200, tgStart());
      }
      if (path === '/api/tg/verify' && req.method === 'POST') {
        if (!tgOn()) return send(res, 503, { error: 'Telegram ulanmagan' });
        if (limited(req, 'tgverify', 30)) return send(res, 429, { error: 'Ko\'p urinish' });
        const b = await readBody(req);
        const r = tgVerify(b.ticket, b.code);
        return send(res, r.error ? 400 : 200, r);
      }

      if (path === '/api/login' && req.method === 'POST') {
        if (limited(req, 'login', 20)) return send(res, 429, { error: 'Ko‘p urinish, keyinroq qayta urining' });
        const b = await readBody(req);
        let g; try { g = await verifyGoogle(String(b.idToken || '')); } catch (er) { return send(res, 401, { error: 'Google tasdiqlashi o‘tmadi' }); }
        const uid = 'google_' + g.sub;
        q.upsertUser.run(uid, g.email, g.name, now());
        q.dropOld.run(now());
        const token = crypto.randomBytes(32).toString('base64url'), th = sha256(token);
        q.addSession.run(th, uid, now() + SESSION_MS);
        const dev = deviceOf(b.device);
        q.setDevice.run(dev ? dev.id : null, dev ? JSON.stringify(dev) : null, now(), now(), th);
        if (dev) q.dropDevice.run(uid, dev.id, '-', th);
        q.seen.run(now(), ipOf(req) || null, th);
        return send(res, 200, { token, uid, balance: q.user.get(uid).balance });
      }

      /* --- Televizorga QR kod bilan kirish ---
         1) TV: /api/tv/start → code (QR ichida, ekranda ko'rinadi) va secret (faqat TVda qoladi)
         2) telefon (kirgan foydalanuvchi): /api/tv/approve {code}
         3) TV: /api/tv/poll {secret} → sessiya tokeni (bir marta) */
      if (path === '/api/tv/start' && req.method === 'POST') {
        if (limited(req, 'tvstart', 10)) return send(res, 429, { error: 'Ko‘p urinish' });
        const b = await readBody(req).catch(() => ({}));
        q.dropOldTv.run(now());
        const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';      // O/0, I/1 yo'q
        const code = Array.from({ length: 8 }, () => abc[crypto.randomInt(abc.length)]).join('');
        const secret = crypto.randomBytes(32).toString('base64url'), expires = now() + TV_CODE_MS;
        const dev = deviceOf(b.device);
        q.addTv.run(code, sha256(secret), dev ? JSON.stringify(dev) : null, expires);
        return send(res, 200, { code, secret, expires });
      }
      if (path === '/api/tv/poll' && req.method === 'POST') {
        if (limited(req, 'tvpoll', 90)) return send(res, 429, { error: 'Ko‘p so‘rov' });
        const b = await readBody(req).catch(() => ({}));
        const row = q.tvBySecret.get(sha256(String(b.secret || '')), now());
        if (!row) return send(res, 410, { error: 'Kod eskirgan' });
        if (!row.uid) return send(res, 200, { pending: true });
        q.dropTv.run(row.code);
        const token = crypto.randomBytes(32).toString('base64url'), th = sha256(token);
        q.addSession.run(th, row.uid, now() + SESSION_MS);
        const dev = row.device ? JSON.parse(row.device) : null;
        q.setDevice.run(dev ? dev.id : null, row.device, now(), now(), th);
        const u = q.user.get(row.uid);
        return send(res, 200, { token, uid: u.uid, email: u.email || '', name: u.name || '' });
      }

      const user = authUser(req);
      if (path === '/api/tv/approve' && req.method === 'POST') {
        if (!user) return send(res, 401, { error: 'Avval hisobga kiring' });
        if (limited(req, 'tvapprove', 10)) return send(res, 429, { error: 'Ko‘p urinish' });
        const b = await readBody(req).catch(() => ({}));
        const ok = q.approveTv.run(user.uid, String(b.code || '').toUpperCase(), now()).changes;
        return ok ? send(res, 200, { ok: true }) : send(res, 404, { error: 'Kod eskirgan' });
      }
      if (path === '/social' && req.method === 'GET') {
        if (limited(req, 'social', 120)) return send(res, 429, { error: 'Ko‘p so‘rov' });
        const movie = movieIdOf(url.searchParams.get('movie'));
        if (!movie) return send(res, 400, { error: 'movie kerak' });
        if (user || url.searchParams.has('u')) res.setHeader('Cache-Control', 'private, no-store'); else pub(res, 30);
        return send(res, 200, socialOf(movie, user));
      }
      if (path === '/top' && req.method === 'GET') {
        if (limited(req, 'top', 60)) return send(res, 429, { error: 'Ko‘p so‘rov' });
        const d = url.searchParams.get('days');
        const days = d === 'all' ? 0 : [1, 7, 30].includes(Number(d)) ? Number(d) : 1;
        const limit = Math.min(50, Math.max(1, Number(url.searchParams.get('limit')) || 30));
        pub(res, 120);
        return send(res, 200, { days: days || 'all', items: topOf(days, limit) });
      }
      if (path === '/view' && req.method === 'POST') {
        if (limited(req, 'view', 60)) return send(res, 429, { error: 'Ko‘p so‘rov' });
        const b = await readBody(req).catch(() => ({}));
        const movie = movieIdOf(b.movie);
        if (!movie) return send(res, 400, { error: 'movie kerak' });
        addView(req, movie);
        return send(res, 200, { views: q.views.get(movie)?.n || 0 });
      }
      /* --- DezoMax haqida fikr (fikr.html): kirish shart emas, IP bo'yicha daqiqada 3 ta, soatda 10 ta --- */
      if (path === '/feedback' && req.method === 'POST') {
        if (limited(req, 'feedback', 3)) return send(res, 429, { error: 'Juda tez yuboryapsiz — biroz kuting' });
        const ip = ipOf(req), hr = Math.floor(now() / 3600000), fh = fbHits.get(ip);
        if (fh && fh.h === hr && fh.n >= 10) return send(res, 429, { error: 'Bir soatda 10 tadan ortiq fikr yuborib bo‘lmaydi' });
        const b = await readBody(req, 700000).catch(() => ({}));   // skrinshot bilan
        const text = cleanText(b.text);
        // kino shikoyati: faqat Google bilan kirgan foydalanuvchi va skrinshot bilan
        const report = !!b.report || text.startsWith('Shikoyat:');
        let shot = null;
        if (report) {
          if (!user) return send(res, 401, { error: 'Shikoyat yuborish uchun Google orqali kiring' });
          const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(b.shot || ''));
          shot = m ? Buffer.from(m[1], 'base64') : null;
          if (!shot || shot.length < 100 || shot[0] !== 0xFF || shot[1] !== 0xD8) return send(res, 400, { error: 'Skrinshot biriktiring' });
        }
        if (text.length < 5) return send(res, 400, { error: 'Fikringizni biroz batafsilroq yozing' });
        const kind = ['taklif', 'xato', 'maqtov', 'boshqa'].includes(b.kind) ? b.kind : 'boshqa';
        const rating = [1, 2, 3, 4, 5].includes(Number(b.rating)) ? Number(b.rating) : null;
        const contact = (report ? String(user.email || '') : cleanText(b.contact).replace(/\n/g, ' ')).slice(0, 80) || null;
        const src = b.src === 'app' ? 'app' : 'web';
        const name = (user ? String(user.name || '') : cleanText(b.name).replace(/\n/g, ' ')).trim().slice(0, 60) || 'Mehmon';
        const id = Number(q.addFeedback.run(user ? user.uid : 'guest', name, text, now(), kind, rating, contact, src).lastInsertRowid);
        commentMeta(id, req, user, report ? deviceOf(b.device) : null);
        if (shot) q.addShot.run(id, shot);
        fbHits.set(ip, { h: hr, n: fh && fh.h === hr ? fh.n + 1 : 1 }); if (fbHits.size > 5000) fbHits.clear();
        return send(res, 200, { ok: true, id });
      }

      /* --- Admin: izohlarni boshqarish (admin.html → «Sharhlar») --- */
      if (path.startsWith('/admin/')) {
        if (limited(req, 'admin', 120)) return send(res, 429, { error: 'Ko‘p so‘rov' });
        if (!(await isRepoAdmin(req))) return send(res, 401, { error: 'GitHub token tasdiqlanmadi' });
        /* Shartnomalar (admin.html → «Shartnomalar»): yopiq papkada, faqat admin ko'radi */
        if (path === '/admin/contracts' || path === '/admin/contract') {
          const fs = await import('node:fs');
          const dir = process.env.CONTRACT_DIR || '/opt/dezomax-data/contracts';
          fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
          const idx = dir + '/index.json';
          const list = () => { try { return JSON.parse(fs.readFileSync(idx, 'utf8')); } catch { return []; } };
          const save = a => { fs.writeFileSync(idx + '.tmp', JSON.stringify(a), { mode: 0o600 }); fs.renameSync(idx + '.tmp', idx); };
          if (path === '/admin/contracts' && req.method === 'GET') return send(res, 200, { items: list() });
          const id = String(url.searchParams.get('id') || '');
          if (path === '/admin/contract' && req.method === 'GET') {
            const it = list().find(x => x.id === id);
            if (!it) return send(res, 404, { error: 'Fayl topilmadi' });
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/octet-stream');
            res.setHeader('Content-Disposition', 'attachment');
            res.setHeader('X-Content-Type-Options', 'nosniff');
            return res.end(fs.readFileSync(dir + '/' + it.id + '.' + it.ext));
          }
          if (path === '/admin/contract' && req.method === 'POST') {
            if (url.searchParams.get('action') === 'delete') {
              const all = list(), it = all.find(x => x.id === id);
              if (!it) return send(res, 404, { error: 'Fayl topilmadi' });
              fs.rmSync(dir + '/' + it.id + '.' + it.ext, { force: true });
              save(all.filter(x => x.id !== it.id));
              return send(res, 200, { ok: true });
            }
            const name = String(url.searchParams.get('name') || '').replace(/[\u0000-\u001f]/g, '').slice(-160);
            const ext = (name.split('.').pop() || '').toLowerCase();
            if (!['pdf', 'jpg', 'jpeg', 'png', 'doc', 'docx'].includes(ext)) return send(res, 400, { error: 'Faqat PDF, rasm yoki Word fayli' });
            const buf = await new Promise((ok, no) => {
              let n = 0; const chunks = [];
              req.on('data', c => { n += c.length; if (n > 15 * 1048576) { no(new Error('Fayl 15 MB dan katta')); req.destroy(); } else chunks.push(c); });
              req.on('end', () => ok(Buffer.concat(chunks)));
              req.on('error', no);
            });
            if (!buf.length) return send(res, 400, { error: 'Fayl bo‘sh' });
            const it = { id: now().toString(36) + Math.random().toString(36).slice(2, 8), name, ext, size: buf.length, at: now(), note: String(url.searchParams.get('note') || '').slice(0, 300) };
            fs.writeFileSync(dir + '/' + it.id + '.' + ext, buf, { mode: 0o600 });
            save([it, ...list()]);
            return send(res, 200, { ok: true, item: it });
          }
        }
        if (path === '/admin/comments' && req.method === 'GET') {
          const f = url.searchParams.get('f') || 'all';
          const qs = String(url.searchParams.get('q') || '').trim().slice(0, 80);
          const movie = movieIdOf(url.searchParams.get('movie'));
          const before = Number(url.searchParams.get('before')) || 0;
          const limit = Math.min(100, Math.max(1, Number(url.searchParams.get('limit')) || 50));
          const where = [], args = [];
          if (f === 'hidden') where.push('hidden = 1'); else where.push('hidden = 0');
          if (f === 'new') { where.push('at > ?'); args.push(now() - DAY); }
          if (f === 'feedback') where.push('movie_id = 0');
          if (movie) { where.push('movie_id = ?'); args.push(movie); }
          if (qs) { where.push('(text LIKE ? OR name LIKE ?)'); args.push(`%${qs}%`, `%${qs}%`); }
          if (before) { where.push('id < ?'); args.push(before); }
          const items = db.prepare(`SELECT id, movie_id AS movie, uid, name, text, at, hidden, kind, rating, contact, src, ip, device, ua, EXISTS(SELECT 1 FROM feedback_shots s WHERE s.id = comments.id) AS shot FROM comments WHERE ${where.join(' AND ')} ORDER BY id DESC LIMIT ?`).all(...args, limit)
            .map(r => {
              // eski sharhlar (2026-12-05 gacha) — IP/qurilma yozilmagan: akkauntning oxirgi kirgan qurilmasi ko'rsatiladi (taxminiy)
              let approx = false, ip = r.ip, dev = r.device;
              if (!ip && r.uid && r.uid !== 'guest') { const s = q.lastSessionOf.get(r.uid); if (s) { ip = s.ip; dev = s.device; approx = true; } }
              let device = null; try { device = dev ? JSON.parse(dev) : null; } catch {}
              return { ...r, ip: ip || '', device, approx, name: r.name || 'Tomoshabin', hidden: !!r.hidden, shot: !!r.shot };
            });
          const c = q.adminCounts.get(now() - DAY, now() - 7 * DAY, now() - DAY);
          return send(res, 200, {
            items, more: items.length === limit,
            counts: { all: Number(c.all) || 0, hidden: Number(c.hidden) || 0, new: Number(c.day) || 0, week: Number(c.week) || 0, feedback: Number(c.fb) || 0, feedbackNew: Number(c.fbday) || 0 },
            top: q.adminTop.all(now() - 30 * DAY).map(r => ({ movie: r.movie, n: r.n }))
          });
        }
        if (path === '/admin/shot' && req.method === 'GET') {
          const r = q.shot.get(Number(url.searchParams.get('id')) || 0);
          if (!r) return send(res, 404, { error: 'Izoh topilmadi' });
          res.statusCode = 200;
          res.setHeader('Content-Type', 'image/jpeg');
          res.setHeader('X-Content-Type-Options', 'nosniff');
          return res.end(Buffer.from(r.img));
        }
        if (path === '/admin/comment' && req.method === 'POST') {
          const b = await readBody(req);
          const c = q.comment.get(Number(b.id) || 0);
          if (!c) return send(res, 404, { error: 'Izoh topilmadi' });
          if (b.action === 'hide') q.hideComment.run(c.id);
          else if (b.action === 'show') q.showComment.run(c.id);
          else if (b.action === 'delete') { q.delShot.run(c.id); q.delComment.run(c.id); }
          else return send(res, 400, { error: 'action: hide | show | delete' });
          return send(res, 200, { ok: true });
        }
        /* Promokodlar: ro'yxat / yaratish / o'chirish (admin.html → «Promokodlar») */
        if (path === '/admin/promos' && req.method === 'GET') {
          return send(res, 200, { items: q.promoList.all().map(r => ({ code: r.code, days: r.days, maxUses: r.max_uses, uses: r.uses, expiresAt: r.expires_at, note: r.note || '', createdAt: r.created_at })) });
        }
        if (path === '/admin/promo' && req.method === 'POST') {
          const b = await readBody(req);
          if (b.action === 'delete') {
            const code = promoNorm(b.code);
            tx(() => { q.delPromoGrants.run(code); q.delPromo.run(code); });
            return send(res, 200, { ok: true });
          }
          if (b.action !== 'create') return send(res, 400, { error: 'action: create | delete' });
          const days = Math.floor(Number(b.days) || 30);
          const maxUses = Math.floor(Number(b.maxUses));
          const expiresDays = Math.floor(Number(b.expiresDays) || 0);
          if (!(days >= 1 && days <= 3650)) return send(res, 400, { error: 'Kunlar 1 dan 3650 gacha bo‘lishi kerak' });
          if (!(maxUses >= 0 && maxUses <= 1e6)) return send(res, 400, { error: 'Necha kishi ishlatishi noto‘g‘ri (0 — cheksiz)' });
          let code = promoNorm(b.code);
          if (b.code && code.length < 4) return send(res, 400, { error: 'Kod kamida 4 ta harf yoki raqam bo‘lsin' });
          if (!code) {
            const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';        // O/0, I/1 chalkashmasin
            for (let i = 0; i < 20 && (!code || q.promo.get(code)); i++) code = Array.from(crypto.randomBytes(8), x => abc[x % abc.length]).join('');
          }
          if (q.promo.get(code)) return send(res, 409, { error: 'Bu kod allaqachon bor' });
          q.addPromo.run(code, days, maxUses, expiresDays > 0 ? now() + expiresDays * DAY : 0, String(b.note || '').slice(0, 100), now());
          return send(res, 200, { ok: true, code, days, maxUses });
        }
        return send(res, 404, { error: 'Topilmadi' });
      }

      if (path.startsWith('/api/')) {
        // mehmon ham baho qo'ya oladi (izoh, shikoyat va boshqalar — faqat akkaunt bilan)
        if (!user && path === '/api/react' && req.method === 'POST') {
          if (limited(req, 'react', 60)) return send(res, 429, { error: 'Ko‘p urinish' });
          const b = await readBody(req);
          const movie = movieIdOf(b.movie), v = Number(b.value), gid = String(b.guest || '');
          if (!/^[a-f0-9]{32}$/.test(gid)) return send(res, 401, { error: 'Qayta kiring' });
          if (!movie || ![1, -1, 0].includes(v)) return send(res, 400, { error: 'Noto‘g‘ri so‘rov' });
          if (v === 0) q.delGuest.run(movie, gid);
          else {
            // bitta IP'dan bitta filmga yangi mehmon baholari soatiga 20 tadan oshmaydi (ID almashtirib shishirmaslik uchun)
            if (!q.myGuest.get(movie, gid) && guestFlood(req, movie)) return send(res, 429, { error: 'Ko‘p urinish' });
            q.setGuest.run(movie, gid, v, now());
          }
          const c = q.reactCounts.get(movie, movie) || {};
          return send(res, 200, { likes: Number(c.likes) || 0, dislikes: Number(c.dislikes) || 0, mine: v });
        }
        if (!user) return send(res, 401, { error: 'Qayta kiring' });

        if (path === '/api/report' && req.method === 'POST') {
          if (limited(req, 'report', 20)) return send(res, 429, { error: 'Ko‘p urinish' });
          const b = await readBody(req);
          const video = String(b.video || ''), reason = String(b.reason || '').slice(0, 40);
          if (!/^[\w-]{11}$/.test(video)) return send(res, 400, { error: 'Noto‘g‘ri so‘rov' });
          q.addReport.run(video, user.uid, reason, admins.has(user.uid) ? 1 : 0, now());
          return send(res, 200, { ok: true });
        }
        if (path === '/api/react' && req.method === 'POST') {
          if (limited(req, 'react', 60)) return send(res, 429, { error: 'Ko‘p urinish' });
          const b = await readBody(req);
          const movie = movieIdOf(b.movie), v = Number(b.value);
          if (!movie || ![1, -1, 0].includes(v)) return send(res, 400, { error: 'Noto‘g‘ri so‘rov' });
          if (v === 0) q.delReaction.run(movie, user.uid); else q.setReaction.run(movie, user.uid, v, now());
          const c = q.reactCounts.get(movie, movie) || {};
          return send(res, 200, { likes: Number(c.likes) || 0, dislikes: Number(c.dislikes) || 0, mine: v });
        }
        if (path === '/api/comment' && req.method === 'POST') {
          if (limited(req, 'comment', 6)) return send(res, 429, { error: 'Juda tez yozyapsiz — biroz kuting' });
          const b = await readBody(req);
          const movie = movieIdOf(b.movie), text = cleanText(b.text);
          if (!movie) return send(res, 400, { error: 'Noto‘g‘ri so‘rov' });
          if (text.length < 2) return send(res, 400, { error: 'Izoh juda qisqa' });
          if (q.recentByUser.get(user.uid, now() - 3600000).n >= 30) return send(res, 429, { error: 'Bir soatda 30 tadan ortiq izoh yozib bo‘lmaydi' });
          const name = String(user.name || '').trim().slice(0, 60) || 'Tomoshabin';
          const id = Number(q.addComment.run(movie, user.uid, name, text, now()).lastInsertRowid);
          commentMeta(id, req, user);
          return send(res, 200, { id, name, text, at: now(), mine: true, canDelete: true });
        }
        if (path === '/api/comment/delete' && req.method === 'POST') {
          const b = await readBody(req);
          const c = q.comment.get(Number(b.id) || 0);
          if (!c || c.hidden) return send(res, 404, { error: 'Izoh topilmadi' });
          if (c.uid !== user.uid && !admins.has(user.uid)) return send(res, 403, { error: 'Faqat o‘z izohingizni o‘chira olasiz' });
          q.hideComment.run(c.id);
          return send(res, 200, { ok: true });
        }

        if (path === '/api/device' && req.method === 'POST') {
          const b = await readBody(req).catch(() => ({}));
          const dev = deviceOf(b.device);
          if (dev) {
            q.setDevice.run(dev.id, JSON.stringify(dev), now(), now(), user.th);
            q.dropDevice.run(user.uid, dev.id, '-', user.th);   // shu qurilmaning eski sessiyalari
          }
          return send(res, 200, { devices: devicesOf(user) });
        }
        if (path === '/api/devices' && req.method === 'GET') {
          return send(res, 200, { devices: devicesOf(user) });
        }
        if (path === '/api/devices/remove' && req.method === 'POST') {
          const b = await readBody(req).catch(() => ({}));
          const id = String(b.id || '');
          if (!/^[\w-]{4,41}$/.test(id)) return send(res, 400, { error: 'Noto‘g‘ri so‘rov' });
          const cur = devicesOf(user).find(d => d.current);
          if (cur && cur.id === id) return send(res, 400, { error: 'Bu qurilmadan «Chiqish» tugmasi bilan chiqing' });
          q.dropDevice.run(user.uid, id, /^s[0-9a-f]{12}$/.test(id) ? id.slice(1) : '-', user.th);
          return send(res, 200, { devices: devicesOf(user) });
        }

        if (path === '/api/me' && req.method === 'GET') {
          return send(res, 200, { uid: user.uid, balance: user.balance, payments: q.payments.all(user.uid), playAcct: playAcct(user.uid), play: playStatus(user.uid), promo: promoStatus(user.uid) });
        }
        if (path === '/api/promo/redeem' && req.method === 'POST') {
          if (limited(req, 'promo', 20)) return send(res, 429, { error: 'Ko‘p urinish, birozdan keyin qayta urining' });
          const b = await readBody(req);
          const code = promoNorm(b.code);
          if (code.length < 4) return send(res, 404, { error: 'bad' });
          const t = now();
          const out = tx(() => {
            const p = q.promo.get(code);
            if (!p) return { code: 404 };
            if (p.expires_at && p.expires_at < t) return { code: 410 };
            if (q.promoGrant.get(code, user.uid)) return { code: 409 };
            if (p.max_uses > 0 && p.uses >= p.max_uses) return { code: 410 };
            const cur = promoStatus(user.uid).until;
            const until = Math.max(t, cur) + p.days * DAY;      // bor promokod muddatiga qo'shiladi
            q.addPromoGrant.run(code, user.uid, t, until);
            q.promoUse.run(code);
            return { ok: true, days: p.days };
          });
          if (!out.ok) return send(res, out.code, { error: out.code === 404 ? 'bad' : out.code === 409 ? 'used' : 'over' });
          return send(res, 200, { days: out.days, ...promoStatus(user.uid) });
        }
        if (path === '/api/order' && req.method === 'POST') {
          if (limited(req, 'order', 30)) return send(res, 429, { error: 'Ko‘p urinish' });
          const b = await readBody(req);
          const amount = Math.floor(Number(b.amount));
          if (!(amount >= MIN && amount <= MAX)) return send(res, 400, { error: `Summa ${MIN} dan ${MAX} so‘mgacha bo‘lishi kerak` });
          const id = Number(q.addOrder.run(user.uid, amount, now()).lastInsertRowid);
          const link = new URL('https://my.click.uz/services/pay');
          link.searchParams.set('service_id', cfg.serviceId);
          link.searchParams.set('merchant_id', cfg.merchantId);
          link.searchParams.set('amount', String(amount));
          link.searchParams.set('transaction_param', String(id));
          if (cfg.returnUrl) link.searchParams.set('return_url', cfg.returnUrl);
          return send(res, 200, { orderId: id, url: link.toString() });
        }
        if (path === '/api/spend' && req.method === 'POST') {
          const b = await readBody(req);
          const amount = Math.floor(Number(b.amount));
          if (!(amount > 0 && amount <= MAX)) return send(res, 400, { error: 'Summa noto‘g‘ri' });
          const kind = b.kind === 'plan' ? 'plan' : 'other';
          const ok = tx(() => {
            if (q.debit.run(amount, user.uid, amount).changes !== 1) return false;
            q.addPayment.run(user.uid, now(), -amount, kind, null, null, b.plan ? String(b.plan).slice(0, 20) : null, Number(b.days) || null);
            return true;
          });
          if (!ok) return send(res, 402, { error: 'Balansda mablag‘ yetarli emas', balance: q.user.get(user.uid).balance });
          return send(res, 200, { balance: q.user.get(user.uid).balance });
        }
        if (path === '/api/play/verify' && req.method === 'POST') {
          if (!play) return send(res, 503, { error: 'Google Play to‘lovlari hali ulanmagan' });
          if (limited(req, 'play', 30)) return send(res, 429, { error: 'Ko‘p urinish' });
          const b = await readBody(req);
          const token = String(b.purchaseToken || '');
          if (!/^[\w.\-]{20,600}$/.test(token) || !PLAY_PRODUCTS[b.productId]) return send(res, 400, { error: 'Xarid ma’lumoti noto‘g‘ri' });
          const old = q.playSub.get(token);
          if (old && old.uid !== user.uid) return send(res, 409, { error: 'Bu obuna boshqa akkauntga bog‘langan' });
          let sub;
          try { sub = await play.get(token); } catch (e) { console.error('play verify:', e.message); return send(res, 502, { error: 'Google javob bermadi, birozdan keyin qayta urinib ko‘ring' }); }
          const p = sub && playParse(sub);
          if (!p) return send(res, 400, { error: 'Obuna topilmadi' });
          if (p.acct && p.acct !== playAcct(user.uid)) return send(res, 409, { error: 'Bu obuna boshqa akkauntga bog‘langan' });
          if (p.state === 'SUBSCRIPTION_STATE_PENDING') return send(res, 202, { pending: true });
          if (!playActive(p, now())) return send(res, 402, { error: 'Obuna faol emas', state: p.state });
          const t = now();
          tx(() => {
            if (old) q.updPlaySub.run(p.product, p.plan, p.base, p.state, p.expiry, t, token);
            else {
              q.addPlaySub.run(token, user.uid, p.product, p.plan, p.base, p.state, p.expiry, t, t);
              q.addPayment.run(user.uid, t, 0, 'plan', 'google_play', sha256(token).slice(0, 16), p.plan, Math.max(1, Math.round((p.expiry - t) / 86400000)));
            }
          });
          if (p.needAck) { try { await play.ack(p.product, token); } catch (e) { console.error('play ack:', e.message); } }   // keyingi sync'da yana urinadi
          return send(res, 200, playStatus(user.uid));
        }
        if (path === '/api/play/sync' && req.method === 'POST') {
          if (!play || limited(req, 'playsync', 60)) return send(res, 200, playStatus(user.uid));
          const t = now();
          for (const r of q.playSubsOf.all(user.uid)) {
            if (r.expiry < t - 30 * 86400000) continue;                               // eskisi — tekshirilmaydi
            if (t - r.checked_at < 3600000 && r.expiry > t + 3600000) continue;     // yaqinda tekshirilgan
            try {
              const p = playParse(await play.get(r.token));
              if (!p) continue;
              q.updPlaySub.run(p.product, p.plan, p.base, p.state, p.expiry, t, r.token);
              if (p.needAck && playActive(p, t)) await play.ack(p.product, r.token).catch(e => console.error('play ack:', e.message));
            } catch (e) { console.error('play sync:', e.message); }
          }
          return send(res, 200, playStatus(user.uid));
        }
      }
      return send(res, 404, { error: 'Topilmadi' });
    } catch (er) {
      console.error(er);
      return send(res, 500, { error: 'Server xatosi' });
    }
  };

  /* --- Ilovaga push bildirishnoma (Firebase Cloud Messaging, 2026-11-26) ---
     Admin «Bildirishnomalar» xabarni data/notifications.json ga yozadi. Server uni har 30 soniyada o'qiydi va
     yangisini «dezomax» mavzusiga yuboradi — ilova yopiq bo'lsa ham soniyalar ichida keladi (mobile/.../DezoPushService.java).
     Qoidalar ilovadagi zaxira tekshiruvchi bilan bir xil (mobile/native/notify-runner.js):
       · «hozir» xabari — 1 kundan eski bo'lmasa; · vaqti belgilangan — vaqti kelganda (1 soatdan ko'p kechikkan bo'lsa — yuborilmaydi).
     Birinchi ishga tushishda eski xabarlar yuborilmaydi — faqat «ko'rildi» deb belgilanadi. */
  const pushQ = {
    sent: db.prepare('SELECT 1 FROM push_sent WHERE id = ?'),
    add: db.prepare('INSERT OR IGNORE INTO push_sent (id, at, ok) VALUES (?, ?, ?)'),
    count: db.prepare('SELECT COUNT(*) AS n FROM push_sent')
  };
  const pushAbs = u => /^https:\/\//.test(u || '') ? u : u ? 'https://dezomax.uz/' + String(u).replace(/^\/+/, '') : '';
  async function pushTick(items, send) {
    const t = now(), first = pushQ.count.get().n === 0, out = [];
    for (const n of Array.isArray(items) ? items : []) {
      if (!n || !n.id || pushQ.sent.get(String(n.id))) continue;
      const at = n.at ? Date.parse(n.at) : 0, created = Date.parse(n.created || '') || 0;
      if (at && at > t) continue;                                  // vaqti hali kelmagan — keyingi safar
      const stale = first || (at ? at < t - 3600000 : created && created < t - 86400000);
      if (stale) { pushQ.add.run(String(n.id), t, 0); continue; }
      const data = { id: String(n.id), title: String(n.title || 'DezoMax').slice(0, 120), body: String(n.body || '').slice(0, 400),
        url: String(n.url || '').slice(0, 200), image: pushAbs(n.image).slice(0, 500), cover: pushAbs(n.cover).slice(0, 500) };
      let ok = 0;
      try { await send(data); ok = 1; } catch (e) { console.error('push:', e.message); continue; }   // xato — keyingi safar qayta urinadi
      pushQ.add.run(data.id, t, ok);
      out.push(data.id);
    }
    return out;
  }
  return { handler, db, clickPrepare, clickComplete, pushTick, bot };
}

/* Firebase Cloud Messaging (HTTP v1): xizmat hisobi kaliti (JSON) bilan Google'dan qisqa muddatli token olinadi,
   xabar «dezomax» mavzusiga yuboriladi. Kalit fayli faqat serverda (FCM_KEY_FILE) — GitHub'ga, chatga yozilmaydi. */
function googleTokens(keyFile, scope) {
  const key = JSON.parse(require('node:fs').readFileSync(keyFile, 'utf8'));
  let tok = null, tokUntil = 0;
  const b64u = x => Buffer.from(x).toString('base64url');
  async function accessToken() {
    if (tok && Date.now() < tokUntil - 60000) return tok;
    const iat = Math.floor(Date.now() / 1000);
    const head = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
    const body = b64u(JSON.stringify({ iss: key.client_email, scope, aud: 'https://oauth2.googleapis.com/token', iat, exp: iat + 3600 }));
    const sig = crypto.createSign('RSA-SHA256').update(head + '.' + body).sign(key.private_key).toString('base64url');
    const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${body}.${sig}` }), signal: AbortSignal.timeout(15000) });
    const j = await r.json();
    if (!r.ok || !j.access_token) throw new Error('FCM token: ' + (j.error_description || j.error || r.status));
    tok = j.access_token; tokUntil = Date.now() + (j.expires_in || 3600) * 1000;
    return tok;
  }
  return { key, accessToken };
}

function fcmSender(keyFile) {
  const { key, accessToken } = googleTokens(keyFile, 'https://www.googleapis.com/auth/firebase.messaging');
  return async data => {
    const r = await fetch(`https://fcm.googleapis.com/v1/projects/${key.project_id}/messages:send`, {
      method: 'POST', headers: { authorization: 'Bearer ' + (await accessToken()), 'content-type': 'application/json' },
      body: JSON.stringify({ message: { topic: 'dezomax', data, android: { priority: 'HIGH', ttl: '86400s' } } }), signal: AbortSignal.timeout(15000) });
    if (!r.ok) throw new Error('FCM ' + r.status + ': ' + (await r.text()).slice(0, 200));
  };
}

/* Google Play Developer API: obunani o'qish va tasdiqlash. Xizmat hisobi Play Console → «Пользователи и разрешения»da
   «Просмотр финансовых данных» va «Управление заказами и подписками» huquqlari bilan qo'shilgan bo'lishi kerak. */
function playApi(keyFile, pkg) {
  const { accessToken } = googleTokens(keyFile, 'https://www.googleapis.com/auth/androidpublisher');
  const base = 'https://androidpublisher.googleapis.com/androidpublisher/v3/applications/' + encodeURIComponent(pkg) + '/purchases';
  const req = async (method, url) => {
    const r = await fetch(url, { method, headers: { authorization: 'Bearer ' + (await accessToken()), 'content-type': 'application/json' },
      body: method === 'POST' ? '{}' : undefined, signal: AbortSignal.timeout(15000) });
    const text = await r.text();
    if (!r.ok) throw new Error('Play ' + r.status + ': ' + text.slice(0, 200));
    return text ? JSON.parse(text) : {};
  };
  return {
    get: token => req('GET', base + '/subscriptionsv2/tokens/' + encodeURIComponent(token)),
    ack: (product, token) => req('POST', base + '/subscriptions/' + encodeURIComponent(product) + '/tokens/' + encodeURIComponent(token) + ':acknowledge')
  };
}

module.exports = { createApp, playApi, openDb, googleVerifier, md5, ytPlaylist, ytMeta, ytShorts, ytLive, fcmSender };

/* ---------- Ishga tushirish ---------- */
if (require.main === module) {
  const need = ['CLICK_SERVICE_ID', 'CLICK_MERCHANT_ID', 'CLICK_SECRET_KEY', 'GOOGLE_CLIENT_ID'];   // TG_* ixtiyoriy
  const miss = need.filter(k => !process.env[k]);
  if (miss.length) { console.error('Muhit o‘zgaruvchilari yetishmayapti: ' + miss.join(', ') + ' (server/.env.example ga qarang)'); process.exit(1); }
  const cfg = {
    serviceId: process.env.CLICK_SERVICE_ID, merchantId: process.env.CLICK_MERCHANT_ID,
    secretKey: process.env.CLICK_SECRET_KEY, googleClientId: process.env.GOOGLE_CLIENT_ID,
    dbFile: process.env.DB_FILE || 'dezomax-pay.db',
    origins: (process.env.ALLOWED_ORIGINS || 'https://abdulazizjuraev.github.io').split(',').map(s => s.trim()).filter(Boolean),
    returnUrl: process.env.RETURN_URL || 'https://abdulazizjuraev.github.io/dezomax/account.html#balance',
    tgBotToken: process.env.TG_BOT_TOKEN || '',          // @BotFather bergan token — faqat shu yerda
    tgBotName: process.env.TG_BOT_NAME || '',            // bot foydalanuvchi nomi (@siz)
    tgWebhookSecret: process.env.TG_WEBHOOK_SECRET || '',
    siteUrl: process.env.SITE_URL || 'https://dezomax.uz/',                         // bot havolalari va Mini App
    botCatalogUrl: process.env.BOT_CATALOG_URL || 'https://dezomax.uz/bot-catalog.json',
    adminUids: (process.env.ADMIN_UIDS || '').split(',').map(s => s.trim()).filter(Boolean)   // izohlarni o'chira oladiganlar
  };
  // Google Play obunalari: PLAY_KEY_FILE (bo'lmasa FCM kaliti — o'sha xizmat hisobi Play Console'ga qo'shilgan bo'lsa)
  const playKey = process.env.PLAY_KEY_FILE || process.env.FCM_KEY_FILE;
  let play = null;
  if (playKey) { try { play = playApi(playKey, process.env.PLAY_PACKAGE || 'uz.dezomax.app'); console.log('Google Play obunalari tekshiruvi yoqildi'); } catch (e) { console.error('Play kaliti o‘qilmadi:', e.message); } }
  const app = createApp(cfg, { play });
  const port = Number(process.env.PORT) || 8787;
  http.createServer(app.handler).listen(port, process.env.HOST || '127.0.0.1', () => console.log('DezoMax to‘lov serveri: port ' + port));
  // Telegram bot: katalog (har soat), buyruqlar va Mini App tugmasi (bir marta), kechki yangiliklar (har 10 daqiqada tekshiradi)
  if (app.bot) {
    app.bot.loadCatalog();
    setInterval(() => app.bot.loadCatalog(), 3600000);
    app.bot.setup().then(() => console.log('Telegram bot sozlandi (buyruqlar, Mini App tugmasi)')).catch(e => console.error('bot sozlash:', e.message));
    setInterval(() => app.bot.dailyTick().catch(e => console.error('bot yangiliklar:', e.message)), 600000);
  }
  // Ilovaga push: FCM_KEY_FILE (Firebase → Project settings → Service accounts → kalit JSON) bo'lsa yoqiladi
  if (process.env.FCM_KEY_FILE) {
    let send;
    try { send = fcmSender(process.env.FCM_KEY_FILE); } catch (e) { console.error('push o‘chiq — kalit fayli o‘qilmadi:', e.message); }
    const NOTIFY_URL = process.env.NOTIFY_URL || 'https://raw.githubusercontent.com/AbdulazizJuraev/dezomax/main/data/notifications.json';
    const tick = async () => {
      try {
        const r = await fetch(NOTIFY_URL + '?t=' + Date.now(), { signal: AbortSignal.timeout(15000) });
        if (!r.ok) return;
        const sent = await app.pushTick((await r.json()).items, send);
        if (sent.length) console.log('push yuborildi:', sent.join(', '));
      } catch (e) { console.error('push tekshiruvi:', e.message); }
    };
    if (send) { tick(); setInterval(tick, 30000); console.log('Push bildirishnomalar yoqildi (har 30 soniyada)'); }
  }
}
