/* ============================================================
   DezoMax — YouTube videolar pleyeri va o'z videolarimiz uchun umumiy panel
   ------------------------------------------------------------
   YouTube (2026-12-14, YouTube API qoidalariga moslash):
   - Play bosilguncha YouTube yuklanmaydi (poster va tugma), keyin YouTube'ning
     O'Z pleyeri: controls=1, hech narsa kesilmaydi va ustiga qatlam qo'yilmaydi.
   - YouTube videosi oldidan reklama yo'q; tugash ekrani pleyer TAGIDA chiqadi.
   - Quyidagi o'z panelimiz faqat o'z videolarimizda (js/vplayer.js) ishlaydi.
   ============================================================ */

/* o'rta katta tugma: ikki bo'lak — pauzada uchburchak, ijroda ikki chiziq; CSS (d: path) bilan silliq almashadi */
const VP_MORPH = '<svg class="vp-morph" viewBox="0 0 24 24"><path class="vp-m1" d="M7 5L10.6 5L10.6 19L7 19Z"/><path class="vp-m2" d="M13.4 5L17 5L17 19L13.4 19Z"/></svg>';
// CSS «d» ni bilmaydigan brauzerlar (Safari) uchun — atribut ham almashtiriladi (animatsiyasiz)
function vpMorphSet(btn, paused) {
  const p = btn && btn.querySelectorAll('.vp-morph path');
  if (!p || p.length < 2) return;
  p[0].setAttribute('d', paused ? 'M8 4.6L19.4 12L19.4 12L8 19.4Z' : 'M7 5L10.6 5L10.6 19L7 19Z');
  p[1].setAttribute('d', paused ? 'M19.4 12L19.4 12L19.4 12L19.4 12Z' : 'M13.4 5L17 5L17 19L13.4 19Z');
}
const YT_ICONS = {
  // «Kinoteatr rejimi» (YouTube'dagidek, 2026-11-22): keng to'rtburchak
  theater: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><rect x="2.5" y="6.5" width="19" height="11" rx="2"/></svg>',
  theaterOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"><rect x="5" y="7.5" width="14" height="9" rx="1.8"/></svg>',
  play:  '<svg viewBox="0 0 24 24"><path d="M8 5.14v13.72a1 1 0 0 0 1.54.84l10.3-6.86a1 1 0 0 0 0-1.68L9.54 4.3A1 1 0 0 0 8 5.14z" fill="currentColor"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><rect x="6" y="4.5" width="4" height="15" rx="1.2" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1.2" fill="currentColor"/></svg>',
  vol:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  mute:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
  fs:    DZ_IC.fs,
  back:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5a7 7 0 1 1-6.6 4.7"/><path d="M5 4v5h5"/><text x="12" y="15.5" font-size="6.5" text-anchor="middle" fill="currentColor" stroke="none" font-family="sans-serif" font-weight="700">10</text></svg>',
  fwd:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5a7 7 0 1 0 6.6 4.7"/><path d="M19 4v5h-5"/><text x="12" y="15.5" font-size="6.5" text-anchor="middle" fill="currentColor" stroke="none" font-family="sans-serif" font-weight="700">10</text></svg>',
  gear:  DZ_IC.gear,
  // katta ekranda: videoni ekran bo'yicha to'ldirish / to'liq sig'dirish
  fill:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M8 10l-2 2 2 2M16 10l2 2-2 2"/></svg>',
  fit:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="18" height="12" rx="2"/><path d="M6 10l2 2-2 2M18 10l-2 2 2 2"/></svg>',
  replay:DZ_IC.replay,
  // Televizorga ulash (Chromecast)
  cast:  DZ_IC.cast
};

/* ---------- Umumiy panel (YouTube va o'z pleyerimiz uchun bir xil) ----------
   Tepada: nom va ⚙ sozlamalar (tezlik, sifat, ekranni to'ldirish). O'rtada: «10 · play · 10».
   Pastda: davomiylik, oq chiziq, dumaloq play/ovoz, vaqt tabletkasi, like/dislike (js/social.js → #vpRate)
   va katta ekran. Video ustiga bir bosish — panel, ikki bosish — ±10 s. */
const VP_SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2];
const VP_ICONS = {
  rew: '<svg viewBox="0 0 24 24"><path d="M11 6.5v11L3.5 12zM20 6.5v11L12.5 12z" fill="currentColor"/></svg>',
  ffw: '<svg viewBox="0 0 24 24"><path d="M4 6.5v11l7.5-5.5zM13 6.5v11l7.5-5.5z" fill="currentColor"/></svg>'
};

