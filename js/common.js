/* ============================================================
   DezoMax — umumiy funksiyalar / общие функции
   Barcha sahifalarda ishlatiladi.
   ============================================================ */

/* Shorts bo'limi VAQTINCHA o'chirilgan (2026-12-16, foydalanuvchi so'rovi). Qaytarish: shu qatorni false qiling.
   Bosh sahifa qatori, menyu havolalari, kino sahifasidagi qator va shorts.html (bosh sahifaga yo'naltiradi) — hammasi shu bayroqqa bog'liq. */
const SHORTS_OFF = true;
if (SHORTS_OFF) {
  const st = document.createElement('style');
  st.textContent = 'a[href^="shorts.html"], a[href$="/shorts.html"] { display: none !important; }';   // HTML'dagi tayyor havolalar (pastki qism, bosh sahifa chiplari)
  (document.head || document.documentElement).appendChild(st);
}

/* Kinopoisk uslubi — TEST (bosh sahifada ?kp=1 yoqadi, ?kp=0 o'chiradi; js/home5.js): kartochkalar nomsiz */
try { if (localStorage.getItem('dzx_kp') !== '0' && !/[?&]kp=0/.test(location.search) && !document.documentElement.classList.contains('hbo')) document.documentElement.classList.add('dzx-kp'); } catch (e) {}

/* ---------- Yengil rejim (ilova va telefon/planshet) — 2026-11-18, «ilovada qotmoqda» ----------
   html.dzx-lite: blur (backdrop-filter) yo'q, doimiy aylanuvchi bloklar to'xtaydi (qo'l bilan suriladi),
   treyler kadrlari almashmaydi. Kompyuterda (sichqoncha) — to'liq ko'rinish. */
(function () {
  try {
    const app = /DezoMaxApp|; wv\)/.test(navigator.userAgent) || !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    const touch = matchMedia('(hover: none), (pointer: coarse)').matches;
    if (app || touch) document.documentElement.classList.add('dzx-lite');
    if (app) document.documentElement.classList.add('dzx-app');
  } catch (e) {}
})();

/* ---------- Android ilovasi ----------
   Ilova saytni internetdan ochadi — ilovaga xos qo'shimchalar (orqaga tugmasi, bildirishnomalar,
   gorizontal video) faqat ilova ichida, sahifa skriptlaridan keyin yuklanadi. */
// (yashirin iframe ichida emas — js/offline-pack.js sport sahifasini shunday ochadi; aks holda orqaga tugmasi ikki marta ulanardi)
if (window.top === window && window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) {
  const v = ((document.currentScript && document.currentScript.src) || '').split('?')[1] || '';
  document.addEventListener('DOMContentLoaded', () => {
    const s = document.createElement('script');
    s.src = 'js/app-native.js' + (v ? '?' + v : '');
    document.body.appendChild(s);
  });
}

/* Kartalardagi rasmiy posterlar — admin → Sayt → «Kartalarga rasmiy posterlar (TMDB)» (js/site-config.js → SITE_CONFIG.posters).
   Avvalgi YouTube kadri gorizontal kartalar va fon uchun «cover» bo'lib qoladi. */
function dzxPosters() {
  const P = typeof SITE_CONFIG !== 'undefined' && SITE_CONFIG && SITE_CONFIG.posters;
  if (!P || typeof MOVIES === 'undefined') return;
  // qisqa shakl: "/abc.jpg" — TMDB w342 manzili (fayl kichik bo'lsin); to'liq manzil ham qabul qilinadi
  for (const m of MOVIES) {
    const v = m && P[m.id];
    const p = v && (/^https?:/.test(v) ? v : 'https://image.tmdb.org/t/p/w342' + v);
    if (!p || m.poster === p) continue;
    if (!m.cover && m.poster) m.cover = m.poster;
    m.poster = p;
    m.wide = false;          // endi haqiqiy tik poster bor — karta tik (keng kartada tik rasm qirqilib qolardi)
  }
}
dzxPosters();

/* Ba'zi qurilmalarda (Fold) suzuvchi elementlar (fixed) ko'rinadigan ekrandan kengroq chiqib ketadi:
   ko'rinadigan kenglikni o'lchab, pastki panel va sarlavhani unga moslaymiz (css: html[data-fitw]) */
(function () {
  const vv = window.visualViewport;
  if (!vv) return;
  const de = document.documentElement;
  const fit = () => {
    const w = Math.round(vv.width), cw = de.clientWidth;
    if (w > 0 && cw - w > 1) { de.style.setProperty('--fit-w', w + 'px'); de.setAttribute('data-fitw', ''); }
    else { de.style.removeProperty('--fit-w'); de.removeAttribute('data-fitw'); }
  };
  fit();
  vv.addEventListener('resize', fit);
  addEventListener('resize', fit);
  addEventListener('load', fit);
})();

/* Telefon klaviaturasi ochiq bo'lsa — pastki panel va «yuqoriga» tugmasi yashiriladi (html.dzx-kb, 2026-11-25).
   Ilovada (Capacitor) oyna klaviatura bilan qisqaradi va suzuvchi panel klaviatura ustiga chiqib,
   qidiruv natijalarini yopib qo'yardi. Belgi: matn maydoni fokusda VA ekran balandligi sezilarli qisqargan
   (klaviatura «orqaga» bilan yopilsa, maydon fokusda qolsa ham panel qaytadi). */
(function () {
  if (!matchMedia('(pointer: coarse)').matches) return;
  const de = document.documentElement, vv = window.visualViewport;
  const st = document.createElement('style');
  st.textContent = 'html.dzx-kb .tabbar,html.dzx-kb .to-top{display:none!important}';
  document.head.appendChild(st);
  const NOTXT = /^(button|checkbox|radio|range|submit|reset|file|color|image|hidden)$/i;
  const typing = () => {
    const el = document.activeElement;
    return !!el && (el.isContentEditable || el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !NOTXT.test(el.type)));
  };
  const h = () => Math.min(innerHeight, vv ? vv.height : innerHeight);
  let full = h();
  const upd = () => {
    const t = typing(), cur = h();
    if (!t || cur > full) full = Math.max(cur, t ? full : 0);   // klaviatura yo'q paytdagi to'liq balandlik
    de.classList.toggle('dzx-kb', t && cur < full * 0.8);
  };
  addEventListener('resize', upd);
  if (vv) vv.addEventListener('resize', upd);
  addEventListener('focusin', () => { upd(); setTimeout(upd, 350); });
  addEventListener('focusout', () => setTimeout(upd, 60));
})();

/* ---------- Guruhlar (qismlar) ----------
   Admin → «Guruhlar»: bir nechta video bitta kartaga yig'iladi. Guruh kartasi — 1-qism kinosi,
   unda parts: [1-qism id, 2-qism id, ...]. Qolgan qismlar ro'yxatlardan chiqariladi (PART_MOVIES'da
   saqlanadi) va kino sahifasida «1-qism, 2-qism…» tugmalari orqali ochiladi. Admin'da hammasi ko'rinadi. */
const PART_OF = new Map();      // qism id -> { parent: guruh kartasi id, n: qism raqami (1 dan) }
const PART_MOVIES = new Map();  // ro'yxatlardan chiqarilgan qismlar (id -> kino)
// bosh sahifa to'liq ro'yxatni keyin yuklasa (js/v4.js dzxLoadFull) — qayta hisoblanadi
function buildParts() {
  try {
    if (typeof MOVIES === 'undefined') return;
    PART_OF.clear(); PART_MOVIES.clear();
    const ids = new Set(MOVIES.map(m => m.id));
    for (const m of MOVIES) {
      if (!Array.isArray(m.parts) || m.parts.length < 2 || PART_OF.has(m.id)) continue;
      m.parts.forEach((id, i) => { if (id !== m.id && ids.has(id) && !PART_OF.has(id)) PART_OF.set(id, { parent: m.id, n: i + 1 }); });
    }
    const page = location.pathname.split('/').pop() || 'index.html';
    if (page === 'admin.html' || (document.body && document.body.classList.contains('page-admin'))) return;
    // bir o'tishda (splice sikli 50 000+ kinoda telefonni soniyalab band qilardi)
    let w = 0;
    for (let i = 0; i < MOVIES.length; i++) {
      const m = MOVIES[i];
      if (PART_OF.has(m.id)) PART_MOVIES.set(m.id, m); else MOVIES[w++] = m;
    }
    MOVIES.length = w;
    // davomli film / nusxalar guruhi — «serial» emas, «film» (guruh asli film bo'lgan bo'lsa)
    for (const m of MOVIES) {
      if (Array.isArray(m.parts) && m.parts.length > 1 && !m.eps && m.type === 'serial' && m.groupOrig && m.groupOrig.type === 'film') { partsOf(m); if (m._film) m.type = 'film'; }
    }
  } catch (e) {}
}
buildParts();

/* Guruh kartasining qismlari tartibda (guruh bo'lmasa — bo'sh ro'yxat) */
function partsOf(m) {
  // ixcham qismlar (YouTube kanal seriallari, js/data-channels.js): eps: [[youtubeId, daqiqa], ...]
  if (m && Array.isArray(m.eps) && m.eps.length) {
    // 3-element (ixtiyoriy) — bo'lim: mavsum raqami yoki 'ep' (qismlar), 'sb' (to'plamlar), 'etc' (boshqa qismlar)
    return m.eps.map(([yt, min, sec]) => ({ id: m.id, title: m.title, sec, video: 'https://www.youtube.com/watch?v=' + yt, cover: 'https://i.ytimg.com/vi/' + yt + '/maxresdefault.jpg', duration: min || undefined, source: m.source, audio: m.audio }));
  }
  if (!m || !Array.isArray(m.parts) || m.parts.length < 2) return [];
  const sig = MOVIES.length + ':' + PART_MOVIES.size;
  const memo = DZX_PO.get(m);
  if (memo && memo.sig === sig) return memo.out;
  const list = m.parts.map(id => id === m.id ? m : PART_MOVIES.get(id) || dzxById(id)).filter(Boolean);
  // guruh kartasining o'zida video bo'lmasa (masalan, faqat treylerli asl kino) — u qism emas, faqat muqova
  const real = list.filter(p => p !== m || hasFilm(m));
  const out = dzxFilmParts(m, real.length ? real : list);
  DZX_PO.set(m, { sig, out });
  return out;
}
const DZX_PO = new WeakMap();
let DZX_IDX = null, DZX_IDXN = -1;
function dzxById(id) { if (!DZX_IDX || DZX_IDXN !== MOVIES.length) { DZX_IDX = new Map(MOVIES.map(x => [x.id, x])); DZX_IDXN = MOVIES.length; } return DZX_IDX.get(id); }

/* Davomli filmlar va takroriy nusxalar (2026-12-12): guruhdagi «qismlar» aslida bitta filmning nusxalari (Interstellar ×5) yoki
   alohida filmlar (Tor 1, 2, 3, 4 — har birining bir necha nusxasi) bo'lsa, «1-qism, 2-qism» emas: har film bitta, nusxalar yig'iladi.
   Haqiqiy seriallar (qism nomi/qisqa davomiylik) o'zgarmaydi. Natija m._film bilan belgilanadi. */
const DZX_PTAG = /\b(uzbek|o'zbek|ozbek|tilida|tarjima|hd|fhd|uhd|1080p?|720p?|480p?|360p?|bdrip|bluray|web ?dl|asilmedia|net|mp4|film|kino|premyera|nomi|full|toliq|to'liq|ozbekcha|uzbekcha|fontastik|multfilm|uz)\b/g;
const dzxPartKey = t => String(t || '').toLowerCase().replace(/\(\d{4}\)/g, ' ').replace(/[^a-z0-9а-яё ]/gi, ' ').replace(DZX_PTAG, ' ').replace(/\s+/g, ' ').trim().replace(/ 1( (qism|film|part|chast))?$/, '');
const DZX_FP = new WeakMap();
function dzxFilmParts(m, list) {
  if (!m || !list || list.length < 2) return list;
  const hit = DZX_FP.get(m);
  if (hit && hit.src === list.length) return hit.out;
  let out = list;
  const durs = list.map(p => +p.duration || 0).filter(x => x > 0).sort((a, b) => a - b);
  const med = durs.length ? durs[durs.length >> 1] : 0;
  const epLike = list.filter(p => /qism|серия|\bep\b|fasl|sezon|mavsum|season/i.test((p.title && (p.title.uz || p.title.ru)) || '')).length;
  if (med >= 80 && epLike < list.length / 2) {
    const cl = new Map();
    list.forEach((p, i) => { const k = dzxPartKey(p.title && (p.title.uz || p.title.ru)) || ('#' + p.id); (cl.get(k) || cl.set(k, []).get(k)).push([p, i]); });
    if (cl.size <= 12) {
      const score = p => (hasFilm(p) ? 4 : 0) + (/image\.tmdb\.org/.test(p.poster || '') ? 2 : 0) + (p.type === 'film' ? 1 : 0) + (p === m ? .5 : 0);
      const reps = [...cl.entries()].map(([k, a]) => { const best = a.slice().sort((x, y) => score(y[0]) - score(x[0]) || x[1] - y[1])[0]; const nm = (k.match(/(?:^|\s)(\d{1,2})$/) || [])[1]; return { p: best[0], i: best[1], n: nm ? +nm : 1 }; });
      { const rr = reps.filter(r => !(+r.p.duration > 0 && +r.p.duration < 30)); if (rr.length) reps.splice(0, reps.length, ...rr); }   // treylerlar (<30 daq.) film emas
      if (reps.length < list.length) reps.sort((a, b) => a.n - b.n || a.i - b.i);   // nusxalari bor guruhda — raqam bo'yicha; hammasi alohida bo'lsa — berilgan tartibda
      out = reps.map(r => r.p);
      m._film = true;
      if (out.length === 1) out = hasFilm(m) ? [] : out;
    }
  }
  DZX_FP.set(m, { src: list.length, out });
  return out;
}
/* Guruhga kirgan nusxa — qaysi filmga (qism raqamiga) tegishli: dzxFilmParts natijasidagi o'sha film indeksi (-1 — topilmadi) */
function dzxFilmPartIdx(m, memberId) {
  if (!m || !m._film) return -1;
  const all = (m.parts || []).map(id => id === m.id ? m : PART_MOVIES.get(id) || MOVIES.find(x => x.id === id)).filter(Boolean);
  const me = all.find(p => p.id === memberId);
  if (!me) return -1;
  const k = dzxPartKey(me.title && (me.title.uz || me.title.ru)) || ('#' + me.id);
  return partsOf(m).findIndex(p => (dzxPartKey(p.title && (p.title.uz || p.title.ru)) || ('#' + p.id)) === k);
}

/* ---------- Saytda ko'rinadigan kinolar ----------
   Filmi yoki treyleri bor hamma kino ko'rinadi (Marvel treylerlari ham — kartada «Treyler» belgisi).
   Na videosi, na treyleri bo'lmagan yozuvlar (bo'sh katalog kartalari) ro'yxatlardan chiqariladi. */
/* Kanal videolari (kino tahlillari — FarZidGuy va h.k.) kino emas: faqat o'z bo'limida («Kino tahlillari»),
   bosh sahifa pastida va qidiruvda kinolardan keyin; katalog, «O'xshash kinolar», TOP-10 — faqat kinolar */
const isExtraVideo = m => !!m && m.franchise === 'tahlil';
/* Faqat treyleri bor (to'liq kinosi yo'q) yozuvlar — faqat «Treylerlar» bo'limida (catalog.html?watch=trailer), boshqa joyda ko'rinmaydi (2026-11-19) */
const isTrailerOnly = m => !!m && !m.video && !!m.trailer && !(Array.isArray(m.parts) && m.parts.length) && !(Array.isArray(m.eps) && m.eps.length);
/* Kinoning tili (ovozi): audio (YouTube kanallar, Telegram), lang (RuTube), o'zbek kinolari — 'uz' */
const audioLang = m => (m && (m.audio || m.lang || (m.franchise === 'uzbek' ? 'uz' : ''))) || '';
/* Film nomi yonidagi kichik til belgisi: UZ, RU, EN, TR, HI (2026-12-10). Tili noma'lum bo'lsa — hech narsa */
const langTag = m => { const l = audioLang(m); return /^(uz|ru|en|tr|hi)$/.test(l) ? `<i class="dz-lg">${l.toUpperCase()}</i>` : ''; };
/* «Rus tilidagi kinolar», «Ingliz tilidagi kinolar» (bosh sahifa qatori, catalog.html?lang=ru|en): to'liq kino, tahlil emas */
const LANG_ROWS = { ru: ['Rus tilidagi kinolar', 'Фильмы на русском'], en: ['Ingliz tilidagi kinolar', 'Фильмы на английском'] };
const langFilms = (list, l) => list.filter(m => audioLang(m) === l && m.video && !isExtraVideo(m) && m.type !== 'serial');

/* Bosh sahifa slayderi: faqat admin tanlagan kinolar (25 tagacha), faqat to'liq filmlar — treylerlar chiqmaydi.
   Sayt o'zidan hech narsa qo'shmaydi (foydalanuvchi so'rovi, 2026-10-06). Admin hech narsa tanlamagan bo'lsa —
   rasmiy kanallardagi 5 ta o'zbek filmi (slayder bo'sh qolmasin).
   js/app.js (slayder), js/role.js («Kim tomosha qiladi?» foni) va admin («Rasmiy posterlar») ishlatadi. */
const HERO_MAX = 40;   // karuselda kamida 30 ta (foydalanuvchi so'rovi, 2026-10-13)
/* Slayder kinosi: saytdagi ro'yxatda bo'lmasa ham (videosiz kartalar ro'yxatdan olib tashlanadi) — admin qo'shgan nusxasidan.
   Admin o'zi tanlagan kino slayderda albatta chiqadi (videosi yo'q bo'lsa — «Batafsil») */
const heroMovie = id => MOVIES.find(m => m.id === id)
  || (typeof CUSTOM_MOVIES !== 'undefined' && CUSTOM_MOVIES.find(m => m.id === id))
  || (window.BASE_MOVIES && window.BASE_MOVIES.find(m => m.id === id)) || null;

/* 18+ (2026-12-15): qo'rqinchli (horror) janri, nomida «18+», yosh 18+, tavsifida «18+» bo'lganlar (ADULT_IDS —
   tavsiflar keyin yuklangani uchun oldindan sanab qo'yilgan). Admin formasidagi «Yosh chegarasi» (m.adult) hammasidan ustun. */
const ADULT_IDS = new Set([3385,3386,3387,3388,3389,3390,3391,3392,3393,3394,3395,3396,3397,3398,3399,3400,3401,3403,3404,3405,3460,3483,3694,3712,3716,3721,3890,3891,3892,3893,3894,3895,3896,3897,3898,3899,3900,3901,3902,3903,3904,3905,3907,3908,3909,5058,5060,5162,5220,5359,5373,5374,5696,5835,5838,5841,5891,5892,5970,5981,5998,6099,6100,6141,6156,6246,6292,6293,6395,6447,6663,6852,6853,6906,7200,7330,7357,7358,7428,7487,7673,7908,8053,8230,8231,8267,8409,8418,8419,8541,8940,8963,8967,8971,8973,8974,8981,8982,8987,8988,8989,8990,8992,8995,8996,8998,8999,9000,9001,9002,9034,9095,9099,9105,9106,9111,9113,9114,9116,9117,9118,9123,9124,9126,9127,9128,9199,9200,9201,11294,20794,20867,21044,21323,23861]);
function isAdult(m) {
  if (!m) return false;
  if (typeof m.adult === 'boolean') return m.adult;
  return +m.age >= 18 || ADULT_IDS.has(m.id) || (m.genres || []).includes('horror')
    || /18\s*\+|🔞/.test(`${m.title?.uz || ''} ${m.title?.ru || ''}`);
}

/* Bolalar rejimi: «Bolalar» roli yoki «Mehmon → 0–6 yosh» (js/role.js) */
function kidsMode() {
  try {
    const u = JSON.parse(localStorage.getItem('dezomax_user') || 'null');
    const p = u && u.uid ? JSON.parse(localStorage.getItem('dezomax_profile_' + u.uid) || 'null') : null;
    if (localStorage.getItem('dzx_kids') === '1') return true;   // profil oynasidagi «Bolalar rejimi» (2026-12-12)
    return false && !!p && (p.role === 'child' || (p.role === 'guest' && p.guestAge === '0'));   // rol tanlovi o'chirildi (2026-11-18)
  } catch { return false; }
}
/* Bolalar slayderi: admin → Sayt → «Bolalar slayderi» (hero.kidsIds); tanlanmagan bo'lsa — YouTube'dagi multfilmlar */
function kidsHero(kidsIds) {
  const picked = (kidsIds || []).map(heroMovie).filter(m => m && watchStatus(m) !== 'trailer');
  if (picked.length) return picked.slice(0, HERO_MAX);
  return MOVIES.filter(m => m.type === 'multfilm' && /youtube\.com|youtu\.be/.test(m.video || '')).slice(0, HERO_MAX);
}
/* Slayder takrorlari (2026-11-26): bitta filmning bir necha yozuvi bo'ladi (masalan, haqiqiy film 9301 va FarZidGuy tahlil videosi
   7222691 — ikkalasida ham TMDB 299536 va bir xil poster). Id har xil bo'lgani uchun Set ularni ajratolmasdi — karuselda yonma-yon chiqardi.
   Kalit: TMDB id, bo'lmasa poster fayli (o'lchamsiz). Takror bo'lsa — YouTube kanal videosi emas, saytdagi haqiqiy film qoladi (o'z joyida). */
function heroDedupe(list) {
  const keyOf = m => (m.tmdb && m.tmdb.id) ? 'tmdb:' + (m.tmdb.type || 'movie') + ':' + m.tmdb.id
    : (/image\.tmdb\.org/.test(m.poster || '') ? 'p:' + String(m.poster).split('/').pop() : 'id:' + m.id);
  const isChannel = m => !!m.ch || /youtube\.com|youtu\.be/.test(m.video || '');
  const out = [], at = new Map();
  for (const m of list) {
    if (!m) continue;
    const k = keyOf(m);
    if (!at.has(k)) { at.set(k, out.length); out.push(m); continue; }
    const i = at.get(k);
    if (isChannel(out[i]) && !isChannel(m)) out[i] = m;
  }
  return out;
}

/* Bazadagi takror filmlar (2026-11-26): bitta film bir necha marta yuklangan (Momaqaldiroqchilar* / Thunderbolts (2025),
   T-34 ×4, Kalashnikov ×3, «… (asilmedia net)», «Ты помнишь, реж.» …). Ro'yxatlarda (katalog, bosh sahifa qatorlari)
   har filmdan bittasi — ENG YAXSHISI qoladi, qolganlari yashiriladi (o'z sahifasi ochilaveradi, admin'da hammasi ko'rinadi).
   Takror deyiladi: bir xil TMDB filmi, ikkalasi ham «film», nomida qism/seriya/часть yo'q, yili bir xil (±1).
   Guruh 6 tadan katta bo'lsa (masalan 145 ta «Drama Nomi» bitta TMDB'ga noto'g'ri bog'langan) — tegilmaydi.
   Eng yaxshisi: o'zbekcha > to'liq film; reyting, tavsif, TMDB posteri; «asilmedia», «Kino nomi ➺», «реж.» kabi nomlar — pastroq. */
