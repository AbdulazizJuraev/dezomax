/* ============================================================
   DezoMax — kino sahifasi / страница фильма
   URL: movie.html?id=1   (&play=1 — darhol pleyerga o'tish)
   ============================================================ */

const qp = new URLSearchParams(location.search);
// «Ko‘rish» bosib kelganda (play=1) — tepadagi poster/nom/ma'lumot bloki ko'rsatilmaydi, darhol pleyer (2026-11-30)
// 2026-12-01: har doim — kino sahifasi qanday ochilmasin, tepadagi blok va «Kino/Treyler» tablari yo'q (ma'lumotlar «…yana» oynasida)
document.documentElement.classList.add('mv-play');
const movieId = Number(window.DZX_ID || qp.get('id'));   // kino/<slug>.html — tools/gen-pages.js

/* Kinolar bo'laklarda (js/data-site.js → dzxData): shu kino bo'lagi (qismlari, tavsifi bilan) yuklangach sahifa chiziladi.
   Bosh menyu darhol; «Keyingi filmlar» ro'yxat to'liq kelgach yangilanadi */
initLayout();
function dzxMovieMain() {

/* Qismli kino manzili: dezomax.uz'da chiroyli film/<nom>-<id>.html, ilova/lokalda movie.html?id= (2026-12-04) */
function groupPath(m, q) {
  const p = FILM_URLS && (m.slug || m.title) ? `film/${filmSlug(m)}` : `movie.html?id=${m.id}`;
  return q ? p + (p.includes('?') ? '&' : '?') + q : p;
}

/* Guruh (qismlar, js/common.js): qismning o'zi ochilsa — guruh sahifasiga, shu qism tanlangan holda */
const partRedirect = typeof PART_OF !== 'undefined' && PART_OF.get(movieId);
if (partRedirect) {
  // qism raqami — saytda ko'rinadigan tartib bo'yicha (videosiz guruh kartasi sanalmaydi)
  const parentM = MOVIES.find(m => m.id === partRedirect.parent);
  let idx = partsOf(parentM).findIndex(p => p.id === movieId);
  if (idx < 0 && typeof dzxFilmPartIdx === 'function') idx = dzxFilmPartIdx(parentM, movieId);
  location.replace(groupPath(MOVIES.find(m => m.id === partRedirect.parent) || { id: partRedirect.parent }, `part=${idx > -1 ? idx + 1 : partRedirect.n}${qp.get('play') ? '&play=1' : ''}`));
}
const group = partRedirect ? null : MOVIES.find(m => m.id === movieId);
// fasllarga bo'lingan qismli serial (seasonSizes: [20, 22]) — har qismga fasl raqami (sec) beriladi
const withSeason = p => { let i = group.parts.indexOf(p.id), s = 0; while (s < group.seasonSizes.length && i >= group.seasonSizes[s]) i -= group.seasonSizes[s++]; return { ...p, sec: s + 1 }; };
const PARTS = typeof partsOf !== 'function' ? [] : group && group.seasonSizes ? partsOf(group).map(withSeason) : partsOf(group);
const partNo = PARTS.length ? Math.min(Math.max(1, Math.round(+qp.get('part') || 1)), PARTS.length) : 0;
// sahifa ma'lumotlari — guruh kartasidan, pleyer videosi — tanlangan qismdan
// qismning o'z muqovasi bo'lsa (YouTube seriallari) — o'shanisi, aks holda guruhniki
const movie = partNo ? (({ video, videos, source, lang, langs, cover }) => ({ ...group, video, videos, source: source || group.source, lang: lang || group.lang, langs, cover: (group.eps && cover) || group.cover }))(PARTS[partNo - 1]) : group;
const partUrl = n => groupPath(group, `part=${n}&play=1`);

/* ---------- Pleyer ----------
   Qo'llab-quvvatlanadigan havolalar:
     YouTube, Vimeo, Google Drive, .mp4/.webm, .m3u8 (HLS) va boshqa embed havolalar
   -------------------------------------------------------------- */

function embedFor(url) {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return {
    html: `<iframe src="https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0&modestbranding=1"
             allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
             allowfullscreen loading="lazy"></iframe>`,
    external: 'https://www.youtube.com/watch?v=' + yt[1]
  };

  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return {
    html: `<iframe src="https://player.vimeo.com/video/${vimeo[1]}"
             allow="autoplay; fullscreen; picture-in-picture" allowfullscreen loading="lazy"></iframe>`,
    external: url
  };

  const drive = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  if (drive) return {
    html: `<iframe src="https://drive.google.com/file/d/${drive[1]}/preview"
             allow="autoplay" allowfullscreen loading="lazy"></iframe>`,
    external: url
  };

  if (/\.m3u8(\?|$)/i.test(url)) return {
    html: `<video controls playsinline poster="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7" data-hls="${esc(url)}"></video>`,
    external: url
  };

  if (/\.(mp4|webm|ogv|ogg|mov|m4v)(\?|$)/i.test(url)) return {
    html: `<video controls playsinline preload="metadata" poster="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"><source src="${esc(url)}"></video>`,
    external: url
  };

  // Boshqa har qanday havola — oddiy iframe sifatida
  return { html: `<iframe src="${esc(url)}" allow="autoplay; encrypted-media; fullscreen" allowfullscreen loading="lazy"></iframe>`, external: url };
}

/* .m3u8 uchun hls.js ni faqat kerak bo'lganda yuklaymiz */
function initHls(video) {
  const src = video.dataset.hls;
  if (video.canPlayType('application/vnd.apple.mpegurl')) { video.src = src; return; }
  if (window.Hls) { attach(); return; }
  const s = document.createElement('script');
  s.src = 'js/hls.min.js';
  s.onload = attach;
  document.head.appendChild(s);
  function attach() {
    if (window.Hls && Hls.isSupported()) { const h = new Hls(); h.loadSource(src); h.attachMedia(video); }
    else video.src = src;
  }
}

/* Mavjud manbalar: to'liq kino va/yoki treyler */
function sourcesOf(m) {
  const list = [];
  if (m.video)   list.push({ key: 'film',    label: t('player.film'),    url: m.video });
  if (m.trailer) list.push({ key: 'trailer', label: t('player.trailer'), url: m.trailer });
  return list;
}

/* Pleyer muqovasi uchun albom (keng, 16:9) rasm: o'zbek filmlarining keng muqovasi yoki
   rasmiy treylerning YouTube rasmi (bosh sahifa slayderidagi kabi). Topilmasa — null (tik poster) */
function wideCover(m) {
  if (!m) return null;
  if (m.hposter && !/dezocloud\.uz/.test(m.hposter)) return m.hposter;
  if (m.cover) return m.cover;                     // admin'da qo'lda qo'yilgan muqova
  if (dzxArt(m)) return dzxArt(m);
  if (m.poster && (m.poster.startsWith('images/uz/') || landPoster(m) && !/image\.tmdb\.org/.test(m.poster))) return m.poster;
  const id = m.trailer && typeof youTubeId === 'function' ? youTubeId(m.trailer) : null;
  return id ? `https://i.ytimg.com/vi/${id}/maxresdefault.jpg` : dzxTwinWide(m);
}

/* maxresdefault bo'lmagan eski videolarda YouTube 120×90 kulrang rasm beradi — kattarog'iga o'tamiz */
function ytThumbFix(img) {
  if (!img || !/i\.ytimg\.com/.test(img.src)) return;
  // YouTube'da kerakli o'lcham bo'lmasa: 404 (ilova brauzeri rasmni «xato» deb olib tashlaydi — inline onerror)
  // yoki kulrang 120×90 belgi. Ketma-ket: maxres → sd → hq → kinoning o'z posteri (tik, xira fon ustida o'rtada).
  const host = img.parentElement, anchor = img.nextSibling;
  img.removeAttribute('onerror');
  const next = () => {
    if (!img.isConnected && host) host.insertBefore(img, anchor && anchor.parentNode === host ? anchor : null);
    const n = img.src.includes('maxresdefault') ? 'sddefault' : img.src.includes('sddefault') ? 'hqdefault' : null;
    if (n) { img.src = img.src.replace(/(maxresdefault|sddefault)/, n); return; }
    const poster = movie && movie.poster;
    if (!poster || img.dataset.fallback) { img.remove(); return; }
    img.dataset.fallback = '1';
    img.classList.remove('is-wide');
    if (host && !host.querySelector('.vp-cover-bg')) {
      img.insertAdjacentHTML('beforebegin', `<span class="vp-cover-bg" style="background-image:url('${esc(poster)}')"></span>`);
    }
    img.src = poster;
  };
  img.addEventListener('load', () => { if (!img.dataset.fallback && img.naturalWidth > 0 && img.naturalWidth <= 120) next(); });
  img.addEventListener('error', () => { if (!img.dataset.fallback) next(); else img.remove(); });
  if (img.complete && (img.naturalWidth === 0 || img.naturalWidth <= 120)) next();
}

function mountPlayer(url) {
  const isFull = !!movie && url !== movie.trailer;   // film yoki serial qismi (treyler emas) — oldidan intro
  window.dzxNowUrl = url;              // «Davom ettirish» (pastda) — faqat to'liq film kuzatiladi, treyler emas
  const box = document.getElementById('playerBox');
  // RuTube til videosi ochiq turgan bo'lsa (js/rutube.js) — o'chiramiz, tugmalarda «Asosiy video» faol
  if (box && box.classList.contains('rt-box')) {
    box.classList.remove('rt-box', 'rt-failed');
    box.innerHTML = '';
    document.querySelectorAll('.rt-bar .rt-lang').forEach(b => { const on = b.hasAttribute('data-rt-back'); b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', String(on)); });
  }
  const link = document.getElementById('playerExternal');
  const { html, external } = embedFor(url);

  // YouTube videolarida DezoMax belgisi pleyer OSTIDA (YouTube qoidalari pleyer ustiga belgi qo'yishni taqiqlaydi);
  // sayt pleyerida esa belgi video ustida (js/vplayer.js). Admin → LogoVidio'da o'chirilsa — hech qayerda yo'q
  window.dzxLogoAllow = typeof logoAllowed !== 'function' || logoAllowed(group);   // sayt pleyeri ham shuni o'qiydi
  const pfBrand = document.getElementById('pfBrand');
  if (pfBrand) {
    const yt = (typeof youTubeId === 'function' && youTubeId(url)) || /youtu\.?be/i.test(url);
    const on = typeof logoAllowed !== 'function' || logoAllowed(group);
    pfBrand.hidden = !(yt && on);
  }

  if (typeof destroyVideo === 'function') destroyVideo();

  // Kino / serial / tahlilni ko'rish — ro'yxatdan o'tish talabi 2026-11-30 dan O'CHIRILGAN (foydalanuvchi so'rovi): hamma ko'radi.
  // Qayta yoqish uchun LOGIN_TO_WATCH = true (treylerni baribir hamma ko'radi)
  const LOGIN_TO_WATCH = false;
  if (LOGIN_TO_WATCH && typeof Auth !== 'undefined' && !Auth.user() && url !== (movie?.trailer || group?.trailer)) {
    if (typeof destroyYouTube === 'function') destroyYouTube();
    box.classList.remove('ytp');
    const next = `movie.html?id=${group?.id || movie?.id}${typeof partNo !== 'undefined' && partNo ? `&part=${partNo}` : ''}&play=1`;
    const ru = LANG === 'ru';
    // orqa fonda — shu qismning YouTube rasmi (qism almashganda rasm ham almashadi)
    const gid = typeof youTubeId === 'function' && youTubeId(url);
    box.innerHTML = `
      <div class="player-placeholder player-gate${gid ? ' has-thumb' : ''}">
        ${gid ? `<img class="pg-thumb" src="https://i.ytimg.com/vi/${gid}/hqdefault.jpg" alt="" aria-hidden="true">` : ''}
        <div class="pp-icon">${ICONS.user}</div>
        <h3>${ru ? 'Войдите, чтобы смотреть' : 'Ko‘rish uchun ro‘yxatdan o‘ting'}</h3>
        <p>${ru ? 'Регистрация занимает один клик — через Google или Telegram. Трейлеры доступны всем.' : 'Bir bosishda — Google yoki Telegram orqali. Treylerlarni kirmasdan ham ko‘rish mumkin.'}</p>
        <a class="btn btn-primary" href="account.html?next=${encodeURIComponent(next)}" style="margin-top:14px">${ru ? 'Войти / Регистрация' : 'Kirish / Ro‘yxatdan o‘tish'}</a>
      </div>`;
    if (link) link.hidden = true;
    return;
  }

  // «http://» havola (YouTube/Vimeo/Drive emas — ular https'ga o'giriladi): HTTPS saytda brauzer
  // uni sahifa ichida to'sadi (aralash kontent). Ilovada sahifa ichida o'ynaydi (allowMixedContent),
  // brauzerda esa video alohida oynada ochiladi.
  const inApp = !!(window.Capacitor?.isNativePlatform?.()) || /DezoMaxApp/.test(navigator.userAgent);
  if (/^http:\/\//i.test(url) && location.protocol === 'https:' && !inApp &&
      !(typeof youTubeId === 'function' && youTubeId(url)) && !/youtu.?be|vimeo\.com|drive\.google\.com/i.test(url)) {
    if (typeof destroyYouTube === 'function') destroyYouTube();
    box.classList.remove('ytp');
    box.innerHTML = `
      <div class="player-placeholder">
        <div class="pp-icon">${ICONS.play}</div>
        <h3>${LANG === 'ru' ? 'Видео откроется в новом окне' : 'Video yangi oynada ochiladi'}</h3>
        <p>${LANG === 'ru' ? 'Источник работает по http:// — браузер не даёт встроить его в страницу.' : 'Manba http:// orqali ishlaydi — brauzer uni sahifa ichida ko‘rsatishga ruxsat bermaydi.'}</p>
        <a class="btn btn-primary" href="${esc(url)}" target="_blank" rel="noopener" style="margin-top:14px">${ICONS.play}<span>${LANG === 'ru' ? 'Смотреть' : 'Tomosha qilish'}</span></a>
      </div>`;
    if (link) { link.href = url; link.hidden = false; }
    return;
  }

  // Telefonga yuklab olingan bo'lsa — internetsiz, telefondagi fayldan (js/offline.js)
  const local = typeof Offline !== 'undefined' ? Offline.localFor(url) : null;
  if (local && typeof mountVideo === 'function') {
    const wide = wideCover(movie);
    mountVideo(box, local, {
      recs: playerRecs(movie),
      end: playerEnd(movie),
      poster: wide || movie?.poster || null,
      wide: !!wide,
      title: movie ? title(movie) + (typeof partNo !== 'undefined' && partNo ? ` · ${partLabel(partNo)}` : '') : ''
    });
    if (link) link.hidden = true;
    return;
  }
  if (!navigator.onLine && !window.dzxNetOk && typeof offlineNoticeHTML === 'function') {
    box.innerHTML = offlineNoticeHTML();
    box.querySelector('[data-offline-close]')?.remove();
    addEventListener('online', () => location.reload(), { once: true });
    if (link) link.hidden = true;
    // ba'zi telefonlar internet bo'lsa ham «yo'q» deydi — tekshiramiz, tarmoq ishlasa pleyer qaytadi
    fetch(`data/widget.json?ping=${Date.now()}`, { method: 'HEAD', cache: 'no-store' })
      .then(() => { window.dzxNetOk = true; mountPlayer(url); }).catch(() => {});
    return;
  }

  // DezoCloud ulashish havolasi (dezocloud.uz/s/…) — faylni to'g'ridan-to'g'ri o'z pleyerimizda (/v/…).
  // Fayl brauzerda o'ynamasa — DezoCloud sahifasi pleyer bo'yicha to'liq (embed=1) ochiladi.
  const dcTok = (String(url).match(/^https?:\/\/(?:www\.)?dezocloud\.uz\/s\/([\w-]+)/i) || [])[1];
  if (dcTok && typeof mountVideo === 'function') {
    const isFilm = movie && url === movie.video;
    const wide = wideCover(movie);
    // qo'shimcha sifatlar (admin → «Boshqa sifatlar», m.videos): DezoCloud havolalari ham /v/ orqali; m.vq — asosiy videoning sifati
    const dcFile = u => String(u || '').replace(/^https?:\/\/(?:www\.)?dezocloud\.uz\/s\/([\w-]+).*$/i, 'https://dezocloud.uz/v/$1');
    mountVideo(box, `https://dezocloud.uz/v/${dcTok}`, {
      qualities: isFilm ? (movie.videos || []).map(v => ({ label: v.label, url: dcFile(v.url) })) : [],
      mainLabel: isFilm ? movie.vq : '',
      recs: playerRecs(movie),
      end: playerEnd(movie),
      poster: wide || movie?.poster || null,
      wide: !!wide,
      title: movie ? title(movie) + (typeof partNo !== 'undefined' && partNo ? ` · ${partLabel(partNo)}` : '') : '',
      preroll: isFull,
      onFail: () => {
        if (typeof destroyVideo === 'function') destroyVideo();
        box.classList.remove('ytp', 'vp', 'ytp-idle');
        box.innerHTML = `<iframe src="https://dezocloud.uz/s/${dcTok}?embed=1" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen style="position:absolute;inset:0;width:100%;height:100%;border:0"></iframe>`;
      }
    });
    ytThumbFix(box.querySelector('.vp-cover-img'));
    if (link) { link.href = external; link.hidden = false; }
    return;
  }

  // .mp4 / .webm / .m3u8 — o'z pleyerimiz (js/vplayer.js): sifat, tezlik, ±10 s, katta ekran
  if (typeof mountVideo === 'function' && /\.(mp4|webm|ogv|m4v|mov|m3u8)(\?|$)/i.test(url)) {
    const isFilm = movie && url === movie.video;
    const wide = wideCover(movie);
    mountVideo(box, url, {
      recs: playerRecs(movie),
      end: playerEnd(movie),
      poster: wide || movie?.poster || null,
      wide: !!wide,
      title: movie ? title(movie) : '',
      qualities: isFilm ? (movie.videos || []) : [],
      mainLabel: isFilm ? movie.vq : '',
      preroll: isFull
    });
    ytThumbFix(box.querySelector('.vp-cover-img'));
    if (link) { link.href = external; link.hidden = false; }
    return;
  }

  // RuTube — rasmiy embed pleyer (js/rutube.js); havola tekshiriladi, faqat video ID ishlatiladi
  const rtv = typeof rtParse === 'function' ? rtParse(url) : null;
  if (rtv) {
    if (link) { link.href = rtWatchUrl(rtv); link.hidden = false; }
    const go = () => rtPlay(box, rtv, movie ? title(movie) : '');
    if (!isFull) { go(); return; }
    if (typeof destroyYouTube === 'function') destroyYouTube();
    if (typeof destroyVideo === 'function') destroyVideo();
    box.classList.remove('ytp', 'vp', 'ytp-idle', 'rt-box');
    introCover(box, go);
    return;
  }

  // YouTube — o'z pleyerimiz (js/ytplayer.js): o'z posterimiz, tugmalarimiz
  if (typeof mountYouTube === 'function' && youTubeId(url)) {
    // tik poster keng ekranga sig'maydi — faqat keng muqovali (o'zbek filmlari) rasmini beramiz
    const wide = movie ? movie.cover || dzxArt(movie) || (movie.poster && movie.poster.startsWith('images/uz/') ? movie.poster : null) : null;
    // treylerdan oldin reklama yo'q — faqat to'liq film oldidan (js/ads.js)
    // qismli seriallarda (eps / parts) — har qismning o'z YouTube rasmi: qism almashganda rasm ham almashadi
    const epPoster = movie && ((movie.eps && movie.eps.length) || (Array.isArray(movie.parts) && movie.parts.length > 1));
    mountYouTube(box, url, { recs: playerRecs(movie), end: playerEnd(movie), poster: epPoster ? null : wide, title: movie ? title(movie) : '', preroll: isFull });
    if (link) { link.href = external; link.hidden = false; }
    return;
  }

  if (typeof destroyYouTube === 'function') destroyYouTube();
  box.classList.remove('ytp');
  if (link) { link.href = external; link.hidden = false; }
  const embed = () => {
    box.innerHTML = html;
    const v = box.querySelector('video[data-hls]');
    if (v) initHls(v);
  };
  // Tashqi pleyer (iframe) — filmda avval o'z muqovamiz (albom rasm + play), bosilganda
  // (reklama bo'lsa — reklama, keyin) tashqi pleyer ochiladi
  if (isFull) { introCover(box, embed); return; }
  embed();
}

/* Tashqi pleyer (iframe) oldidan o'z muqovamiz: bosilganda — reklama (bo'lsa), intro, keyin go() */
function introCover(box, go) {
    const wide = wideCover(movie);
    box.innerHTML = `
      <button class="ytp-cover" type="button" aria-label="${esc(t('player.play'))}">
        ${wide ? `<img class="vp-cover-img is-wide" src="${esc(wide)}" alt="">`
          : movie.poster ? `<span class="vp-cover-bg" style="background-image:url('${esc(movie.poster)}')"></span><img class="vp-cover-img" src="${esc(movie.poster)}" alt="" onerror="this.remove()">` : ''}
        <span class="ytp-cover-shade"></span>
        <span class="ytp-big">${YT_ICONS.play}</span>
        <span class="ytp-cover-title">${esc(title(movie))}</span>
      </button>`;
    const cover = box.querySelector('.ytp-cover');
    ytThumbFix(cover.querySelector('.vp-cover-img'));
    cover.addEventListener('click', async () => {
      cover.disabled = true;
      if (typeof Ads !== 'undefined') await Ads.preroll(box);
      if (cover.isConnected) go();
    }, { once: true });
}

/* ---------- Ovoz tili: bayroqli tugmalar ----------
   Kino (yoki qism) maydonlari:  lang: 'en'  — asosiy video (m.video) tili;
   langs: { ru: 'https://…', uz: 'https://…' } — shu kinoning boshqa tildagi qonuniy versiyalari.
   Tanlangan til eslab qolinadi (keyingi qism/kino ham shu tilda ochiladi, bo'lsa). */
// bayroqlar va til nomlari — js/common.js (LANG_FLAGS, LANG_NAMES; admin ham ishlatadi)
const AUDIO_KEY = 'dezomax_audio_lang';

function langsOf(m) {
  if (!m || !m.video) return [];
  const main = m.lang || (m.audio === 'uz' ? 'uz' : '') || (m.langs && Object.values(m.langs).some(Boolean) ? 'orig' : '');
  const list = main ? [{ code: main, url: m.video }] : [];
  for (const [code, url] of Object.entries(m.langs || {})) {
    if (url && !list.some(l => l.code === code)) list.push({ code, url });
  }
  return list;
}

function pickLang(list) {
  let want = '';
  try { want = localStorage.getItem(AUDIO_KEY) || ''; } catch (e) {}
  return list.find(l => l.code === want) || list.find(l => l.code === LANG) || list[0];
}

function langsHTML(list, active) {
  if (!list.length) return '';
  // 2 va undan ko'p til — ko'rinadigan yozuv: «🔊 3 xil tilda — almashtirish mumkin»
  const note = list.length > 1 ? `<span class="player-langs-note">🔊 ${LANG === 'ru' ? `${list.length} языка озвучки — можно переключать` : `${list.length} xil tilda — almashtirish mumkin`}</span>` : '';
  return `<div class="player-langs" role="group" aria-label="${LANG === 'ru' ? 'Язык озвучки' : 'Ovoz tili'}">${note}${list.map(l => {
    const base = l.code.replace(/\d+$/, ''), n = l.code.slice(base.length);
    const name = ((LANG_NAMES[l.code] || LANG_NAMES[base] || {})[LANG] || base.toUpperCase()) + (n ? ` ${n}` : '');
    return `<button type="button" class="player-lang${l === active ? ' is-active' : ''}" data-lang="${esc(l.code)}" data-src="${esc(l.url)}" title="${esc(name)}" aria-label="${esc(name)}" aria-pressed="${l === active}">${LANG_FLAGS[l.code] || LANG_FLAGS[base] || `<b>${esc(base.toUpperCase())}</b>`}${n ? `<i class="player-lang-n">${n}</i>` : ""}</button>`;
  }).join('')}</div>`;
}

// to'liq ekranli tik rejim foni — kinoning keng kadri (xira qilib ko'rsatiladi)
const pbgOf = m => { const u = m && (m.hposter || m.cover || wideCover(m) || m.poster); return u ? ` style="--pbg:url('${esc(String(u).replace(/'/g, '%27'))}')"` : ''; };
function playerSectionHTML(m) {
  const sources = sourcesOf(m);
  const langs = langsOf(m);
  const lang = langs.length ? pickLang(langs) : null;
  if (lang && sources[0] && sources[0].key === 'film') sources[0].url = lang.url;
  const rtKey = `movie:${m.id}`;
  const rtBar = typeof rtBarHTML === 'function' ? rtBarHTML(rtKey, { backLabel: sources.length ? rtT('back') : '' }) : '';

  // boshqa manba yo'q, lekin RuTube'da til videosi bor — tugmalar va bo'sh pleyer joyi
  if (!sources.length && rtBar) {
    return `
      ${rtBar}
      <div class="player-wrap" id="playerBox"><div class="player-placeholder"><div class="pp-icon">${ICONS.play}</div><h3>${rtT('pick')}</h3></div></div>`;
  }

  if (!sources.length) {
    return `
      <div class="player-wrap">
        <div class="player-placeholder">
          <div class="pp-icon">${ICONS.play}</div>
          <h3>${t('player.noSource')}</h3>
          <p>${t('player.hint')}</p>
        </div>
      </div>`;
  }

  // til bayroqlari — pleyer ichida, o'ng yuqori burchakda (2026-11-30); tepada faqat «Kino / Treyler»
  const tabs = sources.length > 1
    ? `<div class="player-tabs">${sources.map((s, i) =>
        `<button class="chip${i === 0 ? ' is-active' : ''}" data-key="${s.key}" data-src="${esc(s.url)}">${esc(s.label)}</button>`).join('')}</div>`
    : '';
  const langBox = langs.length ? `<div class="pbox-langs">${langsHTML(langs, lang)}</div>` : '';

  const note = !m.video && m.trailer
    ? `<p class="player-note">${t('player.trailerOnly')}</p>`
    : '';

  // Rasmiy manba (masalan studiyaning YouTube kanali) — kim joylaganini ochiq ko'rsatamiz
  const source = '';   // «Rasmiy manba: …» yozuvi olib tashlandi (foydalanuvchi so'rovi, 2026-11-19)

  return `
    ${tabs}
    ${rtBar}
    <div class="pbox-in"${pbgOf(m)}><div class="player-wrap" id="playerBox"></div><a class="m5-back is-in-player" href="index.html" data-back aria-label="${LANG === 'ru' ? 'Назад' : 'Ortga'}" title="${LANG === 'ru' ? 'Назад' : 'Ortga'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></a>${langBox}</div>
    <div class="player-foot">
      ${note}${source}
      <span class="pf-brand" id="pfBrand" hidden aria-hidden="true">${window.dezoLogoSVG ? window.dezoLogoSVG() : ''}</span>
    </div>`;
}

/* Rasmiy manbadan olingan video — sahifaga kirganda darhol ko'rinadi (masalan Marvel'ning YouTube kanali) */
function officialHTML(m) {
  return '';   // «… rasmiy YouTube kanalidan» belgisi olib tashlandi (foydalanuvchi so'rovi, 2026-11-19)
  // eslint-disable-next-line no-unreachable
  if (!m.source || !m.source.name || !hasFilm(m)) return '';
  const yt = /youtube\.com|youtu\.be/.test(m.source.url || '');
  // source.official === false — kanal egasi ruxsat bergan, lekin u asar mualliflik egasi emas: «rasmiy» deyilmaydi
  const text = m.source.official === false
    ? (LANG === 'ru' ? `С канала «${m.source.name}»` : `«${m.source.name}» kanalidan`)
    : LANG === 'ru'
    ? (yt ? `Официальный канал ${m.source.name}` : `Официальный источник: ${m.source.name}`)
    : (yt ? `${m.source.name}’ning rasmiy kanalidan` : `Rasmiy manba: ${m.source.name}`);
  // studiya/servis logotiplari (kino maydoni brands: ['marvel', 'disney-plus'] → images/brands/)
  const BRANDS = { marvel: ['marvel.svg', 'Marvel'], 'disney-plus': ['disney-plus-white.svg', 'Disney+'] };
  const logos = (m.brands || []).filter(b => BRANDS[b])
    .map(b => `<img class="mv-brand is-${b}" src="images/brands/${BRANDS[b][0]}" alt="${BRANDS[b][1]}" title="${BRANDS[b][1]}">`).join('');
  return `<a class="mv-official${logos ? ' has-brands' : ''}" id="mvOfficial" href="${esc(m.source.url || '#')}" target="_blank" rel="noopener">
    ${logos ? `<span class="mv-brands">${logos}</span>` : ''}
    <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>
    <span>${esc(text)}</span><i>✓</i></a>`;
}

/* «Rasmiy manba» belgisi faqat o'sha manbadagi video ochiq turganda ko'rinadi — boshqa tildagi
   versiya (masalan admin qo'shgan tarjima) rasmiy kanalniki deb ko'rinib qolmasin */
function syncOfficial(url) {
  const el = document.getElementById('mvOfficial');
  if (!el || !movie.source || !movie.source.url) return;
  const host = u => { try { return new URL(u).hostname.replace(/^(www|m)\./, '').replace('youtu.be', 'youtube.com'); } catch (e) { return ''; } };
  el.hidden = !!url && host(url) !== host(movie.source.url);
}

/* ---------- Guruh qismlari: «1-qism, 2-qism…» tugmalari ---------- */
// bo'limli seriallar (eps[i][2]: mavsum raqami yoki 'ep' | 'sb' | 'etc') — qism raqami bo'lim ichida sanaladi
const PART_SECS = PARTS.some(p => p.sec != null);
const secName = s => typeof s === 'number' ? (LANG === 'ru' ? `${s} сезон` : `${s}-mavsum`)
  : ({ ep: LANG === 'ru' ? 'Серии' : 'Qismlar', sb: LANG === 'ru' ? 'Сборники' : 'To‘plamlar', etc: LANG === 'ru' ? 'Другие серии' : 'Boshqa qismlar' })[s] || String(s);
const secNo = n => { const s = PARTS[n - 1].sec; let k = 0; for (let i = 0; i < n; i++) if (PARTS[i].sec === s) k++; return k; };
// Davomli filmlar (Temir Odam 1, 2, 3 — har biri alohida film): «N-qism» o'rniga filmning o'z nomi va posteri
const FILM_SERIES = !PART_SECS && PARTS.length > 1 &&PARTS.every(p => p.poster && (p.type === 'film' || group._film)) && new Set(PARTS.map(p => title(p))).size === PARTS.length;
const partLabel = n => {
  if (FILM_SERIES) return title(PARTS[n - 1]);
  const k = PART_SECS ? secNo(n) : n, one = LANG === 'ru' ? `${k} серия` : `${k}-qism`;
  return PART_SECS && PARTS[n - 1].sec != null ? `${secName(PARTS[n - 1].sec)}, ${one}` : one;
};
// qism tugmasida ixcham davomiylik: «1:55 soat» / «50 daq.» (matn tugmadan chiqib ketmasin)
const partDur = d => (d >= 60 ? `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')} ${LANG === 'ru' ? 'ч' : 'soat'}` : `${d} ${t('movie.min')}`);
const partBtn = (p, i, label) => `<a class="mv-part${i + 1 === partNo ? ' is-on' : ''}" href="${partUrl(i + 1)}"${i + 1 === partNo ? ' aria-current="true"' : ''}><b>${label}</b>${p.duration ? `<small>${partDur(p.duration)}</small>` : ''}</a>`;

function partsBarHTML() {
  if (!partNo) return '';
  if (FILM_SERIES) return `
    <div class="mv-parts is-films">
      <div class="mv-parts-head"><b>${LANG === 'ru' ? 'Все фильмы' : 'Barcha filmlar'}</b><span>${PARTS.length} ${LANG === 'ru' ? 'фильма' : 'ta film'}</span></div>
      <div class="mv-films">${PARTS.map((p, i) => { const tw = [p.hposter, p.cover, (typeof dzxPartKey === 'function' && dzxPartKey(title(p)) === dzxPartKey(title(group))) ? group.hposter : null, typeof dzxArt === 'function' ? dzxArt(p) : null, typeof dzxTwinWide === 'function' ? dzxTwinWide(p) : null].find(u => /image\.tmdb\.org/.test(u || '')); const img = tw ? String(tw).replace(/\/t\/p\/(?:w\d+|original)\//, '/t/p/w780/') : /^images\//.test(p.cover || '') ? p.cover : ''; return `<a class="mv-film${i + 1 === partNo ? ' is-on' : ''}" href="${partUrl(i + 1)}"${i + 1 === partNo ? ' aria-current="true"' : ''}><span class="mv-film-im">${img ? `<img src="${esc(img)}" alt="" loading="lazy" decoding="async">` : `<em>${+p.year > 1900 && +p.year < 2026 ? esc(p.year) : esc(title(p))}</em>`}</span><b>${esc(title(p))}</b>${p.year ? `<small>${esc(p.year)}${p.duration ? ` · ${durationText({ duration: p.duration })}` : ''}</small>` : ''}</a>`; }).join('')}</div>
    </div>`;
  return `
    <div class="mv-parts">
      <div class="mv-parts-head">
        <b>${LANG === 'ru' ? 'Серии' : 'Qismlar'}</b>
        <span>${esc(durationText(group))}</span>
      </div>
      ${PART_SECS ? [...new Set(PARTS.map(p => p.sec))].map(s => `
      <div class="mv-parts-sec">${esc(secName(s))} <small>${PARTS.filter(p => p.sec === s).length}</small></div>
      <div class="mv-parts-list">
        ${PARTS.map((p, i) => [p, i]).filter(([p]) => p.sec === s).map(([p, i], k) => partBtn(p, i, LANG === 'ru' ? `${k + 1} серия` : `${k + 1}-qism`)).join('')}
      </div>`).join('') : `
      <div class="mv-parts-list">
        ${PARTS.map((p, i) => partBtn(p, i, partLabel(i + 1))).join('')}
      </div>`}
    </div>`;
}

/* ---------- O'xshash kinolar ---------- */

/* Video tugaganda (js/ytplayer.js vpEndShow): serialda — keyingi qism, kinoda — o'xshash kinolar (birinchisi o'zi ochiladi).
   &auto=1 — keyingi sahifada pleyer o'zi boshlanadi (brauzer ruxsat bersa). 2026-11-26 */
function playerEnd(m) {
  if (!m) return null;
  const auto = h => h + (h.includes('?') ? '&' : '?') + 'play=1&auto=1';
  if (partNo && partNo < PARTS.length) {
    const p = PARTS[partNo], c = p.cover || '';
    const img = /ytimg\.com/.test(c) ? c.replace('maxresdefault', 'hqdefault') : c ? imgBig(c) : (wideCover(group) || imgSmall(group.poster) || '');
    return { next: { href: partUrl(partNo + 1).replace('&play=1', '') + '&play=1&auto=1', title: partLabel(partNo + 1), sub: title(group), img } };
  }
  const recs = playerRecs(m).slice(0, 6).map(r => ({ ...r, href: auto(r.href) }));
  return recs.length ? { recs } : null;
}

/* Pleyer pauzasidagi «Tavsiyalar» (js/ytplayer.js vpRecsMount): o'xshash kinolar, 16:9 rasm (gorizontal poster / muqova / o'z rasmi) */
function playerRecs(m) {
  if (!m) return [];
  const pad = n => String(n).padStart(2, '0');
  const dur = x => x.duration ? `${Math.floor(x.duration / 60)}:${pad(x.duration % 60)}:00` : '';
  const img = x => (x.hposter && !/dezocloud.uz/.test(x.hposter) ? x.hposter : null) || (x.cover ? imgBig(x.cover) : null) || imgSmall(x.poster) || '';
  return similarOf(m).slice(0, 12).map(x => ({ href: movieHref(x), img: img(x), title: title(x) + (x.year ? ` (${x.year})` : ''), dur: dur(x) }));
}

/* Bir kinoning nusxalari (2026-12-10): katalogda bitta film bir necha yozuvda bo'ladi (turli manba, tahlil sahifasi) —
   «Keyingi filmlar»da «Qasoskorlar: Abadiyat Jangi» ikki marta chiqardi. TMDB raqami va tozalangan nom bo'yicha bittasi qoladi;
   ochiq turgan kinoning boshqa nusxalari ham chiqmaydi. */
function dupKeys(x) {
  const name = String(title(x) || '').normalize('NFKC').toLowerCase()
    .replace(/\(.*?\)|\[.*?\]|【.*?】|<[^>]*>?/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return [x.tmdb && x.tmdb.id ? 't' + x.tmdb.id : '', name ? 'n' + name + '|' + (x.year || '') : ''].filter(Boolean);
}

function similarOf(m) {
  const seen = new Set(dupKeys(m));
  return MOVIES
    // faqat to'liq film qo'shilganlar (movie.html'da MOVIES to'liq — o'xshashlar orasidan filtrlaymiz)
    .filter(x => x.id !== m.id && (typeof hasFilm !== 'function' || hasFilm(x)))
    // kino sahifasida — faqat kinolar (tahlil videolari faqat tahlil sahifasida o'xshash bo'lib chiqadi)
    .filter(x => typeof isExtraVideo !== 'function' || isExtraVideo(x) === isExtraVideo(m))
    // bir xil olam (o'zbek kino, Marvel, DC) — janr mosligidan ham muhimroq
    .map(x => ({ x, score: x.genres.filter(g => m.genres.includes(g)).length + (m.franchise && x.franchise === m.franchise ? 3 : 0) }))
    .filter(o => o.score > 0)
    .sort((a, b) => b.score - a.score || (b.x.rating || 0) - (a.x.rating || 0))
    .filter(o => { const k = dupKeys(o.x); if (k.some(s => seen.has(s))) return false; k.forEach(s => seen.add(s)); return true; })
    .slice(0, 12)
    .map(o => o.x);
}

/* ---------- Qidiruv tizimlari uchun (Google, Yandex) ----------
   Sarlavha, tavsif, ijtimoiy tarmoq kartasi va schema.org Movie ma'lumoti — kino nomi bilan
   qidirganda aynan shu sahifa chiqishi uchun */
/* Boshqa nomlari (admin → teglar): odamlar kinoni turlicha qidiradi — "Qasoskorlar: Intiho",
   "Avengers: Endgame". Sahifada ko'rinadi va qidiruv tizimlariga ham beriladi */
function akaOf(m) {
  const own = [m.title.uz, m.title.ru].map(x => (x || '').toLowerCase());
  return [...new Set(m.tags || [])].filter(x => x && x.length > 2 && !own.includes(x.toLowerCase()) && !/^(marvel|dc)$/i.test(x));
}

function setMovieSeo(m) {
  // kino/<slug>.html — teglar (tavsif, schema.org, video) HTML'da tayyor; ustidan yozilmasin
  if (window.DZX_ID && LANG === 'uz' && !qp.has('part')) return;
  const name = title(m);
  const watch = watchStatus(m) === 'trailer'
    ? (LANG === 'ru' ? 'трейлер' : 'treyler')
    : (LANG === 'ru' ? 'смотреть онлайн' : 'onlayn ko‘rish');
  const aka = akaOf(m);
  const desc = `${name}${m.year ? ` (${m.year})` : ''} — ${watch}.${aka.length ? ` (${aka.join(', ')})` : ''} ${descOf(m)}`.slice(0, 300);
  const abs = p => p ? new URL(p, 'https://dezomax.uz/').href : '';
  const setMeta = (attr, key, val) => {
    let el = document.head.querySelector(`meta[${attr}="${key}"]`);
    if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
    el.setAttribute('content', val);
  };
  setMeta('name', 'description', desc);
  setMeta('property', 'og:title', document.title);
  setMeta('property', 'og:description', desc);
  setMeta('property', 'og:type', 'video.movie');
  setMeta('name', 'twitter:title', document.title);
  setMeta('name', 'twitter:description', desc);
  if (m.poster) { setMeta('property', 'og:image', abs(m.poster)); setMeta('name', 'twitter:image', abs(m.poster)); }

  const ld = {
    '@context': 'https://schema.org',
    '@type': m.type === 'serial' ? 'TVSeries' : 'Movie',
    name,
    alternateName: [m.title.uz, m.title.ru, ...aka].filter(x => x && x !== name),
    description: descOf(m),
    url: 'https://dezomax.uz/' + movieHref(m),
    ...(m.poster ? { image: abs(m.poster) } : {}),
    ...(m.year ? { datePublished: String(m.year) } : {}),
    ...(m.genres?.length ? { genre: m.genres.map(genreName) } : {}),
    ...(m.director ? { director: m.director.split(/,\s*/).map(n => ({ '@type': 'Person', name: n })) } : {}),
    ...(m.cast?.length ? { actor: m.cast.map(n => ({ '@type': 'Person', name: n })) } : {}),
    ...(m.duration && m.type !== 'serial' ? { duration: `PT${m.duration}M` } : {})
  };
  let s = document.getElementById('movieLd');
  if (!s) { s = document.createElement('script'); s.type = 'application/ld+json'; s.id = 'movieLd'; document.head.appendChild(s); }
  s.textContent = JSON.stringify(ld);
  // qidiruv uchun tayyor sahifasi bor kino — asosiy manzil o'sha (movie.html?id=N uning nusxasi)
  // /film/… sahifasida canonical'ni Worker to'liq bazadan qo'yadi — JS uni almashtirmaydi
  if (!partNo && !location.pathname.startsWith('/film/')) {
    let c = document.head.querySelector('link[rel="canonical"]');
    if (!c) { c = document.createElement('link'); c.rel = 'canonical'; document.head.appendChild(c); }
    c.href = ld.url;
    setMeta('property', 'og:url', ld.url);
  }
}

/* ---------- Sahifani chizish ---------- */

/* «Shorts» — shu kino haqidagi qisqa videolar (js/data-shorts.js; m — tools/fetch-studio-shorts.js bog'laydi).
   Fayl sahifa ochilgandan keyin, bo'sh vaqtda yuklanadi — kino sahifasi og'irlashmaydi; mos short bo'lmasa qator chiqmaydi */
function mountShorts(m) {
  const box = document.getElementById('mvShorts');
  if (!box) return;
  const draw = () => {
    const list = (typeof SHORTS !== 'undefined' ? SHORTS : []).filter(s => s && Array.isArray(s.m) && s.m.includes(m.id)).slice(0, 16);
    if (!list.length) return;
    box.querySelector('.shorts-row').innerHTML = list.map(s => `
      <a class="short-card" href="shorts.html#${s.id}" aria-label="${esc(s.t)}">
        <img src="https://i.ytimg.com/vi/${s.id}/oardefault.jpg" alt="" loading="lazy" decoding="async">
        ${ICONS.shorts.replace('<svg', '<svg class="short-ic"')}
        <span>${esc(s.t)}</span>
      </a>`).join('');
    box.hidden = false;
  };
  if (typeof SHORTS !== 'undefined') return draw();
  const v = (document.querySelector('script[src*="js/movie.js"]')?.getAttribute('src') || '').split('?')[1];
  const s = document.createElement('script');
  s.src = 'js/data-shorts.js' + (v ? '?' + v : '');
  s.onload = draw;
  (window.requestIdleCallback || setTimeout)(() => document.head.appendChild(s));
}

function renderMovie() {
  const page = document.getElementById('page');
  if (partRedirect) return;

  if (!movie) {
    // Telefon/brauzerda kinolar ro'yxatining eski nusxasi bo'lsa, yangi kino "topilmadi" chiqardi (sw.js darhol
    // saqlangan nusxani beradi, 2026-12-10). Bir marta: saqlangan ro'yxatni o'chirib, sahifani qayta ochamiz.
    const retryKey = 'dzx_nf_' + movieId;
    let tried = true;
    try { tried = !!sessionStorage.getItem(retryKey); sessionStorage.setItem(retryKey, '1'); } catch {}
    if (!tried && movieId && navigator.onLine !== false && window.caches) {
      caches.keys().then(names => Promise.all(names.map(n => caches.open(n).then(c => c.keys().then(reqs => Promise.all(
        reqs.filter(r => /\/js\/data-(site|home|rutube|channels)/.test(r.url)).map(r => c.delete(r))
      )))))).catch(() => {}).then(() => location.reload());
      return;
    }
    document.title = t('movie.notFound') + ' — DezoMax';
    page.innerHTML = `
      <div class="wrap" style="padding-top:calc(var(--header-h) + 80px)">
        <div class="empty">
          <div class="empty-icon">${ICONS.empty}</div>
          <h3>${t('movie.notFound')}</h3>
          <p><a class="chip" href="index.html" style="margin-top:14px;display:inline-block">${t('movie.backHome')}</a></p>
        </div>
      </div>`;
    return;
  }

  // kino/<slug>.html sarlavhasi qidiruv uchun yozilgan (tools/gen-pages.js) — o'zbekcha bo'lsa o'zgartirmaymiz
  if (!(window.DZX_ID && LANG === 'uz'))
  document.title = `${FILM_SERIES ? title(PARTS[partNo - 1]) : title(movie)}${partNo && !FILM_SERIES ? ` · ${partLabel(partNo)}` : ''}${movie.year ? ` (${movie.year})` : ''} — DezoMax`;
  setMovieSeo(movie);

  // Noma'lum maydonlar (yil, rejissyor, reyting) umuman ko'rsatilmaydi
  const info = [
    [t('movie.year'), movie.year],
    [t('movie.country'), countryOf(movie)],
    [partNo ? (LANG === 'ru' ? 'Серии' : 'Qismlar') : movie.type === 'serial' ? t('movie.seasons') : t('movie.duration'), durationText(partNo ? group : movie)],
    [t('movie.director'), movie.director],
    [LANG === 'ru' ? 'Сценарий' : 'Ssenariy', movie.writer],      // rasmiy kanal tavsifidan (tools/fetch-yt-meta.js)
    [t('movie.rating'), movie.rating ? movie.rating.toFixed(1) + ' / 10' : '']
  ].filter(([, v]) => v && v !== '—');

  // Faqat treyleri bor kinoda "Hozir ko'rish" emas — "Treylerni ko'rish" (foydalanuvchi aldanmasin)
  const watchSt = watchStatus(movie);

  const subTitle = [LANG === 'uz' ? movie.title.ru : movie.title.uz, movie.year]
    .filter(x => x && x !== title(movie)).join(' · ');

  // 5.0 maket (Desktop\index.html #/film): tepada poster + ma'lumot, pastda pleyer (chapda) va «Keyingi filmlar» (o'ngda)
  const ru = LANG === 'ru';
  const ic = d => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#B8EC4A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  const durT = durationText(partNo ? group : movie);
  const pills = [
    watchSt === 'uz' ? `<span class="m5-ok">${ICONS.play} ${t('watch.statusUz')}</span>` : '',
    watchSt === 'full' ? `<span class="m5-ok">${ICONS.play} ${t('watch.statusFull')}</span>` : '',
    watchSt === 'trailer' ? `<span>${t('watch.statusTrailer')}</span>` : '',
    movie.year ? `<span>${ic('<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M3 9h18M8 2v4M16 2v4"/>')}${ru ? 'Год' : 'Chiqqan'}: <b>${movie.year}</b></span>` : '',
    durT && durT !== '—' ? `<span>${ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>')}<b>${esc(durT)}</b></span>` : '',
    `<span>${esc(typeName(movie.type))}</span>`,
    movie.rating ? `<span class="m5-rt"><svg width="15" height="15" viewBox="0 0 24 24" fill="#F5C518"><path d="m12 2 3 6.5 7 .9-5.2 4.8 1.4 7L12 17.6l-6.2 3.6 1.4-7L2 9.4l7-.9z"/></svg><b>${movie.rating.toFixed(1)}</b></span>` : ''
  ].join('');
  const facts = info.filter(([k]) => ![t('movie.year'), t('movie.rating')].includes(k) && !(k === t('movie.duration') || k === t('movie.seasons') || k === 'Qismlar' || k === 'Серии'));
  const initials = n => String(n).split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const c1 = (movie.colors || ['#2FA84A'])[0];
  const cast = (movie.cast || []).slice(0, 14);
  const side = similarOf(movie);
  const tmW = (u, w) => String(u).replace(/(image\.tmdb\.org\/t\/p\/)(w\d+|original)\//, `$1${w}/`);
  const sideImg = x => {
    const yt = typeof youTubeId === 'function' ? youTubeId(x.video || x.trailer || '') : null;
    if (x.hposter) return [tmW(x.hposter, 'w500'), 0];
    if (x.cover) return [tmW(x.cover, 'w500'), 0];
    if (dzxArt(x)) return [tmW(dzxArt(x), 'w500'), 0];
    if (yt) return [`https://i.ytimg.com/vi/${yt}/hqdefault.jpg`, 0];
    const twin = dzxTwinWide(x);
    if (twin) return [tmW(twin, 'w500'), 0];
    // yotiq rasmi yo'q: tik poster ko'rsatilmaydi — xira fon ustida kino nomi
    return x.poster ? [imgSmall(x.poster) || x.poster, 1] : [null, 0];
  };
  const sideHTML = x => {
    const [img, tall] = sideImg(x);
    const [a1, a2] = x.colors || ['#17402B', '#06140C'];
    // TMDB rasmi — retina ekranda xira ko'rinmasin: brauzer w500 / w780 dan mosini oladi
    const set = img && /image\.tmdb\.org/.test(img) && !window.DZX_SLOW ? ` srcset="${esc(tmW(img, 'w500'))} 500w, ${esc(tmW(img, 'w780'))} 780w" sizes="(max-width: 900px) 50vw, 280px"` : '';
    const dur = durShort(x);
    return `<a class="m5-item" href="${movieHref(x)}"><span class="m5-thumb${tall ? ' is-tall' : ''}" style="background:linear-gradient(160deg,${esc(a1)},${esc(a2)})">${img && tall ? `<i class="m5-bg" style="background-image:url('${esc(img)}')"></i>` : ''}${img && !tall ? `<img src="${esc(img)}"${set} alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}${tall ? `<b class="m5-ttl">${esc(title(x))}</b>` : ''}${x.rating ? `<span class="m5-badge">★ ${x.rating.toFixed(1)}</span>` : ''}${dur ? `<span class="m5-dur">${dur}</span>` : ''}</span>
      <span class="m5-it"><b>${langTag(x)}${esc(title(x))}</b><small>${[x.year, typeName(x.type), x.genres[0] ? genreName(x.genres[0]) : ''].filter(Boolean).map(esc).join(' · ')}</small></span></a>`;
  };
  const sideBox = list => `<h3>${ru ? 'Смотрите также' : 'Keyingi filmlar'}</h3>${list.map(sideHTML).join('')}`;
  const desc = descOf(movie);
  const altTitle = [LANG === 'uz' ? movie.title.ru : movie.title.uz].filter(x => x && x !== title(movie))[0] || '';   // yil tabletkada   // ruscha Wikipedia matni keyin wikiDesc() orqali .mv-desc ga yoziladi

  page.innerHTML = `
  <div class="wrap m5">
    <div class="m5-head">
      <div class="m5-poster">${posterHTML(movie)}</div>
      <div class="m5-t">
        <h1 class="mv-title">${langTag(movie)}${esc(title(movie))}</h1>
        ${altTitle ? `<div class="mv-sub">${esc(altTitle)}</div>` : ''}
        ${akaOf(movie).length ? `<div class="mv-aka">${ru ? 'Также известен как' : 'Boshqa nomlari'}: ${esc(akaOf(movie).join(' · '))}</div>` : ''}
        <div class="m5-meta">${pills}</div>
        ${facts.length ? `<div class="m5-grid">${facts.map(([k, v]) => `<div><small>${esc(k)}</small><b>${esc(v)}</b></div>`).join('')}</div>` : ''}
        <div class="m5-genres">${movie.genres.map(g => `<a href="catalog.html?genre=${g}">${esc(genreName(g))}</a>`).join('')}</div>
        ${cast.length ? `<div class="m5-cast"><small>${t('movie.cast')}</small><div>${cast.map(c => `<a class="m5-actor" data-cast="${esc(c)}" href="search.html?q=${encodeURIComponent(c)}"><i style="background:linear-gradient(135deg,${esc(c1)},#0E7A5E)">${esc(initials(c))}</i>${esc(c)}</a>`).join('')}</div></div>` : ''}
        ${officialHTML(movie)}
      </div>
    </div>

    <div class="m5-yt">
      <div class="m5-main mv-watch" id="player">
        ${playerSectionHTML(movie)}
        <!-- Pleyer ostida (YouTube uslubi, 2026-11-30): nom → kichik statistika (ko'rishlar · layklar · sana) → chapda tugmalar (like/dislike, ulashish, ⋯) -->
        <div class="m5-info" style="--ic:${esc((movie.colors || ['#17402B'])[0])}">
        <h2 class="m5-vt">${langTag(movie)}${FILM_SERIES ? esc(title(PARTS[partNo - 1])) : esc(title(movie))}${partNo && !FILM_SERIES ? ` <span><em class="vt-dot">· </em>${partLabel(partNo)}</span>` : ''}</h2>
        <div class="mv-stats" id="mvStats"></div>
        <!-- telefon, YouTube ko'rinishi (2026-12-11): tugmalar, «Fikrlar» kartasi -->
        <div class="m5-acts"><div class="mv-social" id="mvSocial"></div><div class="mv-dl" id="mvDl" hidden></div></div>
        <button type="button" class="yt-com" id="ytCom" aria-expanded="false"><b>${ru ? 'Комментарии' : 'Fikrlar'} <small></small></b><span>${ru ? 'Оставьте комментарий' : 'Fikr qoldiring'}</span></button>
        </div>
        ${partNo && partNo < PARTS.length ? `<div class="mv-next-wrap"><a class="btn btn-primary mv-next" href="${partUrl(partNo + 1)}"><span>${ru ? 'Следующая серия' : (typeof FILM_SERIES !== 'undefined' && FILM_SERIES ? 'Keyingi film' : 'Keyingi qism')}: ${partLabel(partNo + 1)}</span>${ICONS.right}</a></div>` : ''}
        ${partsBarHTML()}
        <!-- tavsif sahifada ko'rsatilmaydi — «…yana» oynasida (2026-11-30) -->
      </div>
      <aside class="m5-side"${side.length ? '' : ' style="display:none"'}>${side.length ? sideBox(side) : ''}</aside>
    </div>

    <div class="ad-slot" data-ad-slot="movie"></div>

    ${stillsHTML(movie.stills || (group && group.stills) || [])}

    ${(movie.kw || (group && group.kw) || []).length ? `
    <section class="section">
      <div class="section-head"><i class="bar"></i><h2>${ru ? 'Теги' : 'Teglar'}</h2></div>
      <div class="cast-list mv-kw">
        ${(movie.kw || group.kw).map(k => `<a class="tag" href="search.html?q=${encodeURIComponent(k)}">#${esc(k)}</a>`).join('')}
      </div>
    </section>` : ''}

    <section class="section mv-comments" id="comments"></section>

    <section class="section shorts" id="mvShorts" hidden>
      <div class="section-head"><span class="shorts-head-ic">${ICONS.shorts}</span><h2>Shorts</h2>
        <a class="row-all" href="shorts.html">${t('row.seeAll')}</a></div>
      <div class="row shorts-row"></div>
    </section>
  </div>`;

  // «Fikrlar» kartasi bosilsa — izohlar shu karta ostida ochiladi
  page.querySelector('#ytCom')?.addEventListener('click', e => {
    const c = document.getElementById('comments'), b = e.currentTarget;
    if (!c) return;
    b.closest('.m5-info').after(c);
    b.setAttribute('aria-expanded', c.classList.toggle('is-open'));
  });
  const sideEl = page.querySelector('.m5-side');
  if (sideEl) sideEl._html = sideBox;
  bindStills(page);
  mountShorts(movie);
  if (typeof Ads !== 'undefined') Ads.fill(page);

  // Pleyer: birinchi manbani yuklaymiz, tablar orqali almashtiriladi
  const sources = sourcesOf(movie);
  if (sources.length) {
    const startLang = langsOf(movie).length ? pickLang(langsOf(movie)) : null;   // film — tanlangan tildagisi
    mountPlayer(startLang && sources[0].key === 'film' ? startLang.url : sources[0].url);
    syncOfficial(startLang ? startLang.url : movie.video);

    const tabs = [...document.querySelectorAll('.player-tabs .chip')];
    const flags = [...document.querySelectorAll('.player-lang')];
    const selectTab = btn => {
      tabs.forEach(x => x.classList.toggle('is-active', x === btn));
      mountPlayer(btn.dataset.src);
    };
    tabs.forEach(b => b.addEventListener('click', () => selectTab(b)));
    // bayroq bosilsa — film shu tilda (treyler ochiq turgan bo'lsa ham filmga qaytadi)
    flags.forEach(f => f.addEventListener('click', () => {
      flags.forEach(x => { x.classList.toggle('is-active', x === f); x.setAttribute('aria-pressed', x === f); });
      try { localStorage.setItem(AUDIO_KEY, f.dataset.lang); } catch (e) {}
      const film = tabs.find(x => x.dataset.key === 'film');
      if (film) film.dataset.src = f.dataset.src;
      // film ko'rilayotgan bo'lsa — DezoCloud videosi joyida almashadi (vaqt saqlanadi), aks holda pleyer qayta quriladi
      const dcTok = (f.dataset.src.match(/^https?:\/\/(?:www\.)?dezocloud\.uz\/s\/([\w-]+)/i) || [])[1];
      const filmOn = !film || film.classList.contains('is-active');
      if (dcTok && filmOn && /dezocloud\.uz\/(s|v)\//.test(window.dzxNowUrl || '') && typeof vpSwapSrc === 'function' && vpSwapSrc(`https://dezocloud.uz/v/${dcTok}`)) window.dzxNowUrl = f.dataset.src;
      else if (film) selectTab(film); else mountPlayer(f.dataset.src);
      syncOfficial(f.dataset.src);
    }));
  }

  // RuTube'dagi til videolari (🇷🇺 Русский ...) — js/rutube.js; faqat shu filmning o'z kaliti (movie:<id>)
  if (typeof rtBind === 'function') {
    rtBind(document, { key: `movie:${movie.id}`, box: document.getElementById('playerBox'), title: title(movie), onBack: sources.length ? () => mountPlayer(window.dzxNowUrl) : null });
  }

  // telefonga yuklab olish (faqat ilovada, js/offline.js)
  if (typeof mountOfflineButton === 'function') mountOfflineButton(document.getElementById('mvDl'), group || movie, partNo, movie.video, partNo ? partLabel(partNo) : '');

  // like/dislike, ulashish va izohlar (js/social.js)
  if (typeof initSocial === 'function') initSocial(group || movie, partNo, {
    addedAt: (partNo && PARTS[partNo - 1].addedAt) || movie.addedAt || null,
    title: title(movie) + (partNo ? ` · ${partLabel(partNo)}` : ''),
    // tavsif va ma'lumotlar «…yana» oynasida (ruscha tavsif Wikipedia'dan kelishi mumkin — ochilganda olinadi)
    desc: () => (LANG === 'ru' && wikiText) || descOf(movie),
    info,
    year: movie.year || null,
    // YouTube'dagi ko'rishlar, layklar va izohlar ham qo'shiladi (film YouTube'da bo'lsa — film, aks holda treyler)
    video: movie.video || movie.trailer || ''
  });

  // ?play=1 bo'lsa pleyerga o'tamiz
  if (qp.get('play')) {
    // tepadagi blok yashirilgan (html.mv-play) — pleyer o'zi sahifa boshida, aylantirish shart emas
    // tugash ekranidan kelgan (&auto=1) — pleyerni o'zi boshlaymiz; brauzer ovozli avtoijroga ruxsat bermasa, muqova qoladi
    if (qp.get('auto')) setTimeout(() => document.querySelector('#player #ytpCover:not([hidden]), #player #vpCover:not([hidden])')?.click(), 700);
  }
}

/* ---------- Kinodan lavhalar (admin'da qo'shilgan suratlar: m.stills) ----------
   Gorizontal lenta; bosilsa — to'liq ekranda (chap/o'ng, Esc). Yengil: blur va animatsiyasiz. */
function stillsHTML(list) {
  if (!list.length) return '';
  return `
    <section class="section">
      <div class="section-head"><i class="bar"></i><h2>${LANG === 'ru' ? 'Кадры из фильма' : 'Kinodan lavhalar'}</h2></div>
      <div class="mv-stills">
        ${list.map((u, i) => `<button class="mv-still" type="button" data-still="${i}" data-src="${esc(u)}"><img src="${esc(u)}" alt="${esc(title(movie))} — ${i + 1}" loading="lazy" decoding="async"></button>`).join('')}
      </div>
    </section>`;
}

function bindStills(root) {
  const btns = [...root.querySelectorAll('.mv-still')];
  if (!btns.length) return;
  const srcs = btns.map(b => b.dataset.src);
  let box = null, i = 0;
  const show = n => { i = (n + srcs.length) % srcs.length; box.querySelector('img').src = srcs[i]; box.querySelector('.mv-lb-n').textContent = `${i + 1} / ${srcs.length}`; };
  const key = e => { if (e.key === 'Escape') close(); else if (e.key === 'ArrowRight') show(i + 1); else if (e.key === 'ArrowLeft') show(i - 1); };
  const close = () => { box.remove(); box = null; document.removeEventListener('keydown', key); document.documentElement.style.overflow = ''; };
  btns.forEach(b => b.addEventListener('click', () => {
    box = document.createElement('div');
    box.className = 'mv-lb';
    box.innerHTML = `<img alt=""><button class="mv-lb-x" aria-label="Yopish">${ICONS.close}</button>
      ${srcs.length > 1 ? `<button class="mv-lb-p" aria-label="Oldingi">${ICONS.left}</button><button class="mv-lb-nx" aria-label="Keyingi">${ICONS.right}</button>` : ''}<span class="mv-lb-n"></span>`;
    box.addEventListener('click', e => {
      if (e.target.closest('.mv-lb-p')) show(i - 1);
      else if (e.target.closest('.mv-lb-nx')) show(i + 1);
      else if (e.target === box || e.target.closest('.mv-lb-x')) close();
    });
    document.body.appendChild(box);
    document.documentElement.style.overflow = 'hidden';
    document.addEventListener('keydown', key);
    show(+b.dataset.still);
  }));
}

/* ---------- Kutubxona kinolari: ruscha tavsif Wikipedia'dan (sahifa ochilganda) ----------
   js/data-lib2.js dagi kinolarning tavsifi faylga yozilmagan (hajmni kichik tutish uchun) —
   rus tilida ko'rilganda maqolaning birinchi jumlalari to'g'ridan-to'g'ri ru.wikipedia'dan olinadi. */
let wikiText = null;
async function wikiDesc() {
  if (!movie || !movie.wiki || LANG !== 'ru') return;
  try {
    if (wikiText === null) {
      const r = await fetch('https://ru.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1' +
        '&prop=extracts&exintro=1&explaintext=1&titles=' + encodeURIComponent(movie.wiki));
      const p = (await r.json()).query?.pages?.[0];
      const para = String(p?.extract || '').split('\n')[0].replace(/́/g, '').replace(/\s*\([^()]*\)/g, '').replace(/\s+/g, ' ').trim();
      wikiText = (para.match(/[^.!?]+[.!?]+/g) || [para]).slice(0, 3).join('').trim();
    }
    const box = document.querySelector('.mv-desc');
    if (box && wikiText && LANG === 'ru') box.textContent = wikiText;
  } catch (e) { wikiText = ''; }
}

/* ---------- Sahifa tepasida fon treyler ----------
   Ovozsiz, xira, takrorlanib turadi — matn va tugmalarga xalaqit bermaydi (sichqoncha/barmoq unga tegmaydi).
   Pastdagi pleyer ishga tushirilganda to'xtatiladi. Harakat kamaytirilgan yoki trafik tejash rejimida — yo'q. */
function mountBgTrailer() {
  const hero = document.querySelector('.mv-hero');
  const id = movie && typeof youTubeId === 'function' ? youTubeId(movie.trailer) : null;
  if (!hero || !id || hero.querySelector('.mv-hero-clip')) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData) return;

  const clip = document.createElement('div');
  clip.className = 'mv-hero-clip';
  clip.setAttribute('aria-hidden', 'true');
  const params = 'autoplay=1&mute=1&controls=0&loop=1&playlist=' + id + '&start=15&playsinline=1&rel=0' +
    '&modestbranding=1&iv_load_policy=3&disablekb=1&fs=0&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
  clip.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?${params}" tabindex="-1"
    allow="autoplay; encrypted-media" referrerpolicy="strict-origin-when-cross-origin" title=""></iframe>`;
  hero.querySelector('.mv-hero-bg').after(clip);
  // faqat video haqiqatan o'ynay boshlaganda sekin paydo bo'ladi (avtoijro to'silsa — YouTube'ning
  // qizil tugmasi ko'rinib qolmasin, fon umuman chiqmaydi)
  const frame = clip.querySelector('iframe');
  let heard = false;          // YouTube'dan birorta holat xabari keldimi
  const onMsg = e => {
    if (e.source !== frame.contentWindow) return;
    let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch { return; }
    if (!/infoDelivery|initialDelivery|onStateChange/.test(d?.event || '')) return;
    heard = true;
    const st = d?.info?.playerState ?? (d?.event === 'onStateChange' ? d.info : undefined);
    if (st === 1 && !clip.classList.contains('is-on')) setTimeout(() => clip.classList.add('is-on'), 600);
  };
  window.addEventListener('message', onMsg);
  frame.addEventListener('load', () => {
    // YouTube holat xabarlarini yuborishi uchun «tinglayapman» deymiz (bir necha marta — iframe ichi kech tayyor bo'lishi mumkin)
    const ping = () => frame.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 'mvbg' }), '*');
    ping(); setTimeout(ping, 500); setTimeout(ping, 1500); setTimeout(ping, 3000);
    // xabar almashinuvi umuman ishlamaydigan muhitda — kutib, baribir sekin ko'rsatamiz
    setTimeout(() => { if (!heard) clip.classList.add('is-on'); }, 5000);
    setTimeout(() => { if (heard && !clip.classList.contains('is-on')) { clip.remove(); window.removeEventListener('message', onMsg); } }, 12000);
  });

  // asosiy pleyer bosilsa — fon treyler to'xtaydi va yo'qoladi
  const stop = () => {
    const f = clip.querySelector('iframe');
    f?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }), '*');
    clip.classList.remove('is-on');
    setTimeout(() => clip.remove(), 900);
    document.removeEventListener('pointerdown', onDown, true);
  };
  const onDown = e => { if (e.target.closest('#playerBox, .player-tabs, .mv-actions a[href="#player"]')) stop(); };
  document.addEventListener('pointerdown', onDown, true);
}

/* ---------- Davom ettirish: qayerda to'xtagani ----------
   To'liq film o'ynayotganda har 10 soniyada joyi saqlanadi (dezomax_last_watch) va ilovaga beriladi —
   telefon bosh ekranidagi «Davom ettirish» vidjeti (native DzxWidget plagini). &t=SONIYA bilan ochilsa —
   o'sha joydan davom etadi. */
const LAST_WATCH_KEY = 'dezomax_last_watch';
const WATCH_HISTORY_KEY = 'dezomax_watch_history';   // js/app.js — «Ko'rishni davom ettiring» qatori
function nowPlaying() {
  try {
    if (typeof vpActive !== 'undefined' && vpActive && vpActive.video) {
      const v = vpActive.video;
      return { cur: v.currentTime || 0, dur: v.duration || 0, playing: !v.paused, seek: s => { v.currentTime = s; } };
    }
    if (typeof ytActive !== 'undefined' && ytActive && ytActive.player && ytActive.player.getCurrentTime) {
      const p = ytActive.player;
      return { cur: p.getCurrentTime() || 0, dur: p.getDuration() || 0, playing: p.getPlayerState() === 1, seek: s => p.seekTo(s, true) };
    }
  } catch {}
  return null;
}
function trackWatch() {
  if (!group || !movie || !hasFilm(movie)) return;
  let resumeAt = Math.max(0, Math.floor(+qp.get('t') || 0)), lastSaved = 0, tries = 0;
  // «Ko'rishni davom ettiring» kartasi ?t= siz eski havola bilan saqlangan bo'lsa — joy tarixdan olinadi
  if (!resumeAt) {
    try {
      const h = JSON.parse(localStorage.getItem(WATCH_HISTORY_KEY) || '[]').find(x => x && x.id === group.id && (x.part || 0) === (partNo || 0));
      if (h && !h.done && h.t > 30) resumeAt = Math.floor(h.t);
    } catch {}
  }
  const abs = p => p ? new URL(p, document.baseURI).href : '';
  setInterval(() => {
    if (window.dzxNowUrl !== movie.video) return;
    const n = nowPlaying();
    if (!n || !n.playing) return;
    // davomiylik hali noma'lum (metama'lumot yuklanmagan) — kutamiz; aks holda joy yo'qolib, kino boshidan boshlanardi.
    // Ba'zi pleyerlar boshidagi sakrashni e'tiborsiz qoldiradi — joyiga yetguncha bir necha marta urinamiz.
    if (resumeAt) {
      if (!(n.dur > 0) || !isFinite(n.dur)) return;
      if (n.dur <= resumeAt + 5 || Math.abs(n.cur - resumeAt) < 4 || tries >= 8) { resumeAt = 0; return; }
      tries++;
      n.seek(resumeAt);
      return;
    }
    if (n.dur < 300 || n.cur < 30 || Date.now() - lastSaved < 10000) return;
    lastSaved = Date.now();
    const done = n.cur > n.dur - 90;              // oxirigacha ko'rildi — vidjetdan olinadi
    const data = {
      id: group.id, part: partNo || 0,
      title: title(group) + (partNo ? ` · ${partLabel(partNo)}` : ''),
      poster: abs(wideCover(movie) || movie.poster || group.poster),
      wide: !!wideCover(movie),
      t: Math.floor(n.cur), dur: Math.floor(n.dur), done, at: Date.now(),
      path: groupPath(group, `${partNo ? `part=${partNo}&` : ''}play=1&t=${Math.floor(n.cur)}`),
    };
    try { localStorage.setItem(LAST_WATCH_KEY, JSON.stringify(data)); } catch {}
    // bosh sahifadagi «Ko'rishni davom ettiring» qatori uchun — oxirgi 20 ta (oxirigacha ko'rilgani olib tashlanadi)
    try {
      const key = `${data.id}:${data.part}`;
      let hist = JSON.parse(localStorage.getItem(WATCH_HISTORY_KEY) || '[]').filter(x => x && `${x.id}:${x.part}` !== key && x.id !== data.id);
      if (!done) hist.unshift(data);
      localStorage.setItem(WATCH_HISTORY_KEY, JSON.stringify(hist.slice(0, 20)));
    } catch {}
    try { window.Capacitor?.Plugins?.DzxWidget?.setContinue(data); } catch {}
  }, 1000);
}

/* ---------- Ishga tushirish ---------- */

renderMovie();
wikiDesc();
mountBgTrailer();
trackWatch();
document.getElementById('year').textContent = new Date().getFullYear();

document.addEventListener('langchange', () => {
  renderMovie();
  wikiDesc();
  mountBgTrailer();
  applyI18n();
});

// ro'yxat to'liq bo'ldi — «Keyingi filmlar» (o'xshashlar) butun katalogdan
document.addEventListener('dzx:full', () => {
  const box = document.querySelector('#page .m5-side');
  if (!movie || !box || typeof box._html !== 'function') return;
  const side = similarOf(movie);
  if (side.length) { box.innerHTML = box._html(side); box.style.display = ''; }
});
}

if (window.dzxData && !dzxData.has(movieId)) {
  // bo'lak kelguncha joy band (sahifa sakramasin)
  document.getElementById('page').innerHTML = '<div style="min-height:100vh"></div>';
  const go = () => dzxMovieMain();
  dzxData.need([movieId]).then(go, go);
} else dzxMovieMain();

/* Aktyorlar suratlari (2026-11-19): js/cast-photos-<k>.json (tools/fetch-cast-photos.js, TMDB) — faqat kerakli bo'laklar yuklanadi.
   Surat topilmasa — avvalgidek bosh harflar. */
(function () {
  const N = 16, got = {};
  const shard = s => { let x = 2166136261; for (const c of s) { x ^= c.codePointAt(0); x = Math.imul(x, 16777619) >>> 0; } return x % N; };
  const ver = (document.querySelector('script[src*="movie.js"]')?.src.split('?')[1]) || '';
  const load = k => got[k] || (got[k] = fetch(`js/cast-photos-${k}.json${ver ? '?' + ver : ''}`).then(r => r.ok ? r.json() : {}, () => ({})));
  function fill() {
    document.querySelectorAll('.m5-actor[data-cast]:not([data-ph])').forEach(a => {
      a.dataset.ph = '1';
      const n = a.dataset.cast;
      load(shard(n)).then(map => {
        const p = map[n];
        if (!p) return;
        const img = new Image();
        img.alt = ''; img.decoding = 'async';   // loading=lazy emas: DOMdan tashqaridagi rasm lazy bo'lsa umuman yuklanmaydi
        img.onload = () => { const i = a.querySelector('i'); if (i) { i.textContent = ''; i.style.background = 'none'; i.appendChild(img); a.classList.add('has-ph'); } };
        img.src = 'https://image.tmdb.org/t/p/w185' + p;
      });
    });
  }
  let q = 0;   // bir kadrda bir marta (pleyer vaqti har soniya o'zgaradi)
  new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; fill(); }); }).observe(document.documentElement, { childList: true, subtree: true });
  fill();
})();

/* ============================================================
   Mini-pleyer (2026-11-19): kino ko'rilayotganda boshqa sahifaga o'tilsa video to'xtamaydi.
   Sahifa almashmaydi — yangi sahifa ustiga to'liq ekranli <iframe> da ochiladi, pleyer esa o'sha joyida
   qoladi, faqat burchakdagi kichik oynaga aylanadi (pleyer DOM'da ko'chirilmaydi — YouTube/video qayta yuklanmaydi).
   ⤢ — kinoga qaytish, × — yopish (video to'xtaydi, ochiq sahifa odatdagidek davom etadi).
   Boshqa kino sahifasi ochilsa — odatdagi o'tish (eski video to'xtaydi).
   ============================================================ */
(function () {
  if (window.top !== window) return;
  const isFilmPage = u => /\/movie\.html$/i.test(u.pathname) || (/\/kino\/[^/]+\.html$/i.test(u.pathname) && !/\/index\.html$/i.test(u.pathname));
  let frameStarted = false, shell = null, bar = null, movieUrl = '', movieTitle = '';
  // YouTube/RuTube pleyeri (iframe) bosilgan bo'lsa — o'ynayapti deb hisoblanadi
  window.addEventListener('blur', () => {
    const a = document.activeElement, box = document.getElementById('playerBox');
    if (a && a.tagName === 'IFRAME' && box && box.contains(a)) frameStarted = true;
  });
  const playing = () => {
    const box = document.getElementById('playerBox');
    if (!box) return false;
    const v = box.querySelector('video');
    if (v) return !v.paused && !v.ended;
    return !!box.querySelector('iframe') && frameStarted;
  };
  function syncTop() {
    try {
      const w = shell.contentWindow, u = new URL(w.location.href);
      if (isFilmPage(u)) { location.href = u.href; return; }      // boshqa kino — odatdagi o'tish
      history.replaceState({ dzxShell: 1 }, '', u.href);
      document.title = shell.contentDocument.title || document.title;
    } catch { /* boshqa domen */ }
  }
  function enter(url) {
    movieUrl = location.href; movieTitle = document.title;
    shell = document.createElement('iframe');
    shell.id = 'dzxShell'; shell.title = 'DezoMax';
    shell.src = url;
    shell.addEventListener('load', syncTop);
    document.body.appendChild(shell);
    document.body.classList.add('dzx-mini');
    bar = document.createElement('div');
    bar.className = 'dzx-mini-bar';
    bar.innerHTML = `<button type="button" data-mini="open" aria-label="${LANG === 'ru' ? 'Вернуться к фильму' : 'Kinoga qaytish'}"><svg viewBox="0 0 24 24"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg></button>`
      + `<button type="button" data-mini="close" aria-label="${LANG === 'ru' ? 'Закрыть' : 'Yopish'}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`;
    document.getElementById('playerBox').appendChild(bar);
    history.pushState({ dzxShell: 1 }, '', url);
  }
  function leave(go) {
    if (!shell) return;
    if (go === 'close') {
      let u = location.href;
      try { u = shell.contentWindow.location.href; } catch {}
      location.href = u;                        // video to'xtaydi, ochiq sahifa to'liq yuklanadi
      return;
    }
    shell.remove(); bar && bar.remove(); shell = bar = null;
    document.body.classList.remove('dzx-mini');
    history.replaceState(null, '', movieUrl);
    document.title = movieTitle;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-mini]');
    if (b) { e.preventDefault(); e.stopPropagation(); leave(b.dataset.mini); return; }
    if (shell || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    // [data-back] — haqiqiy «Ortga»: mini-pleyer ushlab olsa, pastdagi history.back() uni darrov yopib, sahifa joyida qolardi
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download') || a.hasAttribute('data-back') || a.closest('#playerBox')) return;
    let u; try { u = new URL(a.href, location.href); } catch { return; }
    if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search) || isFilmPage(u)) return;
    if (!playing()) return;
    e.preventDefault();
    enter(u.href);
  }, true);
  // «Orqaga»: iframe tarixi tugagach — kinoga qaytadi
  window.addEventListener('popstate', () => { if (shell) leave('open'); });
})();

/* Ortga tugmasi (faqat ikonka, 2026-11-30): saytning o'zidan kelingan bo'lsa — oldingi sahifaga, aks holda bosh sahifaga */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-back]');
  if (!b || e.ctrlKey || e.metaKey) return;
  let same = false;
  try { same = !!document.referrer && new URL(document.referrer).origin === location.origin; } catch (_) {}
  if (same && history.length > 1) { e.preventDefault(); history.back(); }
});