/* o: { title, qualities: sifat tugmalari HTML (bo'lmasa bo'lim yashirin, keyin to'ldiriladi), cast: true — Chromecast tugmasi } */
const vpPhone = () => matchMedia('(max-width: 900px)').matches;   // telefonda «televizorga» tugmasi tepada (YouTube kabi)
function vpUiHTML(o = {}) {
  return `
      <div class="vp-flash" id="vpFlash" aria-hidden="true"></div>
      <div class="vp-ui" id="vpBar" hidden>
        <div class="vp-top">
          <span class="vp-title">${esc(o.title || '')}</span>
          ${o.cast && vpPhone() ? `<button class="vp-ico" id="vpCast" type="button" hidden aria-label="${esc(t('player.cast'))}">${YT_ICONS.cast}</button>` : ''}
          <button class="vp-ico" id="vpGear" type="button" aria-label="${esc(t('player.quality'))}" aria-expanded="false">${YT_ICONS.gear}</button>
        </div>
        <div class="vp-menu" id="vpMenu" hidden>
          <div class="vp-menu-sec"><small>${DZ_IC.speed}${LANG === 'ru' ? 'Скорость' : 'Tezlik'}</small>
            <div class="vp-menu-chips" id="vpSpeeds">${VP_SPEEDS.map(s => `<button type="button" data-speed="${s}" class="${s === 1 ? 'is-active' : ''}">${s === 1 ? (LANG === 'ru' ? 'Обычная' : 'Oddiy') : s + 'x'}</button>`).join('')}</div></div>
          <div class="vp-menu-sec" id="vpQRow"${o.qualities ? '' : ' hidden'}><small>${DZ_IC.hd}${esc(t('player.quality'))} <span id="vpQNow"></span></small>
            <div class="vp-menu-chips" id="vpQChips">${o.qualities || ''}</div></div>
          <button class="vp-menu-row" id="vpFit" type="button">${YT_ICONS.fill}<span>${LANG === 'ru' ? 'Заполнить экран' : 'Ekranni to‘ldirish'}</span></button>
        </div>
        <div class="vp-mid">
          <button class="vp-skip" id="vpBack" type="button" aria-label="-10s">${VP_ICONS.rew}<span>10</span></button>
          <button class="vp-center" id="vpPlay" type="button" aria-label="${esc(t('player.play'))}">${VP_MORPH}</button>
          <button class="vp-skip" id="vpFwd" type="button" aria-label="+10s"><span>10</span>${VP_ICONS.ffw}</button>
        </div>
        <div class="vp-bottom">
          <span class="vp-left" id="vpLeft"></span>
          <input class="vp-seek" id="vpSeek" type="range" min="0" max="1000" value="0" step="1" aria-label="seek">
          <div class="vp-row">
            <button class="vp-circ" id="vpPlay2" type="button" aria-label="${esc(t('player.play'))}">${VP_MORPH}</button>
            <span class="vp-volwrap">
              <button class="vp-circ" id="vpMute" type="button" aria-label="${esc(t('player.mute'))}">${YT_ICONS.vol}</button>
              <input class="vp-vol" id="vpVol" type="range" min="0" max="100" value="100" aria-label="volume">
            </span>
            <span class="vp-pill vp-times"><span id="vpTime">0:00</span><i></i><span id="vpDur">0:00</span></span>
            <span class="vp-gap"></span>
            <span class="vp-pill vp-right">
              <span class="vp-rate" id="vpRate"></span>
              ${o.cast && !vpPhone() ? `<button class="vp-ico" id="vpCast" type="button" hidden aria-label="${esc(t('player.cast'))}">${YT_ICONS.cast}</button>` : ''}
              <button class="vp-ico" id="vpTheater" type="button" aria-pressed="false" aria-label="${LANG === 'ru' ? 'Режим кинотеатра' : 'Kinoteatr rejimi'}" title="${LANG === 'ru' ? 'Режим кинотеатра' : 'Kinoteatr rejimi'}">${YT_ICONS.theater}</button>
              <button class="vp-ico" id="vpFs" type="button" aria-label="${esc(t('tv.fullscreen'))}">${YT_ICONS.fs}</button>
            </span>
          </div>
        </div>
      </div>`;
}

/* «Kinoteatr rejimi» (YouTube'dagidek, foydalanuvchi so'rovi 2026-11-22): faqat kino sahifasida (.m5-main) va kompyuterda.
   Bosilsa o'ngdagi «Keyingi filmlar» pastga tushadi, pleyer ekran eniga yoyiladi (css: html.vp-theater). Tanlov eslab qolinadi. */
function vpBindTheater(box, btn) {
  if (!btn) return;
  if (!box.closest('.m5-main')) { btn.remove(); return; }
  const html = document.documentElement;
  const set = on => {
    html.classList.toggle('vp-theater', on);
    btn.setAttribute('aria-pressed', String(on));
    btn.classList.toggle('is-active', on);
    btn.innerHTML = on ? YT_ICONS.theaterOff : YT_ICONS.theater;
    try { localStorage.setItem('dzx_theater', on ? '1' : '0'); } catch (e) {}
    dispatchEvent(new Event('resize'));
  };
  let saved = false;
  try { saved = localStorage.getItem('dzx_theater') === '1'; } catch (e) {}
  if (saved && matchMedia('(min-width: 1001px)').matches) set(true);
  btn.addEventListener('click', e => { e.stopPropagation(); set(!html.classList.contains('vp-theater')); });
}