const DUP_PART_RX = /\d+\s*[-–]?\s*(qism|qisim|seriya|серия|серии|часть|chast|bo['‘’ʻ]?lim)|(qism|seriya|серия|часть|part|chast)\s*\d+/i;
const DUP_JUNK_RX = /asilmedia|uzmovi|kino nomi|yangi kino|tas-ix|\bmob\b|\bhd\b|реж\.|✓|➺/i;
let DUP_HIDE = null, DUP_N = -1;
function dupScore(m) {
  const ws = watchStatus(m), t = title(m);
  return (ws === 'uz' ? 30 : ws === 'full' ? 20 : 0) + (m.rating ? 5 : 0)
    + (((m.desc && (m.desc.uz || m.desc.ru)) || '').length > 100 ? 3 : 0) + (/image\.tmdb\.org/.test(m.poster || '') ? 2 : 0)
    - (DUP_JUNK_RX.test(t) ? 10 : 0) - (m.ch || /youtube\.com|youtu\.be/.test(m.video || '') ? 5 : 0) - Math.min(t.length, 60) / 60;
}
function isDupCopy(m) {
  if (typeof MOVIES === 'undefined' || !m) return false;
  if (DUP_N !== MOVIES.length) {             // ro'yxat to'ldi (data-site bo'laklari) — qayta hisoblanadi
    DUP_N = MOVIES.length; DUP_HIDE = new Set();
    const groups = new Map();
    for (const x of MOVIES) {
      if (x.type !== 'film' || isExtraVideo(x) || DUP_PART_RX.test(title(x))) continue;
      // kalit: TMDB filmi; TMDB id yo'q bo'lsa — TMDB poster fayli (sovet filmlari: «Ты помнишь» / «Ты помнишь, реж.»)
      const k = x.tmdb && x.tmdb.id ? (x.tmdb.type && x.tmdb.type !== 'movie' ? '' : 't' + x.tmdb.id)
        : /image\.tmdb\.org/.test(x.poster || '') ? 'p' + String(x.poster).split('/').pop() : '';
      if (k) (groups.get(k) || groups.set(k, []).get(k)).push(x);
    }
    for (const list of groups.values()) {
      if (list.length < 2 || list.length > 6) continue;
      const ys = list.map(x => +x.year || 0).filter(Boolean);
      if (ys.length > 1 && Math.max(...ys) - Math.min(...ys) > 1) continue;
      const best = list.reduce((a, b) => (dupScore(b) > dupScore(a) ? b : a));
      for (const x of list) if (x !== best) DUP_HIDE.add(x.id);
    }
  }
  return DUP_HIDE.has(m.id);
}

function heroCompose(picked) {
  const films = picked.filter(m => m && watchStatus(m) !== 'trailer').slice(0, HERO_MAX);
  if (films.length) return films;
  const newest = (x, y) => (y.year || 0) - (x.year || 0) || (y.addedAt || 0) - (x.addedAt || 0);
  return MOVIES.filter(m => (m.ch === 'rizanova' || m.ch === 'uzbekkinoofficial') && m.type === 'film'
    && m.meta && m.desc && (m.desc.uz || '').length > 60).sort(newest).slice(0, 5);
}

function hasFilm(m) { return !!(m && m.video && String(m.video).trim()); }
// ro'yxatdan keraksizlarini bir o'tishda olib tashlash (splice siklisiz)
const dzxKeep = ok => { let w = 0; for (let i = 0; i < MOVIES.length; i++) if (ok(MOVIES[i])) MOVIES[w++] = MOVIES[i]; MOVIES.length = w; };
function dzxVisible() {
  try {
    if (typeof MOVIES === 'undefined') return;
    const page = location.pathname.split('/').pop() || 'index.html';
    const admin = page === 'admin.html' || (document.body && document.body.classList.contains('page-admin'));
    // Marvel sahifasi — treyleri bor filmlar ham kerak (ma'lumot sahifasi, film ko'rsatilmaydi)
    if (admin || page === 'movie.html' || page === 'marvel.html' || window.DZX_ID) return;
    // guruh kartasining o'zida video bo'lmasa ham, qismlaridan birida bo'lsa — ko'rinadi
    // bosh sahifada treylerlar umuman chiqmaydi (foydalanuvchi so'rovi, 2026-10-13) — faqat to'liq kinolar
    // partsOf(m).some(hasFilm) bilan bir xil, lekin id bo'yicha Map (MOVIES.find har kinoda — telefonda 1,4 s edi)
    let byId = null;
    const partFilm = m => {
      if (Array.isArray(m.eps) && m.eps.length) return true;
      if (!Array.isArray(m.parts) || m.parts.length < 2) return false;
      byId = byId || new Map(MOVIES.map(x => [x.id, x]));
      return m.parts.some(id => id !== m.id && hasFilm(PART_MOVIES.get(id) || byId.get(id)));
    };
    dzxKeep(m => hasFilm(m) || !(page === 'index.html' || page === '' || !String(m.trailer || '').trim()) || partFilm(m));

    // "Bola" rolidagi foydalanuvchilar: katalog/qidiruv/bosh sahifada faqat multfilmlar ko'rinadi
    if (kidsMode() && (page === 'index.html' || page === '' || page === 'catalog.html' || page === 'search.html' || page === 'favorites.html')) dzxKeep(m => m.type === 'multfilm' && !isAdult(m));
    if (page === 'index.html' || page === 'catalog.html' || page === 'search.html') {
      const u = JSON.parse(localStorage.getItem('dezomax_user') || 'null');
      const p = null && u;   // rol tanlovi («Kim tomosha qiladi?») o'chirildi (2026-11-18) — hamma uchun to'liq katalog
      if (p && p.role === 'child') {
        dzxKeep(m => m.type === 'multfilm');
      }
      // "Mehmon" — tanlagan yosh toifasi bo'yicha (js/role.js): kinolarda yosh chegarasi yo'q — janr bo'yicha,
      // kinoga yosh (m.age) kiritilgan bo'lsa — u ham hisobga olinadi
      if (p && p.role === 'guest' && p.guestAge && p.guestAge !== '18') {
        const age = +p.guestAge;
        const BAN = age < 7 ? ['horror', 'thriller', 'crime', 'war', 'romance', 'detective']
          : age < 13 ? ['horror', 'thriller', 'crime', 'war'] : ['horror'];
        const ok = m => {
          if (m.age && +m.age > age) return false;
          const g = m.genres || [];
          if (g.some(x => BAN.includes(x))) return false;
          if (age < 7) return m.type === 'multfilm' || g.includes('animation') || g.includes('family');
          return true;
        };
        dzxKeep(ok);
      }
    }
  } catch (e) {}
}
dzxVisible();
/* Kinolar bo'laklari (js/data-site.js → dzxData) keyin yuklanib MOVIES qayta yig'ilganda — shu tozalashlar yana */
(window.dzxDataHooks = window.dzxDataHooks || []).push(() => { dzxPosters(); buildParts(); dzxVisible(); });

/* ---------- Ikonkalar ---------- */
/* Barcha skriptlar sahifani chizib bo'lgach — yashirib turilgan qismlar ochiladi (css: .dz-ready) */
document.addEventListener('DOMContentLoaded', () => requestAnimationFrame(() => document.documentElement.classList.add('dz-ready')));

/* Mehmon bahosi: kirmagan odam ham like bosadi — brauzerda tasodifiy ID va o'zi qo'ygan bahosi saqlanadi */
function dzxGuest() {
  let g = '';
  try { g = localStorage.getItem('dzx_guest') || ''; } catch (e) {}
  if (!/^[a-f0-9]{32}$/.test(g)) {
    g = [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join('');
    try { localStorage.setItem('dzx_guest', g); } catch (e) {}
  }
  return g;
}
function dzxGuestMine(movie, v) {
  let all = {};
  try { all = JSON.parse(localStorage.getItem('dzx_guest_rate') || '{}') || {}; } catch (e) {}
  if (v === undefined) return all[movie] || 0;
  if (v) all[movie] = v; else delete all[movie];
  try { localStorage.setItem('dzx_guest_rate', JSON.stringify(all)); } catch (e) {}
}

/* Like/dislike bosilganda YouTube'dagidek animatsiya. Faqat baho haqiqatan qo'yilganda o'ynaydi
   (kirmagan bo'lsa yoki bekor qilinsa — yo'q). Tugma qayta chizilishi mumkin — joyidan qayta topiladi. */
let dzPopT = 0;
document.addEventListener('click', e => {
  const ON = '.is-on, [aria-pressed="true"]';
  const b = e.target.closest?.('button'), ic = b?.querySelector('.dzi-like, .dzi-dis');
  if (!ic || b.matches(ON)) return;
  const like = ic.classList.contains('dzi-like'), sel = like ? '.dzi-like' : '.dzi-dis';
  const r = ic.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
  let tries = 0;
  const wait = () => {
    const now = document.elementsFromPoint(x, y).map(el => el.closest('button')).find(el => el?.querySelector(sel));
    if (!now?.matches(ON)) { if (++tries < 40) dzPopT = setTimeout(wait, 60); return; }
    const svg = now.querySelector(sel), cls = like ? 'dz-pop' : 'dz-nod';
    svg.classList.add(cls);
    setTimeout(() => svg.classList.remove(cls), 700);
    if (!like) return;
    const fx = document.createElement('span');
    fx.className = 'dz-sparks';
    fx.style.cssText = `left:${x}px;top:${y}px`;
    fx.innerHTML = '<i></i>'.repeat(8);
    (document.fullscreenElement || document.body).appendChild(fx);
    setTimeout(() => fx.remove(), 700);
  };
  clearTimeout(dzPopT);
  dzPopT = setTimeout(wait, 30);
}, true);

/* Foydalanuvchi chizgan ikonkalar (premium icons.pdf, 2026-12-11) */
const DZ_IC = {
  like: '<svg class="dzi dzi-like" viewBox="0 0 24 24" aria-hidden="true"><g class="dz-o"><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M3.1 11.6L6.4 11.6C7.3 11.6 7.1 12.3 7.1 13.3C7.1 14.0 7.1 14.8 7.1 15.6C7.1 16.0 7.1 16.3 7.1 16.8L7.1 20.8C7.1 21.2 6.8 21.4 6.4 21.4L3.2 21.4C2.1 21.4 2.4 20.4 2.3 20.1C2.3 19.9 2.3 19.9 2.4 19.8C2.4 19.6 2.3 19.6 2.3 19.4C2.3 18.8 2.3 17.2 2.3 16.5C2.3 15.9 2.3 12.6 2.3 12.2C2.4 11.8 2.7 11.6 3.1 11.6ZM14.1 10.0C16.1 10.0 18.1 10.0 20.1 10.0C20.5 10.0 20.9 10.0 21.2 10.3C21.4 10.4 21.5 10.5 21.6 10.7C21.8 11.1 21.8 11.5 21.7 11.9C21.5 12.3 21.3 12.6 21.0 12.8C20.9 12.9 20.7 13.1 20.6 13.1C20.7 13.3 21.8 13.8 21.3 15.1C21.1 15.6 20.5 16.1 20.0 16.2L20.4 16.6C20.9 17.4 20.4 18.6 19.2 18.9C19.1 18.9 19.1 18.9 19.1 19.0C19.1 19.1 19.6 19.5 19.4 20.2C19.2 20.6 18.9 21.0 18.5 21.1C18.3 21.2 18.1 21.2 17.8 21.2L14.2 21.2C14.1 21.2 13.9 21.3 13.8 21.2C13.1 21.1 10.2 21.3 9.6 21.1C9.3 21.1 9.1 21.0 8.9 20.8C8.5 20.6 8.3 20.1 8.3 19.5L8.3 12.1L9.9 10.0C10.0 9.8 10.1 9.6 10.3 9.5L11.0 8.4C11.6 7.5 12.3 6.3 12.5 5.3C12.7 4.7 12.7 4.2 12.7 3.6C12.7 3.5 12.7 3.3 12.7 3.2C12.9 2.3 14.1 2.2 15.0 3.4C15.2 3.6 15.2 3.9 15.4 4.2C15.8 5.3 15.4 7.1 15.0 8.0L14.3 9.5C14.2 9.6 14.1 9.9 14.1 10.0ZM7.8 10.9C7.7 10.8 7.6 10.6 7.2 10.5C7.0 10.4 6.8 10.4 6.4 10.4L3.1 10.4C2.3 10.4 1.5 10.9 1.3 11.7C1.1 12.2 1.1 12.5 1.1 12.9C1.2 13.8 1.2 14.8 1.2 15.6C1.2 16.6 1.2 17.6 1.2 18.6C1.2 19.7 1.0 20.8 1.5 21.6C1.5 21.7 1.5 21.7 1.6 21.8C1.7 22.0 1.9 22.1 2.0 22.2C2.3 22.4 2.7 22.5 3.2 22.5L6.5 22.5C6.9 22.5 7.2 22.4 7.5 22.3C7.6 22.2 7.7 22.1 7.8 22.0C7.9 21.9 8.0 21.7 8.1 21.6C8.4 21.8 8.4 21.9 9.0 22.2C9.4 22.3 9.8 22.4 10.3 22.4L18.0 22.4C18.5 22.4 19.0 22.2 19.4 21.9C19.6 21.8 19.8 21.6 20.0 21.4C20.1 21.3 20.2 21.1 20.3 21.0C20.5 20.6 20.6 20.3 20.6 19.8C20.6 19.6 20.5 19.6 20.5 19.5C21.0 19.3 21.3 18.8 21.5 18.3C21.7 18.0 21.7 17.9 21.8 17.5C21.8 17.4 21.7 17.1 21.7 17.0C21.6 16.4 21.5 16.7 21.8 16.4C22.0 16.1 22.1 16.1 22.3 15.8C22.7 14.9 22.7 14.0 22.2 13.2C22.4 12.9 22.4 12.9 22.7 12.5C23.0 11.8 23.0 10.9 22.7 10.2C22.3 9.5 21.4 8.9 20.5 8.9L19.4 8.9C19.0 8.9 18.6 8.9 18.2 8.9C17.4 8.9 16.7 8.9 15.9 8.9L16.2 8.2C16.3 8.0 16.3 7.7 16.4 7.4C16.9 5.9 16.8 4.1 15.9 2.8C15.6 2.4 15.6 2.4 15.3 2.1C14.9 1.8 14.3 1.5 13.8 1.5C13.1 1.5 12.7 1.6 12.2 2.0C12.1 2.1 11.9 2.4 11.9 2.6C11.6 3.1 11.7 3.7 11.6 4.3C11.5 5.1 11.4 5.4 11.1 6.1C11.1 6.2 11.0 6.3 10.9 6.4C10.8 6.6 10.7 6.8 10.6 7.0C9.8 8.2 9.5 8.7 8.6 9.8C8.4 10.1 8.0 10.6 7.8 10.9Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M4.3 19.4C4.3 19.9 4.5 20.2 4.9 20.4C6.0 20.9 6.9 19.5 6.1 18.8C5.4 18.1 4.3 18.6 4.3 19.4Z"/></g><g class="dz-f"><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M7.9 14.4L7.9 20.2C7.9 20.6 8.0 20.9 8.1 21.1C8.3 21.5 8.6 21.8 8.9 22.0C9.3 22.2 9.8 22.4 10.2 22.4L18.3 22.4C18.8 22.4 19.4 22.1 19.8 21.7C20.3 21.2 20.6 20.7 20.5 19.9C20.5 19.8 20.5 19.7 20.5 19.6C20.6 19.6 21.0 19.2 21.1 19.1C21.6 18.4 21.9 17.7 21.6 16.9C21.5 16.8 21.5 16.8 21.5 16.6C21.6 16.6 21.6 16.5 21.7 16.5C21.8 16.4 21.8 16.4 21.9 16.3C22.6 15.5 22.8 14.4 22.2 13.6C22.1 13.5 22.1 13.4 22.0 13.3C22.1 13.2 22.3 13.1 22.4 13.0C22.7 12.6 23.0 12.0 23.0 11.4C23.0 10.9 23.0 10.7 22.7 10.2C22.7 10.0 22.4 9.7 22.2 9.6C21.8 9.2 21.3 9.0 20.5 9.0C18.9 9.0 17.4 9.0 15.8 9.0C15.9 8.9 16.3 8.0 16.5 7.4C16.9 5.8 17.1 4.1 16.0 2.7L15.6 2.3C15.2 1.8 14.6 1.4 13.9 1.4C13.5 1.4 13.2 1.5 12.8 1.7C12.3 2.0 12.0 2.5 11.9 3.2L11.8 4.3C11.7 5.4 11.3 6.4 10.8 7.3L8.1 10.9C7.8 11.3 7.9 11.4 7.9 12.1L7.9 13.9C7.9 14.1 7.9 14.0 7.9 14.2C7.9 14.3 7.9 14.3 7.9 14.4Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M3.5 19.5C3.5 19.2 3.6 19.0 3.8 18.7C4.2 18.2 5.2 18.3 5.5 19.0C5.6 19.3 5.6 19.6 5.5 19.9C5.5 20.0 5.4 20.2 5.3 20.2C4.9 20.7 4.1 20.6 3.8 20.2C3.7 20.1 3.5 19.8 3.5 19.5ZM1.0 17.4L1.0 20.8C1.0 21.3 1.2 21.7 1.5 22.0C1.7 22.2 2.2 22.6 2.6 22.6L6.2 22.6C6.6 22.6 6.9 22.3 7.1 22.1C7.3 21.8 7.4 21.4 7.4 21.0L7.4 11.6C7.4 10.9 7.0 10.4 6.3 10.4L2.9 10.4C2.1 10.4 1.3 11.1 1.1 11.9C1.0 12.4 1.0 16.8 1.0 17.4Z"/></g></svg>',
  dislike: '<svg class="dzi dzi-dis" viewBox="0 0 24 24" aria-hidden="true"><g class="dz-o"><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M20.9 12.4L17.6 12.4C16.7 12.4 16.9 11.7 16.9 10.7C16.9 10.0 16.9 9.2 16.9 8.4C16.9 8.0 16.9 7.7 16.9 7.2L16.9 3.2C16.9 2.8 17.2 2.6 17.6 2.6L20.8 2.6C21.9 2.6 21.6 3.6 21.7 3.9C21.7 4.1 21.7 4.1 21.6 4.2C21.6 4.4 21.7 4.4 21.7 4.6C21.7 5.2 21.7 6.8 21.7 7.5C21.7 8.1 21.7 11.4 21.7 11.8C21.6 12.2 21.3 12.4 20.9 12.4ZM9.9 14.0C7.9 14.0 5.9 14.0 3.9 14.0C3.5 14.0 3.1 14.0 2.8 13.7C2.6 13.6 2.5 13.5 2.4 13.3C2.2 12.9 2.2 12.5 2.3 12.1C2.5 11.7 2.7 11.4 3.0 11.2C3.1 11.1 3.3 10.9 3.4 10.9C3.3 10.7 2.2 10.2 2.7 8.9C2.9 8.4 3.5 7.9 4.0 7.8L3.6 7.4C3.1 6.6 3.6 5.4 4.8 5.1C4.9 5.1 4.9 5.1 4.9 5.0C4.9 4.9 4.4 4.5 4.6 3.8C4.8 3.4 5.1 3.0 5.5 2.9C5.7 2.8 5.9 2.8 6.2 2.8L9.8 2.8C9.9 2.8 10.1 2.7 10.2 2.8C10.9 2.9 13.8 2.7 14.4 2.9C14.7 2.9 14.9 3.0 15.1 3.2C15.5 3.4 15.7 3.9 15.7 4.5L15.7 11.9L14.1 14.0C14.0 14.2 13.9 14.4 13.7 14.5L13.0 15.6C12.4 16.5 11.7 17.7 11.5 18.7C11.3 19.3 11.3 19.8 11.3 20.4C11.3 20.5 11.3 20.7 11.3 20.8C11.1 21.7 9.9 21.8 9.0 20.6C8.8 20.4 8.8 20.1 8.6 19.8C8.2 18.7 8.6 16.9 9.0 16.0L9.7 14.5C9.8 14.4 9.9 14.1 9.9 14.0ZM16.2 13.1C16.3 13.2 16.4 13.4 16.8 13.5C17.0 13.6 17.2 13.6 17.6 13.6L20.9 13.6C21.7 13.6 22.5 13.1 22.7 12.3C22.9 11.8 22.9 11.5 22.9 11.1C22.8 10.2 22.8 9.2 22.8 8.4C22.8 7.4 22.8 6.4 22.8 5.4C22.8 4.3 23.0 3.2 22.5 2.4C22.5 2.3 22.5 2.3 22.4 2.2C22.3 2.0 22.1 1.9 22.0 1.8C21.7 1.6 21.3 1.5 20.8 1.5L17.5 1.5C17.1 1.5 16.8 1.6 16.5 1.7C16.4 1.8 16.3 1.9 16.2 2.0C16.1 2.1 16.0 2.3 15.9 2.4C15.6 2.2 15.6 2.1 15.0 1.8C14.6 1.7 14.2 1.6 13.7 1.6L6.0 1.6C5.5 1.6 5.0 1.8 4.6 2.1C4.4 2.2 4.2 2.4 4.0 2.6C3.9 2.7 3.8 2.9 3.7 3.0C3.5 3.4 3.4 3.7 3.4 4.2C3.4 4.4 3.5 4.4 3.5 4.5C3.0 4.7 2.7 5.2 2.5 5.7C2.3 6.0 2.3 6.1 2.2 6.5C2.2 6.6 2.3 6.9 2.3 7.0C2.4 7.6 2.5 7.3 2.2 7.6C2.0 7.9 1.9 7.9 1.7 8.2C1.3 9.1 1.3 10.0 1.8 10.8C1.6 11.1 1.6 11.1 1.3 11.5C1.0 12.2 1.0 13.1 1.3 13.8C1.7 14.5 2.6 15.1 3.5 15.1L4.6 15.1C5.0 15.1 5.4 15.1 5.8 15.1C6.6 15.1 7.3 15.1 8.1 15.1L7.8 15.8C7.7 16.0 7.7 16.3 7.6 16.6C7.1 18.1 7.2 19.9 8.1 21.2C8.4 21.6 8.4 21.6 8.7 21.9C9.1 22.2 9.7 22.5 10.2 22.5C10.9 22.5 11.3 22.4 11.8 22.0C11.9 21.9 12.1 21.6 12.1 21.4C12.4 20.9 12.3 20.3 12.4 19.7C12.5 18.9 12.6 18.6 12.9 17.9C12.9 17.8 13.0 17.7 13.1 17.6C13.2 17.4 13.3 17.2 13.4 17.0C14.2 15.8 14.5 15.3 15.4 14.2C15.6 13.9 16.0 13.4 16.2 13.1Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M19.7 4.6C19.7 4.1 19.5 3.8 19.1 3.6C18.0 3.1 17.1 4.5 17.9 5.2C18.6 5.9 19.7 5.4 19.7 4.6Z"/></g><g class="dz-f"><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M16.1 9.6L16.1 3.8C16.1 3.4 16.0 3.1 15.9 2.9C15.7 2.5 15.4 2.2 15.1 2.0C14.7 1.8 14.2 1.6 13.8 1.6L5.7 1.6C5.2 1.6 4.6 1.9 4.2 2.3C3.7 2.8 3.4 3.3 3.5 4.1C3.5 4.2 3.5 4.3 3.5 4.4C3.4 4.4 3.0 4.8 2.9 4.9C2.4 5.6 2.1 6.3 2.4 7.1C2.5 7.2 2.5 7.2 2.5 7.4C2.4 7.4 2.4 7.5 2.3 7.5C2.2 7.6 2.2 7.6 2.1 7.7C1.4 8.5 1.2 9.6 1.8 10.4C1.9 10.5 1.9 10.6 2.0 10.7C1.9 10.8 1.7 10.9 1.6 11.0C1.3 11.4 1.0 12.0 1.0 12.6C1.0 13.1 1.0 13.3 1.3 13.8C1.3 14.0 1.6 14.3 1.8 14.4C2.2 14.8 2.7 15.0 3.5 15.0C5.1 15.0 6.6 15.0 8.2 15.0C8.1 15.1 7.7 16.0 7.5 16.6C7.1 18.2 6.9 19.9 8.0 21.3L8.4 21.7C8.8 22.2 9.4 22.6 10.1 22.6C10.5 22.6 10.8 22.5 11.2 22.3C11.7 22.0 12.0 21.5 12.1 20.8L12.2 19.7C12.3 18.6 12.7 17.6 13.2 16.7L15.9 13.1C16.2 12.7 16.1 12.6 16.1 11.9L16.1 10.1C16.1 9.9 16.1 10.0 16.1 9.8C16.1 9.7 16.1 9.7 16.1 9.6Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M20.5 4.5C20.5 4.8 20.4 5.0 20.2 5.3C19.8 5.8 18.8 5.7 18.5 5.0C18.4 4.7 18.4 4.4 18.5 4.1C18.5 4.0 18.6 3.8 18.7 3.8C19.1 3.3 19.9 3.4 20.2 3.8C20.3 3.9 20.5 4.2 20.5 4.5ZM23.0 6.6L23.0 3.2C23.0 2.7 22.8 2.3 22.5 2.0C22.3 1.8 21.8 1.4 21.4 1.4L17.8 1.4C17.4 1.4 17.1 1.7 16.9 1.9C16.7 2.2 16.6 2.6 16.6 3.0L16.6 12.4C16.6 13.1 17.0 13.6 17.7 13.6L21.1 13.6C21.9 13.6 22.7 12.9 22.9 12.1C23.0 11.6 23.0 7.2 23.0 6.6Z"/></g></svg>',
  comment: '<svg class="dzi" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M19.3 9.2C20.7 9.5 21.7 10.7 21.7 12.2L21.7 14.6C21.7 15.9 21.0 16.8 20.3 17.2C20.2 17.3 20.1 17.3 20.0 17.4C19.9 17.4 19.7 17.5 19.6 17.5C19.4 17.7 19.5 18.0 19.5 18.3C19.6 18.5 19.8 19.8 19.8 19.9L17.4 18.4C17.1 18.2 16.9 18.0 16.5 18.0L13.7 18.0C12.5 18.0 11.6 18.1 10.6 17.4C10.2 17.1 9.6 16.4 9.5 16.0L12.7 16.0C14.0 16.0 15.1 16.0 16.3 15.5C17.5 14.9 18.3 14.1 18.9 12.8C19.4 11.7 19.3 10.9 19.3 9.8L19.3 9.2ZM14.0 8.2C13.4 8.4 13.0 9.0 13.1 9.6C13.3 10.2 13.8 10.7 14.5 10.5C15.1 10.4 15.5 9.8 15.4 9.1C15.3 8.6 14.7 8.1 14.0 8.2ZM6.2 8.2C5.6 8.3 5.1 8.8 5.2 9.5C5.2 10.1 5.8 10.6 6.5 10.5C7.1 10.4 7.6 9.9 7.5 9.2C7.4 8.6 6.8 8.1 6.2 8.2ZM10.2 8.2C9.6 8.3 9.1 8.8 9.2 9.5C9.2 10.1 9.8 10.6 10.5 10.5C11.1 10.4 11.6 9.9 11.5 9.2C11.4 8.6 10.9 8.1 10.2 8.2ZM4.9 14.7C4.7 14.5 4.5 14.5 4.3 14.3C3.3 13.8 2.6 12.9 2.3 11.9C2.1 11.1 2.1 9.3 2.1 8.4C2.1 7.8 2.1 7.4 2.3 6.8C2.9 5.0 4.6 3.8 6.4 3.7C7.0 3.7 7.6 3.7 8.2 3.7L13.5 3.7C14.8 3.7 15.5 3.9 16.4 4.5C17.0 4.9 17.6 5.6 17.9 6.5C18.3 7.5 18.2 8.6 18.2 9.8C18.2 11.1 18.2 11.8 17.6 12.8C17.2 13.5 16.6 14.1 15.7 14.5C14.7 14.9 13.8 14.8 12.5 14.8C11.3 14.8 10.1 14.8 8.9 14.8C8.7 14.8 8.3 14.8 8.1 14.9C8.0 14.9 4.9 17.3 4.5 17.5L4.9 14.7ZM19.4 7.9C19.4 7.9 19.4 7.9 19.4 7.9C19.4 7.9 19.4 7.8 19.4 7.8L19.3 7.7C19.3 7.7 19.3 7.6 19.3 7.6C19.3 7.0 19.2 6.5 18.9 5.9C18.7 5.5 18.5 5.1 18.2 4.7L17.3 3.8C15.6 2.5 14.6 2.6 12.4 2.6L7.5 2.6C6.7 2.6 6.1 2.6 5.3 2.8C4.4 3.0 3.7 3.4 3.0 3.9L2.5 4.4C2.5 4.4 2.5 4.4 2.4 4.5C2.1 4.8 2.0 5.0 1.7 5.4C1.6 5.6 1.5 5.9 1.3 6.2C1.1 6.9 1.0 7.5 1.0 8.3C1.0 9.1 1.0 9.9 1.0 10.7C1.0 12.2 1.6 13.6 2.6 14.6C2.7 14.7 2.9 14.8 3.0 14.9L3.7 15.4C3.6 16.2 3.4 17.1 3.3 18.0C3.2 18.5 3.4 18.8 3.8 18.9C4.2 19.1 4.6 18.7 4.8 18.6L8.3 16.1C8.4 16.2 8.5 16.5 8.5 16.6C8.9 17.4 9.3 17.9 10.1 18.4C10.3 18.6 10.6 18.7 10.9 18.9C11.3 19.0 11.6 19.1 12.0 19.1C12.7 19.2 15.2 19.1 16.0 19.1C16.2 19.1 16.4 19.1 16.6 19.2L19.9 21.3C20.3 21.5 21.0 21.2 21.0 20.6C21.0 20.4 20.9 19.7 20.9 19.5C20.8 19.1 20.7 18.6 20.7 18.3C21.1 18.1 21.6 17.7 21.8 17.4C22.1 17.0 22.4 16.7 22.6 16.2C23.0 15.1 22.9 13.7 22.9 12.4C22.9 11.7 22.9 11.2 22.7 10.6C22.3 9.7 21.7 8.9 20.8 8.4C20.2 8.1 20.0 8.1 19.4 7.9Z"/></svg>',
  save: '<svg class="dzi" viewBox="0 0 24 24" aria-hidden="true"><g class="dz-o"><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M4.6 20.7C4.6 20.2 4.6 19.6 4.6 19.1C4.6 18.6 4.6 18.1 4.6 17.5L4.6 4.9C4.6 4.4 4.6 3.9 4.8 3.5C5.4 2.6 6.3 2.8 7.3 2.8L12.0 2.8C13.0 2.8 14.1 2.8 15.1 2.8C15.7 2.8 17.9 2.8 18.3 2.9C18.5 2.9 18.8 3.1 19.0 3.3C19.0 3.4 19.1 3.4 19.1 3.5C19.4 3.9 19.4 4.3 19.4 4.9C19.4 6.0 19.4 7.0 19.4 8.0C19.3 12.2 19.3 16.5 19.3 20.7C19.2 20.6 19.0 20.5 18.9 20.4L17.5 19.4C16.9 19.0 16.3 18.5 15.7 18.1L13.0 16.2C12.7 16.0 12.4 15.8 12.0 15.8C11.5 15.8 11.2 16.1 10.9 16.3C10.6 16.5 10.3 16.7 10.0 16.9C9.4 17.3 8.8 17.7 8.2 18.2L4.6 20.7ZM2.8 20.8C2.8 22.3 3.8 23.0 4.9 22.7C5.2 22.6 5.8 22.1 6.1 21.9C6.5 21.6 6.9 21.3 7.3 21.0C8.2 20.4 9.2 19.6 10.2 18.9C10.4 18.8 10.6 18.7 10.8 18.5L12.0 17.7C12.2 17.8 15.2 20.0 15.5 20.2L17.9 21.9C18.2 22.1 18.7 22.6 19.1 22.7C19.8 22.9 20.3 22.6 20.6 22.3C21.0 21.9 21.2 21.5 21.2 20.8C21.2 15.6 21.2 10.3 21.2 5.1C21.2 3.8 21.2 3.0 20.2 2.0C19.6 1.4 18.8 1.0 17.5 1.0L6.3 1.0C4.2 1.0 2.8 2.5 2.8 4.5C2.8 9.9 2.8 15.4 2.8 20.8Z"/></g><g class="dz-f"><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M2.8 20.8C2.8 22.3 3.8 23.0 4.9 22.7C5.2 22.6 5.8 22.1 6.1 21.9C6.5 21.6 6.9 21.3 7.3 21.0C8.2 20.4 9.2 19.6 10.2 18.9C10.4 18.8 10.6 18.7 10.8 18.5L12.0 17.7C12.2 17.8 15.2 20.0 15.5 20.2L17.9 21.9C18.2 22.1 18.7 22.6 19.1 22.7C19.8 22.9 20.3 22.6 20.6 22.3C21.0 21.9 21.2 21.5 21.2 20.8C21.2 15.6 21.2 10.3 21.2 5.1C21.2 3.8 21.2 3.0 20.2 2.0C19.6 1.4 18.8 1.0 17.5 1.0L6.3 1.0C4.2 1.0 2.8 2.5 2.8 4.5C2.8 9.9 2.8 15.4 2.8 20.8Z"/></g></svg>',
  more: '<svg class="dzi" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M3.8 9.2C5.3 9.2 6.5 10.5 6.5 12.0C6.5 13.5 5.3 14.8 3.8 14.8C2.2 14.8 1.0 13.5 1.0 12.0C1.0 10.5 2.2 9.2 3.8 9.2Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M12.0 9.2C13.5 9.2 14.8 10.5 14.8 12.0C14.8 13.5 13.5 14.8 12.0 14.8C10.5 14.8 9.2 13.5 9.2 12.0C9.2 10.5 10.5 9.2 12.0 9.2Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M20.2 9.2C21.8 9.2 23.0 10.5 23.0 12.0C23.0 13.5 21.8 14.8 20.2 14.8C18.7 14.8 17.5 13.5 17.5 12.0C17.5 10.5 18.7 9.2 20.2 9.2Z"/></svg>',
  fs: '<svg class="dzi" viewBox="0 0 24 24" aria-hidden="true"><g class="dz-o"><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M18.8 19.7C18.3 19.7 17.7 19.7 17.1 19.7C16.5 19.7 16.1 19.7 15.6 20.0C14.9 20.5 15.1 21.8 16.2 22.0C16.5 22.1 19.0 22.0 19.6 22.0C20.1 22.0 20.7 22.0 21.3 22.0C21.9 22.0 22.2 21.8 22.5 21.5C22.9 21.2 22.9 20.8 22.9 20.2C22.9 19.6 22.9 19.1 22.9 18.5C22.9 17.9 23.0 15.5 22.9 15.1C22.7 14.7 22.4 14.4 21.9 14.4C21.3 14.3 20.9 14.6 20.7 14.9C20.4 15.3 20.5 15.8 20.5 16.4C20.5 16.9 20.5 17.6 20.5 18.1C19.7 17.4 18.1 15.8 17.2 14.9C16.8 14.5 16.4 13.9 15.8 13.8C15.3 13.7 15.0 13.9 14.8 14.1C14.2 14.6 14.4 15.3 14.9 15.8C15.3 16.3 15.7 16.7 16.2 17.1L18.8 19.7Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M3.5 18.1C3.5 17.6 3.5 17.0 3.5 16.4C3.5 15.8 3.6 15.3 3.3 14.9C3.1 14.6 2.7 14.3 2.1 14.3C1.7 14.4 1.3 14.7 1.1 15.1C1.0 15.5 1.1 19.3 1.1 20.2C1.1 20.9 1.1 21.1 1.5 21.5C1.7 21.8 2.1 22.0 2.6 22.0C3.3 22.0 7.5 22.1 7.8 22.0C8.8 21.9 9.1 20.6 8.4 20.0C8.0 19.7 7.5 19.7 6.9 19.7C6.3 19.7 5.7 19.7 5.2 19.7L8.7 16.2C9.1 15.8 9.5 15.5 9.5 15.0C9.6 14.6 9.4 14.3 9.2 14.1C9.0 13.9 8.7 13.7 8.2 13.8C7.9 13.8 7.6 14.0 7.4 14.2C7.0 14.7 6.6 15.1 6.1 15.5L3.8 17.8C3.7 17.9 3.6 18.1 3.5 18.1Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M3.5 5.9C3.7 6.0 5.9 8.3 6.1 8.5C6.5 8.9 6.9 9.3 7.4 9.7C7.6 9.9 7.8 10.2 8.2 10.2C9.3 10.4 10.1 9.1 9.1 8.1C8.0 7.1 6.9 6.0 5.8 4.9C5.7 4.8 5.6 4.7 5.5 4.6C5.4 4.5 5.2 4.3 5.2 4.2C5.7 4.3 6.3 4.2 6.9 4.3C7.5 4.3 7.9 4.3 8.3 4.0C9.0 3.5 8.9 2.2 7.8 2.0C7.5 1.9 3.4 2.0 2.7 2.0C2.1 2.0 1.8 2.1 1.5 2.5C1.1 2.8 1.1 3.2 1.1 3.8C1.1 4.7 1.0 8.5 1.1 8.9C1.3 9.3 1.6 9.6 2.1 9.6C2.6 9.7 3.0 9.5 3.3 9.1C3.6 8.7 3.5 8.2 3.5 7.6C3.5 7.0 3.5 6.5 3.5 5.9Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M18.8 4.3L16.9 6.2C16.7 6.4 16.5 6.6 16.3 6.8C15.8 7.3 15.4 7.7 15.0 8.1C14.7 8.3 14.5 8.5 14.5 8.9C14.3 9.9 15.5 10.8 16.5 9.8C17.0 9.3 17.4 8.9 17.8 8.5C18.4 7.9 19.7 6.6 20.1 6.2C20.2 6.1 20.4 5.9 20.5 5.9C20.5 6.4 20.5 7.0 20.5 7.6C20.5 8.1 20.4 8.7 20.7 9.1C21.3 9.9 22.5 9.8 22.8 8.9C23.0 8.5 22.9 4.7 22.9 3.8C22.9 3.1 22.9 2.9 22.5 2.5C22.3 2.2 21.9 2.0 21.3 2.0C20.7 2.0 16.5 1.9 16.2 2.0C15.2 2.2 14.8 3.4 15.6 4.0C16.0 4.3 16.5 4.3 17.1 4.2C17.7 4.2 18.3 4.2 18.8 4.3Z"/></g><g class="dz-f"><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M7.3 17.0C7.3 18.0 7.2 18.7 7.9 19.1C8.6 19.5 9.4 19.0 9.5 18.4C9.6 18.1 9.6 16.2 9.6 15.8C9.6 15.0 9.7 13.9 9.2 13.5C8.8 13.2 8.7 13.2 8.1 13.2C7.4 13.2 4.5 13.2 4.2 13.3C3.9 13.4 3.6 13.6 3.5 13.9C3.4 14.3 3.4 14.7 3.6 15.0C4.0 15.7 4.7 15.5 5.7 15.5C5.6 15.7 4.5 16.7 4.4 16.8C3.6 17.6 2.7 18.5 1.9 19.3C1.0 20.1 1.8 21.4 2.8 21.2C3.2 21.2 3.4 20.9 3.6 20.8L7.3 17.0ZM18.1 15.5C19.0 15.5 19.8 15.7 20.2 15.0C20.5 14.4 20.3 13.5 19.5 13.3C19.1 13.2 17.4 13.2 16.9 13.2C16.5 13.2 16.0 13.2 15.6 13.2C15.1 13.2 14.9 13.3 14.6 13.5C14.3 13.7 14.2 14.0 14.2 14.5C14.2 15.2 14.1 18.1 14.2 18.4C14.4 19.2 15.3 19.5 15.9 19.1C16.6 18.6 16.3 18.0 16.4 17.0L20.1 20.8C21.4 22.1 23.0 20.4 21.8 19.3C21.5 19.0 20.8 18.3 20.6 18.0L19.3 16.8C19.1 16.6 18.9 16.4 18.7 16.2C18.5 16.0 18.2 15.7 18.1 15.5ZM7.3 6.3C7.2 6.3 6.8 5.8 6.7 5.7L3.6 2.6C3.2 2.2 2.4 1.9 1.9 2.4C1.7 2.6 1.5 2.9 1.5 3.3C1.5 3.8 1.8 3.9 1.9 4.1C2.4 4.6 2.8 4.9 3.2 5.4L5.7 7.8C5.3 7.8 4.6 7.8 4.3 7.9C3.2 8.1 3.1 9.8 4.2 10.1C4.5 10.2 7.8 10.2 8.5 10.1C8.7 10.1 8.7 10.1 8.8 10.1C9.0 10.0 9.1 10.0 9.2 9.8C9.5 9.6 9.6 9.4 9.6 8.9C9.6 8.5 9.6 8.0 9.6 7.6C9.6 7.1 9.6 6.7 9.6 6.2C9.6 5.9 9.6 5.3 9.5 5.0C9.4 4.3 8.6 3.8 7.9 4.3C7.2 4.7 7.3 5.4 7.3 6.3ZM18.1 7.8C18.1 7.7 18.6 7.3 18.7 7.2C18.9 7.0 19.1 6.8 19.3 6.6L21.8 4.1C22.0 3.9 22.2 3.7 22.2 3.3C22.2 2.5 21.5 2.0 20.9 2.2C20.5 2.2 20.3 2.5 20.1 2.6C19.7 3.0 19.3 3.5 18.9 3.9L17.3 5.4C17.3 5.5 17.2 5.5 17.2 5.6C17.1 5.6 17.1 5.7 17.0 5.7C16.8 5.9 16.6 6.1 16.4 6.3C16.3 5.4 16.7 4.7 15.9 4.3C15.1 3.8 14.3 4.3 14.2 5.0C14.1 5.3 14.2 7.2 14.2 7.6C14.2 9.2 14.0 10.1 15.6 10.1C16.3 10.1 19.2 10.2 19.5 10.1C20.2 9.9 20.6 9.1 20.2 8.4C19.8 7.7 19.0 7.8 18.1 7.8Z"/></g></svg>',
  cast: '<svg class="dzi" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M21.5 16.0C21.5 16.3 21.3 16.5 21.1 16.6C20.9 16.8 20.7 16.8 20.3 16.8L6.8 16.8C6.2 16.8 5.5 16.8 4.9 16.8C4.4 16.8 3.4 16.9 3.0 16.7C2.5 16.4 2.6 15.9 2.6 15.2L2.6 7.5C2.6 7.1 2.6 5.7 2.6 5.5C2.7 5.3 2.8 5.1 3.0 4.9C3.3 4.8 3.4 4.8 3.8 4.8L17.4 4.8C18.0 4.8 18.6 4.8 19.3 4.8C20.1 4.8 21.3 4.6 21.5 5.4C21.6 5.7 21.5 8.0 21.5 8.3L21.5 14.1C21.5 14.5 21.6 15.7 21.5 16.0ZM5.5 15.4C5.6 14.8 5.2 14.3 4.7 14.2C4.1 14.1 3.6 14.5 3.5 15.0C3.2 16.2 5.2 16.6 5.5 15.4ZM3.5 12.7C3.6 13.7 5.0 12.7 6.2 14.3C6.7 15.1 6.5 15.6 6.8 15.8C7.3 16.3 8.1 15.9 8.0 15.2C7.9 14.4 7.5 13.6 6.9 13.1C6.7 12.9 6.5 12.7 6.3 12.6C5.8 12.3 5.4 12.1 4.8 11.9C4.5 11.9 4.1 11.8 3.8 11.9C3.6 12.1 3.4 12.3 3.5 12.7ZM4.0 9.5C3.4 9.7 3.3 10.3 3.6 10.6C3.8 11.0 4.3 10.9 4.9 11.0C6.5 11.2 8.0 12.4 8.6 13.9C9.1 15.1 8.8 15.5 9.2 15.9C9.5 16.1 10.1 16.1 10.3 15.6C10.5 15.2 10.2 14.0 10.0 13.5C9.7 12.8 9.1 11.8 8.5 11.3C8.4 11.2 8.4 11.1 8.3 11.1C7.4 10.4 6.6 9.9 5.5 9.7C5.2 9.6 4.3 9.5 4.0 9.5ZM10.7 18.2L10.7 19.2C9.8 19.2 8.9 19.2 8.1 19.2C7.6 19.2 7.3 19.2 7.1 19.5C6.9 19.8 6.9 20.2 7.1 20.4C7.4 20.6 7.9 20.6 8.2 20.6L14.6 20.6C15.1 20.6 15.5 20.6 15.9 20.6C16.3 20.6 16.7 20.6 17.0 20.4C17.3 20.2 17.3 19.8 17.1 19.5C16.9 19.2 16.6 19.2 16.1 19.2C15.3 19.2 14.4 19.2 13.6 19.2L13.6 18.1C15.7 18.1 18.0 18.1 20.1 18.1C21.0 18.1 21.3 18.1 21.9 17.7C22.3 17.5 22.7 17.0 22.9 16.5C23.0 16.0 22.9 14.9 22.9 14.4L22.9 7.8C22.9 7.1 23.0 6.3 22.9 5.6C22.9 4.8 22.4 4.0 21.6 3.7C21.4 3.5 21.1 3.4 20.8 3.4C20.5 3.4 19.0 3.4 18.6 3.4L4.4 3.4C4.1 3.4 3.6 3.4 3.3 3.4C2.2 3.5 1.2 4.5 1.2 5.7C1.2 7.1 1.2 8.6 1.2 10.0C1.2 11.5 1.2 13.0 1.2 14.4C1.2 15.7 1.0 16.9 2.3 17.8C2.8 18.1 3.3 18.1 4.1 18.1L8.4 18.1C9.2 18.1 9.9 18.1 10.7 18.2Z"/></svg>',
  gear: '<svg class="dzi" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M19.5 6.5C19.4 6.6 19.3 6.8 19.1 6.9L18.4 7.7C18.3 7.8 18.2 7.9 18.1 8.1C18.0 8.5 18.3 8.8 18.4 9.2C18.9 10.3 18.6 10.5 19.9 10.6C21.6 10.8 21.3 10.5 21.3 12.2C21.3 12.5 21.3 12.7 21.3 13.0C21.3 13.3 21.2 13.3 20.9 13.4C20.4 13.4 20.0 13.4 19.5 13.5C18.7 13.6 18.8 14.2 18.3 15.1C17.8 15.9 18.3 16.1 18.7 16.6C18.7 16.7 18.8 16.7 18.8 16.8L19.4 17.4C19.6 17.6 19.4 17.7 19.3 17.8C19.1 18.0 19.0 18.1 18.9 18.2L17.7 19.3C17.6 19.3 17.3 19.0 17.1 18.9C17.0 18.8 17.0 18.7 16.9 18.7C16.7 18.5 16.3 18.2 16.0 18.1C15.6 17.9 15.2 18.2 14.9 18.4C14.7 18.4 14.6 18.5 14.4 18.6C14.2 18.6 14.0 18.7 13.8 18.8C13.5 19.0 13.5 19.3 13.4 19.8C13.4 20.1 13.3 21.0 13.2 21.1C13.1 21.2 11.5 21.2 11.1 21.2C10.7 21.2 10.7 21.1 10.7 20.8C10.7 20.3 10.6 19.9 10.6 19.4C10.5 19.0 10.3 18.8 9.9 18.7C8.5 18.2 8.3 17.7 7.5 18.4L6.5 19.3C6.3 19.4 6.1 19.2 6.0 19.1C5.9 18.9 4.6 17.7 4.6 17.6C4.5 17.5 5.1 16.9 5.2 16.8C5.4 16.6 5.7 16.2 5.8 16.0C6.0 15.5 5.8 15.2 5.6 14.9C5.0 13.5 5.3 13.6 4.1 13.4C3.8 13.4 2.9 13.4 2.8 13.2C2.7 13.1 2.7 11.4 2.7 11.1C2.7 10.8 2.9 10.8 3.2 10.7C3.6 10.7 4.1 10.6 4.5 10.6C5.0 10.5 5.1 10.3 5.3 9.9C5.4 9.5 5.6 9.2 5.7 8.9C5.9 8.4 6.0 8.1 5.6 7.7L4.6 6.6C4.4 6.4 4.6 6.3 4.8 6.2L5.9 5.1C6.3 4.6 6.2 4.6 7.1 5.4C7.3 5.6 7.7 5.9 8.0 6.0C8.4 6.0 9.1 5.6 9.6 5.4C10.4 5.1 10.5 5.2 10.6 4.1C10.6 3.9 10.7 3.7 10.7 3.4C10.8 2.6 10.6 2.8 12.2 2.8C13.6 2.8 13.1 2.5 13.4 4.6C13.5 5.1 13.7 5.2 14.2 5.3C14.5 5.4 14.8 5.6 15.2 5.8C15.9 6.1 16.0 6.1 16.7 5.5L17.5 4.8C17.8 4.6 18.0 5.0 18.4 5.3C18.5 5.4 18.5 5.4 18.6 5.5C18.6 5.6 18.7 5.6 18.7 5.7C18.9 5.8 19.4 6.3 19.5 6.5ZM11.6 9.0C13.4 8.7 14.8 10.1 15.0 11.6C15.1 12.6 14.7 13.4 14.3 13.9C13.9 14.4 13.3 14.9 12.4 15.0C10.6 15.3 9.2 13.9 9.0 12.4C8.7 10.8 9.9 9.2 11.6 9.0ZM7.4 12.3C7.5 13.3 8.0 14.4 8.7 15.1L8.9 15.4C11.9 18.2 16.3 15.9 16.5 12.3C16.6 11.5 16.4 10.6 16.0 9.9C15.8 9.4 15.4 9.0 15.1 8.6C11.9 5.7 7.2 8.4 7.4 12.3ZM21.0 6.7C21.1 6.1 20.9 5.8 20.6 5.5C20.4 5.2 20.1 4.9 19.8 4.7C19.6 4.5 18.8 3.6 18.5 3.5C18.1 3.2 17.7 3.2 17.2 3.4C16.8 3.5 16.5 3.8 16.2 4.1C16.1 4.1 15.9 4.4 15.8 4.4C15.7 4.4 15.3 4.2 15.2 4.2C14.9 4.1 14.8 4.1 14.8 3.7C14.7 3.3 14.7 2.6 14.6 2.3C14.1 1.2 13.1 1.3 12.2 1.3C11.1 1.3 10.1 1.2 9.6 2.0C9.3 2.4 9.3 2.7 9.2 3.3C9.2 4.1 9.3 4.0 8.6 4.3C8.3 4.4 8.3 4.5 8.0 4.3C7.9 4.2 7.7 4.0 7.6 3.9C7.2 3.6 7.0 3.4 6.6 3.3C5.6 3.1 5.1 3.8 4.5 4.4C4.2 4.7 3.9 5.0 3.7 5.2C3.4 5.5 3.1 5.7 3.0 6.2C3.0 6.5 3.0 6.8 3.1 7.0C3.3 7.5 4.1 8.2 4.2 8.3C4.3 8.5 4.1 8.8 4.0 8.9C3.9 9.2 3.9 9.2 3.6 9.3C2.7 9.4 1.6 9.3 1.3 10.3C1.1 10.7 1.2 11.3 1.2 11.8C1.2 12.9 1.0 13.9 1.8 14.5C2.2 14.7 2.6 14.7 3.1 14.8C4.1 14.9 3.9 14.8 4.2 15.4C4.3 15.7 4.2 15.7 4.0 15.9L3.3 16.8C2.5 18.0 3.6 18.7 4.2 19.4C4.5 19.7 4.8 19.9 5.1 20.2C5.3 20.5 5.5 20.8 6.1 20.9C6.9 21.0 7.3 20.4 7.7 20.1C8.3 19.6 8.1 19.5 8.8 19.8C9.0 19.9 9.2 19.9 9.2 20.2C9.4 21.2 9.2 22.0 10.2 22.5C10.6 22.7 11.2 22.6 11.7 22.6C12.9 22.6 13.8 22.8 14.4 22.0C14.7 21.7 14.7 21.3 14.8 20.7C14.9 20.0 14.7 20.0 15.4 19.8C15.7 19.6 15.7 19.6 16.0 19.8C16.4 20.2 16.9 20.7 17.4 20.8C17.9 20.9 18.4 20.7 18.7 20.4L19.5 19.6C20.1 19.0 20.8 18.6 21.0 17.8C21.1 17.3 20.8 16.8 20.6 16.6L20.0 15.9C19.7 15.6 19.7 15.7 19.9 15.1C20.0 14.9 20.1 14.9 20.4 14.8C20.8 14.8 21.5 14.8 21.9 14.6C23.0 14.2 22.8 13.2 22.8 12.3C22.8 11.1 23.0 10.1 22.2 9.6C21.8 9.4 21.4 9.4 20.8 9.3C20.0 9.2 20.1 9.3 19.8 8.7C19.7 8.2 19.9 8.3 20.3 7.7C20.6 7.4 20.9 7.2 21.0 6.7Z"/></svg>',
  replay: '<svg class="dzi" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M5.4 20.3C5.5 20.4 6.6 21.2 7.8 21.8C8.7 22.2 9.8 22.5 10.9 22.6C14.0 23.0 17.3 21.7 19.5 19.5C20.8 18.1 21.9 16.4 22.4 14.5C22.8 12.7 22.9 11.1 22.3 9.3C22.0 8.5 21.8 8.7 21.2 9.0C20.9 9.1 20.7 9.3 20.5 9.4C20.2 9.5 20.1 9.6 20.2 10.0C21.2 14.9 18.0 19.6 13.2 20.4C11.6 20.6 9.7 20.3 8.3 19.6C8.2 19.5 7.2 19.0 7.1 18.8C7.5 18.5 8.4 18.0 8.5 17.6C8.7 17.2 8.4 16.9 8.2 16.8C8.0 16.6 4.5 16.1 3.8 16.0C3.4 15.9 3.1 15.8 2.8 16.1C2.6 16.3 2.4 16.6 2.5 17.0L2.6 17.6C2.6 17.8 2.7 17.9 2.7 18.1C2.8 18.5 3.2 21.1 3.3 21.3C3.6 21.8 4.2 21.9 4.6 21.4L5.4 20.3Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M17.0 2.8C13.6 1.0 9.9 1.3 6.7 3.1C4.1 4.6 1.1 8.1 1.5 12.7C1.5 13.2 1.6 13.8 1.8 14.2C2.0 14.9 2.5 14.5 2.9 14.3C3.1 14.2 3.3 14.1 3.5 13.9C3.8 13.8 3.8 13.6 3.7 13.3C3.5 11.7 3.7 9.9 4.4 8.5C4.7 7.9 5.3 6.9 5.9 6.3L6.8 5.4C9.1 3.5 12.7 3.1 15.4 4.4C15.7 4.6 16.5 5.0 16.6 5.1C16.5 5.2 16.3 5.3 16.2 5.4L15.5 6.0C15.4 6.2 15.2 6.2 15.2 6.4C14.9 6.7 15.0 7.1 15.3 7.3C15.6 7.5 16.1 7.5 16.4 7.5C17.3 7.5 18.2 7.5 19.0 7.6C19.9 7.6 20.7 7.8 21.2 7.2C21.4 6.7 21.2 6.0 21.1 5.5C21.1 5.3 21.0 5.1 21.0 4.9C20.8 4.2 20.7 3.4 20.6 2.7C20.5 2.2 20.4 2.0 20.1 1.8C19.4 1.3 18.9 2.3 18.7 2.7C18.6 2.8 18.5 3.0 18.4 3.1C18.3 3.2 18.2 3.4 18.1 3.5L17.0 2.8Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M16.9 12.0C17.0 11.3 16.6 11.0 16.1 10.7L10.5 7.4C9.4 6.8 8.6 7.5 8.5 8.3C8.5 8.8 8.5 13.0 8.5 13.8C8.5 14.4 8.4 15.4 8.7 15.9C8.9 16.3 9.5 16.7 10.2 16.4C10.4 16.3 11.3 15.8 11.6 15.6C12.5 15.0 13.5 14.5 14.4 14.0C14.9 13.7 15.4 13.4 15.8 13.1C16.3 12.9 16.8 12.7 16.9 12.0Z"/></svg>',
  cc: '<svg class="dzi" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M4.7 5.4C5.2 5.4 6.0 5.4 6.6 5.4C10.7 5.4 14.7 5.4 18.7 5.4C19.4 5.4 19.8 5.4 20.4 5.8C21.6 6.6 21.5 7.5 21.5 8.7L21.5 14.7C21.5 15.2 21.6 16.2 21.5 16.7C21.3 17.6 20.4 18.5 19.4 18.6C18.8 18.6 18.0 18.6 17.4 18.6L5.3 18.6C4.5 18.6 4.1 18.6 3.6 18.2C3.2 17.9 2.9 17.6 2.7 17.1C2.4 16.6 2.5 16.0 2.5 15.3C2.5 14.0 2.5 12.6 2.5 11.3C2.5 10.6 2.4 7.8 2.5 7.3C2.7 6.3 3.6 5.5 4.7 5.4ZM6.6 16.9C6.7 17.4 7.3 17.3 7.6 17.3L16.7 17.3C17.6 17.3 17.6 16.4 17.1 16.2C16.9 16.1 16.6 16.1 16.4 16.1C13.4 16.1 10.3 16.1 7.3 16.1C6.9 16.1 6.5 16.3 6.6 16.9ZM4.4 14.8C4.4 15.0 4.7 15.2 4.9 15.3C5.1 15.3 16.9 15.3 18.2 15.3C18.7 15.3 19.7 15.4 19.6 14.6C19.6 14.4 19.3 14.1 19.1 14.1C18.8 14.0 8.8 14.1 7.9 14.1C7.5 14.1 5.0 14.1 4.8 14.1C4.6 14.2 4.4 14.4 4.4 14.8ZM8.9 7.0C7.6 7.2 6.8 8.0 6.4 8.9C5.7 10.2 6.3 11.9 7.4 12.6C8.2 13.2 9.1 13.3 10.1 13.0C10.6 12.9 11.0 12.6 11.4 12.2C12.0 11.6 11.7 11.5 11.1 11.0C10.4 10.5 10.5 11.2 9.7 11.5C9.2 11.8 8.5 11.6 8.1 11.2C6.9 10.0 8.3 8.0 9.8 8.6C10.6 9.0 10.4 9.6 11.1 9.0C11.7 8.5 12.0 8.4 11.5 7.9C11.2 7.7 11.1 7.6 10.7 7.4C10.2 7.1 9.5 7.0 8.9 7.0ZM15.0 7.0C12.6 7.3 11.2 10.0 12.8 12.1C12.9 12.2 13.0 12.3 13.1 12.4C13.2 12.5 13.3 12.5 13.4 12.6C13.6 12.8 13.8 12.9 14.1 13.0C14.7 13.2 15.4 13.3 16.0 13.1C16.8 12.9 17.2 12.5 17.6 12.0C18.0 11.6 17.5 11.4 17.1 11.1C17.0 10.9 16.7 10.7 16.4 11.0C16.4 11.1 16.4 11.1 16.3 11.2C16.1 11.3 16.1 11.4 15.8 11.5C15.3 11.8 14.6 11.6 14.2 11.3C13.3 10.4 13.7 8.9 14.8 8.6C15.5 8.4 16.1 8.7 16.4 9.0C16.5 9.1 16.5 9.2 16.7 9.2C16.9 9.2 17.0 9.1 17.1 9.0C17.2 8.9 17.6 8.6 17.7 8.5C18.0 8.0 16.5 6.9 15.0 7.0ZM1.1 16.5C1.1 17.7 1.8 18.8 2.8 19.4C3.3 19.7 3.9 20.0 4.6 20.0C5.4 20.0 6.2 20.0 7.0 20.0L18.8 20.0C19.7 20.0 20.2 20.0 20.9 19.6C21.8 19.2 22.7 18.2 22.9 16.9C23.0 16.3 22.9 15.3 22.9 14.6L22.9 9.9C22.9 9.1 23.0 8.3 22.9 7.5C22.8 5.5 21.2 4.1 19.3 4.0C18.6 4.0 17.8 4.0 17.0 4.0L5.1 4.0C4.3 4.0 3.8 4.1 3.2 4.4C2.1 4.9 1.3 5.9 1.1 7.1C1.0 7.7 1.1 8.7 1.1 9.4L1.1 14.1C1.1 14.9 1.0 15.7 1.1 16.5Z"/></svg>',
  share: '<svg class="dzi" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M19.7 17.7C19.5 19.6 17.3 20.3 16.1 18.9C14.9 17.5 16.0 15.2 17.9 15.4C19.0 15.5 19.9 16.5 19.7 17.7ZM8.0 11.6C7.9 12.6 6.9 13.5 5.7 13.3C4.7 13.2 3.8 12.2 4.0 11.0C4.2 10.0 5.1 9.1 6.3 9.3C7.5 9.5 8.2 10.5 8.0 11.6ZM15.6 5.2C15.4 3.5 17.5 2.2 19.1 3.5C19.5 3.8 19.7 4.4 19.8 4.9C19.8 6.1 18.9 7.1 17.8 7.2C16.6 7.3 15.6 6.4 15.6 5.2ZM13.8 5.9L9.0 8.6C8.9 8.5 8.8 8.3 8.6 8.2C8.1 7.8 7.9 7.7 7.1 7.4C5.5 7.0 3.8 7.7 2.9 9.0C2.5 9.6 2.1 10.4 2.1 11.3C2.1 14.9 6.1 16.5 8.5 14.5C8.6 14.4 8.7 14.4 8.8 14.3C8.8 14.2 8.9 14.2 9.0 14.1C9.2 14.2 9.4 14.3 9.6 14.4C9.8 14.5 9.9 14.7 10.1 14.8C10.5 15.0 10.9 15.2 11.3 15.4L13.7 16.8C13.7 17.5 13.6 17.6 13.8 18.5C14.5 22.0 19.3 23.0 21.3 19.4C21.7 18.6 21.9 17.4 21.6 16.3C21.3 15.3 20.7 14.6 20.0 14.2C19.3 13.7 18.2 13.3 17.1 13.5C16.6 13.6 16.1 13.8 15.7 14.0C15.4 14.2 14.9 14.6 14.7 14.9C14.5 14.9 13.7 14.4 13.5 14.3C13.1 14.1 12.7 13.8 12.3 13.6C11.9 13.4 11.5 13.2 11.1 13.0C10.9 12.8 10.2 12.4 10.0 12.3C10.0 12.2 10.1 11.8 10.1 11.3C10.1 10.8 10.0 10.5 10.0 10.3C10.1 10.2 10.4 10.0 10.5 10.0L12.3 9.0C12.6 8.8 14.4 7.8 14.6 7.8C14.7 7.8 14.9 8.0 15.1 8.2C15.3 8.4 15.4 8.5 15.6 8.6C16.0 8.8 16.4 9.0 16.9 9.1C17.5 9.2 18.1 9.2 18.6 9.0C19.0 8.9 19.5 8.7 19.8 8.5C20.5 8.0 21.1 7.4 21.4 6.4C21.8 5.5 21.7 4.2 21.3 3.3C20.8 2.5 20.3 1.9 19.5 1.5C18.6 1.1 17.3 1.0 16.4 1.4C14.8 1.9 13.8 3.4 13.7 5.1C13.7 5.4 13.8 5.6 13.8 5.9Z"/></svg>',
  hd: '<svg class="dzi" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M15.8 17.3C15.3 17.3 14.6 17.3 14.2 17.3L4.5 17.4C3.8 17.4 3.3 17.2 2.8 16.7C2.3 16.2 2.1 15.7 2.1 15.0L2.1 8.5C2.1 7.5 2.7 6.9 3.3 6.5C3.8 6.3 4.2 6.3 4.7 6.3C9.6 6.3 14.4 6.3 19.2 6.3C19.8 6.3 20.1 6.4 20.5 6.7C20.8 6.9 21.1 7.1 21.2 7.5C21.5 8.0 21.4 8.3 21.4 8.9C21.4 9.5 21.4 10.0 21.4 10.5C21.4 10.7 21.4 12.1 21.4 12.1C21.5 12.1 21.7 12.1 21.8 12.1C22.3 12.2 22.4 12.5 22.5 12.5C22.6 11.3 22.5 10.1 22.6 8.9C22.6 8.2 22.6 7.8 22.4 7.3C22.1 6.4 21.4 5.8 20.6 5.4C20.0 5.2 19.6 5.2 19.0 5.2L8.1 5.2C6.9 5.2 5.7 5.2 4.4 5.2C3.6 5.2 3.0 5.4 2.3 5.8C2.1 6.0 2.0 6.1 1.9 6.3C1.6 6.5 1.3 7.0 1.2 7.4C1.0 8.0 1.1 8.4 1.0 9.1L1.0 14.5C1.0 15.1 1.0 15.6 1.2 16.2C1.4 17.1 2.1 17.8 2.8 18.1C3.3 18.4 3.8 18.5 4.3 18.5C6.2 18.5 16.8 18.5 17.0 18.4C16.7 18.3 16.5 18.4 16.2 18.0C16.1 17.9 15.8 17.5 15.8 17.3Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M8.4 12.5C8.4 12.7 8.3 13.3 8.3 13.6C8.0 15.3 7.9 15.1 8.7 15.1C10.0 15.1 10.0 15.2 10.1 14.6C10.1 14.4 10.1 14.2 10.2 14.1C10.4 12.4 10.7 10.5 11.0 8.8C11.1 8.4 10.8 8.5 10.2 8.5C9.8 8.5 9.3 8.4 9.2 8.6C9.1 8.8 9.0 9.5 8.9 9.7C8.9 10.0 8.8 10.4 8.8 10.7C8.7 10.8 8.7 10.8 8.6 10.8L7.6 10.8C7.3 10.8 6.7 10.9 6.4 10.8C6.5 10.5 6.5 10.2 6.6 9.9C6.9 8.3 7.0 8.5 6.2 8.5C6.0 8.5 5.4 8.5 5.1 8.5C5.0 8.5 4.9 8.6 4.9 8.8C4.9 9.0 4.8 9.1 4.8 9.3C4.5 10.8 4.2 12.3 4.0 13.8C3.7 15.2 3.6 15.1 4.4 15.1C4.7 15.1 5.3 15.1 5.5 15.1C5.8 15.0 5.8 14.6 5.8 14.3L6.1 12.5L8.4 12.5Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M13.5 10.0L14.2 10.0C15.6 10.0 15.5 10.8 15.2 11.9C14.9 13.6 14.1 13.6 12.9 13.6L13.5 10.0ZM15.4 14.7C15.3 14.4 15.2 14.3 15.3 14.0C15.4 13.8 15.5 13.6 15.6 13.4C16.0 12.8 16.2 12.3 16.8 12.1C17.2 12.0 17.1 12.3 17.2 11.7C17.2 11.2 17.3 10.7 17.3 10.2C17.0 8.5 15.4 8.5 14.0 8.5C13.8 8.5 12.2 8.4 12.0 8.5C11.8 8.6 11.8 9.1 11.7 9.4L11.0 13.7C11.0 13.9 10.9 14.1 10.9 14.4C10.9 14.6 10.8 14.9 10.9 15.1C11.1 15.2 13.7 15.1 14.1 15.1C14.9 15.0 14.9 14.8 15.4 14.7Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M21.8 13.4C21.8 13.4 21.8 13.5 21.7 13.5L21.5 13.8C21.4 13.8 21.4 13.8 21.4 13.9C21.3 14.0 21.4 14.2 21.5 14.3C21.6 14.6 21.5 14.7 22.0 14.8C22.5 14.8 22.4 14.7 22.4 15.3C22.4 15.4 22.4 15.4 22.4 15.5C22.4 15.6 22.4 15.6 22.3 15.7C22.1 15.7 22.0 15.7 21.8 15.7C21.6 15.7 21.6 15.9 21.4 16.2C21.3 16.5 21.4 16.6 21.6 16.7C21.6 16.8 21.6 16.8 21.6 16.8L21.8 17.0C21.9 17.1 21.8 17.1 21.8 17.1C21.7 17.2 21.7 17.2 21.6 17.3L21.3 17.6C21.2 17.6 21.1 17.5 21.0 17.5C21.0 17.5 21.0 17.4 21.0 17.4C20.9 17.4 20.8 17.3 20.7 17.2C20.5 17.2 20.4 17.3 20.3 17.3C20.2 17.3 20.2 17.4 20.1 17.4C20.1 17.4 20.0 17.4 19.9 17.5C19.8 17.5 19.8 17.6 19.8 17.8C19.8 17.9 19.8 18.2 19.7 18.2C19.7 18.3 19.2 18.3 19.0 18.3C18.9 18.3 18.9 18.2 18.9 18.1C18.9 18.0 18.9 17.8 18.9 17.7C18.8 17.5 18.8 17.5 18.6 17.4C18.2 17.3 18.1 17.1 17.8 17.3L17.5 17.6C17.4 17.7 17.4 17.6 17.3 17.6C17.3 17.5 16.9 17.1 16.9 17.1C16.8 17.0 17.0 16.8 17.1 16.8C17.1 16.7 17.2 16.6 17.3 16.5C17.3 16.4 17.3 16.3 17.2 16.2C17.0 15.7 17.1 15.7 16.7 15.7C16.6 15.7 16.3 15.7 16.3 15.6C16.2 15.6 16.2 15.0 16.2 14.9C16.2 14.8 16.3 14.8 16.4 14.8C16.5 14.8 16.7 14.7 16.8 14.7C17.0 14.7 17.1 14.6 17.1 14.5C17.1 14.4 17.2 14.3 17.2 14.2C17.3 14.0 17.3 13.9 17.2 13.8L16.9 13.4C16.8 13.3 16.9 13.3 16.9 13.3L17.3 12.9C17.4 12.7 17.4 12.7 17.7 13.0C17.8 13.1 17.9 13.2 18.0 13.2C18.1 13.2 18.4 13.1 18.6 13.0C18.8 12.9 18.8 12.9 18.9 12.6C18.9 12.5 18.9 12.4 18.9 12.3C18.9 12.1 18.9 12.1 19.4 12.1C19.9 12.1 19.7 12.0 19.8 12.7C19.8 12.9 19.9 12.9 20.1 13.0C20.2 13.0 20.3 13.1 20.4 13.1C20.6 13.2 20.7 13.2 20.9 13.0L21.2 12.8C21.3 12.7 21.3 12.9 21.5 13.0C21.5 13.0 21.5 13.0 21.5 13.0C21.5 13.1 21.6 13.1 21.6 13.1C21.6 13.1 21.8 13.3 21.8 13.4ZM19.2 14.2C19.8 14.1 20.3 14.6 20.3 15.1C20.4 15.4 20.2 15.7 20.1 15.8C20.0 16.0 19.8 16.2 19.5 16.2C18.9 16.3 18.4 15.8 18.3 15.3C18.2 14.8 18.6 14.3 19.2 14.2ZM17.8 15.3C17.8 15.6 18.0 16.0 18.2 16.2L18.3 16.3C19.3 17.3 20.8 16.5 20.8 15.3C20.9 15.0 20.8 14.8 20.7 14.5C20.6 14.3 20.5 14.2 20.4 14.1C19.3 13.1 17.7 14.0 17.8 15.3ZM22.3 13.4C22.4 13.2 22.3 13.1 22.2 13.0C22.1 12.9 22.0 12.8 21.9 12.8C21.9 12.7 21.6 12.4 21.5 12.4C21.4 12.3 21.2 12.3 21.1 12.3C20.9 12.4 20.8 12.5 20.7 12.6C20.7 12.6 20.6 12.7 20.6 12.7C20.6 12.7 20.4 12.6 20.4 12.6C20.3 12.6 20.3 12.6 20.3 12.4C20.2 12.3 20.2 12.1 20.2 12.0C20.0 11.6 19.7 11.6 19.4 11.6C19.0 11.6 18.7 11.6 18.5 11.9C18.4 12.0 18.4 12.1 18.4 12.3C18.4 12.6 18.4 12.5 18.2 12.6C18.1 12.7 18.1 12.7 18.0 12.6C18.0 12.6 17.9 12.6 17.9 12.5C17.8 12.4 17.7 12.3 17.5 12.3C17.2 12.2 17.0 12.5 16.8 12.7C16.7 12.8 16.6 12.9 16.6 12.9C16.5 13.0 16.4 13.1 16.3 13.3C16.3 13.4 16.3 13.5 16.4 13.5C16.4 13.7 16.7 13.9 16.7 14.0C16.8 14.0 16.7 14.1 16.7 14.2C16.7 14.3 16.6 14.3 16.5 14.3C16.2 14.3 15.9 14.3 15.8 14.6C15.7 14.8 15.7 15.0 15.7 15.1C15.7 15.5 15.7 15.8 15.9 16.0C16.1 16.1 16.2 16.1 16.4 16.1C16.7 16.2 16.6 16.1 16.7 16.3C16.8 16.4 16.7 16.4 16.7 16.5L16.4 16.8C16.2 17.2 16.5 17.4 16.7 17.7C16.8 17.8 16.9 17.8 17.0 17.9C17.1 18.0 17.2 18.1 17.4 18.2C17.6 18.2 17.8 18.0 17.9 17.9C18.1 17.7 18.0 17.7 18.3 17.8C18.3 17.8 18.4 17.8 18.4 17.9C18.5 18.3 18.4 18.5 18.7 18.7C18.9 18.8 19.1 18.7 19.2 18.7C19.6 18.7 19.9 18.8 20.1 18.5C20.2 18.4 20.2 18.3 20.3 18.1C20.3 17.9 20.2 17.9 20.5 17.8C20.6 17.7 20.6 17.7 20.7 17.8C20.8 17.9 21.0 18.1 21.1 18.1C21.3 18.2 21.5 18.1 21.6 18.0L21.8 17.7C22.0 17.5 22.3 17.4 22.3 17.1C22.4 17.0 22.3 16.8 22.2 16.7L22.0 16.5C21.9 16.4 21.9 16.4 22.0 16.2C22.0 16.2 22.0 16.2 22.1 16.1C22.3 16.1 22.5 16.1 22.6 16.1C23.0 15.9 22.9 15.6 22.9 15.3C22.9 14.9 23.0 14.6 22.7 14.4C22.6 14.3 22.5 14.3 22.3 14.3C22.0 14.3 22.0 14.3 21.9 14.1C21.9 13.9 22.0 14.0 22.1 13.8C22.2 13.7 22.3 13.6 22.3 13.4Z"/></svg>',
  speed: '<svg class="dzi" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M4.6 5.1C4.9 5.1 5.3 5.1 5.6 5.1C5.9 5.1 6.3 5.1 6.6 5.1L18.9 5.1C19.6 5.1 20.1 5.2 20.5 5.5C20.9 5.8 21.2 6.1 21.4 6.7C21.5 7.2 21.5 8.0 21.5 8.6L21.5 14.8C21.5 15.4 21.5 16.2 21.5 16.8C21.4 17.8 20.5 18.8 19.4 18.8C18.7 18.8 18.0 18.8 17.3 18.8L7.1 18.8C6.5 18.8 5.8 18.8 5.1 18.8C4.4 18.8 4.0 18.8 3.5 18.4C2.3 17.6 2.5 16.5 2.5 15.3L2.5 9.1C2.5 8.8 2.5 7.4 2.5 7.1C2.6 6.1 3.5 5.2 4.6 5.1ZM23.0 16.8C23.0 16.6 23.0 12.4 23.0 12.0C23.0 10.4 23.0 8.8 23.0 7.2C22.9 5.7 22.0 4.7 21.2 4.2C20.6 3.9 20.0 3.7 19.2 3.7C14.4 3.7 9.6 3.7 4.8 3.7C4.0 3.7 3.4 3.9 2.9 4.2C2.0 4.7 1.1 5.7 1.0 7.2C1.0 7.9 1.0 8.8 1.0 9.6L1.0 14.4C1.0 15.2 1.0 16.0 1.0 16.8C1.1 17.5 1.3 18.1 1.6 18.6C2.3 19.7 3.4 20.3 4.8 20.3C5.6 20.3 6.4 20.3 7.1 20.3C11.1 20.2 15.2 20.3 19.2 20.3C20.0 20.3 20.5 20.1 21.1 19.8C21.9 19.3 22.6 18.5 22.8 17.6C22.9 17.2 22.9 17.3 23.0 16.8Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M11.7 6.4C10.5 6.5 9.3 6.9 8.4 7.6C7.9 8.0 7.6 8.3 7.2 8.7C6.6 9.5 6.2 10.3 6.0 11.3C6.0 11.6 5.9 12.4 6.0 12.7C6.1 13.1 6.6 13.2 6.9 13.0C7.3 12.7 7.2 12.3 7.3 11.8C7.6 9.4 9.8 7.7 12.3 7.8C14.1 7.8 15.5 8.9 16.1 10.0C17.1 11.7 16.5 12.4 16.9 12.9C17.2 13.2 17.7 13.2 18.0 12.8C18.1 12.6 18.1 12.4 18.0 12.1C18.0 11.2 17.8 10.5 17.4 9.7C16.4 7.7 14.2 6.3 11.7 6.4Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M14.5 9.3C14.4 9.3 14.2 9.4 14.2 9.5L12.7 10.5C11.7 11.3 11.9 10.8 11.3 11.2C10.6 11.7 10.7 12.7 11.4 13.1C12.1 13.4 12.8 13.2 13.1 12.6C13.2 12.3 13.1 12.4 13.4 11.9C13.7 11.4 14.1 10.8 14.4 10.3C14.6 10.1 14.7 9.9 14.8 9.8C15.0 9.5 14.8 9.1 14.5 9.3Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M11.4 14.7C11.6 14.6 11.8 14.7 11.9 14.9C12.0 15.2 12.2 16.6 11.6 16.7C10.9 16.9 10.9 15.4 11.0 15.1C11.1 14.9 11.2 14.7 11.4 14.7ZM10.2 16.2C10.3 16.7 10.5 17.0 10.7 17.2C11.0 17.4 11.5 17.5 12.0 17.4C12.7 17.1 12.9 16.1 12.8 15.2C12.7 14.7 12.5 14.4 12.3 14.2C11.8 13.8 10.6 13.8 10.3 14.8C10.2 15.2 10.2 15.8 10.2 16.2Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M7.1 15.3C7.2 15.3 7.7 15.0 7.8 14.9C7.8 15.3 7.8 17.1 7.9 17.2C8.0 17.5 8.6 17.5 8.6 17.1L8.6 14.1C8.6 13.9 8.3 14.0 8.1 14.0C7.9 14.0 7.5 14.3 7.3 14.4C7.2 14.5 7.1 14.5 7.1 14.7C7.0 14.9 7.0 15.2 7.1 15.3Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M14.3 16.2C14.4 16.3 14.7 16.7 14.9 16.7C15.0 16.8 15.1 16.7 15.1 16.7C15.4 16.4 15.1 16.2 15.0 16.2C14.9 16.0 14.8 15.9 14.7 15.8C14.8 15.5 15.5 15.2 15.1 14.9C14.9 14.7 14.7 14.9 14.6 15.0C14.5 15.1 14.4 15.2 14.3 15.4C14.2 15.3 13.9 15.1 13.9 15.0C13.7 14.9 13.5 14.7 13.4 14.9C13.2 15.1 13.4 15.3 13.5 15.4C13.6 15.5 13.7 15.7 13.8 15.8C13.6 16.1 13.1 16.4 13.4 16.7C13.7 17.0 14.0 16.4 14.3 16.2Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M17.8 15.6C17.7 15.5 17.3 15.1 17.2 15.0C16.9 14.8 16.5 14.9 16.6 15.3C16.6 15.4 16.8 15.5 16.8 15.6L17.4 16.2C17.5 16.3 17.6 16.4 17.8 16.4C18.0 16.4 18.3 16.0 18.5 15.9C18.6 15.8 18.7 15.7 18.8 15.6C18.8 15.5 19.0 15.4 19.0 15.3C19.1 14.9 18.6 14.8 18.4 15.0L17.9 15.5C17.9 15.5 17.9 15.5 17.8 15.5C17.8 15.6 17.8 15.5 17.8 15.6Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M9.1 17.1C9.2 17.6 10.1 17.5 10.0 16.9C9.9 16.3 9.0 16.4 9.1 17.1Z"/></svg>',
  lock: '<svg class="dzi" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M3.6 6.2C3.8 6.2 5.1 6.2 5.5 6.2L18.8 6.2C19.3 6.2 20.3 6.1 20.7 6.3C21.1 6.4 21.4 6.8 21.4 7.4C21.5 8.6 21.4 9.9 21.4 11.2C21.4 12.5 21.4 13.7 21.4 15.0C21.4 15.5 21.5 16.5 21.4 16.9C21.3 17.3 20.9 17.7 20.4 17.8C20.2 17.8 19.8 17.8 19.5 17.8L5.2 17.8C4.8 17.8 3.7 17.9 3.4 17.7C3.0 17.6 2.6 17.2 2.6 16.6C2.5 16.0 2.6 15.3 2.6 14.7L2.6 9.0C2.6 8.6 2.5 7.5 2.6 7.1C2.7 6.9 2.8 6.7 2.9 6.5C3.1 6.4 3.3 6.3 3.6 6.2ZM3.6 4.7C2.3 4.7 1.4 5.7 1.1 6.8C1.0 7.3 1.1 8.4 1.1 9.0L1.1 15.8C1.1 16.7 1.0 17.2 1.3 17.8C1.7 18.6 2.5 19.2 3.3 19.3C3.7 19.4 6.2 19.4 6.7 19.4L18.1 19.4C18.9 19.4 19.7 19.4 20.4 19.3C21.6 19.3 22.7 18.3 22.9 17.2C23.0 16.6 22.9 15.7 22.9 15.0L22.9 8.2C22.9 7.3 23.0 6.8 22.7 6.2C22.4 5.6 22.0 5.3 21.5 5.0C20.9 4.6 20.4 4.7 19.6 4.7L5.9 4.7C5.2 4.7 4.3 4.6 3.6 4.7Z"/><path fill-rule="evenodd" style="fill:currentColor;stroke:none" d="M11.5 14.1C10.7 13.6 11.1 12.4 12.0 12.4C12.8 12.4 13.2 13.4 12.7 13.9C12.3 14.3 12.5 13.8 12.5 15.1C12.4 15.8 11.5 15.8 11.5 15.1C11.5 14.8 11.5 14.4 11.5 14.1ZM10.2 11.1C10.2 11.0 10.2 10.3 10.3 10.1C10.3 9.8 10.4 9.5 10.6 9.3C10.8 9.0 11.4 8.6 12.0 8.6C12.9 8.6 13.6 9.3 13.7 10.1C13.8 10.3 13.8 11.0 13.7 11.1L10.2 11.1ZM8.8 11.1C8.5 11.2 8.5 11.2 8.3 11.3C7.7 11.7 7.7 12.3 7.7 12.8C7.7 13.8 7.7 14.7 7.7 15.6C7.7 16.0 8.0 16.3 8.2 16.5C8.5 16.8 8.8 16.8 9.3 16.7L14.8 16.8C15.3 16.7 15.5 16.7 15.9 16.5C16.1 16.3 16.3 15.9 16.3 15.5C16.3 14.6 16.3 13.7 16.3 12.8C16.3 12.3 16.3 12.0 16.1 11.6C15.8 11.2 15.4 11.2 15.2 11.1C15.2 10.9 15.2 10.5 15.2 10.2C15.2 9.3 14.7 8.5 14.0 7.9C13.4 7.5 12.7 7.2 12.0 7.2C11.0 7.3 10.4 7.6 9.7 8.1C9.7 8.2 9.6 8.3 9.5 8.4C9.1 8.8 8.8 9.6 8.8 10.3C8.8 10.5 8.8 11.0 8.8 11.1Z"/></svg>',
};

const ICONS = {
  // pastki panel (telefon, 2026-11-18 maketi): to'ldirilgan oq belgilar
  tbHome:  '<svg viewBox="0 0 24 24" fill="currentColor"><path class="tb-home" d="M12 2.6 1.6 11.9c-.4.4-.1 1 .4 1h2.3V21c0 .6.4 1 1 1h4.2v-6.3h5V22h4.2c.6 0 1-.4 1-1v-8.1h2.3c.5 0 .8-.6.4-1L19.4 9.2V3.6c0-.3-.3-.6-.6-.6h-2c-.3 0-.6.3-.6.6v2.7z"/></svg>',
  tbFilm:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3.5" width="18" height="17"/><path d="M3 7.2h18M3 16.8h18" /><path d="M5.6 5.35h1.6M9.2 5.35h1.6M12.8 5.35h1.6M16.4 5.35h1.6M5.6 18.65h1.6M9.2 18.65h1.6M12.8 18.65h1.6M16.4 18.65h1.6" stroke-width="1.6"/><path class="tb-play" d="M10.3 9.6v4.8l4.1-2.4z" fill="currentColor" stroke="none"/></svg>',
  tbShorts:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linejoin="round"><path class="tb-sh" d="M14.6 3.4 7.9 7.2a3.6 3.6 0 0 0 0 6.3l.8.4-.8.5a3.6 3.6 0 1 0 3.6 6.2l6.7-3.8a3.6 3.6 0 0 0 0-6.3l-.8-.4.8-.5a3.6 3.6 0 1 0-3.6-6.2z"/><path class="tb-play" d="M10.5 9.8v4.4l3.8-2.2z" fill="currentColor" stroke="none"/></svg>',
  tbTv:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path class="tb-ant" d="M8 2.8 12 6.6l4-3.8"/><rect x="2.5" y="6.6" width="19" height="14.4" rx="3"/><path d="M16.5 6.6V21"/><circle class="tb-dot" cx="19" cy="11" r=".9" fill="currentColor" stroke="none"/><circle class="tb-dot" cx="19" cy="13.8" r=".9" fill="currentColor" stroke="none"/><circle class="tb-dot" cx="19" cy="16.6" r=".9" fill="currentColor" stroke="none"/></svg>',
  tbLive:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle class="lv-c" cx="12" cy="12" r="2.8" fill="currentColor" stroke="none"/><path class="lv-w1" d="M7.6 7.6a6.2 6.2 0 0 0 0 8.8M16.4 7.6a6.2 6.2 0 0 1 0 8.8"/><path class="lv-w2" d="M4.6 4.6a10.4 10.4 0 0 0 0 14.8M19.4 4.6a10.4 10.4 0 0 1 0 14.8"/></svg>',
  play:   '<svg viewBox="0 0 24 24"><path d="M8 5.14v13.72a1 1 0 0 0 1.54.84l10.3-6.86a1 1 0 0 0 0-1.68L9.54 4.3A1 1 0 0 0 8 5.14z"/></svg>',
  star:   '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 5.9 6.6.95-4.8 4.65 1.14 6.5L12 17.4l-5.84 3.1L7.3 14 2.5 9.35l6.6-.95L12 2.5z"/></svg>',
  heart:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1L12 21.2l7.7-7.7 1.1-1a5.5 5.5 0 0 0 0-7.9z"/></svg>',
  back:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
  info:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9.5"/><path d="M12 11v5M12 7.5v.01"/></svg>',
  left:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  right:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  up:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
  home:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3.5l9 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M9.5 20v-6h5v6"/></svg>',
  tv:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="7" width="19" height="13" rx="2.5"/><path d="M8 3.5l4 3.5 4-3.5"/></svg>',
  series: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6.5" width="14" height="13" rx="2.5"/><path d="M16.5 10.5l5-3v11l-5-3"/><path d="M6 3.5h8"/></svg>',
  grid:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg>',
  ball:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.2"/><path d="M12 6.6l3.9 2.8-1.5 4.6H9.6l-1.5-4.6z"/><path d="M12 2.8v3.8M20.8 9.4l-4.9 0M17.5 20.1l-3.1-5.8M6.5 20.1l3.1-5.8M3.2 9.4l4.9 0"/></svg>',
  more:   DZ_IC.more,
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5v11"/><path d="M7.5 10.5l4.5 4.5 4.5-4.5"/><path d="M4.5 19.5h15"/></svg>',
  crown:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M3.2 7.5l3.4 3.2L12 4.6l5.4 6.1 3.4-3.2-1.6 11.1H4.8z"/></svg>',
  user:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20.5c1.4-3.6 4.4-5.5 8-5.5s6.6 1.9 8 5.5"/></svg>',
  close:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  film:   '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4" width="19" height="16" rx="2.5"/><path d="M7 4v16M17 4v16M2.5 12h19M2.5 8h4.5M2.5 16h4.5M17 8h4.5M17 16h4.5"/></svg>',
  films:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4"/></svg>',
  library: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h12v17l-6-4-6 4z"/></svg>',
  shorts: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="2.5" width="12" height="19" rx="3.2"/><path d="M10.4 9.3v5.4l4.3-2.7z" fill="currentColor"/></svg>',
  empty:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5M8.5 11h5"/></svg>'
};

/* ---------- Yordamchi funksiyalar ---------- */

const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* Kino nomlari o'zbekcha ko'rinishda — LOTINCHA (2026-11-26, foydalanuvchi so'rovi). Bazada ~1400 ta nom kirillchada:
   1) «Begona Бегона (узбекфильм)», «VIA Marokand - Sevib qoldim ВИА Мароканд …» — lotincha qismi bor: kirillcha qism kesiladi;
   2) «Кўча Жанги …», «Снайпер. Белый ворон 2022», «Путевка в жизнь» — lotinga o'giriladi (o'zbek lotin alifbosi qoidalari).
   Bazadagi ma'lumot o'zgarmaydi; ruscha ko'rinishda (LANG = 'ru') asl nom qoladi. Natija keshlanadi. */
const CYR_RX = /[А-Яа-яЁёЎўҚқҒғҲҳ]/;
const UZ_LAT_MAP = { а: 'a', б: 'b', в: 'v', г: 'g', ғ: 'g‘', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', қ: 'q', л: 'l', м: 'm', н: 'n',
  о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ў: 'o‘', ф: 'f', х: 'x', ҳ: 'h', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '’', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya' };
function cyrToLat(s) {
  return String(s).replace(/[А-Яа-яЁёЎўҚқҒғҲҳ]+/g, word => {
    let out = '';
    for (let i = 0; i < word.length; i++) {
      const ch = word[i], lo = ch.toLowerCase(), prev = (word[i - 1] || '').toLowerCase();
      // «е» so'z boshida va unlidan keyin — «ye» (Ельцин → Yeltsin, Тошкент шаҳрида … )
      let lat = lo === 'е' && (i === 0 || 'аеёиоуўэюяъь'.includes(prev)) ? 'ye' : (UZ_LAT_MAP[lo] ?? lo);
      if (ch !== lo && lat) lat = lat[0].toUpperCase() + lat.slice(1);
      out += lat;
    }
    return word.length > 1 && word === word.toUpperCase() ? out.toUpperCase() : out;   // «ГРЯЗНУЮ» → «GRYAZNUYU»
  });
}
const LAT_CACHE = new Map();
function uzLatin(s) {
  s = String(s || '');
  if (!CYR_RX.test(s)) return s;
  let r = LAT_CACHE.get(s);
  if (r !== undefined) return r;
  // lotincha qismi oldinda bo'lsa (kamida 3 ta lotin harfi) — undan keyingi kirillcha takror kesiladi
  const cut = s.search(/(^|\s)[^\sA-Za-z]*[А-Яа-яЁёЎўҚқҒғҲҳ]/);
  const pre = cut > 0 ? s.slice(0, cut).replace(/(\s+(I|\||\/|-|–|—|\(|«|"|“))+\s*$/, '').trim() : '';
  r = (pre.match(/[A-Za-z]/g) || []).length >= 3 ? pre : cyrToLat(s);
  LAT_CACHE.set(s, r);
  return r;
}
/* Ko'rsatishda nomni tozalash (2026-12-10): Telegram'dan kelgan ba'zi nomlar spamga o'xshardi —
   «𝗨𝘆𝗱𝗮 𝗬𝗼𝗹𝗴'𝗶𝘇 𝟯» (matematik qalin harflar), «▷ "Qorbobo 1"【360p】<original». Ma'lumot o'zgarmaydi;
   doimiy tozalash — admin → Nomlarni tozalash (u ham shu funksiyadan foydalanadi). */
const tidyMemo = new Map();
function tidyTitle(s) {
  s = String(s || '');
  if (!/[\u{1D400}-\u{1D7FF}▷►▶【】<]|\b\d{3,4}p\b/u.test(s)) return s;
  let v = tidyMemo.get(s);
  if (v !== undefined) return v;
  v = s.replace(/[\u{1D400}-\u{1D7FF}]/gu, c => c.normalize('NFKC'))
    .replace(/【[^】]*】|\[\s*\d{3,4}p\s*\]|\(\s*\d{3,4}p\s*\)|\b(?:240|360|480|720|1080|2160)p\b/gi, ' ')
    .replace(/<\s*orig\w*\s*>?|<[^>]{0,20}>/gi, ' ')
    .replace(/[▷►▶]/g, ' ')
    .replace(/\s{2,}/g, ' ').trim()
    .replace(/^[«“"']+([^«»“”"]+)[»”"']+$/, '$1')
    .replace(/^["“«]+(?=[^"“”«»]*$)|["”»]+$(?<=^[^"“”«»]*["”»]+)/g, '').trim();   // juftsiz bitta qo'shtirnoq
  if (v.replace(/[^\p{L}]/gu, '').length < 2) v = s;
  if (tidyMemo.size > 20000) tidyMemo.clear();
  tidyMemo.set(s, v);
  return v;
}
// ruscha video (o'zbekcha nomi yo'q — RuTube va h.k.): nom lotinchaga o'girilmaydi, asl ruschasida chiqadi (2026-12-30)
const ruOnly = m => !!m && m.lang === 'ru' && /[а-яё]/i.test((m.title && m.title.uz) || '');
const title = m => { const t = tidyTitle(m.title[LANG] || m.title.uz); return LANG === 'ru' || ruOnly(m) ? t : uzLatin(t); };
/* Tavsif: emoji/stikerlarsiz (Telegram'dan kelgan matnlarda ko'p bo'ladi), ortiqcha bo'sh joylarsiz */
const stripEmoji = s => String(s || '')
  .replace(/[\p{Extended_Pictographic}\p{Regional_Indicator}\u{FE0F}\u{200D}\u{20E3}\u{1F3FB}-\u{1F3FF}]/gu, '')
  .replace(/[ \t ]{2,}/g, ' ').replace(/ +([,.!?;:])/g, '$1').replace(/^[ \t ]+|[ \t ]+$/gm, '').trim();
// «… YouTube kanalidan» kabi gaplar ko'rsatilmaydi (foydalanuvchi so'rovi, 2026-11-19) — tavsifda faqat kino haqida
const noYtText = s => String(s || '').split(/(?<=[.!?])\s+/).filter(x => !/youtube|ютуб/i.test(x)).join(' ').trim();
const descOf = m => noYtText(stripEmoji(m.desc?.[LANG] || m.desc?.uz || ''));
const countryOf = m => (m.country && (m.country[LANG] || m.country.uz)) || '';   // davlati noma'lum (ruscha kanallar) — ko'rsatilmaydi

function genreName(id) {
  const g = GENRES.find(x => x.id === id);
  return g ? (g[LANG] || g.uz) : id;
}

const typeName = type => t('type.' + type);

/* Ruscha ko'plik shakllari: 1 сезон / 2 сезона / 5 сезонов */
function plural(n, forms) {
  const a = n % 10, b = n % 100;
  if (a === 1 && b !== 11) return forms[0];
  if (a >= 2 && a <= 4 && (b < 10 || b >= 20)) return forms[1];
  return forms[2];
}

const seasonsText = n =>
  LANG === 'ru' ? `${n} ${plural(n, ['сезон', 'сезона', 'сезонов'])}` : `${n} fasl`;

const resultsText = n =>
  LANG === 'ru' ? `${n} ${plural(n, ['результат', 'результата', 'результатов'])}` : `${n} ta natija`;

function durationText(m) {
  const np = Array.isArray(m.eps) && m.eps.length > 1 ? m.eps.length
    : Array.isArray(m.parts) && m.parts.length > 1 ? (partsOf(m).length || (m._film ? 0 : m.parts.length)) : 0;
  if (np && m._film) return LANG === 'ru' ? `${np} ${plural(np, ['фильм', 'фильма', 'фильмов'])}` : `${np} ta film`;
  if (np) return LANG === 'ru' ? `${np} ${plural(np, ['серия', 'серии', 'серий'])}` : `${np} qism`;
  if (m.type === 'serial' && m.seasons) return seasonsText(m.seasons);
  if (!m.duration) return '—';
  const h = Math.floor(m.duration / 60), mn = m.duration % 60;
  const soat = LANG === 'uz' ? 'soat' : 'ч';
  if (!h) return `${mn} ${t('movie.min')}`;
  return mn ? `${h} ${soat} ${mn} ${t('movie.min')}` : `${h} ${soat}`;
}

/* Kirill -> lotin (qidiruv ikkala tilda ham ishlashi uchun) */
const CYR_MAP = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'e', ж: 'j', з: 'z', и: 'i',
  й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't',
  у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '', ы: 'y',
  ь: '', э: 'e', ю: 'yu', я: 'ya'
};

/* Qidiruv uchun matnni soddalashtirish: registr, o'zbek apostroflari, kirill */
const norm = s => String(s).toLowerCase()
  .replace(/[‘’'`ʻ´]/g, '')
  .replace(/[а-яё]/g, c => (c in CYR_MAP ? CYR_MAP[c] : c))
  .replace(/c(?!h)/g, 'k')   // DiCaprio / ДиКаприо kabi nomlar mos kelishi uchun
  .trim();

/* ---------- Poster ---------- */

/* Poster: rasm ustida, orqasida gradient zaxira.
   Rasm yuklanmasa (o'chirilgan/nomi noto'g'ri) — gradient poster ko'rinib qoladi. */
/* Rasmning yengil WebP nusxasi (tools/make-thumbs.js → js/thumbs.js): kichik — kartalar (400 px),
   katta — slayder va banner fonlari (1280 px). Nusxa bo'lmasa — asl rasm. */
// YouTube muqovasi: JPG o'rniga o'sha rasmning WebP varianti — sifat bir xil, hajmi ~2 barobar kichik (330 → 180 KB)
const ytWebp = src => window.DZX_SLOW
  ? String(src || '').replace(/^https:\/\/i\.ytimg\.com\/vi(?:_webp)?\/([\w-]{11})\/(hq720|maxresdefault|sddefault|hqdefault)\.(jpg|webp)$/, 'https://i.ytimg.com/vi_webp/$1/mqdefault.webp')   // sekin internet: 320 px
  : String(src || '').replace(/^https:\/\/i\.ytimg\.com\/vi\/([\w-]{11})\/(hq720|maxresdefault|sddefault|hqdefault)\.jpg$/, 'https://i.ytimg.com/vi_webp/$1/$2.webp');
function imgSmall(src) { const k = String(src || '').split('?')[0]; return (typeof THUMBS !== 'undefined' && THUMBS[k]) || (src ? ytWebp(src) : src); }
function imgBig(src) { const k = String(src || '').split('?')[0]; return (typeof THUMBS_BIG !== 'undefined' && THUMBS_BIG[k]) || (src ? ytWebp(src) : src); }

/* Eski YouTube videolarida katta muqova (hq720/maxresdefault) yo'q — YouTube kulrang «…» rasm (120×90) qaytaradi.
   Shunda har doim bor hqdefault'ga o'tamiz (4:3, kartada qora chiziqlari kesilib 16:9 ko'rinadi). Xira fon ham shunga. */
function ytThumbFallback(img) {
  if (!img || img.naturalWidth > 120 || !/i\.ytimg\.com\/vi(_webp)?\/[\w-]{11}\/(hq720|maxresdefault|sddefault)\./.test(img.src)) return;
  const to = img.src.replace(/(hq720|maxresdefault|sddefault)\./, 'hqdefault.');
  img.src = to;
  const blur = img.parentElement && img.parentElement.querySelector('.poster-blur');
  if (blur) blur.src = to;
}

/* YouTube muqovasi (hq720/maxresdefault) umuman yo'q bo'lsa (404) — har doim bor hqdefault'ga o'tamiz, u ham bo'lmasa rasm olib tashlanadi */
function ytThumbError(img) {
  if (img && !img.dataset.ytfb && /i\.ytimg\.com\/vi(_webp)?\/[\w-]{11}\/(hq720|maxresdefault|sddefault)\./.test(img.src)) {
    img.dataset.ytfb = 1;
    img.src = img.src.replace(/(hq720|maxresdefault|sddefault)\./, 'hqdefault.');
    return;
  }
  img && img.remove();
}

/* Keng (16:9) rasmi yo'q kino — saytdagi shu kinoning boshqa nusxasidan (yil + ruscha/o'zbekcha nom bir xil) TMDB keng kadri.
   Faqat TMDB rasmi (YouTube muqovalarida yozuvlar bo'ladi — haqiqiy kadr emas). 2026-11-30 */
let dzxTwinN = -1, dzxTwins = null;
const dzxTwinKey = (y, t) => y + '|' + String(t || '').toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim();
function dzxTwinWide(m) {
  if (!m || !m.year || !m.title || typeof MOVIES === 'undefined') return null;
  if (dzxTwinN !== MOVIES.length) {
    dzxTwins = new Map(); dzxTwinN = MOVIES.length;
    for (const x of MOVIES) {
      const w = [x.hposter, x.cover].find(u => /image\.tmdb\.org/.test(u || ''));
      if (!w || !x.year || !x.title) continue;
      for (const t of [x.title.ru, x.title.uz]) { const k = dzxTwinKey(x.year, t); if (t && !dzxTwins.has(k)) dzxTwins.set(k, w); }
    }
  }
  for (const t of [m.title.ru, m.title.uz]) { const w = t && dzxTwins.get(dzxTwinKey(m.year, t)); if (w) return w; }
  return null;
}

/* TMDB yotiq rasmlari (saytdagi id → backdrop): tools/fetch-wide-art.js to'ldiradi. Yotiq katakka tik poster solinmaydi (2026-12-11) */
const DZ_WIDE = /*WIDE*/{"4817":"/qKymnd9gwdxYuQmdZe2xfXQC16x.jpg","4818":"/qrKcg4CbBm3165QNT3kQWQnqlTM.jpg","10372":"/1xo7VUFnBUjQAPE0xfVjTSaj8nD.jpg","10373":"/2cEOluGoaN6xbQyBD40bGg88TiN.jpg","10374":"/Atrf9Zk7n15GkwmIymsjZgNJZFO.jpg","10375":"/hPIM1hbzr7pe2frsYqCyqhrlKiH.jpg","10376":"/u3wmCW0cdr0ac7oihdvCa5eDlPl.jpg","10377":"/61OnqobW7wXKHbrq9lBjRAijebX.jpg","59329":"/qrKcg4CbBm3165QNT3kQWQnqlTM.jpg"}/*END*/;
const dzxArt = m => DZ_WIDE[m.id] ? 'https://image.tmdb.org/t/p/w780' + DZ_WIDE[m.id] : null;

function posterHTML(m) {
  const [c1, c2] = m.colors || ['#2a3142', '#0d1018'];

  const fallback = `
    <div class="poster-art" style="background:linear-gradient(160deg, ${c1} 0%, ${c2} 100%)">
      <div class="pa-title">${esc(title(m))}</div>
      <div class="pa-year">${m.year || ''}</div>
    </div>`;

  if (!m.poster) return fallback;
  // «keng» deb belgilangan, lekin posteri tik (TMDB) — yotiq kartaga gorizontal rasmi qo'yiladi
  if (m.wide && /image\.tmdb\.org/.test(m.poster) && (m.hposter || m.cover)) m = { ...m, poster: m.hposter || m.cover };
  // saytdagi katta poster fayllari o'rniga kichik WebP nusxa (js/thumbs.js, tools/make-thumbs.js) — sahifa tez ochiladi
  const thumb = imgSmall(m.poster);
  if (thumb !== m.poster) m = { ...m, poster: thumb };

  // «Seriallar» sahifasida kartalar 16:9 — tik (2:3) poster kesilmaydi: o'rtada to'liq, chetlarida xira nusxasi (css: .is-serials)
  // (bosh sahifadagi aralash qatorlarda ham — .row-wide / .row-tall; odatda yashirin)
  const blur = `<img class="poster-blur" src="${esc(m.poster)}" alt="" aria-hidden="true" loading="lazy" onerror="ytThumbError(this)">`;
  // tik posterli kino keng (16:9) kartada — haqiqiy gorizontal rasm: muqova, bo'lmasa rasmiy treyler rasmi.
  // Odatda yashirin (css: .row-wide / .is-serials da ko'rinadi); yashirin rasm yuklanmaydi (loading=lazy)
  // faqat kinoning O'Z videosi (rasmiy kanal) — treyler kadri emas (tasodifiy, ko'pincha yoqimsiz sahna chiqardi)
  const yt = !m.wide && (String(m.video || '').match(/(?:[?&]v=|youtu\.be\/|embed\/)([\w-]{11})/) || [])[1];
  // 16:9 rasm: admin/TMDB gorizontal posteri birinchi (kino nomi yozilgan), keyin muqova, keyin kinoning o'z YouTube rasmi
  const hp = m.hposter && !/dezocloud\.uz/.test(m.hposter) ? m.hposter : null;
  const land = m.wide ? null : hp || dzxArt(m) || (m.cover ? imgBig(m.cover) : yt ? imgBig(`https://i.ytimg.com/vi/${yt}/hq720.jpg`) : dzxTwinWide(m));
  // TMDB posteri — ekranga mos o'lcham (kompyuter/retina'da w342 xira ko'rinardi): brauzer o'zi tanlaydi
  const tm = String(m.poster).match(/^(https:\/\/image\.tmdb\.org\/t\/p\/)w\d+(\/.+)$/);
  const srcset = tm ? ` srcset="${tm[1]}w342${tm[2]} 342w, ${tm[1]}w500${tm[2]} 500w, ${tm[1]}w780${tm[2]} 780w" sizes="(min-width: 901px) 280px, 46vw"` : '';
  return fallback + blur +
    `<img class="poster-img" src="${esc(m.poster)}"${srcset} alt="${esc(title(m))}" loading="lazy" onload="ytThumbFallback(this)" onerror="ytThumbError(this)">` +
    (land ? `<img class="poster-land" src="${esc(land)}" alt="" aria-hidden="true" loading="lazy" onload="ytThumbFallback(this)" onerror="ytThumbError(this)">` : '');
}

/* Orqa fon (hero va kino sahifasi uchun) */
function backdropCSS(m) {
  const [c1, c2] = m.colors || ['#2a3142', '#0d1018'];
  return `radial-gradient(90% 120% at 78% 18%, ${c1} 0%, transparent 62%),
          radial-gradient(70% 90% at 12% 88%, ${c2} 0%, transparent 66%),
          linear-gradient(120deg, ${c2} 0%, #07080c 70%)`;
}

/* ---------- Ko'rish holati ----------
   'uz'      — o'zbek tilida to'liq film (audio: 'uz' yoki o'zbek kinosi)
   'full'    — to'liq film, lekin o'zbekcha emas (masalan ovozsiz multfilm)
   'trailer' — faqat treyler
   'none'    — hech narsa yo'q */
function watchStatus(m) {
  // guruh: kartaning o'zida video bo'lmasa ham, qismlarida bo'lsa — to'liq
  const p = !m.video && Array.isArray(m.parts) ? partsOf(m).find(hasFilm) : null;
  if (p) return (m.audio === 'uz' || p.audio === 'uz' || m.franchise === 'uzbek') ? 'uz' : 'full';
  if (m.video) return (m.audio === 'uz' || m.franchise === 'uzbek') ? 'uz' : 'full';
  return m.trailer ? 'trailer' : 'none';
}

/* Davomiylik — YouTube kabi muqovaning o'ng pastki burchagida: «7:52», «5:08:33»; serial — «30 qism» */
const fmtClock = sec => {
  sec = Math.max(0, Math.round(sec));
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60, p = n => String(n).padStart(2, '0');
  return h ? `${h}:${p(m)}:${p(s)}` : `${m}:${p(s)}`;
};
function durShort(m) {
  const eps = (m.eps && m.eps.length) || (Array.isArray(m.parts) && m.parts.length > 1 && !m._film ? m.parts.length : 0);
  if (m.type === 'serial' && eps) return `${eps} ${LANG === 'ru' ? 'серий' : 'qism'}`;
  // aniq soniya (sec) bo'lsa — o'sha; bo'lmasa bazadagi daqiqa. 5 daqiqadan qisqa «daqiqa» — bazadagi xato, ko'rsatilmaydi
  const sec = Math.round(+m.sec || 0), min = Math.round(+m.duration || 0);
  return (sec || min >= 5) && hasFilm(m) ? fmtClock(sec || min * 60) : '';
}
/* 4K belgisi: faqat DezoCloud serverida o'lchangan aniq 4K (kengligi 3000+ px) kinolar — yangisi topilsa id shu yerga qo'shiladi (2026-12-18) */
const UHD_IDS = new Set([2982, 21652]);   // Oy qulashi (Moon Fall) 3824×1600
const is4k = m => !!m && UHD_IDS.has(+m.id);
const UHD2K_IDS = new Set([10949, 21483]);   // 2K (2560 px) — serverdan, 2026-12-18
const is2k = m => !!m && UHD2K_IDS.has(+m.id);
const FHD_IDS = new Set([8529, 10367, 21059, 21082, 21658, 21653, 21690, 10467, 8462]);   // 1920 px (Full HD), 2026-12-18 ffprobe
const isHQ = m => is4k(m) || is2k(m) || !!m && FHD_IDS.has(+m.id);
const q4kHTML = m => is4k(m) ? '<span class="badge-4k">4K</span>' : is2k(m) ? '<span class="badge-4k is-2k">2K</span>' : '';
function durPillHTML(m) {
  const s = durShort(m);
  return s ? `<span class="card-dur">${s}</span>` : '';
}

function watchBadgeHTML(m) {
  const st = watchStatus(m);
  if (st === 'uz')      return `<div class="badge-watch is-uz">${ICONS.play}${t('watch.uz')}</div>`;
  // to'liq film — alohida yozuvsiz: davomiyligi YouTube kabi o'ng pastki burchakda (durPillHTML)
  if (st === 'full') return '';
  if (st === 'trailer') return `<div class="badge-watch is-trailer">${t('watch.trailer')}</div>`;
  return '';
}

/* ---------- Ovoz tillari: bayroqlar (kino sahifasi — js/movie.js, admin — guruh tillari) ----------
   Kino/qism maydonlari: lang: 'en' — asosiy video tili; langs: { uz: url, ru: url } — boshqa tildagi versiyalar */
const AUDIO_LANGS = ['uz', 'ru', 'en', 'tr', 'hi'];
const LANG_FLAGS = {
  uz: '<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#fff"/><rect width="30" height="6.4" fill="#0099b5"/><rect y="13.6" width="30" height="6.4" fill="#1eb53a"/><rect y="6.4" width="30" height=".7" fill="#ce1126"/><rect y="12.9" width="30" height=".7" fill="#ce1126"/><circle cx="5" cy="3.2" r="2.2" fill="#fff"/><circle cx="5.9" cy="3.2" r="2" fill="#0099b5"/><circle cx="9" cy="2" r=".45" fill="#fff"/><circle cx="10.6" cy="2" r=".45" fill="#fff"/><circle cx="9" cy="3.6" r=".45" fill="#fff"/><circle cx="10.6" cy="3.6" r=".45" fill="#fff"/><circle cx="12.2" cy="2" r=".45" fill="#fff"/></svg>',
  en: '<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#012169"/><path d="M0 0l30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0l30 20M30 0L0 20" stroke="#c8102e" stroke-width="1.4"/><path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="6"/><path d="M15 0v20M0 10h30" stroke="#c8102e" stroke-width="3.4"/></svg>',
  ru: '<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#fff"/><rect y="6.67" width="30" height="6.67" fill="#0039a6"/><rect y="13.33" width="30" height="6.67" fill="#d52b1e"/></svg>',
  orig: '<svg viewBox="0 0 30 20"><rect width="30" height="20" rx="2" fill="#2a3142"/><circle cx="15" cy="10" r="6" fill="none" stroke="#cfd6e4" stroke-width="1.3"/><path d="M9 10h12M15 4c-2.4 2.6-2.4 9.4 0 12M15 4c2.4 2.6 2.4 9.4 0 12" fill="none" stroke="#cfd6e4" stroke-width="1.1"/></svg>',
  hi: '<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#fff"/><rect width="30" height="6.67" fill="#ff9933"/><rect y="13.33" width="30" height="6.67" fill="#138808"/><circle cx="15" cy="10" r="2.6" fill="none" stroke="#000080" stroke-width=".7"/></svg>',
  tr: '<svg viewBox="0 0 30 20"><rect width="30" height="20" fill="#e30a17"/><circle cx="11" cy="10" r="5" fill="#fff"/><circle cx="12.2" cy="10" r="4" fill="#e30a17"/><path d="M15.5 10l3.6-1.2-2.2 3.1V8.1l2.2 3.1z" fill="#fff"/></svg>'
};
const LANG_NAMES = {
  uz: { uz: 'O‘zbek tilida', ru: 'На узбекском' },
  en: { uz: 'Ingliz tilida (asl nusxa)', ru: 'На английском (оригинал)' },
  ru: { uz: 'Rus tilida', ru: 'На русском' },
  tr: { uz: 'Turk tilida', ru: 'На турецком' },
  hi: { uz: 'Hind tilida', ru: 'На хинди' },
  orig: { uz: 'Asl nusxa', ru: 'Оригинал' },
  // ovozni tuzatishda MKV yo'laklaridan chiqadigan boshqa tillar (bayrog'i yo'q — kod yoziladi)
  kk: { uz: 'Qozoq tilida', ru: 'На казахском' }, ky: { uz: 'Qirg‘iz tilida', ru: 'На киргизском' },
  tg: { uz: 'Tojik tilida', ru: 'На таджикском' }, tk: { uz: 'Turkman tilida', ru: 'На туркменском' },
  az: { uz: 'Ozarbayjon tilida', ru: 'На азербайджанском' }, uk: { uz: 'Ukrain tilida', ru: 'На украинском' },
  de: { uz: 'Nemis tilida', ru: 'На немецком' }, fr: { uz: 'Fransuz tilida', ru: 'На французском' },
  es: { uz: 'Ispan tilida', ru: 'На испанском' }, it: { uz: 'Italyan tilida', ru: 'На итальянском' },
  pt: { uz: 'Portugal tilida', ru: 'На португальском' }, ja: { uz: 'Yapon tilida', ru: 'На японском' },
  ko: { uz: 'Koreys tilida', ru: 'На корейском' }, zh: { uz: 'Xitoy tilida', ru: 'На китайском' },
  ar: { uz: 'Arab tilida', ru: 'На арабском' }, fa: { uz: 'Fors tilida', ru: 'На персидском' },
  pl: { uz: 'Polyak tilida', ru: 'На польском' }
};

/* ---------- Kartochka ---------- */

/* Kino havolasi: qidiruv tizimlari uchun tayyor sahifasi bo'lsa (js/seo-pages.js) — kino/<slug>.html,
   aks holda dezomax.uz'da film/<slug>-<id>.html (Cloudflare Worker beradi, tools/movie-seo.js bilan bir xil qoida).
   GitHub Pages / ilovada Worker yo'q — u yerda movie.html?id= qoladi */
const FILM_URLS = /(^|\.)dezomax\.uz$/.test(location.hostname);
// tools/movie-seo.js movieSlug bilan bir xil bo'lishi shart (sitemap / Worker canonical) — shovqin so'zlarsiz, 2026-12-03
const FILM_NOISE = [
  /-(?:o?zbek|uzbek|ozbekcha|uzbekcha)-(?:tilida|tili|tarjima|tarjimada)(?=-)/g,
  /-(?:asilmedia|uzmovi|uzmovii|kinoxit|tasix|ziyouz|uzhd|uzbekfilmshd)(?:-(?:net|com|uz|tv|org))?(?=-)/g,
  /-(?:\d{3,4}p|hd|full-?hd|fhd|4k|mp4|mkv|avi|webrip|bdrip|hdrip|tarjima|skachat|yuklab-olish|premyera|ozbekcha|uzbekcha)(?=-)/g
];
function filmSlug(m) {
  const raw = String(m.slug || (m.title && (m.title.uz || m.title.ru)) || 'kino').replace(/['‘’ʻʼ`]/g, '').normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  let c = '-' + raw + '-';
  for (let i = 0; i < 2; i++) for (const re of FILM_NOISE) c = c.replace(re, '-');
  c = c.replace(/-+/g, '-').replace(/^-|-$/g, '');
  let s = c.length >= 3 ? c : raw;
  if (s.length > 80) s = s.slice(0, 80).replace(/-[^-]*$/, '');
  return `${s || 'kino'}-${Number(m.id)}.html`;
}
function movieHref(m) {
  const p = typeof SEO_PAGES !== 'undefined' && SEO_PAGES[m.id];
  // ruscha nusxada (dezomax.uz/ru/…, js/i18n.js) — ruscha kino sahifalari
  const ru = typeof RU_PATH !== 'undefined' && RU_PATH ? 'ru/' : '';
  if (p) return `${ru}kino/${p}.html`;
  return !ru && FILM_URLS ? `film/${filmSlug(m)}` : `${ru}movie.html?id=${m.id}`;
}

/* Posteri albom (gorizontal) bo'lgan kinolar: konsertlar, admin «keng» belgisi, video kadri (DezoCloud), YouTube/RuTube rasmi.
   Bunday kartalar 16:9 — tik kartada albom rasm (va aksincha) turmasin (foydalanuvchi so'rovi, 2026-11-19) */
function landPoster(m) {
  if (m.wide || m.franchise === 'konsert') return true;
  return /i\.ytimg\.com|img\.youtube\.com|dezocloud\.uz\/t\/|rtbcdn\.ru|rutube\.ru/.test(m.poster || '');
}

/* To'rda tik va albom kartalar alohida qatorlarda: tartib saqlanadi, lekin qator to'lguncha boshqa shakldagisi kutib turadi.
   Qolganlari keyingi bo'lakka o'tadi (container._sb); oxirida chala qatorlar «qator uzilishi» bilan yopiladi */
function gridCols(container) {
  const n = getComputedStyle(container).gridTemplateColumns.split(' ').filter(x => x && x !== 'none').length;
  return n > 0 ? n : 2;
}
/* Kompyuter katalogi (2026-11-30, foydalanuvchi maketi): bir qatorda balandligi bir xil kartochkalar —
   keng rasmi borlari 16:9, faqat tik posteri borlari 9:16 (aralash, tartib saqlanadi; css: .grid.is-mix) */
const DZX_MIX = typeof matchMedia === 'function' && matchMedia('(min-width: 901px)').matches;
function hasWideArt(m) {
  if (m.wide || landPoster(m)) return true;
  if (m.hposter && !/dezocloud\.uz/.test(m.hposter)) return true;
  if (m.cover || DZ_WIDE[m.id]) return true;
  if (/(?:[?&]v=|youtu\.be\/|embed\/)[\w-]{11}/.test(String(m.video || ''))) return true;
  return !!dzxTwinWide(m);
}
function shapeRows(container, items, final) {
  if (!container.classList.contains('grid')) return items.map(cardHTML).join('');
  // til sahifasi (catalog.html?lang=…) — hamma karta bir xil 16:9, tartib saralash bo'yicha (js/catalog.js)
  if (container.classList.contains('is-uni')) return items.map(cardHTML).join('');
  if (DZX_MIX) { container.classList.add('is-mix'); return items.map(cardHTML).join(''); }
  // telefon katalogi (css/find.css, 6 bo'lakli to'r): tik posterlar 3 tadan, yotiq rasmlar 2 tadan qatorda
  const phone = container.id === 'grid' && document.body.classList.contains('page-catalog'), tiny = phone && innerWidth <= 340;
  const cols = phone ? (tiny ? 2 : 3) : gridCols(container), span = phone ? (tiny ? 4 : 3) : cols >= 4 ? 2 : 1;
  const per = phone ? (tiny ? 1 : 2) : Math.max(1, Math.floor(cols / span));
  container.style.setProperty('--ws', span);
  const b = container._sb || (container._sb = { t: [], w: [] });
  const out = [];
  for (const m of items) {
    (landPoster(m) ? b.w : b.t).push(m);
    if (b.t.length >= cols) out.push(...b.t.splice(0).map(cardHTML));
    if (b.w.length >= per) out.push(...b.w.splice(0).map(cardHTML));
  }
  if (final) {
    const br = '<i class="grid-br" aria-hidden="true"></i>';
    if (b.t.length) out.push(...b.t.splice(0).map(cardHTML), br);
    if (b.w.length) out.push(...b.w.splice(0).map(cardHTML), br);
  }
  return out.join('');
}

function cardHTML(m) {
  // yil yoki reyting noma'lum bo'lishi mumkin (masalan YouTube'dagi o'zbek filmlari)
  const meta = [m.year, m.type === 'serial' && m.seasons ? seasonsText(m.seasons) : genreName(m.genres[0])]
    .filter(Boolean).join('<i class="dot"></i>');
  // Katalogda (window.CARD_TAGS_BELOW, js/catalog.js) «Film/Serial», «O'zbekcha» va vaqt — poster ostida, poster toza (2026-11-20)
  if (window.CARD_TAGS_BELOW) return `
  <a class="card reveal is-tags-below${landPoster(m) ? ' is-wide' : ''}${DZX_MIX && !hasWideArt(m) ? ' is-v' : ''}" data-id="${m.id}" href="${movieHref(m)}">
    <div class="card-poster">
      ${posterHTML(m)}<span class="card-ht">${esc(title(m))}</span>
      <div class="card-overlay"><div class="card-play">${ICONS.play}</div></div>
      ${m.rating ? `<div class="badge-rating${m.rating >= 7 ? ' is-hi' : m.rating < 5 ? ' is-lo' : ''}">${ICONS.star}${m.rating.toFixed(1)}</div>` : ''}
      ${q4kHTML(m)}
    </div>
    <div class="card-body">
      <h3 class="card-title">${langTag(m)}${esc(title(m))}</h3>
      <div class="card-meta">${meta}</div>
      <div class="card-tags"><span class="badge-type">${typeName(m.type)}</span>${watchBadgeHTML(m)}${durPillHTML(m)}</div>
    </div>
  </a>`;

  return `
  <a class="card reveal${landPoster(m) ? ' is-wide' : ''}${DZX_MIX && !hasWideArt(m) ? ' is-v' : ''}" href="${movieHref(m)}">
    <div class="card-poster">
      ${posterHTML(m)}<span class="card-ht">${esc(title(m))}</span>
      <div class="card-overlay"><div class="card-play">${ICONS.play}</div></div>
      ${m.rating ? `<div class="badge-rating${m.rating >= 7 ? ' is-hi' : m.rating < 5 ? ' is-lo' : ''}">${ICONS.star}${m.rating.toFixed(1)}</div>` : ''}
      ${q4kHTML(m)}
      <div class="badge-type">${typeName(m.type)}</div>
      ${watchBadgeHTML(m)}
      ${durPillHTML(m)}
    </div>
    <div class="card-body">
      <h3 class="card-title">${langTag(m)}${esc(title(m))}</h3>
      <div class="card-meta">${meta}</div>
    </div>
  </a>`;
}

/* Kartochkalar to'plami. Kinolar ko'p (1000+) — birdaniga 48 tasi chiziladi,
   qolgani pastga surilganda (yoki «Yana ko'rsatish» bosilganda) qo'shiladi */
const CARDS_PAGE = 48;
// keep — qayta chizishda (to'liq ro'yxat kelganda) avval ko'rsatilgan kartalar soni saqlanadi
function renderCards(container, list, keep) {
  if (!container) return;
  container._more?.remove();
  container._io?.disconnect();
  let shown = Math.min(Math.max(CARDS_PAGE, keep || 0), list.length);
  container._sb = null;
  container.innerHTML = shapeRows(container, list.slice(0, shown), shown >= list.length);
  observeReveals(container);
  if (shown >= list.length) return;

  const more = document.createElement('div');
  more.className = 'cards-more';
  more.innerHTML = `<button class="btn btn-ghost" type="button">${LANG === 'ru' ? 'Показать ещё' : 'Yana ko‘rsatish'} <span></span></button>`;
  container.after(more);
  container._more = more;
  const left = more.querySelector('span');
  const step = () => {
    const next = list.slice(shown, shown + CARDS_PAGE);
    shown += next.length;
    container.insertAdjacentHTML('beforeend', shapeRows(container, next, shown >= list.length));
    observeReveals(container);
    if (shown >= list.length) { container._io?.disconnect(); more.remove(); container._more = null; }
    else left.textContent = `(${list.length - shown})`;
  };
  left.textContent = `(${list.length - shown})`;
  more.querySelector('button').addEventListener('click', step);
  if ('IntersectionObserver' in window) {
    container._io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) step(); }, { rootMargin: '600px 0px' });
    container._io.observe(more);
  }
}

function emptyHTML(titleKey, hintKey) {
  return `
  <div class="empty">
    <div class="empty-icon">${ICONS.empty}</div>
    <h3>${t(titleKey)}</h3>
    <p>${t(hintKey)}</p>
  </div>`;
}

/* ---------- Sevimlilar (localStorage) ---------- */

const FAV_KEY = 'dezomax_favorites';

function getFavs() {
  try { return JSON.parse(localStorage.getItem(FAV_KEY)) || []; }
  catch { return []; }
}

const isFav = id => getFavs().includes(Number(id));

function toggleFav(id) {
  id = Number(id);
  const favs = getFavs();
  const i = favs.indexOf(id);
  if (i > -1) favs.splice(i, 1); else favs.push(id);
  localStorage.setItem(FAV_KEY, JSON.stringify(favs));
  updateFavCount();
  return i === -1;
}

/* ---------- Yuklab olinganlar ro'yxati ---------- */

const DL_KEY = 'dezomax_downloads';

function getDownloads() {
  try { return JSON.parse(localStorage.getItem(DL_KEY)) || []; }
  catch { return []; }
}

function toggleDownload(id) {
  id = Number(id);
  const list = getDownloads();
  const i = list.indexOf(id);
  if (i > -1) list.splice(i, 1); else list.push(id);
  localStorage.setItem(DL_KEY, JSON.stringify(list));
  updateFavCount();
  return i === -1;
}

/* Barcha hisoblagichlarni yangilaymiz (nomi tarixiy sabab bilan shunday) */
function updateFavCount() {
  const nFav = getFavs().length;
  const nDl = getDownloads().length;

  document.querySelectorAll('[data-fav-count]').forEach(el => {
    el.textContent = nFav ? ` (${nFav})` : '';
  });
  document.querySelectorAll('[data-dl-count]').forEach(el => {
    el.textContent = nDl ? ` (${nDl})` : '';
  });
  document.querySelectorAll('[data-fav-count-sheet]').forEach(el => {
    el.textContent = nFav || '';
  });
  document.querySelectorAll('[data-dl-count-sheet]').forEach(el => {
    el.textContent = nDl || '';
  });

  // Pastki paneldagi "Yana" belgisi — sevimlilar va yuklanganlar yig'indisi
  const total = nFav + nDl;
  document.querySelectorAll('[data-more-badge]').forEach(el => {
    el.textContent = total > 99 ? '99+' : total;
    el.hidden = !total;
  });
}

/* ---------- Reveal animatsiyasi ---------- */

let revealObserver = null;

function observeReveals(root = document) {
  if (!('IntersectionObserver' in window)) {
    root.querySelectorAll('.reveal').forEach(el => el.classList.add('is-in'));
    return;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); revealObserver.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: .05 });
  }
  root.querySelectorAll('.reveal:not(.is-in)').forEach((el, i) => {
    el.style.transitionDelay = Math.min(i % 12, 8) * 45 + 'ms';
    revealObserver.observe(el);
  });
}

/* ---------- DezoMax 5.0 menyu (bosh sahifadagi .h5-nav) — boshqa sahifalarda eski .header o'rniga ----------
   Bosh sahifada (index.html) menyu HTML ichida va js/home5.js boshqaradi; bu yerda — qolgan sahifalar.
   Admin panelda — eski header qoladi. */
const NAV5_IC = {
  home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  film: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M7 3v18M17 3v18M3 8h4M3 16h4M17 8h4M17 16h4"/>',
  serial: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
  multfilm: '<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01"/>',
  tvset: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
  live: '<circle class="lv-c" cx="12" cy="12" r="2"/><path class="lv-w1" d="M16.2 7.8a6 6 0 0 1 0 8.4M7.8 16.2a6 6 0 0 1 0-8.4"/><path class="lv-w2" d="M19 5a10 10 0 0 1 0 14M5 19A10 10 0 0 1 5 5"/>',
  sport: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  fun: '<path d="M12 3l2.2 5.6L20 9.3l-4.4 3.9 1.3 5.8L12 16l-4.9 3 1.3-5.8L4 9.3l5.8-.7z"/>',
  trailer: '<path d="M4 6h16v12H4zM4 9h16M4 15h16M8 6v3M12 6v3M16 6v3M8 15v3M12 15v3M16 15v3"/>',
  apps: '<rect x="2.5" y="4" width="14" height="10" rx="1.5"/><path d="M6 18h7M9.5 14v4"/><rect x="16.5" y="8" width="5" height="11" rx="1.2"/>'
};
/* Telefon: logo chapida ☰ — ichida Seriallar, Multfilmlar, Sport (yuqoridagi bo'limlar qatori telefonda yashirin;
   asosiy bo'limlar pastki panelda). Bosh sahifadagi tayyor menyuga ham qo'shiladi. 2026-11-19 */
function mountBurger() {
  const nav = document.querySelector('.h5-nav .h5-nav-in');
  if (!nav || nav.querySelector('.h5-burger')) return;
  const ru = typeof LANG !== 'undefined' && LANG === 'ru';
  const L = (uz, r) => (ru ? r : uz);
  const type = new URLSearchParams(location.search).get('type');
  const file = location.pathname.split('/').pop() || 'index.html';
  const items = [
    ['catalog.html?type=serial', 'serial', L('Seriallar', 'Сериалы'), file === 'catalog.html' && type === 'serial'],
    ['catalog.html?type=multfilm', 'multfilm', L('Multfilmlar', 'Мультфильмы'), file === 'catalog.html' && type === 'multfilm'],
    ['sport.html', 'sport', L('Sport', 'Спорт'), file === 'sport.html'],
    ['qiziqarli.html', 'fun', L('Siz uchun Qiziqarli', 'Интересное'), file === 'qiziqarli.html']
  ];
  const wrap = document.createElement('div');
  wrap.className = 'h5-bw';
  wrap.innerHTML = `<button type="button" class="h5-burger" aria-label="${L('Menyu', 'Меню')}" aria-expanded="false"><svg viewBox="0 0 24 24"><path d="M3.5 6.5h17M3.5 12h17M3.5 17.5h17"/></svg></button>
    <div class="h5-bmenu" hidden>${items.map(([h, k, t, on]) => `<a href="${h}"${on ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${(typeof NAV5_IC !== 'undefined' && NAV5_IC[k]) || ''}</svg>${t}</a>`).join('')}</div>`;
  nav.insertBefore(wrap, nav.firstChild);
  const btn = wrap.querySelector('.h5-burger'), menu = wrap.querySelector('.h5-bmenu');
  const set = open => { menu.hidden = !open; btn.setAttribute('aria-expanded', String(open)); };
  btn.addEventListener('click', e => { e.stopPropagation(); set(menu.hidden); });
  document.addEventListener('click', e => { if (!menu.hidden && !wrap.contains(e.target)) set(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountBurger); else setTimeout(mountBurger, 0);

/* ---------- Profil menyusi (YouTube uslubida, foydalanuvchi so'rovi 2026-11-19) ---------- */
function dzxAcctMenu(menu) {
  if (!menu) return;
  const ru = typeof LANG !== 'undefined' && LANG === 'ru';
  const L = (uz, r) => (ru ? r : uz);
  const u = typeof Auth !== 'undefined' && Auth.user ? Auth.user() : null;
  const P = {
    g: '<path d="M20.6 12.2c0-.7-.1-1.3-.2-1.9H12v3.6h4.8a4.2 4.2 0 0 1-1.8 2.7M15 16.6A5.6 5.6 0 0 1 6.6 13.8M6.6 10.2A5.6 5.6 0 0 1 15.6 7.8l2.6-2.6A9.2 9.2 0 1 0 18.3 18.8"/>',
    sw: '<rect x="3" y="4" width="13" height="16" rx="2"/><circle cx="9.5" cy="10" r="2.3"/><path d="M6 16.5a3.6 3.6 0 0 1 7 0M19 7v10"/>',
    out: '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M14 8l4 4-4 4M18 12H9"/>',
    in: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 8l4 4-4 4M14 12H4"/>',
    lib: '<path d="M4 5h4v14H4zM10 5h4v14h-4zM16.5 5.5l3.5 1-3.4 13-3.5-1"/>',
    dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
    pay: '<circle cx="12" cy="12" r="9"/><path d="M15 9.2c-.6-.8-1.7-1.2-3-1.2-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.3 0-2.4-.4-3-1.2M12 6.5v11"/>',
    data: '<path d="M12 3 5 6v5c0 4.5 3 8.4 7 10 4-1.6 7-5.5 7-10V6Z"/><circle cx="12" cy="10.5" r="2.2"/><path d="M8.6 16a3.8 3.8 0 0 1 6.8 0"/>',
    lang: '<path d="M4 5h9M8.5 3v2M6 5c.6 3 2.6 5.6 5 7M11 5c-.8 4-3.4 7-7 8.5M13 20l4-9 4 9M14.4 17h5.2"/>',
    key: '<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h1M10 10h1M14 10h1M18 10h0M7 14h10"/>',
    look: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor"/>',
    set: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.2-2.4 3.6M12 17h0"/>',
    fb: '<path d="M4 4h16v12H8l-4 4Z"/><path d="M12 7.5v4M12 13.8h0"/>',
    wx: '<circle cx="8" cy="8" r="3"/><path d="M8 2v1.5M2 8h1.5M3.8 3.8l1 1M12.2 3.8l-1 1"/><path d="M9 20h9a3.5 3.5 0 0 0 0-7 5 5 0 0 0-9.6 1.4A2.8 2.8 0 0 0 9 20Z"/>',
    fx: '<path d="M4 7h13l-3-3M20 17H7l3 3"/><path d="M8.5 7v0M15.5 17v0"/>'
  };
  const ic = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;
  // ruscha nusxada (dezomax.uz/ru/, <base href="../">) — ruscha sahifasi bor bo'lsa o'shanga
  const RU_PG = ['about.html', 'catalog.html', 'contacts.html', 'plans.html', 'privacy.html', 'search.html'];
  const pg = f => (typeof RU_PATH !== 'undefined' && RU_PATH && RU_PG.includes(f.split('#')[0]) ? 'ru/' : '') + f;
  const it = (k, label, href, attr = '', more = false) => `<a class="h5-mi" href="${href}"${attr}>${ic(k)}<span>${label}</span>${more ? '<i class="h5-mi-ch" aria-hidden="true"></i>' : ''}</a>`;
  const nm = u ? (u.name || (u.email || '').split('@')[0] || 'DezoMax') : L('Mehmon', 'Гость');
  const av = u && u.photo ? `<img src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer">` : u ? esc((nm[0] || 'D').toUpperCase()) : '<svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg>';
  // Telefon: to'liq ekranli profil oynasi (Kinopoisk uslubi, 2026-12-12) — kompyuterda yashirin, u yerda eski menyu
  const kidsOn = (() => { try { return localStorage.getItem('dzx_kids') === '1'; } catch (e) { return false; } })();
  const favN = typeof getFavs === 'function' ? (getFavs() || []).length : 0;
  let cov = ''; try { cov = localStorage.getItem('dzx_cover') || ''; } catch (e) {}
  const hero = `<div class="h5-pf"><div class="h5-pf-cover${cov ? ' has-img' : ''}"${cov ? ` style="background-image:url('${cov}')"` : ''}><button type="button" class="h5-pf-back" data-menu-back aria-label="${L('Orqaga', 'Назад')}"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
      <button type="button" class="h5-pf-edit" data-pf-cover aria-label="${L('Muqovani o‘zgartirish', 'Изменить фон')}"><svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg></button>
      <input type="file" accept="image/*" hidden data-pf-file></div>
    <div class="h5-pf-top"><span class="h5-pf-ring"><span class="h5-mh-av">${av}</span></span><button type="button" class="h5-pf-pill" data-pf-cover>${L('Muqovani o‘zgartirish', 'Изменить фон')}</button></div>
    <b class="h5-pf-name">${esc(nm)}</b><p class="h5-pf-sub">${u && u.email ? esc(u.email) : L('Kirib sevimlilar va tarixingizni saqlang', 'Войдите, чтобы сохранять избранное и историю')}</p>
    <div class="h5-pf-stats"><span><b>${favN}</b><small>${L('sevimlilar', 'избранное')}</small></span></div>
    <div class="h5-pf-btns"><a class="h5-pf-btn is-main" href="${pg('account.html')}">${u ? L('Profil', 'Профиль') : L('Kirish', 'Войти')}</a></div>
    <div class="h5-pf-kids"><span class="h5-pf-kico" aria-hidden="true">${kidsOn ? '<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"5\" y=\"11\" width=\"14\" height=\"9\" rx=\"2\"/><path d=\"M8 11V8a4 4 0 0 1 8 0v3\"/></svg>' : '<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M8.5 14.5a4.2 4.2 0 0 0 7 0M9 9.5h.01M15 9.5h.01\"/></svg>'}</span><span class="h5-pf-ktx"><b>${L('Bolalar rejimi', 'Детский режим')}</b><small>${kidsOn ? L('Yoqilgan — faqat multfilmlar', 'Включён — только мультфильмы') : L('Faqat multfilmlar ko‘rinadi', 'Показываются только мультфильмы')}</small></span><button type="button" class="h5-pf-kbtn${kidsOn ? ' is-on' : ''}" data-pf-kids>${kidsOn ? L('O‘chirish', 'Выключить') : L('Yoqish', 'Включить')}</button></div>
    ${SUBS_LINKS() ? `<a class="h5-pf-card is-plus" href="${pg('plans.html')}"><span class="h5-pf-ct"><b>${L('DezoMax Reklamasiz', 'DezoMax без рекламы')}</b><small>${L('Obuna bilan reklamasiz tomosha qiling', 'Смотрите без рекламы по подписке')}</small><i>${L('Batafsil', 'Подробнее')}</i></span><span class="h5-pf-cg" aria-hidden="true"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z\"/></svg></span></a>` : ''}
    <a class="h5-pf-card is-tv" href="ilovalar.html"><span class="h5-pf-ct"><b>${L('DezoMax televizoringizda', 'DezoMax на вашем телевизоре')}</b><small>${L('Katta ekranda tomosha qiling', 'Смотрите на большом экране')}</small><i>${L('Ulash', 'Подключить')}</i></span><span class="h5-pf-cg" aria-hidden="true"><svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"3\" y=\"6\" width=\"18\" height=\"12\" rx=\"2\"/><path d=\"M8 21h8M12 18v3M9 3l3 3 3-3\"/></svg></span></a></div>`;
  menu.innerHTML = hero + `<div class="h5-menu-h" id="h5MenuH"><span class="h5-mh-av">${av}</span><span class="h5-mh-tx"><b>${esc(nm)}</b><small>${u && u.email ? esc(u.email) : L('Kirmagansiz', 'Вы не вошли')}</small>
      <a class="h5-mh-link" href="${pg('account.html')}">${u ? L('Profilni ko‘rish', 'Посмотреть профиль') : L('Kirish', 'Войти')}</a></span></div>
    <div class="h5-mg h5-mg-nav">${[
      ['#', 'bell', L('Bildirishnomalar', 'Уведомления'), ' data-acc-bell'],
      ['catalog.html?type=serial', 'serial', L('Seriallar', 'Сериалы'), ''],
      ['catalog.html?type=multfilm', 'multfilm', L('Multfilmlar', 'Мультфильмы'), ''],
      ['sport.html', 'sport', L('Sport', 'Спорт'), ''],
      ['qiziqarli.html', 'fun', L('Siz uchun Qiziqarli', 'Интересное'), '']
    ].map(([h, k, label, attr]) => `<a class="h5-mi" href="${h}"${attr}><svg viewBox="0 0 24 24" aria-hidden="true">${k === 'bell' ? '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/>' : (typeof NAV5_IC !== 'undefined' && NAV5_IC[k]) || ''}</svg><span>${label}</span></a>`).join('')}</div>
    ${u ? `<div class="h5-mg">${u.method === 'google' ? it('g', L('Google akkaunt', 'Аккаунт Google'), 'https://myaccount.google.com/', ' target="_blank" rel="noopener"') : ''}${it('sw', L('Akkauntni almashtirish', 'Сменить аккаунт'), pg('account.html'), ' data-acc-switch', true)}${it('out', L('Chiqish', 'Выйти'), '#', ' data-acc-out')}</div>`
    : `<div class="h5-mg h5-mg-in">${it('in', L('Kirish', 'Войти'), pg('account.html'))}</div>`}
    <div class="h5-mg">${it('lib', L('Kutubxona', 'Библиотека'), pg('favorites.html'))}${it('dl', L('Yuklab olinganlar', 'Загрузки'), pg('downloads.html'))}${SUBS_LINKS() ? it('pay', L('Obuna va to‘lovlar', 'Подписка и платежи'), pg('plans.html')) : ''}</div>
    <div class="h5-mg">${it('wx', L('Ob-havo', 'Погода'), 'ob-havo.html')}${it('fx', L('Valyuta kursi', 'Курсы валют'), 'valyuta.html')}</div>
    <div class="h5-mg">${it('data', L('DezoMax’dagi ma’lumotlaringiz', 'Ваши данные на DezoMax'), pg('account.html#history'))}${it('lang', `${L('Interfeys tili', 'Язык интерфейса')}: ${typeof DZX_LANGS !== 'undefined' && dzxGtGet() ? (DZX_LANGS.find(x => x[0] === dzxGtGet()) || [, ''])[1] : ru ? 'Русский' : 'O‘zbekcha'}`, '#', ' data-acc-langs', true)}${it('look', L('Ko‘rinish va shrift', 'Тема и размер шрифта'), '#', ' data-acc-look', true)}${it('key', L('Tezkor tugmalar', 'Быстрые клавиши'), '#', ' data-acc-keys')}</div>
    <div class="h5-mg">${it('set', L('Sozlamalar', 'Настройки'), pg('account.html#settings'))}</div>
    <div class="h5-mg">${it('help', L('Yordam', 'Справка'), pg(u ? 'account.html#support' : 'about.html'))}${it('fb', L('Fikr bildirish', 'Отправить отзыв'), 'fikr.html')}</div>`;
}
// menyu tugmalari: chiqish / almashtirish / tezkor tugmalar
/* Muqova tanlash oynasi: mashhur 15 ta filmning yotiq posteri (TMDB) + galereya + standart */
function dzxCoverChoices() {
  const tm = u => /image\.tmdb\.org/.test(u || '');
  const seen = new Set(), out = [];
  const list = (typeof MOVIES !== 'undefined' ? MOVIES : []).filter(m => m && m.type !== 'tahlil' && (tm(m.hposter) || tm(m.cover) || (typeof dzxArt === 'function' && dzxArt(m)))).sort((a, b) => (+b.rating || 0) - (+a.rating || 0));
  for (const m of list) {
    const u0 = tm(m.hposter) ? m.hposter : tm(m.cover) ? m.cover : dzxArt(m);
    const u = String(u0).replace(/\/t\/p\/(?:w\d+|original)\//, '/t/p/w780/');
    const key = u.split('/').pop();
    if (seen.has(key)) continue;
    seen.add(key); out.push([u, typeof title === 'function' ? title(m) : '']);
    if (out.length >= 15) break;
  }
  return out;
}
function dzxCoverSheet() {
  document.querySelector('.h5-cvs')?.remove();
  const ru = typeof LANG !== 'undefined' && LANG === 'ru';
  const L = (uz, r) => (ru ? r : uz);
  let cur = ''; try { cur = localStorage.getItem('dzx_cover') || ''; } catch (e) {}
  const d = document.createElement('div');
  d.className = 'h5-cvs';
  d.innerHTML = `<div class="h5-cvs-p" role="dialog" aria-modal="true"><div class="h5-cvs-h"><b>${L('Muqovani tanlang', 'Выберите фон')}</b><button type="button" data-cvs-x aria-label="${L('Yopish', 'Закрыть')}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="h5-cvs-g"><button type="button" class="h5-cvs-t is-act" data-cvs-file><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-8 8"/></svg><span>${L('Galereyadan', 'Из галереи')}</span></button>
    <button type="button" class="h5-cvs-t is-act${cur ? '' : ' is-on'}" data-cvs-pick=""><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 4v16"/></svg><span>${L('Standart', 'Стандартный')}</span></button>
    ${dzxCoverChoices().map(([u, t]) => `<button type="button" class="h5-cvs-t${cur === u ? ' is-on' : ''}" data-cvs-pick="${u}" aria-label="${String(t).replace(/"/g, '')}"><img src="${u}" alt="" loading="lazy" decoding="async"></button>`).join('')}</div></div>`;
  (document.querySelector('.h5-menu.is-open') || document.body).appendChild(d);
}
/* Profil muqovasi: qurilmadan rasm tanlanadi, 1000 px gacha kichraytirilib brauzerda saqlanadi */
function dzxCoverApply(url) {
  document.querySelectorAll('.h5-pf-cover').forEach(c => { c.classList.toggle('has-img', !!url); c.style.backgroundImage = url ? `url('${url}')` : ''; });
}
document.addEventListener('change', e => {
  const f = e.target.closest && e.target.closest('[data-pf-file]');
  const file = f && f.files && f.files[0];
  if (!file) return;
  const img = new Image(), rd = new FileReader();
  rd.onload = () => { img.onload = () => {
    const k = Math.min(1, 1000 / img.width), cv = document.createElement('canvas');
    cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
    const url = cv.toDataURL('image/jpeg', .82);
    try { localStorage.setItem('dzx_cover', url); } catch (e2) {}
    dzxCoverApply(url);
  }; img.src = rd.result; };
  rd.readAsDataURL(file);
  f.value = '';
});
document.addEventListener('click', e => {
  if (e.target.closest('[data-pf-cover]')) { e.stopPropagation(); dzxCoverSheet(); return; }
  const pk = e.target.closest('[data-cvs-pick]');
  if (pk) { e.stopPropagation(); const u = pk.dataset.cvsPick; try { if (u) localStorage.setItem('dzx_cover', u); else localStorage.removeItem('dzx_cover'); } catch (e2) {} dzxCoverApply(u); setTimeout(() => document.querySelector('.h5-cvs')?.remove(), 0); return; }
  if (e.target.closest('[data-cvs-file]')) { e.stopPropagation(); document.querySelector('.h5-menu.is-open [data-pf-file]')?.click(); setTimeout(() => document.querySelector('.h5-cvs')?.remove(), 0); return; }
  if (e.target.closest('[data-cvs-x]') || e.target.classList.contains('h5-cvs')) { e.stopPropagation(); setTimeout(() => document.querySelector('.h5-cvs')?.remove(), 0); return; }
  if (e.target.closest('[data-menu-back]')) { e.stopPropagation(); document.querySelectorAll('.h5-menu.is-open').forEach(m => m.classList.remove('is-open')); document.getElementById('h5Ava')?.setAttribute('aria-expanded', 'false'); }
  else if (e.target.closest('[data-pf-kids]')) { try { if (localStorage.getItem('dzx_kids') === '1') localStorage.removeItem('dzx_kids'); else localStorage.setItem('dzx_kids', '1'); } catch (e2) {} location.href = 'index.html'; }
});
document.addEventListener('click', async e => {
  const a = e.target.closest('[data-acc-out], [data-acc-switch], [data-acc-keys], [data-acc-look], [data-acc-langs], [data-acc-bell]');
  if (!a) return;
  e.preventDefault();
  // bildirishnomalar oynasi — telefonda qo'ng'iroq tugmasi yashirin, shu yerdan ochiladi
  if (a.hasAttribute('data-acc-bell')) { a.closest('.h5-menu')?.classList.remove('is-open'); setTimeout(() => document.getElementById('h5Bell')?.click(), 0); return; }
  const ru = typeof LANG !== 'undefined' && LANG === 'ru';
  if (a.hasAttribute('data-acc-langs')) { a.closest('.h5-menu')?.classList.remove('is-open'); dzxLangDialog(); return; }
  if (a.hasAttribute('data-acc-look')) { a.closest('.h5-menu')?.classList.remove('is-open'); dzxLookDialog(); return; }
  if (a.hasAttribute('data-acc-keys')) {
    a.closest('.h5-menu')?.classList.remove('is-open');
    document.querySelector('.dzx-keys')?.remove();
    const K = ru ? [['Пробел / K', 'Пауза / воспроизведение'], ['← / →', '10 сек назад / вперёд'], ['F', 'Полный экран'], ['M', 'Без звука'], ['/', 'Поиск (главная)'], ['Esc', 'Закрыть окно']]
                 : [['Probel / K', 'Pauza / davom ettirish'], ['← / →', '10 soniya orqaga / oldinga'], ['F', 'To‘liq ekran'], ['M', 'Ovozsiz'], ['/', 'Qidiruv (bosh sahifa)'], ['Esc', 'Oynani yopish']];
    const d = document.createElement('div');
    d.className = 'dzx-keys';
    d.innerHTML = `<div class="dzx-keys-box" role="dialog" aria-modal="true"><b>${ru ? 'Быстрые клавиши' : 'Tezkor tugmalar'}</b>
      ${K.map(([k, v]) => `<div class="dzx-keys-r"><kbd>${k}</kbd><span>${v}</span></div>`).join('')}
      <button type="button" class="dzx-keys-x">${ru ? 'Закрыть' : 'Yopish'}</button></div>`;
    d.addEventListener('click', ev => { if (ev.target === d || ev.target.closest('.dzx-keys-x')) d.remove(); });
    addEventListener('keydown', function esc(ev) { if (ev.key === 'Escape') { d.remove(); removeEventListener('keydown', esc); } });
    document.body.appendChild(d);
    return;
  }
  if (typeof Auth !== 'undefined') { try { await Auth.signOut(); } catch (e2) {} }
  if (a.hasAttribute('data-acc-switch')) location.href = a.getAttribute('href');
  else location.reload();
});

/* Kompyuter: «Ilovalar» — navbarning o'ng tomonida, ikonka bilan (Kinopoisk uslubi, 2026-11-30). Asl havola telefon menyusida qoladi */
function dzxAppsRight() {
  if (!matchMedia('(min-width: 861px)').matches || document.querySelector('.h5-apps')) return;
  const a = document.querySelector('.h5-links a[href$="ilovalar.html"]');
  const tools = a && a.closest('.h5-nav-in') && a.closest('.h5-nav-in').querySelector('.h5-tools');
  if (!tools) return;
  const b = a.cloneNode(true);
  b.className = 'h5-apps';
  tools.prepend(b);
}
if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => setTimeout(dzxAppsRight, 0));

/* Telefon: logo ostida bo'lim so'zlari (Kinopoisk uslubi, 2026-12-12) — CSS faqat telefonda ko'rsatadi */
function dzxNavSec(hd) {
  if (!hd || hd.querySelector('.dzx-navsec')) return;
  const ru = LANG === 'ru';
  const L = (uz, r) => (ru ? r : uz);
  const file = /\/kino\//.test(location.pathname) ? 'kino' : location.pathname.split('/').pop() || 'index.html';
  const type = new URLSearchParams(location.search).get('type');
  const hash = (location.hash || '').replace(/^#/, '').split('&')[0];
  const tabKey = file === 'catalog.html' ? (type === 'serial' ? 'serial' : type === 'multfilm' ? 'multfilm' : '') : file === 'favorites.html' ? 'saved' : file === 'qiziqarli.html' ? (hash === 'gameplay' ? 'game' : hash === 'animals' ? 'nature' : '') : '';
  const tabs = [
    ['catalog.html?type=serial', 'serial', L('Seriallar', 'Сериалы')],
    ['catalog.html?type=multfilm', 'multfilm', L('Multfilmlar', 'Мультфильмы')],
    ['favorites.html', 'saved', L('Saqlanganlar', 'Сохранённые')],
    ['qiziqarli.html#animals', 'nature', L('Tabiat', 'Природа')],
  ];
  const tn = document.createElement('nav');
  tn.className = 'dzx-navsec';
  tn.setAttribute('aria-label', L('Bo‘limlar', 'Разделы'));
  tn.innerHTML = tabs.map(([h, k, label]) => `<a href="${h}"${k === tabKey ? ' aria-current="page"' : ''}>${esc(label)}</a>`).join('');
  // bosganda darrov javob: bosilgan bo'lim faol bo'ladi va yuklanish chizig'i yuguradi (sahifa ochilguncha "qotib qolgandek" tuyulmasin)
  tn.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a');
    if (!a || a.hasAttribute('aria-current') || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
    tn.querySelectorAll('[aria-current]').forEach(x => x.removeAttribute('aria-current'));
    a.setAttribute('aria-current', 'page');
    document.documentElement.classList.add('dzx-navbusy');
    setTimeout(() => document.documentElement.classList.remove('dzx-navbusy'), 8000);
  });
  hd.appendChild(tn);
  // qator o'z joyida turadi: sahifa almashganda surilib ketmaydi (oldingi surilish saqlanadi), odam o'zi suradi; faol bo'lim ko'rinmay qolsa — faqat shunda suriladi
  const keep = () => { try { sessionStorage.setItem('dzx_navsec_x', String(Math.round(tn.scrollLeft))); } catch (e) {} };
  tn.addEventListener('scroll', keep, { passive: true });
  tn.addEventListener('click', keep, true);
  requestAnimationFrame(() => {
    let x = NaN; try { x = parseFloat(sessionStorage.getItem('dzx_navsec_x')); } catch (e) {}
    if (!isNaN(x)) tn.scrollLeft = x;
    const a = tn.querySelector('[aria-current]');
    if (a && (a.offsetLeft < tn.scrollLeft || a.offsetLeft + a.offsetWidth > tn.scrollLeft + tn.clientWidth)) tn.scrollLeft = Math.max(0, a.offsetLeft - 16);
  });
}
// bosh sahifada navbar index.html ichida tayyor turadi (initLayout ishlamaydi) — shu yerda ham qo'shamiz
if (typeof document !== 'undefined') document.addEventListener('DOMContentLoaded', () => dzxNavSec(document.querySelector('header.h5-nav')));
function mountNav5() {
  { const ex = document.querySelector('header.h5-nav'); if (ex) { dzxNavSec(ex); } }
  const old = document.querySelector('header.header');
  const file = /\/kino\//.test(location.pathname) ? 'kino' : location.pathname.split('/').pop() || 'index.html';
  if (!old || file === 'admin.html' || document.querySelector('.h5-nav')) return;
  const ru = LANG === 'ru';
  const L = (uz, r) => (ru ? r : uz);
  const type = new URLSearchParams(location.search).get('type');
  let mv = null;   // kino sahifasida — kinoning turi bo'yicha bo'lim belgilanadi
  try { mv = (file === 'kino' || file === 'movie.html') && typeof movie !== 'undefined' ? movie : null; } catch (e) {}
  const cur = file === 'catalog.html' ? (new URLSearchParams(location.search).get('watch') === 'trailer' ? 'trailer' : type === 'serial' ? 'film' : type) : file === 'tv.html' ? 'tvset' : file === 'live.html' ? 'live' : file === 'sport.html' ? 'sport' : file === 'qiziqarli.html' ? 'fun' : file === 'ilovalar.html' ? 'apps' : mv && mv.type ? mv.type : '';
  const links = [
    ['index.html', 'home', L('Bosh sahifa', 'Главная')],
    ['catalog.html?type=film', 'film', L('Filmlar', 'Фильмы')],
    ['live.html', 'live', L('Online', 'Онлайн')],
    ['tv.html', 'tvset', L('TV', 'ТВ')],
    ['sport.html', 'sport', L('Sport', 'Спорт')],
    ['ilovalar.html', 'apps', L('Ilovalar', 'Приложения')],
  ];
  const hd = document.createElement('header');
  hd.className = 'h5 h5-nav';
  hd.innerHTML = `<div class="h5-nav-in">
    <a class="h5-logo" href="index.html" aria-label="DezoMax"><img class="logo-img" src="images/logo/dezomax-logo-2027-560.webp" alt="DezoMax" width="184" height="30"></a>
    <nav class="h5-links" aria-label="${L('Bo‘limlar', 'Разделы')}">${links.map(([h, k, label]) => `<a href="${h}"${k === cur ? ' aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${NAV5_IC[k]}</svg><span>${k === 'live' ? '<i class="h5-ldot"></i>' : ''}${esc(label)}</span></a>`).join('')}</nav>
    <div class="h5-tools">
      <a class="h5-ib" href="search.html" aria-label="${L('Qidiruv', 'Поиск')}" title="${L('Qidiruv', 'Поиск')}"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg></a>
      <div class="h5-lang" aria-label="${L('Til', 'Язык')}"><a href="#" data-setlang="uz"${ru ? '' : ' aria-current="true"'}>UZ</a><a href="#" data-setlang="ru"${ru ? ' aria-current="true"' : ''}>RU</a></div>
      <a class="h5-ib" id="h5Bell" href="catalog.html?sort=new" aria-label="${L('Bildirishnomalar', 'Уведомления')}" title="${L('Bildirishnomalar', 'Уведомления')}"><svg viewBox="0 0 24 24"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg><i hidden></i></a>
      <div class="h5-me">
        <button class="h5-ava" type="button" id="h5Ava" data-account-btn aria-label="${L('Profil', 'Профиль')}" aria-expanded="false"><svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg></button>
        <div class="h5-menu" id="h5Menu"></div>
      </div>
    </div>
  </div>`;
  dzxNavSec(hd);
  old.replaceWith(hd);
  dzxAcctMenu(hd.querySelector('#h5Menu'));
  document.documentElement.classList.add('has-nav5');
  mountBurger();
  if (file === 'movie.html' || file === 'kino' || /\/film\//.test(location.pathname)) hd.classList.add('dzx-watch');   // telefonda kino sahifasida tepa menyu ko'rsatilmaydi

  // aylantirganda (telefonda) — to'q fon, pastga — bo'limlar qatori yashirinadi, tepaga — qaytadi
  let lastY = scrollY;
  const onScroll = () => {
    const y = scrollY;
    hd.classList.toggle('is-solid', y > 40);
    if (Math.abs(y - lastY) > 6) { hd.classList.toggle('is-up', y < lastY); lastY = y; }
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  // sahifalar --header-h bo'yicha joylashadi — menyuning haqiqiy balandligi (tepada turganda)
  const navH = () => { if (scrollY < 40 && hd.offsetHeight) document.documentElement.style.setProperty('--header-h', (hd.offsetHeight + (innerWidth > 860 ? 8 : 0)) + 'px'); };
  navH(); addEventListener('resize', navH); document.fonts && document.fonts.ready.then(navH);

  // qo'ng'iroq — oxirgi qo'shilgan kinolar oynasi (bosh sahifadagi bilan bir xil, dzxBellSeen umumiy)
  const SEEN = 'dzxBellSeen';
  const pool = () => (typeof MOVIES !== 'undefined' ? MOVIES : []).filter(m => m && m.addedAt && (typeof hasFilm !== 'function' || hasFilm(m)) && (typeof isExtraVideo !== 'function' || !isExtraVideo(m)));
  const seen = +localStorage.getItem(SEEN) || 0;
  const newest = Math.max(0, ...pool().map(m => m.addedAt));
  const bell = hd.querySelector('#h5Bell');
  bell.querySelector('i').hidden = !(newest > seen);
  const box = document.createElement('div');
  box.className = 'h5-notif';
  box.hidden = true;
  bell.after(box);
  const DAYMS = 86400000;
  const ago = tm => { const d = Math.floor((Date.now() - tm) / DAYMS); return d < 1 ? L('bugun', 'сегодня') : d === 1 ? L('kecha', 'вчера') : d < 30 ? L(`${d} kun oldin`, `${d} дн. назад`) : L(`${Math.floor(d / 30)} oy oldin`, `${Math.floor(d / 30)} мес. назад`); };
  const fill = () => {
    const ids = new Set();
    const list = pool().sort((a, b) => b.addedAt - a.addedAt).filter(m => !ids.has(m.id) && ids.add(m.id)).slice(0, 8);
    let day = '';
    const fresh = list.filter(m => m.addedAt > seen).length;
    box.innerHTML = `<div class="h5-notif-h"><span><b>${L('Bildirishnomalar', 'Уведомления')}</b><small>${L('Yangi qo‘shilgan kinolar', 'Новые фильмы')}</small></span>${fresh ? `<em class="h5-notif-n">${fresh} ${L('yangi', 'новых')}</em>` : ''}</div>
      ${list.length ? list.map(m => { const img = m.hposter || (m.poster ? imgSmall(m.poster) : ''), d = ago(m.addedAt), sep = d !== day ? `<div class="h5-notif-day">${day = d}</div>` : '';
          const meta = [typeName(m.type), m.year];
          return `${sep}<a class="h5-notif-it${m.addedAt > seen ? ' is-new' : ''}" href="${movieHref(m)}">${img ? `<img src="${esc(img)}" alt="" loading="lazy" onerror="this.remove()">` : '<span></span>'}
          <span><b>${esc(title(m))}</b><small>${meta.filter(Boolean).map(x => `<i>${esc(x)}</i>`).join('')}</small></span></a>`; }).join('') : `<p>${L('Hozircha yangilik yo‘q', 'Пока ничего нового')}</p>`}
      <a class="h5-notif-all" href="catalog.html?sort=new">${L('Barcha yangi kinolar', 'Все новинки')} ›</a>`;
  };
  const menu = hd.querySelector('#h5Menu'), ava = hd.querySelector('#h5Ava');
  bell.addEventListener('click', e => {
    e.preventDefault(); e.stopPropagation();
    if (box.hidden) { fill(); box.hidden = false; menu.classList.remove('is-open'); } else box.hidden = true;
    bell.querySelector('i').hidden = true;
    try { localStorage.setItem(SEEN, String(newest || Date.now())); } catch (e2) {}
  });
  ava.addEventListener('click', e => { e.stopPropagation(); box.hidden = true; const o = menu.classList.toggle('is-open'); ava.setAttribute('aria-expanded', o); });
  document.addEventListener('click', e => {
    if (!box.hidden && !e.target.closest('.h5-notif')) box.hidden = true;
    if (!e.target.closest('.h5-me')) { menu.classList.remove('is-open'); ava.setAttribute('aria-expanded', 'false'); }
  });
  addEventListener('keydown', e => { if (e.key === 'Escape') { box.hidden = true; menu.classList.remove('is-open'); } });
  hd.querySelectorAll('[data-setlang]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    if (a.dataset.setlang === LANG) return;
    setLang(a.dataset.setlang);
    if (location.hostname !== 'dezomax.uz') location.reload();
  }));
}

/* ---------- Header / layout ---------- */

function initLayout() {
  document.documentElement.lang = LANG;
  mountNav5();   // DezoMax 5.0: barcha sahifalarda bosh sahifadagi menyu

  // Ikonkalarni joylash
  const logoMark = document.querySelector('.logo-mark');
  if (logoMark) logoMark.innerHTML = ICONS.film;

  document.querySelectorAll('.search').forEach(box => {
    if (!box.querySelector('svg')) box.insertAdjacentHTML('beforeend', ICONS.search);
  });

  // Scroll holati
  const header = document.querySelector('.header');
  const toTop = document.querySelector('.to-top');
  if (toTop) {
    toTop.innerHTML = ICONS.up;
    toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }
  const onScroll = () => {
    const y = window.scrollY;
    if (header) header.classList.toggle('scrolled', y > 24);
    if (toTop) toTop.classList.toggle('is-in', y > 600);
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Til almashtirish
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.addEventListener('click', () => setLang(btn.dataset.lang));
  });

  // Header qidiruvi
  const input = document.querySelector('.search input');
  if (input && !input.dataset.local) {
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter' && input.value.trim()) {
        location.href = 'search.html?q=' + encodeURIComponent(input.value.trim());
      }
    });
  }

  // Joriy sahifani navigatsiyada belgilash
  const page = /\/kino\//.test(location.pathname) ? 'kino' : location.pathname.split('/').pop() || 'index.html';   // kino/*.html — tools/gen-pages.js
  const params = new URLSearchParams(location.search);
  document.querySelectorAll('.nav a').forEach(a => {
    const href = a.getAttribute('href');
    if (href === page || (page === 'catalog.html' && href === 'catalog.html?type=' + params.get('type'))) {
      a.classList.add('is-active');
    }
  });

  // Ortga tugmasi — bosh sahifadan boshqa barcha sahifalarda, logotip oldida
  const headWrap = header && (header.querySelector('.wrap') || header);
  // admin sahifada yo'q — bosilsa saytga chiqib ketib, admin «yopilib qolardi» (admin ilovasida qaytish yo'li yo'q)
  if (headWrap && page !== 'index.html' && page !== 'admin.html' && !headWrap.querySelector('.back-btn')) {
    headWrap.insertAdjacentHTML('afterbegin',
      `<button class="back-btn" type="button" aria-label="${LANG === 'ru' ? 'Назад' : 'Orqaga'}">${ICONS.back}</button>`);
    headWrap.querySelector('.back-btn').addEventListener('click', () => {
      let same = false;
      try { same = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (e) {}
      if (same && history.length > 1) history.back();
      else location.href = 'index.html';
    });
  }

  enhanceHeader(header, page);
  renderMiniNav(header, page);
  renderTabbar();
  renderFooterGenres();
  applyI18n();
  updateFavCount();
  observeReveals();
}

/* ---------- Kompyuter navbari (Kinopoisk uslubida) ----------
   ☰ menyu (barcha bo'limlar), o'rtada katta bo'limlar (faol — ostida chiziq), qidiruv belgisi (bosilsa qidiruv maydoni
   ochiladi), «Ilova» va «Bolalar», avatar atrofida rangli halqa. Telefonda — o'zgarmaydi (pastki panel ishlaydi).
   Markup shu yerda qo'shiladi — har bir HTML faylga nusxalash shart emas. */
function enhanceHeader(header, page) {
  const wrap = header && header.querySelector('.wrap');
  if (!wrap || page === 'admin.html' || wrap.querySelector('.nav-burger')) return;
  const ru = LANG === 'ru';
  const I = {
    burger: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    app: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/></svg>',
    kids: '<svg viewBox="0 0 24 24"><circle cx="12" cy="13" r="8" fill="#a78bfa"/><circle cx="7" cy="6" r="3" fill="#a78bfa"/><circle cx="17" cy="6" r="3" fill="#a78bfa"/><circle cx="9.3" cy="12" r="1.3" fill="#1e1b4b"/><circle cx="14.7" cy="12" r="1.3" fill="#1e1b4b"/><path d="M9.5 16c1.4 1.2 3.6 1.2 5 0" stroke="#1e1b4b" stroke-width="1.5" fill="none" stroke-linecap="round"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };
  const logo = wrap.querySelector('.logo');
  logo && logo.insertAdjacentHTML('beforebegin', `<button class="nav-burger" type="button" aria-label="${ru ? 'Меню' : 'Menyu'}">${I.burger}</button>`);
  const nav = wrap.querySelector('.nav');
  // DezoMax 4.0: yuqori menyu ham pastki panel bilan bir xil — Bosh sahifa, TV, Qidiruv, Kutubxona, Shorts (qolganlari ☰ da)
  if (nav) {
    const act = activeTab();
    nav.innerHTML = TABS.map(tb => `<a href="${tb.href}"${tb.key === act ? ' class="is-active"' : ''}>${esc(tb.key === 'home' ? t('nav.home') : t(tb.label))}</a>`).join('');
  }
  nav && nav.insertAdjacentHTML('beforeend', `<button class="nav-search-btn" type="button" aria-label="${ru ? 'Поиск' : 'Qidiruv'}">${I.search}</button>`);
  const acc = wrap.querySelector('.account-btn');
  const native = !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
  acc && acc.insertAdjacentHTML('beforebegin', `
    ${native ? '' : `<a class="nav-extra" href="https://play.google.com/store/apps/details?id=uz.dezomax.app" target="_blank" rel="noopener">${I.app}<span>${ru ? 'Приложение' : 'Ilova'}</span></a>`}
    <a class="nav-extra nav-kids" href="catalog.html?type=multfilm"><img class="nav-kids-av" src="images/role/child.webp" alt="" width="30" height="30"><span>${ru ? 'Дети' : 'Bolalar'}</span></a>`);

  // DezoMax 4.0: o'ng tomonda — qidiruv belgisi, soat, akkaunt (bosh sahifa navbari bilan bir xil)
  if (acc && !wrap.querySelector('.hd-right')) {
    acc.insertAdjacentHTML('beforebegin', `<div class="hd-right"><a class="hd-ic" href="search.html" aria-label="${ru ? 'Поиск' : 'Qidiruv'}">${I.search}</a><span class="hd-clock"></span></div>`);
    const right = wrap.querySelector('.hd-right');
    right.appendChild(acc);
    const clk = right.querySelector('.hd-clock');
    const tick = () => { const d = new Date(); clk.textContent = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };
    tick(); setInterval(tick, 20000);
  }

  // qidiruv belgisi — header'dagi qidiruv maydonini ochadi
  const search = wrap.querySelector('.search');
  wrap.querySelector('.nav-search-btn')?.addEventListener('click', () => {
    if (!search) { location.href = 'search.html'; return; }
    header.classList.toggle('is-searching');
    if (header.classList.contains('is-searching')) search.querySelector('input')?.focus();
  });
  search?.querySelector('input')?.addEventListener('blur', () => setTimeout(() => header.classList.remove('is-searching'), 150));

  // ☰ — barcha bo'limlar (chapdan chiqadigan panel)
  const L = [
    ['index.html', 'nav.home'], ['catalog.html', ru ? 'Каталог' : 'Katalog'], ['catalog.html?type=film', ru ? 'Фильмы' : 'Filmlar'],
    ['catalog.html?type=serial', 'nav.series'], ['catalog.html?type=multfilm', ru ? 'Мультфильмы' : 'Multfilmlar'], ['marvel.html', 'nav.marvel'],
    ['shorts.html', 'Shorts'], ['sport.html', 'nav.sport'], ['live.html', ru ? 'Прямой эфир' : 'Jonli efir'], ['qiziqarli.html', ru ? 'Интересное' : 'Siz uchun Qiziqarli'], ['tv.html', 'nav.tv'], ['favorites.html', 'nav.favorites'],
    ['downloads.html', 'nav.downloads'], ['plans.html', ru ? 'Тарифы' : 'Tariflar'], ['account.html', 'nav.account']
  ].filter(([h]) => (h !== 'plans.html' || SUBS_LINKS()) && !(SHORTS_OFF && h === 'shorts.html'));
  const lbl = k => (k.startsWith('nav.') && typeof t === 'function' ? t(k) : k);
  const drawer = document.createElement('div');
  drawer.className = 'nav-drawer';
  drawer.hidden = true;
  drawer.innerHTML = `<div class="nav-drawer-bg" data-close></div>
    <aside class="nav-drawer-box">
      <button class="nav-drawer-x" type="button" data-close aria-label="×">${I.close}</button>
      ${L.map(([h, k]) => `<a href="${h}"${h === page ? ' class="is-active"' : ''}>${esc(lbl(k))}</a>`).join('')}
    </aside>`;
  document.body.appendChild(drawer);
  const open = on => { drawer.hidden = !on; document.documentElement.classList.toggle('nav-drawer-open', on); };
  wrap.querySelector('.nav-burger')?.addEventListener('click', () => open(true));
  drawer.addEventListener('click', e => { if (e.target.closest('[data-close]')) open(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !drawer.hidden) open(false); });
}

/* ---------- Telefon uchun pastki navbar ----------
   To'rtta asosiy bo'lim. Multfilmlar katalog filtri orqali ochiladi.
   Markup shu yerda yasaladi — har bir HTML faylga nusxalash shart emas. */

// qidiruv — yuqori paneldagi belgi
const TABS = [
  // Telefon paneli: faqat belgilar — Bosh sahifa, Filmlar, TV, Jonli efir. Shorts bosh sahifadagi qatorga ko'chdi (2026-12-11)
  { key: 'home',   href: 'index.html',             icon: 'tbHome',   label: 'nav.home' },
  { key: 'films',  href: 'catalog.html?type=film', icon: 'tbFilm',   label: 'nav.films' },
  { key: 'tvset',  href: 'tv.html',                icon: 'tbTv',     label: 'nav.tv' },
  { key: 'live',   href: 'live.html',              icon: 'tbLive',   label: 'nav.live' },
  { key: 'search', href: 'search.html',            icon: 'search',   label: 'nav.search' }   // o'ng chetda (2026-12-11)
  // Kutubxona, profil — yuqoridagi avatar menyusida
];

/* Telefonda, faqat bosh sahifada — logo ostidagi mini navbar: oddiy yozuvlar, bitta qora fon (kompyuterda yashirin) */
/* Obuna/tariflar havolalari — o'chiq (2026-12-04); qayta yoqish: firebase-config.js'ga `const SUBSCRIPTIONS_ON = true;` */
const SUBS_LINKS = () => typeof SUBSCRIPTIONS_ON !== 'undefined' && !!SUBSCRIPTIONS_ON;
const MINI_NAV = [
  { href: 'sport.html',     icon: 'ball',     uz: 'Sport',             ru: 'Спорт' },
  { href: 'tv.html',        icon: 'tv',       uz: 'Kanallar',          ru: 'Каналы' },
  { href: 'plans.html',     icon: 'crown',    uz: 'Obuna',             ru: 'Подписка' },
  { href: 'downloads.html', icon: 'download', uz: 'Yuklab olinganlar', ru: 'Загрузки' }
].filter(l => l.href !== 'plans.html' || SUBS_LINKS());

function renderMiniNav(header, page) {
  if (!header || page !== 'index.html' || header.querySelector('.mini-nav')) return;   // faqat bosh sahifada
  header.insertAdjacentHTML('beforeend', `
    <nav class="mini-nav" aria-label="${LANG === 'ru' ? 'Разделы' : 'Bo‘limlar'}">
      ${MINI_NAV.map(l => `<a class="mini-nav-item${l.href === page ? ' is-active' : ''}" href="${l.href}">${l[LANG] || l.uz}</a>`).join('')}
    </nav>`);
  document.documentElement.classList.add('has-mini-nav');
}

/* "Yana" menyusidagi bo'limlar */
const MORE_LINKS = [
  { href: 'account.html',   icon: 'user',     label: 'nav.account' },
  { href: 'favorites.html', icon: 'heart',    label: 'nav.favorites', badge: 'fav' },
  { href: 'downloads.html', icon: 'download', label: 'nav.downloads', badge: 'dl' },
  ...(SUBS_LINKS() ? [{ href: 'plans.html', icon: 'crown', label: 'nav.plans' }] : []),
  { sep: true },
  { href: 'catalog.html?type=serial',   icon: 'tv',   label: 'nav.series' },
  { href: 'catalog.html?type=multfilm', icon: 'grid', label: 'nav.cartoons' }
];

/* ---------- Kinostudiyalar ----------
   Har bir studiya — o'zining RASMIY YouTube kanali (admin → «Kanallar» → «Studiyalar»da bir bosishda qo'shiladi,
   «Yangilash» rasmiy treylerlarni olib keladi; franchise = key). Bosh sahifadagi «Kinostudiyalar» qatorida
   faqat treylerlari bor studiyalar ko'rinadi. Logotiplar — oddiy matnli belgilar (studiya nomini ko'rsatish uchun). */
const STUDIOS = [
  { key: 'marvel', name: 'Marvel Studios', href: 'marvel.html', channel: 'https://www.youtube.com/@marvel', bg: '#5c0a10',
    logo: '<svg viewBox="0 0 120 44"><rect width="120" height="44" rx="3" fill="#ec1d24"/><text x="60" y="34" text-anchor="middle" font-family="Oswald,Impact,Arial Narrow,sans-serif" font-weight="700" font-size="34" fill="#fff" letter-spacing="-1">MARVEL</text></svg>' },
  { key: 'dc', name: 'DC Studios', channel: 'https://www.youtube.com/@dcofficial', bg: '#0b2a6b',
    logo: '<svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="28" fill="#0476f2"/><circle cx="30" cy="30" r="23" fill="none" stroke="#fff" stroke-width="2.5"/><text x="30" y="39" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="24" fill="#fff" letter-spacing="-1">DC</text></svg>' },
  { key: 'pixar', name: 'Pixar', channel: 'https://www.youtube.com/@Pixar', bg: '#1d2a3a',
    logo: '<svg viewBox="0 0 150 44"><text x="75" y="35" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="38" fill="#fff" letter-spacing="3">PIXAR</text></svg>' },
  { key: 'disney', name: 'Walt Disney Studios', channel: 'https://www.youtube.com/@disney', bg: '#0a1f4d',
    logo: '<svg viewBox="0 0 150 50"><path d="M12 40 Q75 -6 138 34" fill="none" stroke="#9fd2ff" stroke-width="2.5" stroke-linecap="round"/><text x="75" y="42" text-anchor="middle" font-family="Brush Script MT,Segoe Script,cursive" font-size="34" fill="#fff">Disney</text></svg>' },
  { key: 'warner', name: 'Warner Bros. Pictures', channel: 'https://www.youtube.com/@WarnerBros', bg: '#0c2a52',
    logo: '<svg viewBox="0 0 60 66"><path d="M6 6 Q30 0 54 6 L50 46 Q30 64 30 64 Q30 64 10 46 Z" fill="#1c64c8" stroke="#c9a54a" stroke-width="3"/><text x="30" y="40" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="24" fill="#f3d27a">WB</text></svg>' },
  { key: 'universal', name: 'Universal Pictures', channel: 'https://www.youtube.com/@UniversalPictures', bg: '#081a33',
    logo: '<svg viewBox="0 0 160 60"><circle cx="80" cy="30" r="26" fill="#123e7a"/><path d="M58 22 Q80 14 102 22 M56 32 Q80 24 104 32 M60 41 Q80 35 100 41" stroke="#4aa3ff" stroke-width="1.6" fill="none"/><text x="80" y="36" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700" font-size="17" fill="#fff" letter-spacing="2">UNIVERSAL</text></svg>' },
  { key: 'sony', name: 'Sony Pictures', channel: 'https://www.youtube.com/@SonyPictures', bg: '#1a1a1a',
    logo: '<svg viewBox="0 0 160 50"><text x="80" y="30" text-anchor="middle" font-family="Times New Roman,serif" font-weight="700" font-size="30" fill="#fff" letter-spacing="4">SONY</text><text x="80" y="46" text-anchor="middle" font-family="Arial,sans-serif" font-size="11" fill="#bbb" letter-spacing="5">PICTURES</text></svg>' },
  { key: 'lucasfilm', name: 'Lucasfilm · Star Wars', channel: 'https://www.youtube.com/@starwars', bg: '#000000',
    logo: '<svg viewBox="0 0 160 60"><text x="80" y="28" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="24" fill="none" stroke="#ffe81f" stroke-width="1.6" letter-spacing="2">STAR</text><text x="80" y="54" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="24" fill="none" stroke="#ffe81f" stroke-width="1.6" letter-spacing="2">WARS</text></svg>' },
  { key: 'dreamworks', name: 'DreamWorks Animation', channel: 'https://www.youtube.com/@UniversalPictures', via: 'universal', bg: '#0c2c5c',
    logo: '<svg viewBox="0 0 170 50"><path d="M20 38 a10 10 0 0 1 10 -16" fill="none" stroke="#ffd36b" stroke-width="2"/><text x="95" y="33" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="28" fill="#fff">DreamWorks</text></svg>' },
  { key: 'paramount', name: 'Paramount Pictures', channel: 'https://www.youtube.com/@ParamountPictures', bg: '#0a2a6b',
    logo: '<svg viewBox="0 0 160 60"><path d="M30 46 L62 12 L80 30 L98 12 L130 46 Z" fill="#2a6fdb"/><text x="80" y="57" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-weight="700" font-size="17" fill="#fff">Paramount</text></svg>' }
];
// Haqiqiy logolar (2026-11-20, foydalanuvchi so'rovi): Wikimedia Commons'dagi rasmiy logolar (Public domain — oddiy matnli belgilar),
// images/studios/<key>.webp (500 px). Qora logolar qoramtir fonda CSS bilan oq qilinadi (.st-logo.is-mono). Yuqoridagi SVG — zaxira (admin).
const STUDIO_MONO = ['disney', 'dreamworks', 'lucasfilm', 'pixar', 'sony', 'universal'];
STUDIOS.forEach(s => {
  s.logoSvg = s.logo;
  s.logo = `<img class="st-logo is-${s.key}${STUDIO_MONO.includes(s.key) ? ' is-mono' : ''}" src="images/studios/${s.key}.webp" alt="${s.name}" loading="lazy" decoding="async">`;
});
const studioOf = key => STUDIOS.find(s => s.key === key) || null;
const studioHref = s => s.href || 'catalog.html?studio=' + s.key;

/* Qaysi bo'lim ochiq turganini aniqlaymiz */
function activeTab() {
  const page = /\/kino\//.test(location.pathname) ? 'kino' : location.pathname.split('/').pop() || 'index.html';   // kino/*.html — tools/gen-pages.js
  if (page === 'sport.html') return 'sport';
  if (page === 'catalog.html' && new URLSearchParams(location.search).get('type') === 'film') return 'films';
  if (page === 'catalog.html' && new URLSearchParams(location.search).get('type') === 'film') return 'films';
  if (page === 'tv.html') return 'tvset';
  if (page === 'live.html') return 'live';
  if (page === 'search.html') return 'search';
  if (page === 'shorts.html') return 'shorts';
  if (page === 'favorites.html' || page === 'downloads.html') return 'library';
  if (page === 'index.html' || page === '') return 'home';
  return null;                       // movie.html — hech biri faol emas
}

function renderTabbar() {
  let bar = document.querySelector('.tabbar');
  if (!bar) {
    bar = document.createElement('nav');
    bar.className = 'tabbar';
    bar.setAttribute('aria-label', 'Asosiy menyu');
    document.body.appendChild(bar);
  }

  const active = activeTab();
  // Profil tabida — kirgan bo'lsa avatar (rasm yoki harf), aks holda odamcha ikonkasi
  const user = typeof Auth !== 'undefined' ? Auth.user() : null;
  bar.innerHTML = TABS.map(tb => {
    const cls = `tabbar-item${tb.key === active ? ' is-active' : ''}`;
    const icon = tb.key === 'account' && user && typeof avatarHTML === 'function'
      ? avatarHTML(user, 'avatar tabbar-avatar')
      : ICONS[tb.icon];
    const inner = `
      <span class="tabbar-icon">
        ${icon}
        ${tb.key === 'account' ? '<b class="tabbar-badge" data-more-badge hidden></b>' : ''}
      </span>
      <span class="tabbar-label">${t(tb.label)}</span>`;
    return `<a class="${cls}" href="${tb.href}" aria-label="${esc(t(tb.label))}">${inner}</a>`;
  }).join('');
  // Oddiy panel (2026-11-26): shisha effekti, suriladigan kapsula va bosilganda 170 ms kutish olib tashlandi — havola darhol ochiladi
  // Keyingi sahifa panelni boshidanoq chizsin (js/logo.js) — ochilganda yo'qolib-chiqmasin
  try { sessionStorage.setItem('dzx_tabbar', bar.innerHTML); } catch (e) {}

  updateFavCount();
  speculateNav();
}
/* Pastki panel va yuqori menyu sahifalari oldindan tayyorlanadi (Speculation Rules, 2026-11-23):
   HTML'i darhol olib qo'yiladi, bosila boshlaganda (barmoq tekkanda) sahifa orqada to'liq ochiladi — bosilganda bir zumda chiqadi.
   Qo'llamaydigan brauzer/WebView e'tiborsiz qoldiradi. Trafik tejash rejimida yoki sekin internetda o'chiq.
   Reklama yuklovchilari (HTML'dagi dzAds / shorts go) oldindan ochilgan sahifada foydalanuvchi ko'rmaguncha ishga tushmaydi. */
function speculateNav() {
  if (document.getElementById('dzSpec')) return;
  if (!(HTMLScriptElement.supports && HTMLScriptElement.supports('speculationrules'))) return;
  const c = navigator.connection;
  if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return;
  const s = document.createElement('script');
  s.type = 'speculationrules'; s.id = 'dzSpec';
  // 2026-11-25: telefon/ilovada (html.dzx-lite) sahifalar orqada OLDINDAN OCHILMAYDI («moderate» telefonda ekrandagi havolalarni
  // o'zi ochib qo'yadi — panel doim ekranda, katalog 7 MB → telefon qotardi). Faqat HTML oldindan olinadi, to'liq ochish — barmoq tekkanda.
  const lite = document.documentElement.classList.contains('dzx-lite');
  s.textContent = JSON.stringify({
    prefetch: [{ where: { selector_matches: 'nav.tabbar a' }, eagerness: 'eager' }],
    prerender: [{ where: { selector_matches: lite ? 'nav.tabbar a' : 'nav.tabbar a, .h5-links a' }, eagerness: lite ? 'conservative' : 'moderate' }]
  });
  document.head.appendChild(s);
}

/* ---------- "Yana" pastki menyusi ---------- */

function escCloseSheet(e) { if (e.key === 'Escape') closeMoreSheet(); }

function closeMoreSheet() {
  const wrap = document.querySelector('.sheet-wrap');
  if (!wrap) return;
  document.removeEventListener('keydown', escCloseSheet);
  document.body.classList.remove('no-scroll');
  wrap.classList.remove('is-open');
  if (wrap.classList.contains('mt-wrap')) {      // sahifa ichidagi o'yin ko'rinishi: ro'yxatga qaytamiz
    wrap.remove();
    document.body.classList.remove('mt-open');
    window.scrollTo(0, window.__mtY || 0);
    return;
  }
  setTimeout(() => wrap.remove(), 250);
}

function renderFooterGenres() {
  const box = document.querySelector('.footer-genres');
  if (!box) return;
  box.innerHTML = GENRES.slice(0, 10)
    .map(g => `<a class="chip" href="catalog.html?genre=${g.id}">${esc(g[LANG] || g.uz)}</a>`)
    .join('');
}

/* Til o'zgarganda sahifani qayta chizish — har bir sahifa o'zi ulanadi */
document.addEventListener('langchange', () => {
  renderTabbar();
  renderFooterGenres();
  updateFavCount();
});

/* ---------- Internetsiz ishlash (sw.js) ----------
   Ochilgan sahifalar, kod va posterlar telefonda saqlanadi — internet yo'qolsa ham sayt/ilova ochiladi.
   Internet yo'q paytda tepada ogohlantirish va «Yuklab olinganlar»ga havola chiqadi. */
const IS_APP = /DezoMaxApp/.test(navigator.userAgent) || !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());

/* Ilovadan chiqilganda (Home tugmasi, boshqa ilova, ekran o'chdi) yoki brauzer varag'i yashirilganda —
   barcha video va ovoz to'xtaydi. Android WebView fonda ham kinoning ovozini o'ynatib turardi (2026-10-07).
   Televizorga uzatish (DezoCast) telefon videosini o'zi to'xtatadi — unga ta'sir qilmaydi. */
function dzxPauseAll() {
  document.querySelectorAll('video, audio').forEach(m => { try { if (!m.paused) m.pause(); } catch {} });
  document.querySelectorAll('iframe').forEach(f => {
    if (/youtube(-nocookie)?\.com\/embed/.test(f.src || '')) {
      try { f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), '*'); } catch {}
    }
  });
}
window.dzxPauseAll = dzxPauseAll;
document.addEventListener('visibilitychange', () => { if (document.hidden) dzxPauseAll(); });
window.addEventListener('pagehide', dzxPauseAll);

/* Televizor rejimi (pult bilan boshqarish — js/tvmode.js): Smart TV brauzeri / Tizen ilovasi o'zi aniqlanadi;
   ?tv=1 — majburan yoqish (kompyuterda sinash uchun), ?tv=0 — o'chirish. Tanlov shu qurilmada eslab qolinadi. */
const IS_TV = (() => {
  try {
    const q = new URLSearchParams(location.search).get('tv');
    if (q === '1' || q === '0') localStorage.setItem('dzx_tv', q);
    const saved = localStorage.getItem('dzx_tv');
    if (saved) return saved === '1';
  } catch (e) {}
  return /Tizen|SMART-TV|SmartTV|Web0S|webOS|NetCast|HbbTV|BRAVIA|VIDAA|AFTB|AFTS|AFTT|DezoMaxTV/i.test(navigator.userAgent);
})();
// Televizorda bosh sahifa o'rniga alohida TV sahifasi (tvhome.html). Bolalar rejimida oddiy sahifa qoladi (filtr o'sha yerda).
if (IS_TV) try {
  const base = (document.querySelector('script[src*="js/common.js"]')?.getAttribute('src') || '').split('js/common.js')[0];
  if (new URL(base || './', location.href).pathname === location.pathname.replace(/index\.html$/, '') && !kidsMode()) location.replace(base + 'tvhome.html');
} catch (e) {}
if (IS_TV) {
  document.documentElement.classList.add('tv-mode');
  const s = document.createElement('script');
  s.src = 'js/tvmode.js?v=' + ((document.querySelector('script[src*="js/common.js"]')?.src.match(/v=(\d+)/) || [])[1] || '1');
  document.head.appendChild(s);
}
(function () {
  try {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
      addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(() => {});
        // asosiy sahifalar va shu sahifaning kod fayllari darhol saqlansin (internetsiz ochilishi uchun)
        // sahifalar har 6 soatda bir marta yangilanib saqlanadi (yangi versiya chiqsa ham internetsiz to'g'ri ochilsin)
        // sayt yangi versiyasi chiqqanda (?v= o'zgarsa) — darhol, aks holda internetsiz eski kod ochilardi
        const ver = (document.querySelector('script[src*="js/common.js"]')?.src.match(/v=(\d+)/) || [])[1] || '';
        let last = 0, lastVer = ''; try { last = +localStorage.getItem('dzx_precache_at') || 0; lastVer = localStorage.getItem('dzx_precache_ver') || ''; } catch {}
        if (navigator.onLine && (Date.now() - last > 6 * 3600e3 || (ver && ver !== lastVer))) navigator.serviceWorker.ready.then(reg => {
          try { localStorage.setItem('dzx_precache_at', String(Date.now())); localStorage.setItem('dzx_precache_ver', ver); } catch {}
          const assets = [...document.querySelectorAll('script[src], link[rel="stylesheet"][href]')]
            .map(el => el.src || el.href).filter(u => u && u.startsWith(location.origin));
          reg.active?.postMessage({
            type: 'precache',
            pages: ['index.html', 'catalog.html', 'movie.html', 'search.html', 'downloads.html', 'favorites.html', 'tv.html', 'live.html', 'qiziqarli.html', 'sport.html', 'account.html', 'marvel.html', 'plans.html'],
            assets
          });
        }).catch(() => {});
      });
    }
  } catch (e) {}

  const bar = async () => {
    let el = document.getElementById('offlineBar');
    let offline = !navigator.onLine;
    // ba'zi telefon brauzerlari (4G/Wi-Fi almashganda, VPN bilan) internet bo'lsa ham «yo'q» deydi — haqiqiy so'rov bilan tekshiramiz
    // (data/ — sw.js ushlamaydi, to'g'ridan-to'g'ri tarmoqqa boradi)
    if (offline) {
      try { await fetch(`data/widget.json?ping=${Date.now()}`, { method: 'HEAD', cache: 'no-store' }); offline = false; window.dzxNetOk = true; } catch { window.dzxNetOk = false; }
      el = document.getElementById('offlineBar');
    }
    if (!offline) { el?.remove(); document.documentElement.classList.remove('is-offline'); return; }
    document.documentElement.classList.add('is-offline');
    // ilova internetsiz ochildi — bosh sahifa o'rniga to'g'ri «Yuklab olinganlar» (bir ochilishda bir marta: keyin bosh sahifaga qaytsa bo'ladi)
    if (IS_APP && window.top === window && performance.now() < 15000 && /(^\/|\/index\.html)$/.test(location.pathname)) {
      try {
        if (!sessionStorage.getItem('dzx_offdl')) { sessionStorage.setItem('dzx_offdl', '1'); location.replace('downloads.html'); return; }
      } catch (e) {}
    }
    if (el) return;
    el = document.createElement('div');
    el.id = 'offlineBar';
    el.className = 'offline-bar';
    el.innerHTML = LANG === 'ru'
      ? `Нет интернета — открыта сохранённая версия.${IS_APP ? ' <a href="downloads.html">Скачанные фильмы →</a>' : ''}`
      : `Internet yo‘q — saqlangan nusxa ochildi.${IS_APP ? ' <a href="downloads.html">Yuklab olinganlar →</a>' : ''}`;
    document.body.appendChild(el);
  };
  addEventListener('online', bar);
  addEventListener('offline', bar);

  // sahifadagi posterlar va slayder rasmlari — internetsiz ham ko'rinsin (sw.js saqlaydi)
  addEventListener('load', () => setTimeout(() => {
    if (!navigator.onLine || !navigator.serviceWorker?.controller) return;
    const urls = new Set();
    document.querySelectorAll('img[src]').forEach(i => { if (/^https?:/.test(i.currentSrc || i.src)) urls.add(i.currentSrc || i.src); });
    document.querySelectorAll('.hero-bg, [style*="background-image"]').forEach(el => {
      const m = /url\(["']?([^"')]+)["']?\)/.exec(el.style.backgroundImage || getComputedStyle(el).backgroundImage || '');
      if (m && /^https?:/.test(m[1])) urls.add(m[1]);
    });
    navigator.serviceWorker.controller.postMessage({ type: 'images', images: [...urls].slice(0, 80) });
  }, 4000));

  // ilovada — js/offline-pack.js (to'liq «Internetsiz rejim»: sahifalar, kod, posterlar, sport rasmlari)
  if (IS_APP && window.top === window) {
    const loadPack = () => {
      const s = document.createElement('script');
      s.src = 'js/offline-pack.js?v=' + ((document.querySelector('script[src*="js/common.js"]')?.src.match(/v=(\d+)/) || [])[1] || '1');
      document.body.appendChild(s);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', loadPack); else loadPack();
  }

  // «Internetsiz rejim»: sahifa yashirin ochilgan (sport) — undagi barcha rasmlar manzilini ilovaga qaytaramiz
  if (/[?&]dzxpack=1/.test(location.search) && window.parent !== window) addEventListener('load', () => setTimeout(() => {
    const urls = new Set();
    document.querySelectorAll('img').forEach(i => { for (const u of [i.currentSrc || i.src, i.dataset && i.dataset.src]) if (u && /^https?:/.test(u)) urls.add(u); });
    document.querySelectorAll('[style*="background-image"]').forEach(el => {
      const m = /url\(["']?([^"')]+)["']?\)/.exec(el.style.backgroundImage || '');
      if (m) urls.add(new URL(m[1], document.baseURI).href);
    });
    window.parent.postMessage({ type: 'dzxpack-images', urls: [...urls] }, location.origin);
  }, 12000));

  // 2026-11-23: butun katalog posterlarini (600 ta, 15–40 MB) kuniga bir marta fonda yuklash saytda O'CHIRILDI — sahifa hajmini
  // kamaytirish (foydalanuvchi bilan kelishilgan). Ilovada «Internetsiz rejim» (js/offline-pack.js) o'zi yuklaydi.

  /* Internet yo'q paytda kinoga kirmoqchi bo'lsa — «Internetni yoqing» oynasi.
     Telefonga yuklab olingan kino bo'lsa — «Yuklab olinganlar»ga (u yerda internetsiz o'ynaydi). */
  document.addEventListener('click', e => {
    if (navigator.onLine || window.dzxNetOk) return;      // dzxNetOk — tekshiruvda tarmoq ishladi (yuqorida)
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    const href = a.getAttribute('href') || '';
    const id = movieIdOfHref(href);
    if (id === null) return;
    e.preventDefault();
    e.stopPropagation();
    let saved = [];
    try { saved = JSON.parse(localStorage.getItem('dezomax_offline') || '[]'); } catch {}
    if (id && saved.some(x => x && x.id === id && x.state === 'done')) { location.href = 'downloads.html'; return; }
    // kino sahifasi internetsiz ham ochiladi (saqlangan movie.html: poster, tavsif; pleyer o'rnida «Internetni yoqing»)
    if (id) { location.href = new URL('movie.html?id=' + id, document.baseURI).href; return; }
    showOfflineNotice();
  }, true);

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bar); else bar();
})();

/* Havola kino sahifasigami: movie.html?id=…, kino/<sahifa>.html, marvel/<sahifa>.html → kino id (noma'lum — 0); boshqa havola — null */
function movieIdOfHref(href) {
  const q = /(?:^|\/)movie\.html\?(?:[^#]*&)?id=(\d+)/.exec(href);
  if (q) return Number(q[1]);
  const k = /(?:^|\/)kino\/([\w-]+)\.html/.exec(href);
  if (k && k[1] !== 'index') {
    const map = typeof SEO_PAGES !== 'undefined' ? SEO_PAGES : {};
    const hit = Object.keys(map).find(i => map[i] === k[1]);
    return hit ? Number(hit) : 0;
  }
  if (/(?:^|\/)marvel\/[\w-]+\.html/.test(href)) return 0;
  return null;
}

function offlineNoticeHTML() {
  const ru = LANG === 'ru';
  return `
    <div class="offline-note">
      <span class="offline-note-ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 8.8a15.5 15.5 0 0 1 5-3.2M10.5 4.6A15.6 15.6 0 0 1 22 8.8M5.3 12.3a10.4 10.4 0 0 1 4.2-2.6M14.7 9.9a10.4 10.4 0 0 1 4 2.4M8.6 15.7a5.5 5.5 0 0 1 6.8 0"/><circle cx="12" cy="19.2" r="1" fill="currentColor"/><path d="M3 3l18 18" stroke="#f87171"/></svg></span>
      <b>${ru ? 'Нет интернета' : 'Internet yo‘q'}</b>
      <p>${ru ? 'Чтобы смотреть фильм, включите интернет (Wi-Fi или мобильные данные).' : 'Kinoni ko‘rish uchun internetni yoqing (Wi-Fi yoki mobil internet).'}</p>
      <div class="offline-note-actions">
        ${IS_APP ? `<a class="btn btn-ghost" href="downloads.html">${ru ? 'Скачанные фильмы' : 'Yuklab olinganlar'}</a>` : ''}
        <button class="btn btn-primary" type="button" data-offline-close>${ru ? 'Понятно' : 'Tushunarli'}</button>
      </div>
    </div>`;
}

function showOfflineNotice() {
  document.querySelector('.offline-modal')?.remove();
  const el = document.createElement('div');
  el.className = 'offline-modal';
  el.innerHTML = `<div class="offline-modal-back" data-offline-close></div>${offlineNoticeHTML()}`;
  document.body.appendChild(el);
  el.querySelectorAll('[data-offline-close]').forEach(b => b.addEventListener('click', () => el.remove()));
  addEventListener('online', () => el.remove(), { once: true });
}

/* Ko'rinish va shrift (2026-11-23): Tungi / Yorug' mavzu, shrift S/M/L/XL — qurilmada saqlanadi (localStorage), hamma sahifada js/logo.js qo'llaydi.
   Menyu «Ko'rinish va shrift» va Sozlamalar (account.js) shu oynani ochadi. */
function dzxLookDialog() {
  const ru = typeof LANG !== 'undefined' && LANG === 'ru', L = (u, r) => ru ? r : u;
  const D = document.documentElement;
  const get = (k, d) => { try { return localStorage.getItem(k) || d; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  document.querySelector('.dzx-keys')?.remove();
  const d = document.createElement('div');
  d.className = 'dzx-keys dzx-look';
  const seg = (name, opts, cur) => `<div class="dzx-seg" data-k="${name}">${opts.map(([v, l, st]) => `<button type="button" data-v="${v}" class="${v === cur ? 'is-on' : ''}"${st ? ` style="${st}"` : ''}>${l}</button>`).join('')}</div>`;
  d.innerHTML = `<div class="dzx-keys-box" role="dialog" aria-modal="true"><b>${L('Ko‘rinish va shrift', 'Тема и размер шрифта')}</b>
    <p class="dzx-look-l">${L('Mavzu', 'Тема')}</p>${seg('dzx_theme', [['dark', L('Tungi', 'Тёмная')], ['light', L('Yorug‘', 'Светлая')]], get('dzx_theme', 'dark'))}
    <p class="dzx-look-l">${L('Shrift o‘lchami', 'Размер шрифта')}</p>${seg('dzx_font', [['s', 'A', 'font-size:.8rem'], ['m', 'A', 'font-size:1rem'], ['l', 'A', 'font-size:1.2rem'], ['xl', 'A', 'font-size:1.4rem']], get('dzx_font', 'm'))}
    <button type="button" class="dzx-keys-x">${L('Tayyor', 'Готово')}</button></div>`;
  d.addEventListener('click', ev => {
    const b = ev.target.closest('.dzx-seg button');
    if (b) {
      const k = b.parentNode.dataset.k, v = b.dataset.v;
      set(k, v);
      b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('is-on', x === b));
      if (k === 'dzx_theme') v === 'light' ? D.setAttribute('data-theme', 'light') : D.removeAttribute('data-theme');
      else v === 'm' ? D.removeAttribute('data-fs') : D.setAttribute('data-fs', v);
      return;
    }
    if (ev.target === d || ev.target.closest('.dzx-keys-x')) d.remove();
  });
  addEventListener('keydown', function esc(ev) { if (ev.key === 'Escape') { d.remove(); removeEventListener('keydown', esc); } });
  document.body.appendChild(d);
}

/* Interfeys tili (2026-11-23): 34 til, qidiruv bilan. O'zbekcha/Русский — saytning o'zi, qolganlari — Google tarjimasi (js/i18n.js DZX_LANGS) */
function dzxLangDialog() {
  if (typeof DZX_LANGS === 'undefined') return;
  const ru = typeof LANG !== 'undefined' && LANG === 'ru', L = (u, r) => ru ? r : u;
  const cur = dzxGtGet() || LANG;
  document.querySelector('.dzx-keys')?.remove();
  const d = document.createElement('div');
  d.className = 'dzx-keys dzx-langs';
  d.innerHTML = `<div class="dzx-keys-box" role="dialog" aria-modal="true"><b>${L('Interfeys tili', 'Язык интерфейса')}</b>
    <input type="search" class="dzx-lang-q" placeholder="${L('Tilni qidirish', 'Поиск языка')}" aria-label="${L('Tilni qidirish', 'Поиск языка')}">
    <div class="dzx-lang-list">${DZX_LANGS.map(([k, n]) => `<button type="button" data-l="${k}" class="${k === cur ? 'is-on' : ''}" lang="${k}"><span>${n}</span>${k === cur ? '<i aria-hidden="true">✓</i>' : ''}</button>`).join('')}</div>
    <p class="dzx-lang-note">${L('O‘zbek va rus tillaridan boshqa tillarga Google avtomatik tarjima qiladi.', 'Остальные языки переводит Google (автоматически).')}</p>
    <button type="button" class="dzx-keys-x">${L('Yopish', 'Закрыть')}</button></div>`;
  const q = d.querySelector('.dzx-lang-q');
  q.addEventListener('input', () => {
    const s = q.value.trim().toLowerCase();
    d.querySelectorAll('.dzx-lang-list button').forEach(b => { b.hidden = !!s && !(b.textContent.toLowerCase().includes(s) || b.dataset.l.toLowerCase().startsWith(s)); });
  });
  d.addEventListener('click', ev => {
    const b = ev.target.closest('[data-l]');
    if (b) { d.remove(); if (b.dataset.l !== cur) dzxPickLang(b.dataset.l); return; }
    if (ev.target === d || ev.target.closest('.dzx-keys-x')) d.remove();
  });
  addEventListener('keydown', function esc(ev) { if (ev.key === 'Escape') { d.remove(); removeEventListener('keydown', esc); } });
  document.body.appendChild(d);
}

/* Ko'rish voronkasi (2026-12-10): GA4 va Yandex Metrika'ga hodisalar.
   play_click — pleyer ochildi; play_start — video haqiqatan boshlandi; watch_1m/5m/15m/30m/60m/90m — shuncha daqiqa
   ko'rildi (faqat ijro paytida va sahifa ko'rinib turganda sanaladi); video_complete — oxirigacha; player_error — xato.
   Har bosqich bitta video uchun bir marta yuboriladi. Bosqich hodisalari Metrika tashrif vaqtini ham uzaytiradi:
   iframe ichida video ko'rilganda Metrika hech narsa olmagani uchun tashrif ~3 daqiqada «tugardi». */
window.dzTrack = (function () {
  const YM = 113203097, MARKS = [1, 5, 15, 30, 60, 90];
  let cur = null;                  // { key, src, sent:Set, sec, playing, t0 }
  const send = (name, p) => {
    try { if (window.gtag) gtag('event', name, p); } catch (e) {}
    try { if (window.ym) ym(YM, 'reachGoal', name, p); } catch (e) {}
  };
  const once = (name, extra) => {
    if (!cur || cur.sent.has(name)) return;
    cur.sent.add(name);
    send(name, Object.assign({ video_key: cur.key, video_src: cur.src, page: location.pathname }, extra));
  };
  const flush = () => {            // ijro vaqtini yig'ish
    if (cur && cur.playing && cur.t0) { cur.sec += (Date.now() - cur.t0) / 1000; cur.t0 = Date.now(); }
  };
  const check = () => {
    flush();
    if (!cur) return;
    MARKS.forEach(m => { if (cur.sec >= m * 60) once('watch_' + m + 'm'); });
  };
  setInterval(check, 15000);
  document.addEventListener('visibilitychange', () => {
    if (!cur) return;
    if (document.hidden) { flush(); cur.t0 = 0; } else if (cur.playing) cur.t0 = Date.now();
  });
  /* video oxirigacha ko'rilgach Telegram kanalga taklif (2026-12-30) — haftada ko'pi bilan bir marta */
  const tgInvite = () => {
    const KEY = 'dzx_tg_taklif';
    try { if (Date.now() - +(localStorage.getItem(KEY) || 0) < 7 * 864e5) return; localStorage.setItem(KEY, String(Date.now())); } catch (e) { return; }
    const ru = typeof LANG !== 'undefined' && LANG === 'ru';
    const box = document.createElement('div');
    box.style.cssText = 'position:fixed;left:12px;right:12px;top:calc(12px + var(--sab,0px));max-width:420px;margin:0 auto;z-index:2147482000;display:flex;align-items:center;gap:10px;padding:10px 10px 10px 14px;border-radius:16px;background:#1c1f1d;border:1px solid rgba(255,255,255,.12);box-shadow:0 10px 30px rgba(0,0,0,.55);color:#fff;font:600 13.5px/1.3 Manrope,system-ui,sans-serif';
    box.innerHTML = `<svg width="28" height="28" viewBox="0 0 24 24" fill="#2AABEE" aria-hidden="true" style="flex:none"><path d="M21.9 4.3 18.7 19.4c-.2 1.1-.9 1.3-1.8.8l-4.900-3.600-2.400 2.300c-.3.3-.5.5-1 .5l.3-5 9.100-8.200c.4-.4-.1-.5-.6-.2L6.200 13.100 1.400 11.600c-1-.3-1.100-1 .2-1.500l18.900-7.300c.9-.3 1.600.2 1.4 1.500z"/></svg>
      <span style="flex:1;min-width:0">${ru ? 'Новые фильмы — в нашем Telegram' : 'Yangi kinolar Telegram kanalimizda'}</span>
      <a href="https://t.me/dezomaxuz" target="_blank" rel="noopener" style="flex:none;background:#c6ff3d;color:#08110a;font-weight:800;padding:9px 14px;border-radius:99px;text-decoration:none">${ru ? 'Открыть' : 'O‘tish'}</a>
      <button type="button" aria-label="${ru ? 'Закрыть' : 'Yopish'}" style="flex:none;background:none;border:0;color:#aaa;font-size:20px;padding:4px 6px;cursor:pointer">×</button>`;
    box.querySelector('a').addEventListener('click', () => { send('tg_invite_click', {}); box.remove(); });
    box.querySelector('button').addEventListener('click', () => box.remove());
    (document.fullscreenElement || document.body).appendChild(box);
    send('tg_invite_show', {});
    setTimeout(() => box.remove(), 20000);
  };
  return {
    // yangi video ochildi (src: yt | rutube | video)
    open(src, key) {
      check();
      cur = { key: String(key || location.search || location.pathname).slice(0, 100), src, sent: new Set(), sec: 0, playing: false, t0: 0 };
      once('play_click');
    },
    playing(on) {
      if (!cur) return;
      flush();
      cur.playing = !!on;
      cur.t0 = on && !document.hidden ? Date.now() : 0;
      if (on) once('play_start');
    },
    ended() { if (!cur) return; this.playing(false); check(); once('video_complete'); tgInvite(); },
    error(code) { once('player_error', { error_code: String(code || '') }); },
    event: send
  };
})();

/* Yangi yil bezagi (js/newyear.js, css/newyear.css) — faqat 1-dekabr…14-yanvar; boshqa paytda hech narsa yuklanmaydi.
   ?ny=1 — sinov uchun har doim, ?ny=0 — o'chiq. 2026-12-03 */
(function () {
  const d = new Date(), m = d.getMonth(), q = new URLSearchParams(location.search).get('ny');
  if (q === '0' || (!(m === 11 || (m === 0 && d.getDate() <= 14)) && q !== '1')) return;
  if (document.querySelector('script[src*="newyear.js"]')) return;
  const s = document.createElement('script');
  s.src = 'js/newyear.js?v=10';
  s.defer = true;
  document.head.appendChild(s);
})();

/* ---------- Ilova yangilanishi haqida eslatma (2026-12-11) ----------
   Eski Android ilovada bosh sahifa ochilganda pastdan oyna chiqadi (ko'rinishi Google Play yangilanish oynasiga o'xshash).
   Yangi versiya Play Marketda E'LON QILINGANDAN KEYIN build (versionCode) va version'ni yozing. build: 0 — hech kimga chiqmaydi.
   Sinash: index.html?updtest=1 */
const DZX_APP_LATEST = {
  build: 91,
  version: '2.0.2',
  uz: 'Yangi dizayn va logo, endi yangilanishlar ilova ichida yuklanadi.',
  ru: 'Новый дизайн и логотип, обновления теперь загружаются прямо в приложении.'
};
/* Bildirishnomadan «?goplay=1» bilan kirilsa — eski ilovada to'g'ridan-to'g'ri Google Play sahifasi ochiladi
   (bildirishnoma url'i: index.html?goplay=1). Ilova allaqachon yangi bo'lsa — oddiy bosh sahifa. */
(async () => {
  if (!/[?&]goplay=1/.test(location.search)) return;
  const app = window.Capacitor?.isNativePlatform?.() && window.Capacitor.Plugins?.App;
  if (!app) return;
  try {
    const info = await app.getInfo();
    if (info.id === 'uz.dezomax.app' && +info.build < DZX_APP_LATEST.build) location.replace('https://play.google.com/store/apps/details?id=uz.dezomax.app');
  } catch {}
})();
/* Ilova ichida avto-yangilash (Google Play In-App Updates, «flexible»; ilova 2.0.2+, build 91+).
   Yangi versiya chiqsa orqa fonda yuklanadi, tayyor bo'lgach pastda «Qayta ishga tushirish» chiqadi.
   Eski ilovada (plugin yo'q) hech narsa qilmaydi. 6 soatda bir martadan ko'p tekshirmaydi. */
(async () => {
  const U = window.Capacitor?.isNativePlatform?.() && window.Capacitor.Plugins?.DezoUpdate;
  if (!U) return;
  const ru = typeof LANG !== 'undefined' && LANG === 'ru';
  const bar = () => {
    if (document.getElementById('dzxUpdBar')) return;
    const b = document.createElement('div');
    b.id = 'dzxUpdBar';
    b.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(86px + var(--sab,0px));z-index:100001;display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:14px;background:#1f1f1f;color:#fff;font:600 14px Roboto,Manrope,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.5)';
    b.innerHTML = `<span style="flex:1">${ru ? 'Обновление загружено' : 'Yangilanish yuklab olindi'}</span><button type="button" style="border:0;background:#4BC90C;color:#041002;font:800 14px inherit;padding:9px 16px;border-radius:99px;cursor:pointer">${ru ? 'Перезапустить' : 'Qayta ishga tushirish'}</button>`;
    b.querySelector('button').onclick = () => U.complete().catch(() => {});
    document.body.appendChild(b);
  };
  try { U.addListener('downloaded', bar); } catch {}
  try {
    if (Date.now() - +(localStorage.getItem('dzx_inapp_chk') || 0) < 6 * 36e5) return;
    const r = await U.check();
    if (r.downloaded) return bar();
    if (!r.available) return;
    localStorage.setItem('dzx_inapp_chk', String(Date.now()));
    U.start().catch(() => {});
  } catch {}
})();
(async () => {
  const test = /[?&]updtest=1/.test(location.search);
  const home = !!document.getElementById('h5Chips') || /(\/|index\.html)$/.test(location.pathname);
  if (!home) return;
  if (!test) {
    const app = window.Capacitor?.isNativePlatform?.() && window.Capacitor.Plugins?.App;
    if (!app || !DZX_APP_LATEST.build) return;
    try {
      const info = await app.getInfo();
      if (info.id !== 'uz.dezomax.app' || +info.build >= DZX_APP_LATEST.build) return;
      if (Date.now() - +(localStorage.getItem('dzx_upd_later') || 0) < 864e5) return;
    } catch { return; }
  }
  setTimeout(() => {
    if (document.getElementById('dzxUpd')) return;
    const ru = typeof LANG !== 'undefined' && LANG === 'ru';
    const T = (u, r) => (ru ? r : u);
    const box = document.createElement('div');
    box.id = 'dzxUpd';
    box.innerHTML = `<style>
      #dzxUpd{position:fixed;inset:0;z-index:100000;display:flex;align-items:flex-end;justify-content:center;background:rgba(0,0,0,.6);font-family:Roboto,'Manrope',sans-serif}
      #dzxUpd .u-s{width:100%;max-width:480px;max-height:90vh;overflow:auto;box-sizing:border-box;padding:20px 24px calc(20px + var(--sab,0px));border-radius:26px 26px 0 0;background:#fff;color:#1f1f1f;text-align:left;animation:dzxUpd .28s ease-out}
      @keyframes dzxUpd{from{transform:translateY(100%)}}
      #dzxUpd .u-h{display:flex;justify-content:space-between;align-items:center;font-size:15px;font-weight:600;color:#444746}
      #dzxUpd .u-h b::before{content:'▶';margin-right:8px;color:#01875f}
      #dzxUpd button{border:0;background:none;font:inherit;cursor:pointer}
      #dzxUpd .u-x{padding:4px 0 4px 12px;font-size:20px;color:#444746}
      #dzxUpd h3{margin:16px 0 8px;font:500 22px/1.25 Roboto,'Manrope',sans-serif;color:#1f1f1f}
      #dzxUpd p{margin:0;font-size:14px;line-height:1.5;color:#444746}
      #dzxUpd .u-a{display:flex;gap:14px;align-items:center;margin:18px 0}
      #dzxUpd .u-a img{width:52px;height:52px;border-radius:12px}
      #dzxUpd .u-a b{display:block;font-size:15px;font-weight:600}
      #dzxUpd .u-a span{font-size:12.5px;color:#5f6368}
      #dzxUpd h4{margin:0 0 6px;font-size:15px;font-weight:600;color:#1f1f1f}
      #dzxUpd .u-b{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px;margin-top:20px}
      #dzxUpd .u-b button{padding:11px 22px;border-radius:99px;font-size:14px;font-weight:700;color:#01875f}
      #dzxUpd .u-b .u-go{background:#01875f;color:#fff}
    </style>
    <div class="u-s" role="dialog" aria-modal="true" aria-labelledby="dzxUpdT">
      <div class="u-h"><b>DezoMax</b><button type="button" class="u-x" aria-label="${T('Yopish', 'Закрыть')}">✕</button></div>
      <h3 id="dzxUpdT">${T('Yangilanish mavjud', 'Доступно обновление')}</h3>
      <p>${T('Ilovaning yangi versiyasi chiqdi. Yangilab oling.', 'Вышла новая версия приложения. Обновите его.')}</p>
      <div class="u-a"><img src="images/yangi-logo/play-512.png" alt=""><div><b>Dezo Max: seriallar, kino, TV</b><span>Dezo Studio${DZX_APP_LATEST.version ? ' · ' + DZX_APP_LATEST.version : ''}</span></div></div>
      <h4>${T('Yangiliklar', 'Что нового')}</h4>
      <p>${T(DZX_APP_LATEST.uz, DZX_APP_LATEST.ru)}</p>
      <div class="u-b"><button type="button" class="u-later">${T('Hozir emas', 'Не сейчас')}</button><button type="button" class="u-go">${T('Yangilash', 'Обновить')}</button></div>
    </div>`;
    const close = () => { try { localStorage.setItem('dzx_upd_later', String(Date.now())); } catch {} box.remove(); };
    box.addEventListener('click', e => {
      if (e.target === box || e.target.closest('.u-x, .u-later')) close();
      else if (e.target.closest('.u-go')) { close(); location.href = 'https://play.google.com/store/apps/details?id=uz.dezomax.app'; }
    });
    document.body.appendChild(box);
  }, test ? 800 : 2500);
})();


/* ---------- Ilova va Telegram kanal targ'iboti (2026-12-16) ----------
   Kino sahifasida pleyer ostida (promoBannerHTML) va video tugaganda (promoEndHTML, js/ytplayer.js vpEndShow).
   Pauzada chiqmaydi (2026-12-01 foydalanuvchi so'rovi: pauzada tavsiya/oyna yo'q). Bolalar rejimida va ilovada Play havolasi chiqmaydi;
   banner ✕ bilan yopiladi — 3 kun qayta chiqmaydi. */
const PROMO_TG = 'https://t.me/dezomaxuz';
const PROMO_PLAY = 'https://play.google.com/store/apps/details?id=uz.dezomax.app';
const PROMO_X_KEY = 'dzx_promo_x';
function promoOn() {
  if (IS_TV) return false;   // televizorda Google Play / Telegram bloklari yo'q — pult bilan ochib bo'lmaydi
  try { if (typeof kidsMode === 'function' && kidsMode()) return false; } catch (e) {}
  return true;
}
function promoClosed() {
  try { return Date.now() - (+localStorage.getItem(PROMO_X_KEY) || 0) < 3 * 86400000; } catch (e) { return false; }
}
function promoCss() {
  if (document.getElementById('dzxPromoCss')) return;
  const s = document.createElement('style');
  s.id = 'dzxPromoCss';
  s.textContent = `
.dzx-promo{position:relative;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:10px;margin:14px 0}
.dzx-promo.is-one{grid-template-columns:1fr}
.dzx-promo-i{display:flex;align-items:center;gap:12px;min-width:0;padding:10px 14px;border-radius:14px;color:#fff;text-decoration:none;border:1px solid rgba(255,255,255,.1);background:#14171c;transition:transform .15s,border-color .15s}
.dzx-promo-i:hover{transform:translateY(-1px);border-color:rgba(255,255,255,.28)}
.dzx-promo-tg{background:linear-gradient(120deg,rgba(42,171,238,.22),rgba(42,171,238,.05) 70%),#0b0f14;border-color:rgba(42,171,238,.35)}
.dzx-promo-gp{background:linear-gradient(120deg,rgba(166,218,42,.2),rgba(166,218,42,.04) 70%),#0b0f14;border-color:rgba(166,218,42,.3)}
.dzx-promo-ic{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:22%;overflow:hidden}
.dzx-promo-ic img{width:100%;height:100%;display:block}
.dzx-promo-tg .dzx-promo-ic{background:linear-gradient(160deg,#37bbfe,#1d93d2)}
.dzx-promo-ic svg{width:24px;height:24px;color:#fff;margin-left:-2px}
.dzx-promo-tx{flex:1;min-width:0;display:grid;gap:2px}
.dzx-promo-tx b{font:800 .95rem/1.2 Manrope,sans-serif}
.dzx-promo-tx small{font:500 .78rem/1.3 Manrope,sans-serif;color:rgba(255,255,255,.68)}
.dzx-promo-go{flex:none;padding:8px 14px;border-radius:999px;font:800 .8rem/1 Manrope,sans-serif;white-space:nowrap}
.dzx-promo-tg .dzx-promo-go{background:#2aabee;color:#fff}
.dzx-promo-gp .dzx-promo-go{background:#c6ff3d;color:#0f0f0f}
.dzx-promo-x{position:absolute;top:-9px;right:-6px;width:24px;height:24px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:#000;color:#fff;font-size:12px;line-height:1;cursor:pointer;display:grid;place-items:center;padding:0}
@media (max-width:640px){.dzx-promo-i{padding:9px 11px;gap:10px}.dzx-promo-ic{width:38px;height:38px}.dzx-promo-go{padding:7px 11px}}
.vp-end-promo{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;max-width:880px;width:100%;margin:0 auto}
.vp-end-promo a{display:inline-flex;align-items:center;gap:8px;height:38px;padding:0 16px;border-radius:999px;font:800 13px/1 Manrope,sans-serif;color:#fff;text-decoration:none;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.07)}
.vp-end-promo a.tg{background:#2aabee;border-color:#2aabee}
.vp-end-promo a.gp{background:#c6ff3d;border-color:#c6ff3d;color:#0f0f0f}
.vp-end-promo svg{width:16px;height:16px}
@media (max-width:700px){.vp-end-promo a{height:32px;padding:0 12px;font-size:12px}}`;
  document.head.appendChild(s);
}
const PROMO_TG_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.3 18.6 19.9c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.4-5.1 9.3-8.4c.4-.4-.1-.6-.6-.2L6 13.4l-4.9-1.5c-1.1-.3-1.1-1.1.2-1.6L20.5 2.9c.9-.3 1.7.2 1.4 1.4z"/></svg>';
/* Kino sahifasi, pleyer ostida: Telegram kanal + ilova */
function promoBannerHTML() {
  if (!promoOn() || promoClosed()) return '';
  promoCss();
  const ru = typeof LANG !== 'undefined' && LANG === 'ru';
  const L = (uz, r) => (ru ? r : uz);
  const app = typeof IS_APP !== 'undefined' && IS_APP;
  return `<div class="dzx-promo${app ? ' is-one' : ''}" id="dzxPromo">
    <a class="dzx-promo-i dzx-promo-tg" href="${PROMO_TG}" target="_blank" rel="noopener" data-promo="tg">
      <span class="dzx-promo-ic">${PROMO_TG_SVG}</span>
      <span class="dzx-promo-tx"><b>${L('DezoMax Telegram kanali', 'Telegram-канал DezoMax')}</b><small>${L('Yangi kinolardan birinchi bo‘lib xabardor bo‘ling', 'Узнавайте о новых фильмах первыми')}</small></span>
      <span class="dzx-promo-go">${L('Obuna bo‘lish', 'Подписаться')}</span></a>
    ${app ? '' : `<a class="dzx-promo-i dzx-promo-gp" href="${PROMO_PLAY}" target="_blank" rel="noopener" data-promo="play">
      <span class="dzx-promo-ic"><img src="images/logo/app-icon-2026.png" width="44" height="44" alt="" loading="lazy" decoding="async"></span>
      <span class="dzx-promo-tx"><b>${L('DezoMax ilovasi', 'Приложение DezoMax')}</b><small>${L('Kinolarni yuklab olib internetsiz ko‘ring', 'Скачивайте фильмы и смотрите без интернета')}</small></span>
      <span class="dzx-promo-go">Google Play</span></a>`}
  </div>`;
}
/* Video tugaganda: kichik ikkita tugma */
function promoEndHTML() {
  if (!promoOn()) return '';
  promoCss();
  const ru = typeof LANG !== 'undefined' && LANG === 'ru';
  const L = (uz, r) => (ru ? r : uz);
  const app = typeof IS_APP !== 'undefined' && IS_APP;
  return `<div class="vp-end-promo"><a class="tg" href="${PROMO_TG}" target="_blank" rel="noopener" data-promo="tg_end">${PROMO_TG_SVG}${L('Telegram kanalga obuna bo‘ling', 'Подписаться на Telegram')}</a>${app ? '' : `<a class="gp" href="${PROMO_PLAY}" target="_blank" rel="noopener" data-promo="play_end">${L('Ilovani yuklab oling', 'Скачать приложение')}</a>`}</div>`;
}
document.addEventListener('click', e => {
  const x = e.target.closest && e.target.closest('.dzx-promo-x');
  if (x) { try { localStorage.setItem(PROMO_X_KEY, String(Date.now())); } catch (er) {} x.closest('.dzx-promo')?.remove(); return; }
  const a = e.target.closest && e.target.closest('[data-promo]');
  if (a) { try { window.dzTrack && dzTrack.event('promo_click', { to: a.dataset.promo, page: location.pathname }); } catch (er) {} }
});

/* ---------- Texnik ishlar e'loni (2026-12-26, 15:00–16:00 Toshkent): vaqt o'tgach o'zi yo'qoladi ---------- */
(function () {
  const from = Date.parse('2026-12-26T15:00:00+05:00'), to = Date.parse('2026-12-26T16:00:00+05:00'), KEY = 'dzx_maint_x_20261226';
  if (Date.now() >= to) return;
  try { if (sessionStorage.getItem(KEY)) return; } catch (e) {}
  const show = () => {
    const ru = typeof LANG !== 'undefined' && LANG === 'ru';
    const box = document.createElement('div');
    box.setAttribute('role', 'alert');
    box.style.cssText = 'position:fixed;left:10px;right:10px;bottom:calc(' + (innerWidth < 900 ? 96 : 20) + 'px + env(safe-area-inset-bottom));max-width:520px;margin:0 auto;z-index:2147483000;display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border-radius:14px;background:#c6ff3d;color:#0f0f0f;font:700 12.5px/1.35 Manrope,system-ui,sans-serif;box-shadow:0 12px 32px rgba(0,0,0,.45)';
    box.innerHTML = '<span style="flex:1"></span><button type="button" aria-label="Yopish" style="border:0;background:rgba(0,0,0,.12);color:inherit;border-radius:50%;width:26px;height:26px;cursor:pointer;flex:none">✕</button>';
    box.firstChild.textContent = ru
      ? '⚠️ Сегодня, 26 декабря, с 15:00 до 16:00 на сервере профилактические работы: кино будет временно недоступно.'
      : '⚠️ Bugun, 26-dekabr, soat 15:00 dan 16:00 gacha serverda profilaktika ishlari: kino saytida texnik uzilish bo‘ladi.';
    box.lastChild.onclick = () => { box.remove(); try { sessionStorage.setItem(KEY, '1'); } catch (e) {} };
    document.body.appendChild(box);
    setTimeout(() => box.remove(), Math.max(0, to - Date.now()));
  };
  if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
})();