/* ---------- Telefon/ilova: nom ostidan pastga tortilsa — pleyer butun ekranda, tik holatda (2026-11-30) ----------
   Video o'rtada, orqasida kinoning xira (blur) rasmi. Chiqish: ekranni yuqoriga/pastga tortish, ‹ tugmasi yoki telefonning «Orqaga» tugmasi.
   Faqat CSS bilan joylashadi — pleyer (iframe/video) qayta yuklanmaydi, ijro davom etadi. */
(function () {
  const touch = matchMedia('(pointer: coarse) and (max-width: 900px)');   // fon rasmi (--pbg) — playerSectionHTML'da .pbox-in ga yoziladi
  const root = document.documentElement;
  const isOn = () => root.classList.contains('pv-imm');
  function enter() {
    const box = document.querySelector('.pbox-in');
    if (isOn() || !box) return;
    root.classList.add('pv-imm');
    try { history.pushState({ dzxImm: 1 }, ''); } catch (_) {}
  }
  function exit(fromPop) {
    if (!isOn()) return;
    root.classList.remove('pv-imm');
    if (!fromPop && history.state && history.state.dzxImm) history.back();
  }
  window.addEventListener('popstate', () => { if (isOn()) exit(true); });

  // tortish: nom / statistika / tugmalar qatoridan pastga (sahifa eng tepada bo'lsa)
  let y0 = null, x0 = 0, armed = false;
  const START = '.m5-vt, #mvStats, .m5-acts';
  document.addEventListener('touchstart', e => {
    y0 = null; armed = false;
    if (!touch.matches || e.touches.length !== 1) return;
    const t = e.touches[0];
    if (isOn() ? !e.target.closest('.pbox-in') || e.target.closest('#playerBox') : !e.target.closest(START) || scrollY > 8) return;
    y0 = t.clientY; x0 = t.clientX;
  }, { passive: true });
  document.addEventListener('touchmove', e => {
    if (y0 === null) return;
    const t = e.touches[0], dy = t.clientY - y0, dx = t.clientX - x0;
    if (!armed && Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx) * 1.3 && (isOn() || dy > 0)) armed = true;
    if (armed && e.cancelable) e.preventDefault();   // sahifa/chetdagi «cho'zilish» effekti bo'lmasin
  }, { passive: false });
  document.addEventListener('touchend', e => {
    if (y0 === null || !armed) { y0 = null; return; }
    const dy = e.changedTouches[0].clientY - y0;
    y0 = null;
    if (Math.abs(dy) < 70) return;
    if (isOn()) exit(); else if (dy > 0) enter();
  });

  // ‹ tugmasi: to'liq ekranli rejimda — avval undan chiqadi
  document.addEventListener('click', e => {
    if (isOn() && e.target.closest('.pbox-in [data-back]')) { e.preventDefault(); e.stopImmediatePropagation(); exit(); }
  }, true);
})();