/* Panel tugmalarini ulash. p: { toggle, jump(d), speed(r), wake, hide, paused() } → { menuOpen() } */
function vpBindUi(box, clickEl, p) {
  const $ = s => box.querySelector(s);
  $('#vpPlay').addEventListener('click', () => { p.toggle(); p.wake(); });
  $('#vpPlay2').addEventListener('click', () => { p.toggle(); p.wake(); });
  $('#vpBack').addEventListener('click', () => { p.jump(-10); box._vpFlash?.(false); p.wake(); });
  $('#vpFwd').addEventListener('click', () => { p.jump(10); box._vpFlash?.(true); p.wake(); });
  $('#vpFs').addEventListener('click', () => ytToggleFullscreen(box));
  vpBindTheater(box, $('#vpTheater'));
  $('#vpFit').addEventListener('click', () => {
    const fill = box.classList.toggle('ytp-fill');
    $('#vpFit').classList.toggle('is-active', fill);
    $('#vpFit').querySelector('svg').outerHTML = fill ? YT_ICONS.fit : YT_ICONS.fill;
  });

  // ⚙ sozlamalar oynasi
  const menu = $('#vpMenu');
  const setMenu = open => { menu.hidden = !open; $('#vpGear').setAttribute('aria-expanded', open); box.classList.toggle('vp-menu-open', open); };
  $('#vpGear').addEventListener('click', e => { e.stopPropagation(); setMenu(menu.hidden); p.wake(); });
  menu.addEventListener('click', e => e.stopPropagation());
  box.addEventListener('click', e => { if (menu.isConnected && !menu.hidden && !e.target.closest('#vpMenu, #vpGear')) setMenu(false); });
  $('#vpSpeeds').addEventListener('click', e => {
    const b = e.target.closest('[data-speed]');
    if (!b) return;
    p.speed(+b.dataset.speed);
    $('#vpSpeeds').querySelectorAll('button').forEach(x => x.classList.toggle('is-active', x === b));
  });

  // bir marta bosish — panelni ko'rsatadi/yashiradi (pauza qilmaydi);
  // ikki marta: o'ng yarmida +10 s, chap yarmida −10 s (har keyingi tez bosish yana 10 s)
  let tapT = null, lastTap = 0, skipSum = 0, flashT;
  // panel yashirin paytdagi bosish — faqat panelni ochadi. Telefonda touchstart (wake) panelni darrov ochib qo'yadi,
  // shuning uchun holatni undan oldin (pointerdown, capture) eslab qolamiz — aks holda bosish panelni yana yashirardi
  let idleAtDown = false;
  box.addEventListener('pointerdown', () => { idleAtDown = box.classList.contains('ytp-idle'); }, true);
  const flash = right => {
    const el = $('#vpFlash');
    skipSum = el.classList.contains(right ? 'is-right' : 'is-left') && el.classList.contains('is-on') ? skipSum + 10 : 10;
    el.className = 'vp-flash ' + (right ? 'is-right' : 'is-left');
    void el.offsetWidth;   // animatsiya har bosishda boshidan
    el.classList.add('is-on');
    box.classList.add('vp-flashing');   // yon animatsiya paytida o'rtadagi «10» tugmalari ko'rinmaydi (ikkita bo'lib chiqmasin)
    const tri = '<svg viewBox="0 0 12 14"><path d="M1 1l10 6-10 6z" fill="currentColor"/></svg>';
    el.innerHTML = `<span class="vp-flash-in"><span class="vp-flash-tri">${tri}${tri}${tri}</span><b>${skipSum} ${LANG === 'ru' ? 'секунд' : 'soniya'}</b></span>`;
    // YouTube'dagidek qizil doira: «+30» / «−20» — yig'ilib boradi
    // qizil tabletka — pastki chiziq ustida, joriy joyda (surishdagi bilan bir xil)
    let bd = box.querySelector('.vp-scrub.vp-skippill');
    if (!bd) { bd = document.createElement('div'); bd.className = 'vp-scrub vp-skippill'; bd.hidden = true; box.appendChild(bd); }
    bd.textContent = (right ? '+' : '−') + skipSum;
    bd.hidden = false;
    const seekEl = $('#vpSeek');
    if (seekEl && p.time) {
      const [cur, dur] = p.time(), pct = dur ? Math.max(0, Math.min(1, cur / dur)) : 0;
      const sr = seekEl.getBoundingClientRect(), br = box.getBoundingClientRect();
      bd.style.left = (sr.left - br.left + sr.width * pct) + 'px';
      bd.style.top = (sr.top - br.top + sr.height / 2) + 'px';
    }
    clearTimeout(flashT);
    flashT = setTimeout(() => { el.classList.remove('is-on'); box.classList.remove('vp-flashing'); }, 700);
    clearTimeout(bd._t); bd._t = setTimeout(() => { bd.hidden = true; }, 1000);
  };
  box._vpFlash = flash;

  // bosib turib o'ngga/chapga surish — video bo'ylab suriladi, chiziq ustida qizil "+40" tabletka ko'rinadi
  let drag = null, dragged = false;
  const dragPill = () => {
    let b = box.querySelector('.vp-scrub.vp-dragpill');
    if (!b) { b = document.createElement('div'); b.className = 'vp-scrub vp-dragpill'; b.hidden = true; box.appendChild(b); }
    return b;
  };
  const dragShow = (to, from) => {
    const seekEl = $('#vpSeek'), dur = drag.dur, bub = dragPill();
    const a = Math.abs(Math.round(to - from)), sign = to < from ? '−' : '+';
    bub.textContent = sign + (a < 60 ? a : Math.floor(a / 60) + ':' + String(a % 60).padStart(2, '0'));
    bub.hidden = false;
    const pct = dur ? to / dur * 100 : 0;
    seekEl.classList.add('is-scrub');
    seekEl.value = Math.round(pct * 10);
    seekEl.style.setProperty('--p', pct + '%');
    const sr = seekEl.getBoundingClientRect(), br = box.getBoundingClientRect();
    bub.style.left = (sr.left - br.left + sr.width * pct / 100) + 'px';
    bub.style.top = (sr.top - br.top + sr.height / 2) + 'px';
    const tm = $('#vpTime'); if (tm) tm.textContent = fmtTime(to);
    p.wake();
  };
  const dragEnd = apply => {
    if (!drag) return;
    const d = drag; drag = null;
    dragPill().hidden = true;
    $('#vpSeek').classList.remove('is-scrub');
    if (d.active && apply && p.seekTo) p.seekTo(d.to);
  };
  if (p.time && p.seekTo) {
    clickEl.addEventListener('pointerdown', e => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const [cur, dur] = p.time();
      drag = { x: e.clientX, y: e.clientY, cur, dur: dur || 0, to: cur, active: false, id: e.pointerId };
      dragged = false;
    });
    clickEl.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.active) {
        if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.2 || !drag.dur) return;
        drag.active = true; dragged = true;
        try { clickEl.setPointerCapture(e.pointerId); } catch (_) {}
      }
      const w = box.getBoundingClientRect().width || 1;
      // butun eni ≈ 2 daqiqa (qisqa video bo'lsa — butun video)
      drag.to = Math.max(0, Math.min(drag.dur, drag.cur + dx / w * Math.min(drag.dur, 120)));
      dragShow(drag.to, drag.cur);
      e.preventDefault();
    });
    clickEl.addEventListener('pointerup', e => { if (drag && e.pointerId === drag.id) dragEnd(true); });
    clickEl.addEventListener('pointercancel', () => dragEnd(false));
    clickEl.style.touchAction = 'pan-y';
  }

  clickEl.addEventListener('click', e => {
    if (dragged) { dragged = false; e.stopPropagation(); return; }   // surishdan keyingi "click" hisobga olinmaydi
    const now = Date.now();
    const r = box.getBoundingClientRect(), right = e.clientX > r.left + r.width / 2;
    // o'rtani bosish (eniga o'rtadagi 1/3, bo'yiga o'rtadagi 60%) — darhol pauza / davom ettirish (2026-12-01)
    const mid = Math.abs(e.clientX - (r.left + r.width / 2)) < r.width / 6 && Math.abs(e.clientY - (r.top + r.height / 2)) < r.height * 0.3;
    if (mid) { clearTimeout(tapT); tapT = null; lastTap = 0; p.toggle(); p.wake(); return; }
    if (now - lastTap < 300) {
      clearTimeout(tapT); tapT = null; lastTap = now;
      p.jump(right ? 10 : -10); flash(right);
      return;
    }
    lastTap = now;
    tapT = setTimeout(() => {
      tapT = null;
      if (idleAtDown || p.paused() || box.classList.contains('ytp-idle')) p.wake();
      else p.hide();
    }, 300);
  });
  return { menuOpen: () => !menu.hidden };
}

/* ---------- Video sifati ----------
   Tanlov localStorage'da saqlanadi (akkaunt sozlamalaridagi "Video sifati" ham shu kalitni o'zgartiradi).
   YouTube IFrame API'da sifat faqat "tavsiya" sifatida beriladi — YouTube internet tezligiga
   qarab boshqa sifatni tanlashi mumkin. Haqiqiy sifat belgida ko'rsatiladi. */
const QUALITY_KEY = 'dezomax_quality';
const QUALITIES = [
  { id: 'auto', yt: 'default', label: null },
  { id: '1080', yt: 'hd1080', label: '1080p', tag: 'Full HD' },
  { id: '720',  yt: 'hd720',  label: '720p',  tag: 'HD' },
  { id: '480',  yt: 'large',  label: '480p' },
  { id: '360',  yt: 'medium', label: '360p' },
  { id: '240',  yt: 'small',  label: '240p' }
];
const YT_Q_LABEL = { hd2160: '4K', hd1440: '1440p', hd1080: '1080p', hd720: '720p', large: '480p', medium: '360p', small: '240p', tiny: '144p', highres: '4K' };

Object.assign(I18N.uz, {
  'player.quality': 'Sifat',
  'player.qAuto': 'Avtomatik',
  'player.qNow': 'hozir',
  'player.qNote': 'Internet sekin bo‘lsa, sifat o‘zi pasayishi mumkin.',
  'player.qSet': 'Sifat:'
});
Object.assign(I18N.ru, {
  'player.quality': 'Качество',
  'player.qAuto': 'Авто',
  'player.qNow': 'сейчас',
  'player.qNote': 'При медленном интернете качество может снизиться само.',
  'player.qSet': 'Качество:'
});

function getQuality() {
  const v = localStorage.getItem(QUALITY_KEY) || 'auto';
  return QUALITIES.some(q => q.id === v) ? v : 'auto';
}

/* YouTube havolasidan video ID */
function youTubeId(url) {
  const m = String(url || '').match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}

/* IFrame API faqat bir marta yuklanadi */
let ytApiPromise = null;
function loadYouTubeApi() {
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => { prev && prev(); resolve(); };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { ytApiPromise = null; reject(new Error('Pleyer yuklanmadi')); };
    document.head.appendChild(s);
    setTimeout(() => reject(new Error('timeout')), 15000);
  });
  return ytApiPromise;
}

const fmtTime = sec => {
  sec = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  const mm = String(m).padStart(h ? 2 : 1, '0'), ss = String(s).padStart(2, '0');
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};

/* Faol pleyer (sahifada bittasi) */
let ytActive = null;

function destroyYouTube() {
  if (!ytActive) return;
  if (ytActive.box.classList.contains('ytp-pseudo-fs')) ytExitPseudo(ytActive.box);
  clearInterval(ytActive.timer);
  try { ytActive.player.destroy(); } catch {}
  vpEndClear(ytActive.box);
  ytActive.box.classList.remove('ytp-native');
  ytActive = null;
}