/* To'liq ekranli tik rejimdagi tugmalar (YouTube uslubi, 2026-11-30):
   tepada — ⌄ (chiqish), kino nomi; pastda — yoqdi, yoqmadi, izohlar, saqlash, ⋯ va o'ngda keyingi film.
   Hammasi sahifadagi asl tugmalarni bosadi (bitta mantiq — holat ham bir xil) */
(function () {
  const root = document.documentElement;
  const ru = () => LANG === 'ru';
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const SI = typeof SOC_ICONS !== 'undefined' ? SOC_ICONS : {};
  const IC = {
    down: svg('<path d="M6 9l6 6 6-6"/>'),
    up: SI.up || '', dis: SI.down || '', share: SI.share || '',
    com: DZ_IC.comment,
    save: DZ_IC.save,
    dots: DZ_IC.more,
    dl: svg('<path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/>'),
    flag: svg('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>')
  };
  const $ = s => document.querySelector(s);
  const T = (uz, r) => (ru() ? r : uz);
  function draw() {
    const box = $('.pbox-in');
    if (!box) return;
    if (!box.querySelector('.pv-top')) {
      box.insertAdjacentHTML('beforeend', '<div class="pv-ui pv-top"></div><div class="pv-ui pv-bot"></div><div class="pv-ui pv-mid"></div><div class="pv-ui pv-pop" hidden></div>');
      box.addEventListener('click', onClick);
    }
    const like = $('#mvSocial [data-rate="1"]'), dis = $('#mvSocial [data-rate="-1"]');
    const saved = typeof isFav === 'function' && typeof movieId !== 'undefined' ? isFav(movieId) : false;
    // nom — til belgisisiz (aks holda «UZIztopar…» bo'lib yopishadi)
    const vt = $('.m5-vt')?.cloneNode(true);
    vt?.querySelector('.dz-lg')?.remove();
    const next = $('.m5-side .m5-item');
    const nextImg = next && next.querySelector('img');
    const on = el => (el && el.classList.contains('is-on') ? ' is-on' : '');
    box.querySelector('.pv-top').innerHTML =
      `<button type="button" class="pv-b pv-exit" data-pv="exit" aria-label="${T('Yig‘ish', 'Свернуть')}">${IC.down}</button>` +
      `<div class="pv-t"><b>${esc(vt?.textContent.trim() || '')}</b><small>DezoMax</small></div>`;
    // o'rtadagi ⏮ ⏭: qismli serialda — oldingi/keyingi qism, kinoda — keyingi film
    const parts = [...document.querySelectorAll('.mv-part, .mv-film')], cur = parts.findIndex(a => a.classList.contains('is-on'));
    const prevUrl = cur > 0 ? parts[cur - 1].getAttribute('href') : '';
    const nextUrl = cur > -1 && parts[cur + 1] ? parts[cur + 1].getAttribute('href') : next ? next.getAttribute('href') : '';
    const skip = (url, cls, path, label) => url ? `<a class="pv-skip ${cls}" href="${url}" aria-label="${label}">${svg(path)}</a>` : `<span class="pv-skip ${cls} is-off" aria-hidden="true">${svg(path)}</span>`;
    box.querySelector('.pv-mid').innerHTML =
      skip(prevUrl, 'is-prev', '<path d="M6 5h2v14H6zM19 5v14L9 12z"/>', T('Oldingi', 'Предыдущее')) +
      skip(nextUrl, 'is-next', '<path d="M16 5h2v14h-2zM5 5l10 7-10 7z"/>', T('Keyingi', 'Следующее'));
    box.querySelector('.pv-bot').innerHTML =
      `<button type="button" class="pv-b${on(like)}" data-pv="like" aria-label="${T('Yoqdi', 'Нравится')}">${IC.up}</button>` +
      `<button type="button" class="pv-b${on(dis)}" data-pv="dislike" aria-label="${T('Yoqmadi', 'Не нравится')}">${IC.dis}</button>` +
      `<button type="button" class="pv-b" data-pv="com" aria-label="${T('Izohlar', 'Комментарии')}">${IC.com}</button>` +
      `<button type="button" class="pv-b${saved ? ' is-on' : ''}" data-pv="save" aria-label="${T('Saqlash', 'Сохранить')}">${IC.save}</button>` +
      `<button type="button" class="pv-b" data-pv="more" aria-label="${T('Yana', 'Ещё')}">${IC.dots}</button>` +
      (next ? `<a class="pv-next" href="${next.getAttribute('href')}" aria-label="${T('Keyingi film', 'Следующий фильм')}">${nextImg ? `<img src="${nextImg.getAttribute('src')}" alt="">` : ''}</a>` : '');
  }
  function exitImm() {
    if (history.state && history.state.dzxImm) history.back(); else root.classList.remove('pv-imm');
  }
  function onClick(e) {
    const pop = $('.pv-pop');
    const b = e.target.closest('[data-pv]');
    if (document.querySelector('.player-wrap.vp-menu-open') && !e.target.closest('#vpMenu, #vpGear')) $('#vpGear')?.click();   // ⚙ oynasi: tashqarisi bosilsa yopiladi
    if (!b) { if (pop && !pop.hidden && !e.target.closest('.pv-pop')) pop.hidden = true; return; }
    e.stopPropagation();
    const k = b.dataset.pv;
    if (k !== 'more' && pop) pop.hidden = true;
    if (k === 'exit') exitImm();
    else if (k === 'like') $('#mvSocial [data-rate="1"]')?.click();
    else if (k === 'dislike') $('#mvSocial [data-rate="-1"]')?.click();
    else if (k === 'save') $('#socMoreMenu [data-more="fav"]')?.click();
    else if (k === 'com') { exitImm(); if (!$('#comments.is-open')) $('#ytCom')?.click(); setTimeout(() => $('#comments')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350); }
    else if (k === 'more') {
      pop.innerHTML =
        `<button type="button" data-pv="share">${IC.share}<span>${T('Ulashish', 'Поделиться')}</span></button>` +
        `<button type="button" data-pv="dl">${IC.dl}<span>${T('Yuklab olish', 'Скачать')}</span></button>` +
        `<button type="button" data-pv="report">${IC.flag}<span>${T('Shikoyat qilish', 'Пожаловаться')}</span></button>`;
      pop.hidden = !pop.hidden;
    }
    else if (k === 'share') {
      const url = location.href.replace(/[?&](play|auto)=1/g, '');
      if (navigator.share) navigator.share({ title: document.title, url }).catch(() => {});
      else $('#socShare')?.click();
    }
    else if (k === 'dl') $('#socMoreMenu [data-more="dl"]')?.click();
    else if (k === 'report') $('#socMoreMenu [data-more="report"]')?.click();
    if (k === 'like' || k === 'dislike' || k === 'save') setTimeout(draw, 80);
  }
  // tik rejimda pastki o'ng burchakdagi tugma — ekranni yig'ish (YouTube kabi)
  document.addEventListener('click', e => {
    if (!root.classList.contains('pv-imm') || !e.target.closest('#vpFs')) return;
    e.preventDefault(); e.stopImmediatePropagation(); exitImm();
  }, true);
  new MutationObserver(() => {
    if (root.classList.contains('pv-imm')) draw();
    else { const p = $('.pv-pop'); if (p) p.hidden = true; }
  }).observe(root, { attributes: true, attributeFilter: ['class'] });
})();

/* Ovoz tili — pleyerning ⚙ sozlamalar menyusida (2026-12-01): pleyer ustidagi bayroqlar sozlamalar tugmasi bilan ustma-ust tushardi.
   Sahifadagi asl .player-lang tugmalari (yashirin) bosiladi — til almashish mantig'i o'zgarmaydi. */
(function () {
  const ru = () => LANG === 'ru';
  function inject() {
    const pb = document.getElementById('playerBox');
    const menu = pb && pb.querySelector('#vpMenu');
    const langs = [...document.querySelectorAll('.pbox-langs .player-lang')];
    if (!menu || langs.length < 2) return;
    let sec = menu.querySelector('.vp-lang-sec');
    if (!sec) {
      sec = document.createElement('div');
      sec.className = 'vp-menu-sec vp-lang-sec';
      menu.insertBefore(sec, menu.firstChild);
      sec.addEventListener('click', e => {
        const b = e.target.closest('[data-vlang]');
        if (!b) return;
        e.stopPropagation();
        const src = langs.find(x => x.dataset.lang === b.dataset.vlang) || document.querySelector(`.player-lang[data-lang="${b.dataset.vlang}"]`);
        if (src) src.click();
        draw();
      });
    }
    function draw() {
      const all = [...document.querySelectorAll('.pbox-langs .player-lang')];
      sec.innerHTML = `<small>${ru() ? 'Язык озвучки' : 'Ovoz tili'}</small><div class="vp-menu-chips vp-lang-chips">${all.map(x =>
        `<button type="button" data-vlang="${x.dataset.lang}" class="${x.classList.contains('is-active') ? 'is-active' : ''}">${x.innerHTML}<span>${x.getAttribute('aria-label') || x.dataset.lang}</span></button>`).join('')}</div>`;
    }
    draw();
  }
  // pleyer qayta chizilganda (til/qism almashganda) menyu yangidan yasaladi — bo'lim qayta qo'shiladi
  const mo = new MutationObserver(() => {
    const pb = document.getElementById('playerBox');
    if (pb && pb.querySelector('#vpMenu') && !pb.querySelector('.vp-lang-sec')) inject();
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
})();

/* Telefon: ⚙ — YouTube uslubida pastdan chiqadigan oyna (2026-12-14). Kompyuterda eski kichik menyu qoladi.
   Sifat, tezlik, til va to'ldirish — pleyer menyusidagi yashirin tugmalarni bosadi, holat bitta joyda turadi. */
(function () {
  const phone = matchMedia('(max-width: 860px), (pointer: coarse)');
  const L = (uz, ru) => (LANG === 'ru' ? ru : uz);
  const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I = {
    q: svg('<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>'),
    speed: svg('<path d="M10 8.5v7l5.5-3.5z"/><circle cx="12" cy="12" r="9" stroke-dasharray="3.4 2.4"/>'),
    lang: svg('<path d="M4 6h9M8.5 4v2M6 6c.5 3 2.500 5.500 5 7M11 6c-.800 4-3.400 7-7 8.500M13 20l4-9 4 9M14.500 17h5"/>'),
    fit: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
    lock: svg('<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14.500v2.500"/>'),
    more: svg('<circle cx="12" cy="12" r="3"/><path d="M12 3l1.500 2.500 3-.200.800 2.900 2.700 1.400-1.200 2.400 1.200 2.400-2.700 1.400-.800 2.900-3-.200L12 21l-1.500-2.500-3 .200-.800-2.900L4 14.400 5.200 12 4 9.600l2.700-1.400.800-2.900 3 .200z"/>'),
    loop: svg('<path d="M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4M11 10.500l1.500-1v5"/>'),
    amb: svg('<rect x="7" y="8" width="10" height="8" rx="1"/><path d="M12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.700 1.700M17.300 17.300 19 19M5 19l1.700-1.700M17.300 6.700 19 5"/>'),
    moon: svg('<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>'),
    help: svg('<circle cx="12" cy="12" r="9"/><path d="M9.600 9.300a2.500 2.500 0 0 1 4.800.900c0 1.700-2.400 2.200-2.400 3.600M12 17h.010"/>'),
    back: svg('<path d="M20 12H4M11 5l-7 7 7 7"/>'),
    chev: svg('<path d="M9 5l7 7-7 7"/>'),
    check: svg('<path d="M5 12.500l4.500 4.500L19 7.500"/>')
  };
  let box = null, el = null, view = 'main', sleepT = 0, sleepEnd = 0, ambT = 0;
  const video = () => box && box.querySelector('video');
  const q = s => (box ? [...box.querySelectorAll(s)] : []);
  const rate = () => video()?.playbackRate || +(q('#vpSpeeds .is-active')[0]?.dataset.speed || 1);
  const host = () => document.fullscreenElement || document.webkitFullscreenElement || document.body;

  const row = (act, icon, label, val = '', chev = false, on = false) =>
    `<button type="button" class="pst-row" data-act="${act}">${icon}<span>${label}</span>${val ? `<small>${val}</small>` : ''}${chev ? `<i class="pst-chev">${I.chev}</i>` : ''}${on ? `<i class="pst-chev">${I.check}</i>` : ''}</button>`;
  const toggle = (act, icon, label, on) =>
    `<button type="button" class="pst-row" data-act="${act}" role="switch" aria-checked="${on}">${icon}<span>${label}</span><i class="pst-sw${on ? ' is-on' : ''}"></i></button>`;
  const head = (title, to) => `<button type="button" class="pst-head" data-act="go:${to}">${I.back}<b>${title}</b></button>`;
  const sleepText = () => (sleepEnd > Date.now() ? L(`${Math.ceil((sleepEnd - Date.now()) / 60000)} daqiqa`, `${Math.ceil((sleepEnd - Date.now()) / 60000)} мин`) : L('O‘chiq', 'Выкл.'));

  function body() {
    const v = video(), qs = q('#vpQRow:not([hidden]) [data-vq]'), langs = [...document.querySelectorAll('.pbox-langs .player-lang')];
    if (view === 'speed') return head(L('Ijro tezligi', 'Скорость'), 'main') + SPEEDS.map(s => row('speed:' + s, '<i class="pst-gap"></i>', s === 1 ? L('Oddiy', 'Обычная') : s + 'x', '', false, s === rate())).join('');
    if (view === 'q') return head(L('Sifati', 'Качество'), 'main') + qs.map(b => row('vq:' + b.dataset.vq, '<i class="pst-gap"></i>', esc(b.textContent), '', false, b.classList.contains('is-active'))).join('');
    if (view === 'lang') return head(L('Ovoz tili', 'Язык озвучки'), 'main') + langs.map(x => row('lang:' + x.dataset.lang, '<i class="pst-gap"></i>', esc(x.getAttribute('aria-label') || x.dataset.lang), '', false, x.classList.contains('is-active'))).join('');
    if (view === 'sleep') return head(L('Uyqu rejimi taymeri', 'Таймер сна'), 'more') + [0, 10, 15, 30, 45, 60].map(m => row('sleep:' + m, '<i class="pst-gap"></i>', m ? L(`${m} daqiqa`, `${m} мин`) : L('O‘chiq', 'Выкл.'), '', false, !m && sleepEnd <= Date.now())).join('');
    if (view === 'more') return head(L('Yana', 'Ещё'), 'main')
      + (v ? toggle('loop', I.loop, L('Videoni takrorlash', 'Повтор видео'), v.loop) + toggle('amb', I.amb, L('Atrof-muhit rejimi', 'Фоновая подсветка'), ambOn()) : '')
      + row('go:sleep', I.moon, L('Uyqu rejimi taymeri', 'Таймер сна'), sleepText(), true)
      + '<hr>' + row('help', I.help, L('Yordam/fikr-mulohaza', 'Справка и отзывы'));
    const qNow = qs.length > 1 ? esc(qs.find(b => b.classList.contains('is-active'))?.textContent || '') : v && v.videoHeight ? v.videoHeight + 'p' : '';
    const lang = langs.find(x => x.classList.contains('is-active'));
    return (qNow ? row(qs.length > 1 ? 'go:q' : 'none', I.q, L('Sifati', 'Качество'), qNow, qs.length > 1) : '')
      + row('go:speed', I.speed, L('Ijro tezligi', 'Скорость'), rate() + 'x', true)
      + (langs.length > 1 ? row('go:lang', I.lang, L('Ovoz tili', 'Язык озвучки'), esc(lang?.getAttribute('aria-label') || ''), true) : '')
      + (q('#vpFit').length ? row('fit', I.fit, esc(q('#vpFit span')[0]?.textContent || L('Ekranni to‘ldirish', 'Заполнить экран'))) : '')
      + row('lock', I.lock, L('Ekran qulfi', 'Блокировка экрана'))
      + row('go:more', I.more, L('Yana', 'Ещё'), '', true);
  }
  const draw = () => { if (el) el.querySelector('.pst-body').innerHTML = body(); };
  const close = () => { el?.remove(); el = null; };
  function open(b) {
    close();
    box = b; view = 'main';
    el = document.createElement('div');
    el.className = 'pst';
    el.innerHTML = '<div class="pst-card" role="dialog" aria-modal="true"><div class="pst-grab"></div><div class="pst-body"></div></div>';
    host().appendChild(el);
    draw();
    let y0 = null;
    const card = el.querySelector('.pst-card');
    el.addEventListener('click', onClick);
    ['touchstart', 'touchmove', 'touchend', 'pointerdown'].forEach(n => el.addEventListener(n, e => e.stopPropagation(), { passive: true }));
    card.addEventListener('touchstart', e => { y0 = card.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
    card.addEventListener('touchend', e => { if (y0 !== null && e.changedTouches[0].clientY - y0 > 70) close(); }, { passive: true });
  }
  function onClick(e) {
    e.stopPropagation();
    if (e.target === el) return close();
    const [k, v] = (e.target.closest('[data-act]')?.dataset.act || '').split(':');
    if (!k || k === 'none') return;
    if (k === 'go') { view = v; return draw(); }
    if (k === 'speed') { q(`#vpSpeeds [data-speed="${v}"]`)[0]?.click(); view = 'main'; return close(); }
    if (k === 'vq') { q(`#vpQChips [data-vq="${v}"]`)[0]?.click(); return close(); }
    if (k === 'lang') { document.querySelector(`.pbox-langs .player-lang[data-lang="${v}"]`)?.click(); return close(); }
    if (k === 'fit') { q('#vpFit')[0]?.click(); return close(); }
    if (k === 'loop') { const vd = video(); if (vd) vd.loop = !vd.loop; return draw(); }
    if (k === 'amb') { try { localStorage.setItem('dzx_ambient', ambOn() ? '0' : '1'); } catch (x) {} ambient(); return draw(); }
    if (k === 'sleep') { sleep(+v); view = 'more'; return draw(); }
    if (k === 'help') { location.href = 'fikr.html'; return; }
    if (k === 'lock') { close(); lock(); }
  }
  function sleep(min) {
    clearTimeout(sleepT);
    sleepEnd = min ? Date.now() + min * 60000 : 0;
    if (min) sleepT = setTimeout(() => {
      sleepEnd = 0;
      const vd = document.querySelector('#playerBox video');
      if (vd) vd.pause();
      else { const pb = document.getElementById('playerBox'); if (pb && !pb.classList.contains('vp-paused')) pb.querySelector('#vpPlay')?.click(); }
    }, min * 60000);
  }
  /* Ekran qulfi: butun ekran ustida ko'rinmas qatlam — tasodifiy teginishlar o'tmaydi */
  function lock() {
    const d = document.createElement('div');
    d.className = 'pst-lock';
    d.innerHTML = `<button type="button">${I.lock}<span>${L('Qulfni ochish', 'Разблокировать')}</span></button>`;
    host().appendChild(d);
    let t = 0;
    const peek = () => { d.classList.remove('is-idle'); clearTimeout(t); t = setTimeout(() => d.classList.add('is-idle'), 2500); };
    const move = () => host().appendChild(d);
    ['click', 'touchstart', 'touchmove', 'touchend', 'pointerdown', 'dblclick'].forEach(n => d.addEventListener(n, e => { e.stopPropagation(); peek(); }, { passive: true }));
    d.querySelector('button').addEventListener('click', () => { if (d.classList.contains('was-idle')) return; document.removeEventListener('fullscreenchange', move); d.remove(); });
    d.addEventListener('pointerdown', () => d.classList.toggle('was-idle', d.classList.contains('is-idle')), true);   // yashirin tugma birinchi teginishda faqat ko'rinadi
    document.addEventListener('fullscreenchange', move);
    peek();
  }
  /* Atrof-muhit rejimi: pleyer ortida videoning xira aksi (standart holatda o'chiq) */
  function ambOn() { try { return localStorage.getItem('dzx_ambient') === '1'; } catch (x) { return false; } }
  function ambient() {
    clearInterval(ambT);
    document.querySelector('.pst-amb')?.remove();
    const pb = document.getElementById('playerBox');
    if (!ambOn() || !pb) return;
    const cv = document.createElement('canvas');
    cv.className = 'pst-amb'; cv.width = 32; cv.height = 18;
    pb.before(cv);
    const cx = cv.getContext('2d');
    const paint = () => {
      const vd = pb.querySelector('video');
      cv.style.cssText = `top:${pb.offsetTop}px;left:${pb.offsetLeft}px;width:${pb.offsetWidth}px;height:${pb.offsetHeight}px`;
      if (vd && vd.readyState >= 2 && !document.hidden) { try { cx.drawImage(vd, 0, 0, 32, 18); } catch (x) {} }
    };
    paint();
    ambT = setInterval(paint, 700);
  }
  document.addEventListener('playing', e => { if (ambOn() && e.target.closest?.('#playerBox') && !document.querySelector('.pst-amb')) ambient(); }, true);
  // ⚙ bosilishi pleyerning o'z menyusidan oldin ushlanadi
  document.addEventListener('click', e => {
    const g = e.target.closest?.('#vpGear');
    if (!g || !phone.matches) return;
    e.preventDefault(); e.stopImmediatePropagation();
    open(g.closest('.player-wrap'));
  }, true);
})();