/* box — .player-wrap elementi; opts: { poster, title } */
function mountYouTube(box, url, opts = {}) {
  destroyYouTube();
  const id = youTubeId(url);
  if (!id) return;

  // maxres bo'lmasa (eski videolar) — hqdefault
  const poster = opts.poster || `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  const fallback = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  box.classList.add('ytp', 'ytp-native');
  box.classList.remove('vp', 'vp-paused', 'is-paused', 'ytp-idle', 'ytp-fill');

  box.innerHTML = `
    <div class="ytp-stage">
      <div class="ytp-frame" id="ytpFrame"></div>
      <button class="ytp-cover" id="ytpCover" type="button" aria-label="${esc(t('player.play'))}">
        <img src="${esc(poster)}" alt="" data-fallback="${fallback}" onerror="if(this.dataset.fallback&&this.src!==this.dataset.fallback){this.src=this.dataset.fallback}else{this.remove()}">
        <span class="ytp-cover-shade"></span>
        <span class="ytp-big">${YT_ICONS.play}</span>
        ${opts.title ? `<span class="ytp-cover-title">${esc(opts.title)}</span>` : ''}
      </button>
      <div class="ytp-msg" id="ytpMsg" hidden></div>
    </div>`;

  vpEndClear(box); box._vpEnd = opts.end || null;   // tugaganda: keyingi qism / kino (pleyer tagida)
  let starting = false;
  const cover = box.querySelector('#ytpCover');
  cover.addEventListener('click', () => {
    if (starting) return;
    starting = true;
    ytStart(box, id);
  });
}

/* Sifat tanlovi (akkaunt sozlamalari) — YouTube pleyerida sifatni YouTube o'zi boshqaradi */
function ytApplyQuality(qid) {
  const q = QUALITIES.find(x => x.id === qid) || QUALITIES[0];
  localStorage.setItem(QUALITY_KEY, q.id);
  document.querySelectorAll('[data-qchip]').forEach(b => b.classList.toggle('is-active', b.dataset.qchip === q.id));
}

async function ytStart(box, id) {
  const $ = s => box.querySelector(s);
  $('#ytpCover').classList.add('is-loading');
  window.dzTrack?.open('yt', id);

  try {
    await loadYouTubeApi();
  } catch {
    return ytShowMsg(box, id, t('player.ytError'));
  }
  if (!$('#ytpFrame')) return;   // yuklanguncha boshqa video tanlangan

  const player = new YT.Player($('#ytpFrame'), {
    videoId: id,
    host: 'https://www.youtube-nocookie.com',
    playerVars: { autoplay: 1, controls: 1, rel: 0, playsinline: 1, fs: 1, origin: location.origin },
    events: {
      onReady: () => {
        $('#ytpCover').hidden = true;   // pleyer tayyor — YouTube'ning o'z ekrani ochiq turadi
        player.playVideo();
        // Telefonda ovozli avtoijro taqiqlangan bo'lsa — ovozsiz boshlaymiz
        setTimeout(() => {
          try {
            const st = player.getPlayerState();
            if (st !== YT.PlayerState.PLAYING && st !== YT.PlayerState.BUFFERING) { player.mute(); player.playVideo(); }
          } catch {}
        }, 1800);
      },
      onStateChange: e => ytOnState(box, e.data),
      onError: e => {
        // 101 / 150 — egasi saytlarda ko'rsatishni taqiqlagan
        const blocked = e.data === 101 || e.data === 150;
        window.dzTrack?.error('yt' + e.data);
        ytShowMsg(box, id, blocked ? t('player.ytBlocked') : t('player.ytError'));
        // sahifa o'zi hal qilsin (masalan, Qiziqarli — keyingi videoga o'tadi)
        box.dispatchEvent(new CustomEvent('yterror', { detail: { id, code: e.data, blocked } }));
      }
    }
  });

  ytActive = { player, box, id, timer: null, seeking: false };
}

function ytOnState(box, st) {
  const S = YT.PlayerState;
  if (st === S.ENDED) window.dzTrack?.ended();
  else if (st === S.PLAYING || st === S.PAUSED || st === S.BUFFERING) window.dzTrack?.playing(st === S.PLAYING);
  // sahifalar (uyqu taymeri va h.k.) holatni sinfdan o'qiydi
  box.classList.toggle('vp-paused', !(st === S.PLAYING || st === S.BUFFERING));
  if (st === S.PLAYING) vpEndClear(box);
  if (st === S.ENDED) vpEndShow(box, () => { ytActive?.player.seekTo(0, true); ytActive?.player.playVideo(); });
}

function ytShowMsg(box, id, text) {
  const $ = s => box.querySelector(s);
  $('#ytpCover').hidden = true;
  const msg = $('#ytpMsg');
  msg.hidden = false;
  msg.innerHTML = `
    <div class="ytp-msg-inner">
      <p>${esc(text)}</p>
    </div>`;
}

/* ---------- Katta ekran (16:9) ----------
   1) Brauzer qo'llasa — haqiqiy to'liq ekran va telefonda gorizontal holat.
   2) iPhone Safari div'ni to'liq ekranga chiqarmaydi — shunda pleyerni CSS bilan
      butun ekranga yoyamiz; telefon tik turgan bo'lsa 90° buramiz. */

function ytFsSize(box) {
  const pseudo = box.classList.contains('ytp-pseudo-fs');
  const portrait = innerHeight > innerWidth;
  // burilgan holatda eni va bo'yi almashadi
  const w = pseudo && portrait ? innerHeight : innerWidth;
  const h = pseudo && portrait ? innerWidth : innerHeight;
  box.style.setProperty('--fsw', w + 'px');
  box.style.setProperty('--fsh', h + 'px');
  box.classList.toggle('ytp-rotated', pseudo && portrait);
}

/* O'lcham har safar ekran burilganda qayta hisoblanadi. Avval faqat to'liq ekranga
   kirish paytida o'lchanardi — telefon hali tik turgan bo'lsa, gorizontal holatda
   video eni tik ekran eniga teng qolib, kichkina chiqardi. */
function ytOnResize() {
  const box = document.querySelector('.player-wrap.ytp');
  if (!box) return;
  ytFsSize(box);
  // burilish animatsiyasi tugagach yana bir marta
  clearTimeout(ytOnResize.t);
  ytOnResize.t = setTimeout(() => ytFsSize(box), 350);
  if (!ytIsFull(box)) box.classList.remove('ytp-idle', 'ytp-fill');
}

function ytIsFull(box) {
  const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
  return fsEl === box || box.classList.contains('ytp-pseudo-fs');
}

/* Panelni ko'rsatib, ijro davom etsa 3 s dan keyin yashiramiz */
function ytWake(box) {
  box.classList.remove('ytp-idle');
  clearTimeout(box._idleT);
  box._idleT = setTimeout(() => {
    const st = ytActive?.box === box ? ytActive.player?.getPlayerState?.() : null;
    if (st === 1 && !box._vpUi?.menuOpen()) box.classList.add('ytp-idle');
  }, 3000);
}

function ytExitPseudo(box) {
  box.classList.remove('ytp-pseudo-fs', 'ytp-rotated', 'ytp-idle', 'ytp-fill');
  document.documentElement.classList.remove('ytp-lock');
}

async function ytToggleFullscreen(box) {
  const fsEl = document.fullscreenElement || document.webkitFullscreenElement;

  // chiqish
  if (box.classList.contains('ytp-pseudo-fs')) { ytExitPseudo(box); return; }
  if (fsEl) {
    try { screen.orientation?.unlock?.(); } catch {}
    (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    return;
  }

  // kirish: haqiqiy to'liq ekran
  const req = box.requestFullscreen || box.webkitRequestFullscreen;
  if (req) {
    try {
      await req.call(box);
      ytFsSize(box);
      try { await screen.orientation?.lock?.('landscape'); } catch { /* kompyuterda qo'llanmaydi */ }
      ytOnResize();
      ytWake(box);
      return;
    } catch { /* ruxsat berilmadi — pastdagi usulga o'tamiz */ }
  }

  // zaxira: CSS orqali butun ekran (iPhone)
  box.classList.add('ytp-pseudo-fs');
  document.documentElement.classList.add('ytp-lock');
  ytFsSize(box);
  ytWake(box);
}

addEventListener('resize', ytOnResize);
addEventListener('orientationchange', ytOnResize);
document.addEventListener('fullscreenchange', ytOnResize);
document.addEventListener('webkitfullscreenchange', ytOnResize);

/* O'rtadagi belgilar (−10 / play-pauza / +10) — odatda yashirin, play yoki pauza bosilganda 2 soniya ko'rinadi */
function vpMidFlash(box) {
  if (!box) return;
  box.classList.add('vp-mid-flash');
  clearTimeout(box._midT);
  box._midT = setTimeout(() => box.classList.remove('vp-mid-flash'), 2000);
}

/* ---------- Pauzada «Tavsiyalar» (Kinopoisk kabi) ----------
   recs: [{ href, img, title, dur }] — js/movie.js beradi (o'xshash kinolar). Pauza bosilganda pleyer pastida 16:9 kartalar
   qatori chiqadi, play bosilsa yashirinadi; ✕ — shu pauzagacha yopiladi. Kino hali boshlanmagan bo'lsa (muqova) — chiqmaydi. */
function vpRecsMount(box, recs) {
  return;   // 2026-12-01: foydalanuvchi so'rovi — pauzada «Tavsiyalar» chiqmaydi (pauza/ijro — o'rtani bosish bilan)
  // eslint-disable-next-line no-unreachable
  if (!box || !Array.isArray(recs) || !recs.length) return;
  const stage = box.querySelector('.ytp-stage') || box;
  stage.querySelector('.vp-recs')?.remove();
  const ru = typeof LANG !== 'undefined' && LANG === 'ru';
  const el = document.createElement('div');
  el.className = 'vp-recs';
  el.innerHTML = `
    <div class="vp-recs-head"><b>${ru ? 'Рекомендации' : 'Tavsiyalar'}</b>
      <button type="button" class="vp-recs-x" aria-label="${ru ? 'Закрыть' : 'Yopish'}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></div>
    <div class="vp-recs-row">
      ${recs.map(r => `<a class="vp-rec" href="${esc(r.href)}">
        <span class="vp-rec-img">${r.img ? `<img src="${esc(r.img)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}${r.dur ? `<em>${esc(r.dur)}</em>` : ''}</span>
        <span class="vp-rec-t">${esc(r.title)}</span></a>`).join('')}
    </div>`;
  stage.appendChild(el);
  // klik va g'ildirak pleyerga o'tmasin (pauza/play bo'lib qolmasin)
  ['click', 'pointerdown', 'mousedown', 'touchstart', 'dblclick'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation(), { passive: true }));
  el.querySelector('.vp-recs-x').addEventListener('click', e => { e.preventDefault(); box.classList.add('vp-recs-off'); });
}
/* holat: kino o'ynay boshladi (vp-started); play — yopilgan tavsiyalar keyingi pauzada yana chiqadi */
function vpRecsState(box, running) {
  if (!box) return;
  if (running) { box.classList.add('vp-started'); box.classList.remove('vp-recs-off'); }
}

/* ---------- Video tugaganda: keyingi qism yoki keyingi kino (2026-11-26) ----------
   Avval faqat «Qayta ko'rish» chiqardi — odam shu yerda saytdan chiqib ketardi. Endi:
   · serial — «Keyingi qism» kartasi, 10 soniya sanoqdan keyin o'zi ochiladi;
   · kino — o'xshash kinolar, birinchisi 15 soniyadan keyin o'zi ochiladi.
   «Bekor qilish» sanoqni to'xtatadi. Sanoq faqat sahifa ko'rinib turganda yuradi.
   end (js/movie.js → opts.end): { next: { href, title, sub, img } | null, recs: [{ href, img, title, dur }] }
   Uslublar shu yerda (bir marta <style>) — kesh tufayli eski style.css bilan ham to'g'ri ko'rinadi. */
function vpEndCss() {
  if (document.getElementById('vpEndCss')) return;
  const s = document.createElement('style');
  s.id = 'vpEndCss';
  s.textContent = `
.vp-end{position:absolute;inset:0;z-index:9;display:flex;flex-direction:column;justify-content:center;gap:16px;padding:clamp(14px,3vw,36px);background:rgba(5,6,10,.94);color:#fff;overflow:auto}
.player-wrap.vp-ended .vp-recs{display:none!important}
.vp-end.vp-end--below{position:static;inset:auto;margin-top:10px;border-radius:12px;background:#17181c}
.vp-end-h{display:flex;align-items:center;justify-content:space-between;gap:12px}
.vp-end-h b{font-size:clamp(15px,1.8vw,22px);font-weight:800}
.vp-end-h b i{font-style:normal;color:#c6ff3d}
.vp-end-tools{display:flex;gap:8px;flex:none}
.vp-end-tools button{display:inline-flex;align-items:center;gap:6px;height:36px;padding:0 14px;border-radius:999px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#fff;font:700 13px/1 inherit;cursor:pointer}
.vp-end-tools button:hover{background:rgba(255,255,255,.14)}
.vp-end-tools svg{width:16px;height:16px}
.vp-end-next{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:clamp(14px,2.4vw,28px);align-items:center;max-width:880px;width:100%;margin:0 auto}
.vp-end-img{position:relative;display:block;aspect-ratio:16/9;border-radius:10px;overflow:hidden;background:#1a1a1c}
.vp-end-img img{width:100%;height:100%;object-fit:cover;display:block}
.vp-end-img::after{content:'';position:absolute;inset:0;background:linear-gradient(to top,rgba(0,0,0,.55),transparent 55%)}
.vp-end-tx small{display:block;color:rgba(255,255,255,.6);font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase}
.vp-end-tx b{display:block;margin:6px 0 2px;font-size:clamp(18px,2.4vw,28px);font-weight:800;line-height:1.2}
.vp-end-tx span{display:block;color:rgba(255,255,255,.7);font-size:14px}
.vp-end-go{display:inline-flex;align-items:center;gap:10px;margin-top:16px;height:48px;padding:0 22px 0 8px;border-radius:999px;background:#c6ff3d;color:#0f0f0f;font-weight:800;font-size:15px;text-decoration:none}
.vp-end-ring{position:relative;width:34px;height:34px;flex:none}
.vp-end-ring svg{width:34px;height:34px;transform:rotate(-90deg)}
.vp-end-ring circle{fill:none;stroke-width:3}
.vp-end-ring .bg{stroke:rgba(15,15,15,.2)}
.vp-end-ring .fg{stroke:#0f0f0f;stroke-linecap:round;transition:stroke-dashoffset 1s linear}
.vp-end-ring em{position:absolute;inset:0;display:grid;place-items:center;font-style:normal;font-size:13px;font-weight:800}
.vp-end-row{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.vp-end-row .vp-rec{flex:none;min-width:0}
.vp-end-row .vp-rec:first-child .vp-rec-img{outline:2px solid #c6ff3d;outline-offset:2px}
.vp-end-row .vp-rec:nth-child(n+4){display:none}
.player-wrap:fullscreen .vp-end-row .vp-rec:nth-child(n+4){display:block}
.vp-end.is-stopped .vp-end-ring,.vp-end.is-stopped .vp-end-cancel{display:none}
.vp-end.is-stopped .vp-end-go{padding-left:22px}
@media (max-width:700px){
 .vp-end{gap:10px;justify-content:flex-start}
 .vp-end-h b{font-size:14px}
 .vp-end-tools button{height:30px;padding:0 10px;font-size:12px}
 .vp-end-tools button span{display:none}
 .vp-end-next{grid-template-columns:minmax(0,.9fr) minmax(0,1fr);gap:12px}
 .vp-end-tx small{font-size:11px}
 .vp-end-tx b{font-size:16px}
 .vp-end-tx span{font-size:12px}
 .vp-end-go{height:40px;margin-top:10px;font-size:13px;padding-right:16px}
 .vp-end-row{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
 .vp-end-row .vp-rec:nth-child(n+3){display:none}
 .vp-end-row .vp-rec-t{font-size:12px}
}`;
  document.head.appendChild(s);
}
function vpEndShow(box, onReplay) {
  const end = box && box._vpEnd;
  const recs = end && Array.isArray(end.recs) ? end.recs.filter(r => r && r.href) : [];
  if (!end || (!end.next && !recs.length)) return false;
  vpEndCss();
  const ru = typeof LANG !== 'undefined' && LANG === 'ru';
  const L = (uz, r) => ru ? r : uz;
  const below = box.classList.contains('ytp-native');
  const stage = box.querySelector('.ytp-stage') || box;
  vpEndClear(box);
  const target = end.next || recs[0];
  const secs = end.next ? 10 : 15;
  const C = 2 * Math.PI * 15;
  const ring = `<span class="vp-end-ring"><svg viewBox="0 0 34 34"><circle class="bg" cx="17" cy="17" r="15"/><circle class="fg" cx="17" cy="17" r="15" stroke-dasharray="${C}" stroke-dashoffset="0"/></svg><em>${secs}</em></span>`;
  const cardImg = r => r.img ? `<img src="${esc(r.img)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : '';
  const el = document.createElement('div');
  el.className = below ? 'vp-end vp-end--below' : 'vp-end';
  el.innerHTML = `
    <div class="vp-end-h">
      <b>${end.next ? L('Qism tugadi', 'Серия закончилась') : L('Keyingi kino', 'Следующий фильм') + ` · <i class="vp-end-sec">${secs}</i> ${L('soniyada', 'сек.')}`}</b>
      <span class="vp-end-tools">
        <button type="button" class="vp-end-cancel">${L('Bekor qilish', 'Отмена')}</button>
        <button type="button" class="vp-end-replay">${YT_ICONS.replay}<span>${L('Qayta ko‘rish', 'Смотреть снова')}</span></button>
      </span>
    </div>
    ${end.next ? `
    <div class="vp-end-next">
      <a class="vp-end-img" href="${esc(end.next.href)}">${cardImg(end.next)}</a>
      <div class="vp-end-tx">
        <small>${L('Keyingi qism', 'Следующая серия')}</small>
        <b>${esc(end.next.title || '')}</b>${end.next.sub ? `<span>${esc(end.next.sub)}</span>` : ''}
        <a class="vp-end-go" href="${esc(end.next.href)}">${ring}<span>${L('Hozir ko‘rish', 'Смотреть сейчас')}</span></a>
      </div>
    </div>` : `
    <div class="vp-end-row">
      ${recs.slice(0, 6).map(r => `<a class="vp-rec" href="${esc(r.href)}"><span class="vp-rec-img">${cardImg(r)}${r.dur ? `<em>${esc(r.dur)}</em>` : ''}</span><span class="vp-rec-t">${esc(r.title)}</span></a>`).join('')}
    </div>
    <div><a class="vp-end-go" href="${esc(target.href)}">${ring}<span>${L('Hozir ochish', 'Открыть сейчас')}: ${esc(String(target.title || '').slice(0, 40))}</span></a></div>`}
    ${typeof promoEndHTML === 'function' ? promoEndHTML() : ''}`;
  if (below) { box.after(el); box._vpEndEl = el; }
  else { stage.appendChild(el); box.classList.add('vp-ended'); }
  ['click', 'pointerdown', 'mousedown', 'touchstart', 'dblclick'].forEach(ev => el.addEventListener(ev, e => e.stopPropagation(), { passive: true }));

  const fg = el.querySelector('.vp-end-ring .fg'), num = el.querySelector('.vp-end-ring em'), hsec = el.querySelector('.vp-end-sec');
  let left = secs;
  const stop = () => { clearInterval(box._vpEndT); box._vpEndT = null; el.classList.add('is-stopped'); if (hsec) hsec.parentElement.textContent = L('Keyingi kino', 'Следующий фильм'); };
  clearInterval(box._vpEndT);
  box._vpEndT = setInterval(() => {
    if (!el.isConnected) return clearInterval(box._vpEndT);
    if (document.hidden) return;   // boshqa varaqda — kutamiz
    left--;
    if (num) num.textContent = Math.max(0, left);
    if (hsec) hsec.textContent = Math.max(0, left);
    if (fg) fg.style.strokeDashoffset = String(C * (1 - left / secs));
    if (left <= 0) { clearInterval(box._vpEndT); location.href = target.href; }
  }, 1000);
  el.querySelector('.vp-end-cancel').addEventListener('click', stop);
  el.querySelector('.vp-end-replay').addEventListener('click', () => {
    clearInterval(box._vpEndT);
    el.remove(); box.classList.remove('vp-ended');
    onReplay && onReplay();
  });
  return true;
}
/* yangi video qo'yilganda yoki qayta boshlanganda — tugash ekrani yopiladi */
function vpEndClear(box) {
  if (!box) return;
  clearInterval(box._vpEndT); box._vpEndT = null;
  box.querySelector('.vp-end')?.remove();
  box._vpEndEl?.remove(); box._vpEndEl = null;
  box.classList.remove('vp-ended');
}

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
    if (view === 'lang') return head(L('Ovoz tillari', 'Языки озвучки'), 'main') + langs.map(x => row('lang:' + x.dataset.lang, '<i class="pst-gap"></i>', esc(x.getAttribute('aria-label') || x.dataset.lang), '', false, x.classList.contains('is-active'))).join('');
    if (view === 'sleep') return head(L('Uyqu rejimi taymeri', 'Таймер сна'), 'more') + [0, 10, 15, 30, 45, 60].map(m => row('sleep:' + m, '<i class="pst-gap"></i>', m ? L(`${m} daqiqa`, `${m} мин`) : L('O‘chiq', 'Выкл.'), '', false, !m && sleepEnd <= Date.now())).join('');
    if (view === 'more') return head(L('Yana', 'Ещё'), 'main')
      + (v ? toggle('loop', I.loop, L('Videoni takrorlash', 'Повтор видео'), v.loop) + toggle('amb', I.amb, L('Atrof-muhit rejimi', 'Фоновая подсветка'), ambOn()) : '')
      + row('go:sleep', I.moon, L('Uyqu rejimi taymeri', 'Таймер сна'), sleepText(), true)
      + '<hr>' + row('help', I.help, L('Yordam/fikr-mulohaza', 'Справка и отзывы'));
    const qNow = qs.length > 1 ? esc(qs.find(b => b.classList.contains('is-active'))?.textContent || '') : v && v.videoHeight ? v.videoHeight + 'p' : '';
    const lang = langs.find(x => x.classList.contains('is-active'));
    return (qNow ? row(qs.length > 1 ? 'go:q' : 'none', I.q, L('Sifati', 'Качество'), qNow, qs.length > 1) : '')
      + row('go:speed', I.speed, L('Ijro tezligi', 'Скорость'), rate() + 'x', true)
      + (langs.length > 1 ? row('go:lang', I.lang, L('Ovoz tillari', 'Языки озвучки'), esc(lang?.getAttribute('aria-label') || ''), true) : '')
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

/* Katta ekran va tik rejim: o'ng tomonda barmoqni yuqoriga/pastga surish — ovoz, chap tomonda — yorug'lik (2026-12-14).
   Oddiy ko'rinishda ishlamaydi — u yerda surish sahifani aylantiradi.
   Android ilovada (DezoScreen) telefonning o'z ovozi va ekran yorug'ligi o'zgaradi; saytda va eski ilovada — videoniki. */
(function () {
  const root = document.documentElement;
  let g = null, bright = 1, hideT = 0, dimmed = false;
  const phone = () => window.Capacitor?.isPluginAvailable?.('DezoScreen') ? window.Capacitor.Plugins.DezoScreen : null;
  const big = box => root.classList.contains('pv-imm') || box.classList.contains('ytp-pseudo-fs') || !!(document.fullscreenElement || document.webkitFullscreenElement);
  const paintBright = box => box.querySelectorAll('.vp-video, .ytp-stage iframe').forEach(v => { v.style.filter = bright === 1 ? '' : `brightness(${bright.toFixed(2)})`; });
  function hud(box, kind, value, max) {
    let h = box.querySelector(':scope > .pg-hud');
    if (!h) { h = document.createElement('div'); h.className = 'pg-hud'; box.appendChild(h); }
    const icon = kind === 'vol'
      ? '<path d="M4 9v6h4l5 4V5L8 9zM16 8.500a5 5 0 0 1 0 7M18.500 6a8.500 8.500 0 0 1 0 12"/>'
      : '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2"/>';
    h.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg><i><b style="width:${Math.round(value / max * 100)}%"></b></i><span>${Math.round(value * 100)}%</span>`;
    h.classList.add('is-on');
    clearTimeout(hideT);
    hideT = setTimeout(() => h.classList.remove('is-on'), 800);
  }
  document.addEventListener('touchstart', e => {
    g = null;
    const box = e.target.closest?.('.player-wrap.ytp:not(.ytp-native)');
    if (!box || e.touches.length !== 1 || !big(box) || e.target.closest('button, a, input, .vp-bottom, .vp-menu, .pv-ui, .ytp-cover, .pst, .pst-lock')) return;
    const t = e.touches[0], r = box.getBoundingClientRect(), turned = box.classList.contains('ytp-rotated');
    if (!turned && t.clientY - r.top < 30) return;          // tepa chet — telefonning o'z pardasi
    // 90° burilgan ekranda pleyerning «tepasi» ekranning o'ng tomoni
    const side = turned ? (t.clientY > r.top + r.height / 2 ? 'vol' : 'light') : (t.clientX > r.left + r.width / 2 ? 'vol' : 'light');
    const vd = box.querySelector('video'), sl = box.querySelector('#vpVol');
    const vol = vd ? (vd.muted ? 0 : vd.volume) : +(sl?.value ?? 100) / 100;
    const cur = { box, side, turned, x: t.clientX, y: t.clientY, span: (turned ? r.width : r.height) * 0.7 || 200, start: side === 'vol' ? vol : bright, armed: false, dev: phone() };
    g = cur;
    // telefonning hozirgi qiymati javob kelguncha surish kutadi — aks holda ovoz sakrab ketadi
    if (cur.dev) { cur.wait = true; cur.dev.get().then(v => { cur.start = side === 'vol' ? v.volume : v.brightness; cur.wait = false; }).catch(() => { cur.dev = null; cur.wait = false; }); }
  }, { passive: true, capture: true });
  document.addEventListener('touchmove', e => {
    if (!g) return;
    const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
    const up = g.turned ? dx : -dy, across = g.turned ? dy : dx;
    if (!g.armed) {
      if (Math.abs(across) > 14 && Math.abs(across) > Math.abs(up)) { g = null; return; }   // yonga surish — bizniki emas
      if (Math.abs(up) < 12) return;
      g.armed = true;
    }
    if (e.cancelable) e.preventDefault();
    if (g.wait) return;
    const delta = up / g.span;
    if (g.dev) {
      const val = Math.min(1, Math.max(0, g.start + delta));
      if (g.side === 'vol') {
        const vd = g.box.querySelector('video');        // videoning o'z ovozi to'liq — balandlikni telefon boshqaradi
        if (vd) { vd.muted = false; vd.volume = 1; }
        g.dev.setVolume({ value: val }).catch(() => {});
      } else { dimmed = true; g.dev.setBrightness({ value: val }).catch(() => {}); }
      hud(g.box, g.side, val, 1);
    } else if (g.side === 'vol') {
      const val = Math.min(1, Math.max(0, g.start + delta)), sl = g.box.querySelector('#vpVol');
      if (sl) { sl.value = Math.round(val * 100); sl.dispatchEvent(new Event('input', { bubbles: true })); }
      hud(g.box, 'vol', val, 1);
    } else {
      bright = Math.min(1.5, Math.max(0.2, g.start + delta * 1.3));
      paintBright(g.box);
      hud(g.box, 'light', bright, 1.5);
    }
  }, { passive: false, capture: true });
  ['touchend', 'touchcancel'].forEach(n => document.addEventListener(n, e => {
    if (g?.armed && e.cancelable) e.preventDefault();       // surishdan keyin «bosish» hisoblanmasin
    g = null;
  }, { passive: false, capture: true }));
  // katta ekrandan chiqilganda yorug'lik asliga qaytadi
  const restore = () => { if (dimmed) { dimmed = false; phone()?.setBrightness({ value: -1 }).catch(() => {}); } };
  const reset = () => {
    const box = document.getElementById('playerBox');
    if (!box || !big(box)) restore();
    if (box && bright !== 1 && !big(box)) { bright = 1; paintBright(box); }
  };
  window.addEventListener('pagehide', restore);
  document.addEventListener('fullscreenchange', reset);
  new MutationObserver(reset).observe(root, { attributes: true, attributeFilter: ['class'] });
})();
