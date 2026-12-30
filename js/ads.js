/* ============================================================
   DezoMax — reklama (Yandex RSYa, Google AdSense, AdMob, VAST video)
   ------------------------------------------------------------
   - Bannerlar: sahifadagi <div class="ad-slot" data-ad-slot="..."> joylariga chiziladi
     (bosh sahifa qatorlari orasida, katalog, kino sahifasi). ID yo'q bo'lsa — joy ko'rinmaydi.
   - Kino oldidan reklama: saytda — VAST video (masalan Yandex InStream havolasi),
     Android ilovada — Yandex: to'liq ekranli, ochilishdagi, banner, nativ va lenta (DezoAds plagini).
   - Pullik/sinov obunasi faol foydalanuvchilar reklama ko'rmaydi ("Reklamasiz ko'rish").
   ID'larni reklama tarmoqlari tasdiqlagach ADS_CONFIG ga yozing.
   ============================================================ */

const ADS_CONFIG = {
  // Yandex RSYa: RTB blok ID'lari ('R-A-1234567-1'). Bir nechta bo'lsa — navbat bilan
  // on: false — Yandex moderatsiyadan o'tmagan (2026-10-07 rad etildi: haftasiga <100 tashrifchi). O'tmaguncha
  // uning ~1,8 MB kodi yuklanmaydi (sahifa tezroq). Qayta tasdiqlangach — on: true.
  // 2026-12-24: dezomax.uz tasdiqlandi — kabinetdagi 12 ta blokning hammasi ulandi.
  yandex: {
    on: true,
    // sahifadagi .ad-slot joylariga navbat bilan
    banners: ['R-A-20143550-1', 'R-A-20143550-2', 'R-A-20143550-3', 'R-A-20143550-4', 'R-A-20143550-5', 'R-A-20143550-6'],
    fullscreen: { desktop: 'R-A-20143550-7', touch: 'R-A-20143550-8' },   // to'liq ekranli — faqat «Ko'rish» bosilganda (kino oldidan)
    floorAd: { desktop: 'R-A-20143550-9', touch: 'R-A-20143550-10' },     // pastga yopishadigan
    // topAd (R-A-20143550-11, tepaga yopishadigan) 2026-12-24 o'chirildi: sarlavhani surar va pastdagi floorAd chiqmas edi
    feed: 'R-A-20143550-12'                                               // lenta: bosh sahifa va kino sahifasi oxirida
  },
  // Google AdSense: client — hisob ID, slot — banner blok raqami (sayt tasdiqlangach
  // AdSense → Объявления → По рекламным блокам → Медийный блок yaratib, raqamini yozing).
  // Yuklovchi kod va ads.txt har bir sahifada / ildizda turibdi.
  adsense: { client: 'ca-pub-3356248514435871', slot: '' },
  // Monetag In-Page Push (faqat saytda, kino/efir/akkaunt sahifalarida va ilovada emas). Zona: dezomax.uz, 2026-12-15.
  // Qo'shimcha Monetag zonalari (Popunder, Vignette, Push) ataylab ulanmagan — foydalanuvchini bezovta qiladi.
  monetag: { zone: '12497238', src: 'https://nap5k.com/tag.min.js', on: true,
    pages: ['', 'index', 'catalog', 'search', 'marvel', 'favorites', 'movie'], prefixes: ['film/', 'kino/'], delayMs: 4000 },
  // Adsterra banner (faqat sayt; dezomax.uz tasdiqlangan 2026-12-15). Keng slotga 728x90, telefon/tor slotga 300x250.
  // Kino sahifasidagi slotga (data-ad-slot="movie", pleyerdan pastda) ham qo'yiladi. Nativ (85bbba...) hozircha ulanmagan.
  adsterra: { on: true, host: 'https://bancadeltempoidea.org',
    wide: { key: '0d5dda258e929508f6f83e551f9c5b88', w: 728, h: 90 },
    rect: { key: '10d898272f221ae00aefef0132c53ea0', w: 300, h: 250 },
    // Native Banner: keng ekranda (>=740px) konteyner kengligiga cho'ziladi. Reklama chiqmasa — 728x90 ga qaytadi.
    native: { key: '85bbba5697fe14d7a414aee8180b4349', minWidth: 740, waitMs: 9000 },
    // Social Bar 2026-12-21 da o'chirildi: tab sarlavhasida soxta «(1) New Message!» chiqarar edi.
    // Qayta yoqish: social: { key: '9059c4e9ce620f2486fcfc27e843d25a', delayMs: 6000 } qo'shing.
  },
  // Banner uchun tarmoqlar tartibi: birinchi sozlangani ishlatiladi
  bannerOrder: ['yandex', 'adsterra', 'adsense'], // moderatsiya o'tgach: ['adsterra','yandex','adsense']
  // Kino oldidan video reklama (saytda): VAST havola. Yo'q bo'lsa — reklamasiz boshlanadi
  vastUrl: 'https://faithfuloccasion.com/dIm.FrzidQG/NYvHZiG/Ux/Se/mT9zuNZIULl/kUPpTKcc4cMrDnU/x/NID/ECt/N-zpg/wtNZTTE/0pNHQl',   // HilltopAds; video kelmasa — Yandex to'liq ekranli
  skipAfter: 5,           // shuncha soniyadan keyin "O'tkazib yuborish"
  prerollEveryMin: 0,     // 0 — har bir video oldidan (2026-12-30: egasi bir tomoshabinga kamida 5 ta reklama so'radi)
  // Film O'RTASIDA reklama (2026-12-30): faqat o'z videolarimizda (<video>), RuTube/YouTube pleyerlarida emas.
  // vastUrl — HilltopAds «Video: VAST 3.0» zonasi (2026-12-30); bo'sh bo'lsa — o'chiq.
  midroll: { vastUrl: 'https://faithfuloccasion.com/dIm.FrzidQG/NYvHZiG/Ux/Se/mT9zuNZIULl/kUPpTKcc4cMrDnU/x/NID/ECt/N-zpg/wtNZTTE/0pNHQl', everyMin: 15, minMovieMin: 30, notLastMin: 5 },
  // Android ilova (AdMob): kino oldidan interstitial blok ID ('ca-app-pub-.../...')
  admob: { interstitial: '' },
  // Android ilova (Yandex Mobile Ads, ilova ID 20536005): AdMob'dan oldin ishlatiladi.
  // Ilova 1.11.0 dan boshlab ishlaydi (eski versiyalarda shunchaki chiqmaydi)
  yandexApp: {
    interstitial: 'R-M-20536005-1',   // kino oldidan to'liq ekranli
    appOpen: 'R-M-20536005-4',        // ilova ochilganda («Реклама при открытии» bloki; -2 banner bo'lgani uchun chiqmasdi)
    // quyidagilar — ilova 1.12.0 dan:
    banner: 'R-M-20536005-6',         // pastki banner
    bannerMovie: 'R-M-20536005-2',    // kino sahifasidagi pastki banner
    native: 'R-M-20536005-3',         // sahifa qatorlari orasida
    feed: 'R-M-20536005-5'            // bosh sahifa va kino sahifasi oxirida
  },
  appOpenEveryMin: 5      // ilova ochilganda reklama — kamida shuncha daqiqada bir marta (2026-12-30: 20 → 5)
};

const Ads = (() => {
  const C = ADS_CONFIG;
  // ?adtest=1 — ilovada reklamani sinash: Yandex demo bloklari, chastota cheklovisiz (faqat shu manzil bilan ochilganda)
  const AD_TEST = /[?&]adtest=1/.test(location.search);
  if (AD_TEST) C.yandexApp = { interstitial: 'demo-interstitial-yandex', appOpen: 'demo-appopenad-yandex', banner: 'demo-banner-yandex',
    bannerMovie: 'demo-banner-yandex', native: 'demo-native-app-yandex', feed: 'demo-feed-yandex' };
  const LAST_KEY = 'dezomax_ad_last';
  const native = () => !!(window.Capacitor?.isNativePlatform?.());
  const L = (uz, ru) => (typeof LANG !== 'undefined' && LANG === 'ru' ? ru : uz);

  /* Faol pullik yoki sinov obunasi bor — reklama yo'q */
  function adFree() {
    if (document.documentElement.classList.contains('tv-mode')) return true;   // televizorda reklama umuman yo'q
    try {
      const u = typeof Auth !== 'undefined' && Auth.user();
      if (!u) return false;
      const p = Object.assign(defaultProfile(u), readJSON(PROFILE_KEY(u.uid)) || {});
      if (p.role === 'child') return true;   // bolalar rejimida reklama ko'rsatilmaydi (Google bolalar siyosati)
      return p.plan !== 'free' && !!p.planUntil && p.planUntil > Date.now();
    } catch { return false; }
  }

  function bannerNet() {
    for (const n of C.bannerOrder) {
      if (n === 'adsterra' && C.adsterra && C.adsterra.on !== false) return 'adsterra';
      if (n === 'yandex' && C.yandex.on !== false && C.yandex.banners.length) return 'yandex';
      if (n === 'adsense' && C.adsense.client && C.adsense.slot) return 'adsense';
    }
    return null;
  }

  const loaded = {};
  function loadOnce(key, src, attrs = {}) {
    if (loaded[key]) return;
    loaded[key] = true;
    if (document.querySelector(`script[src="${src}"]`)) return;   // sahifa <head>ida allaqachon bor
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    Object.entries(attrs).forEach(([k, v]) => s.setAttribute(k, v));
    document.head.appendChild(s);
  }

  let slotN = 0;
  // YouTube videolari asosiy kontent bo'lgan sahifalarda reklama yo'q (YouTube Developer Policies III.G.1.d)
  const ytPage = () => /\/(qiziqarli|shorts)(\.html)?(\/|$)|\/video\//.test(location.pathname);
  function fill(root = document) {
    if (ytPage()) { root.querySelectorAll('.ad-slot').forEach(s => s.remove()); return; }
    const slots = [...root.querySelectorAll('.ad-slot:not([data-ad-done])')];
    if (!slots.length) return;
    if (native() && plug() && !(adFree() && !AD_TEST)) {
      slots.forEach(s => { s.dataset.adDone = '1'; });
      fillApp(slots);
      return;
    }
    const net = bannerNet();
    const kids = (() => { try { return kidsMode(); } catch { return false; } })();
    if (!net || adFree() || (net === 'adsterra' && kids)) { slots.forEach(s => s.remove()); return; }

    slots.forEach(slot => {
      slot.dataset.adDone = '1';
      const n = ++slotN;
      slot.innerHTML = `
        <div class="ad-head"><span>${L('Reklama', 'Реклама')}</span>${typeof SUBSCRIPTIONS_ON !== 'undefined' && SUBSCRIPTIONS_ON ? `
          <a href="plans.html">${L('Reklamasiz ko‘rish', 'Смотреть без рекламы')} →</a>` : ''}</div>
        <div class="ad-body" id="adBody${n}"></div>`;
      const body = slot.querySelector('.ad-body');

      if (net === 'adsterra') {
        renderAdsterra(slot, body);
      } else if (net === 'yandex') {
        const ids = C.yandex.banners;
        const blockId = ids[(n - 1) % ids.length];
        // reklama haqiqatan chizilmaguncha joy yashirin — bo'sh "Reklama" qutisi ko'rinmasin
        slot.classList.add('is-pending');
        // Yandex reklama bermasa (moderatsiya, reklama yo'q) — AdSense sozlangan bo'lsa o'shani qo'yamiz
        const fallback = () => { if (C.adsterra && C.adsterra.on !== false && !kids) { slot.classList.remove('is-pending'); renderAdsterra(slot, body); } else if (adsenseReady()) { slot.classList.remove('is-pending'); renderAdsense(body); } else slot.remove(); };
        window.yaContextCb = window.yaContextCb || [];
        loadOnce('ya', 'https://yandex.ru/ads/system/context.js');
        window.yaContextCb.push(() => {
          try {
            Ya.Context.AdvManager.render({
              blockId, renderTo: body.id,
              ...(n > ids.length ? { pageNumber: Math.ceil(n / ids.length) } : {}),   // blok takrorlansa
              onRender: () => slot.classList.remove('is-pending'),
              onError: fallback
            });
          } catch { fallback(); }
        });
      } else {
        renderAdsense(body);
      }
    });
  }

  /* Adsterra banner: iframe (srcdoc) ichida — bir sahifada bir nechta slot bir-birining atOptions'ini buzmaydi.
     sandbox: reklama sahifani boshqa manzilga olib keta olmaydi (top-navigation yo'q), popup'ga ruxsat bor. */
  function renderAdsterra(slot, body) {
    const A = C.adsterra;
    const w = slot.getBoundingClientRect().width || window.innerWidth;
    if (A.native && w >= A.native.minWidth) { renderAdsterraNative(slot, body, w); return; }
    renderAdsterraBanner(slot, body, w);
  }

  /* Native Banner: iframe ichida (sandbox), balandligi reklama o'lchamiga qarab o'zi moslashadi.
     waitMs ichida reklama chizilmasa — iframe olib tashlanib, oddiy 728x90 banner qo'yiladi. */
  function renderAdsterraNative(slot, body, w) {
    const A = C.adsterra, N = A.native;
    const f = document.createElement('iframe');
    f.setAttribute('scrolling', 'no');
    f.setAttribute('title', L('Reklama', 'Реклама'));
    f.setAttribute('sandbox', 'allow-scripts allow-popups allow-popups-to-escape-sandbox allow-same-origin');
    f.style.cssText = 'border:0;display:block;width:100%;height:0;overflow:hidden';
    f.srcdoc = `<!doctype html><html><body style="margin:0"><div id="container-${N.key}"></div>` +
      `<script async data-cfasync="false" src="${A.host}/21/${N.key}"><\/script></body></html>`;
    body.appendChild(f);
    const t0 = Date.now();
    const tick = setInterval(() => {
      if (!f.isConnected) { clearInterval(tick); return; }
      let h = 0;
      try { h = f.contentDocument.documentElement.scrollHeight || 0; } catch {}
      if (h > 40) { f.style.height = h + 'px'; if (Date.now() - t0 > 30000) clearInterval(tick); return; }
      if (Date.now() - t0 > N.waitMs) {
        clearInterval(tick);
        f.remove();
        renderAdsterraBanner(slot, body, w);
      }
    }, 500);
  }

  function renderAdsterraBanner(slot, body, w) {
    const A = C.adsterra;
    const u = w >= 740 ? A.wide : (w >= 300 ? A.rect : null);
    if (!u) { slot.remove(); return; }
    const f = document.createElement('iframe');
    f.width = u.w; f.height = u.h;
    f.setAttribute('scrolling', 'no');
    f.setAttribute('loading', 'lazy');
    f.setAttribute('title', L('Reklama', 'Реклама'));
    f.setAttribute('sandbox', 'allow-scripts allow-popups allow-popups-to-escape-sandbox allow-same-origin');
    f.style.cssText = `border:0;display:block;margin:0 auto;max-width:100%;width:${u.w}px;height:${u.h}px;overflow:hidden`;
    f.srcdoc = `<!doctype html><html><body style="margin:0"><script>atOptions={'key':'${u.key}','format':'iframe','height':${u.h},'width':${u.w},'params':{}};<\/script>` +
      `<script data-cfasync="false" src="${A.host}/22/${u.key}"><\/script></body></html>`;
    body.appendChild(f);
  }

  const adsenseReady = () => !!(C.adsense.client && C.adsense.slot);
  function renderAdsense(body) {
    loadOnce('gads', `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${C.adsense.client}`, { crossorigin: 'anonymous' });
    body.innerHTML = `<ins class="adsbygoogle" style="display:block" data-ad-client="${C.adsense.client}"
      data-ad-slot="${C.adsense.slot}" data-ad-format="auto" data-full-width-responsive="true"></ins>`;
    try { (window.adsbygoogle = window.adsbygoogle || []).push({}); } catch {}
  }

  /* ---------- Kino oldidan reklama ---------- */

  function prerollDue() {
    try { return Date.now() - (+localStorage.getItem(LAST_KEY) || 0) > C.prerollEveryMin * 60000; }
    catch { return true; }
  }
  function markShown() { try { localStorage.setItem(LAST_KEY, String(Date.now())); } catch {} }

  /* Hozir kino oldidan reklama ko'rsatiladimi (tashqi pleyerlar muqova chizish uchun so'raydi) */
  function wantsPreroll() {
    if (!AD_TEST && (adFree() || !prerollDue())) return false;
    if (native()) return !!((C.yandexApp.interstitial || C.admob.interstitial) && window.Capacitor?.Plugins?.DezoAds);
    return !!C.vastUrl || yandexPrerollOn();
  }

  /* Saytda kino oldidan: Yandex to'liq ekranli bloki (InStream yo'q) */
  function yandexPrerollOn() {
    if (C.yandex.on === false || !C.yandex.fullscreen || ytPage()) return false;
    try { if (kidsMode()) return false; } catch {}
    return true;
  }

  /* Ekran markazida Yandex qatlami turgan bo'lsa — to'liq ekranli reklama ochiq */
  const fullAdOpen = () => {
    let el = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    while (el && el.parentElement !== document.body) el = el.parentElement;
    return !!el && el.tagName === 'DIV' && +getComputedStyle(el).zIndex >= 2147483000;
  };

  /* Reklama ochilib yopilguncha kutadi; 6 s ichida ochilmasa yoki xato bo'lsa — kino darhol boshlanadi */
  let fullN = 0;
  function yandexPreroll() {
    return new Promise(resolve => {
      let shown = false, done = false, timer = 0;
      const t0 = Date.now();
      const finish = () => { if (done) return; done = true; clearInterval(timer); resolve(); };
      window.yaContextCb = window.yaContextCb || [];
      loadOnce('ya', 'https://yandex.ru/ads/system/context.js');
      window.yaContextCb.push(() => {
        if (done) return;
        try {
          const platform = Ya.Context.AdvManager.getPlatform() === 'desktop' ? 'desktop' : 'touch';
          const n = ++fullN;
          Ya.Context.AdvManager.render({ blockId: C.yandex.fullscreen[platform], type: 'fullscreen', platform,
            ...(n > 1 ? { pageNumber: n } : {}), onError: finish });
        } catch { finish(); }
      });
      timer = setInterval(() => {
        const open = fullAdOpen();
        if (open && !shown) { shown = true; markShown(); }
        else if (!open && (shown || Date.now() - t0 > 6000)) finish();
      }, 300);
    });
  }

  /* box — pleyer (.player-wrap). Reklama (bo'lsa), keyin DezoMax intro'si; tugagach / o'tkazilganda / xato bo'lsa resolve bo'ladi */
  async function preroll(box) {
    await adPreroll(box);
    await brandIntro(box);
  }

  async function adPreroll(box) {
    if (!wantsPreroll()) return;
    if (native()) {
      // ilovada ham avval video (2026-12-30, egasi so'radi); video bo'lmasa — ilovaning o'z to'liq ekranli reklamasi
      if (C.vastUrl && !AD_TEST) {
        let v = null;
        try { v = await withTimeout(loadVast(C.vastUrl), 4000); } catch {}
        if (v && await playVast(box, v)) { markShown(); return; }
      }
      const plugin = window.Capacitor.Plugins.DezoAds;
      // yandexUnitId — yangi ilova (Yandex SDK); eski ilova uni bilmaydi va adUnitId (AdMob) ni ishlatadi
      try { await withTimeout(plugin.interstitial({ yandexUnitId: C.yandexApp.interstitial, adUnitId: C.admob.interstitial }), 20000); markShown(); } catch {}
      return;
    }
    if (!C.vastUrl) { await yandexPreroll(); return; }
    let ad = null;
    try { ad = await withTimeout(loadVast(C.vastUrl), 4000); } catch {}
    if (!ad) { if (yandexPrerollOn()) await yandexPreroll(); return; }
    markShown();
    // video ochilmadi (bloklangan, sekin internet) — Yandex to'liq ekranli
    if (!(await playVast(box, ad)) && yandexPrerollOn()) await yandexPreroll();
  }

  /* DezoMax intro'si — har bir video (film, serial qismi) oldidan; treylerda yo'q (2026-12-10).
     Faqat kompyuterda (2026-12-14): telefon, planshet va ilovada chiqmaydi. Video — Google Play ilovasi reklamasi
     (media/intro-play6.mp4, 5 s; uzun nusxasi media/intro-play.mp4). O'tkazib yuborish tugmasi yo'q, o'rnida «Google Play'dan yuklab olish». */
  const PLAY_URL = 'https://play.google.com/store/apps/details?id=uz.dezomax.app';
  const mobile = () => native() || /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent) || matchMedia('(pointer: coarse) and (hover: none)').matches;
  function brandIntro(box) {
    if (mobile() || document.documentElement.classList.contains('tv-mode') || /[?&]nointro\b/.test(location.search)) return Promise.resolve();   // televizorda Play Market reklamasi yo'q
    return new Promise(resolve => {
      const layer = document.createElement('div');
      layer.className = 'ad-preroll dz-film-intro is-promo';
      layer.innerHTML = `
        <video playsinline preload="auto" src="media/intro-play6.mp4"></video>
        <a class="dz-intro-play" href="${PLAY_URL}" target="_blank" rel="noopener">
          <svg viewBox="0 0 40 44" aria-hidden="true"><path fill="#00d7fe" d="M1.4.8C.9 1.3.6 2.1.6 3.1v37.8c0 1 .3 1.8.8 2.3l.1.1L22.7 22.2v-.5L1.5.7z"/><path fill="#ffce00" d="M29.7 29.3l-7-7.1v-.5l7.1-7.1.2.1 8.4 4.8c2.4 1.4 2.4 3.6 0 5l-8.4 4.8z"/><path fill="#ff3a44" d="M29.9 29.2L22.7 22 1.4 43.3c.8.8 2.1.9 3.6.1l24.9-14.2"/><path fill="#00f076" d="M29.9 14.8L5 .6C3.5-.3 2.2-.1 1.4.7L22.7 22z"/></svg>
          <span><small>GOOGLE PLAY</small>${L('Yuklab olish', 'Скачать')}</span></a>`;
      box.appendChild(layer);
      const v = layer.querySelector('video');
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        try { v.pause(); v.removeAttribute('src'); v.load(); } catch {}
        layer.remove();
        resolve();
      };
      v.addEventListener('ended', finish);
      v.addEventListener('error', finish);
      layer.querySelector('.dz-intro-play').addEventListener('click', () => { try { window.dzTrack && dzTrack.event('intro_play_click', { page: location.pathname }); } catch {} });
      v.play().catch(() => { v.muted = true; v.play().catch(finish); });
      setTimeout(() => { if (!done && v.currentTime === 0) finish(); }, 4000);   // sekin internetda kino kutib qolmasin
    });
  }

  function withTimeout(p, ms) {
    return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms))]);
  }

  const macro = u => u.replace(/\[(CACHEBUSTING|TIMESTAMP)\]/g, (_, k) =>
    k === 'TIMESTAMP' ? new Date().toISOString() : String(Math.floor(Math.random() * 1e8)));
  const ping = u => { try { if (u) new Image().src = macro(u.trim()); } catch {} };
  const texts = (el, sel) => [...el.querySelectorAll(sel)].map(x => x.textContent.trim()).filter(Boolean);
  const secs = s => { const m = /(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(s || ''); return m ? +m[1] * 3600 + +m[2] * 60 + +m[3] : null; };

  /* VAST 2/3/4: Wrapper'larni kuzatib, mp4 faylni, hisoblagichlarni va bosish havolasini yig'amiz */
  async function loadVast(url, depth = 0, acc = { impressions: [], tracking: {}, clicks: [] }) {
    if (depth > 4) return null;
    const u = macro(url);
    // cookie bilan (reklama aniqroq) — server CORS'da ruxsat bermasa, cookie'siz qayta
    const r = await fetch(u, { credentials: 'include' }).catch(() => fetch(u));
    const xml = new DOMParser().parseFromString(await r.text(), 'text/xml');
    const adEl = xml.querySelector('Ad');
    if (!adEl) { texts(xml, 'Error').forEach(ping); return null; }

    acc.impressions.push(...texts(adEl, 'Impression'));
    acc.clicks.push(...texts(adEl, 'Linear ClickTracking'));
    adEl.querySelectorAll('Linear Tracking').forEach(t => {
      const ev = t.getAttribute('event');
      (acc.tracking[ev] = acc.tracking[ev] || []).push(t.textContent.trim());
    });

    const wrapper = adEl.querySelector('Wrapper VASTAdTagURI');
    if (wrapper) return loadVast(wrapper.textContent.trim(), depth + 1, acc);

    const linear = adEl.querySelector('Linear');
    if (!linear) return null;
    const files = [...linear.querySelectorAll('MediaFile')]
      .filter(f => /mp4|webm/.test(f.getAttribute('type') || '') && !/vpaid/i.test(f.getAttribute('apiFramework') || ''))
      .map(f => ({ url: f.textContent.trim(), w: +f.getAttribute('width') || 0 }))
      .filter(f => f.url);
    if (!files.length) return null;
    // ekranga eng mos sifat: 720p atrofida
    files.sort((a, b) => Math.abs(a.w - 1280) - Math.abs(b.w - 1280));
    return {
      ...acc,
      src: files[0].url,
      clickThrough: texts(linear, 'ClickThrough')[0] || '',
      skip: secs(linear.getAttribute('skipoffset')) ?? C.skipAfter
    };
  }

  function playVast(box, ad) {
    return new Promise(resolve => {
      const layer = document.createElement('div');
      layer.className = 'ad-preroll';
      layer.innerHTML = `
        <video playsinline preload="auto" poster="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"></video>
        <span class="ad-preroll-tag">${L('Reklama', 'Реклама')} <b></b></span>
        ${ad.clickThrough ? `<a class="ad-preroll-more" href="${esc(ad.clickThrough)}" target="_blank" rel="noopener sponsored">${L('Batafsil', 'Подробнее')}</a>` : ''}
        <button class="ad-preroll-skip" type="button" disabled></button>`;
      box.appendChild(layer);
      const v = layer.querySelector('video');
      const skip = layer.querySelector('.ad-preroll-skip');
      const left = layer.querySelector('.ad-preroll-tag b');
      const fired = {};
      const fire = ev => { if (!fired[ev]) { fired[ev] = 1; (ad.tracking[ev] || []).forEach(ping); } };

      let done = false;
      const finish = ev => {
        if (done) return;
        done = true;
        if (ev) fire(ev);
        try { v.pause(); v.removeAttribute('src'); v.load(); } catch {}
        layer.remove();
        resolve(!!fired.start);   // video haqiqatan o'ynadimi
      };

      v.src = ad.src;
      v.addEventListener('playing', () => { if (!fired.start) { ad.impressions.forEach(ping); fire('creativeView'); fire('start'); } }, { once: true });
      v.addEventListener('timeupdate', () => {
        const d = v.duration || 0, c = v.currentTime;
        if (d) {
          if (c / d > .25) fire('firstQuartile');
          if (c / d > .5) fire('midpoint');
          if (c / d > .75) fire('thirdQuartile');
          left.textContent = '· ' + Math.max(0, Math.ceil(d - c));
        }
        const wait = Math.ceil(ad.skip - c);
        skip.disabled = wait > 0;
        skip.textContent = wait > 0 ? L(`O‘tkazish: ${wait}`, `Пропустить: ${wait}`) : L('O‘tkazib yuborish ›', 'Пропустить ›');
      });
      v.addEventListener('ended', () => finish('complete'));
      v.addEventListener('error', () => finish());
      skip.addEventListener('click', () => finish('skip'));
      layer.querySelector('.ad-preroll-more')?.addEventListener('click', () => { ad.clicks.forEach(ping); v.pause(); });
      v.addEventListener('pause', () => { if (!done && !v.ended) layer.classList.add('is-paused'); });
      layer.addEventListener('click', e => { if (e.target === v && v.paused) { layer.classList.remove('is-paused'); v.play().catch(() => {}); } });
      skip.textContent = L(`O‘tkazish: ${Math.ceil(ad.skip)}`, `Пропустить: ${Math.ceil(ad.skip)}`);

      v.play().catch(() => { v.muted = true; v.play().catch(() => finish()); });
      setTimeout(() => { if (!fired.start) finish(); }, 8000);   // reklama yuklanmasa — kino kutib qolmasin
    });
  }

  /* Ilova ochilganda reklama (Yandex App Open): ilova sessiyasida bir marta, appOpenEveryMin dan tez emas,
     obunachilar va bolalar rejimiga — yo'q. Kino oldidan reklama yaqinda chiqqan bo'lsa ham — yo'q */
  const OPEN_KEY = 'dezomax_ad_open';
  function appOpen() {
    if (!native() || !C.yandexApp.appOpen || !window.Capacitor?.Plugins?.DezoAds) return;
    try {
      if (AD_TEST) throw 0;
      if (sessionStorage.getItem(OPEN_KEY)) return;
      sessionStorage.setItem(OPEN_KEY, '1');
      const last = Math.max(+localStorage.getItem(OPEN_KEY) || 0, +localStorage.getItem(LAST_KEY) || 0);
      if (Date.now() - last < C.appOpenEveryMin * 60000) return;
    } catch (e) { if (e !== 0) return; }
    setTimeout(() => {
      if (adFree() && !AD_TEST) return;
      window.Capacitor.Plugins.DezoAds.appOpen({ yandexUnitId: C.yandexApp.appOpen })
        .then(() => { try { localStorage.setItem(OPEN_KEY, String(Date.now())); } catch {} })
        .catch(() => {});
    }, 1200);
  }

  /* ---------- Android ilova: banner, nativ, lenta (Yandex, ilova 1.12.0 dan — AdViews.java) ----------
     Banner — WebView ostidagi alohida qator. Nativ va lenta — sahifada qoldirilgan bo'sh joy ustida turadi:
     joy o'zgarsa yoki ustiga oyna/menyu chiqsa, ilovaga xabar beriladi. Eski ilovada caps() yo'q — hech narsa o'zgarmaydi. */
  const plug = () => window.Capacitor?.Plugins?.DezoAds;
  let capsP = null, canFloat = false, dockOn = false;
  function caps() {
    if (!capsP) capsP = native() && plug() ? Promise.resolve().then(() => plug().caps()).then(r => { canFloat = !!r?.float; return !!r?.inline; }).catch(() => false) : Promise.resolve(false);
    return capsP;
  }
  const page = () => (/\/kino\//.test(location.pathname) || /\/film\//.test(location.pathname) ? 'movie'
    : (location.pathname.split('/').pop() || 'index.html').replace('.html', '') || 'index');
  const NO_BANNER = /^(shorts|tv|live|account|admin|plans|downloads|search)$/;

  function safeArea() {
    const bar = document.querySelector('.h5-nav, header.header');
    const top = bar ? Math.max(0, bar.getBoundingClientRect().bottom) : 0;
    const tab = document.querySelector('nav.tabbar');
    const r = tab && tab.getBoundingClientRect();
    let bottom = r && r.height && r.top < innerHeight ? Math.max(0, innerHeight - r.top) : 0;
    if (bottom && document.documentElement.classList.contains('has-float-banner')) bottom += 58;   // menyu tepasidagi banner
    return { top: Math.round(top), bottom: Math.round(bottom) };
  }
  const fullView = () => !!document.fullscreenElement || document.documentElement.classList.contains('pv-imm') || innerWidth > innerHeight;

  const live = new Map();     // kalit -> { el, last }
  const MARK = '<div style="height:1px"></div>';   // bo'sh .ad-slot yashirin bo'ladi (css :empty) — kuzatuvchi ko'ra olsin
  let inlineN = 0, nativeN = 0, ticking = false;

  /* joy ustida boshqa narsa (menyu, qidiruv oynasi, mini-pleyer) turgan bo'lsa — reklama yashiriladi */
  function covered(el, r, safe) {
    const y1 = Math.max(r.top, safe.top) + 4, y2 = Math.min(r.bottom, innerHeight - safe.bottom) - 4;
    if (y2 <= y1) return false;
    return [[r.left + 8, y1], [r.right - 8, y1], [r.left + r.width / 2, (y1 + y2) / 2], [r.left + 8, y2], [r.right - 8, y2]]
      .some(([x, y]) => { const hit = document.elementFromPoint(x, y); return hit && hit !== el && !el.contains(hit); });
  }

  function tick() {
    const safe = safeArea();
    for (const [key, s] of live) {
      if (!s.el.isConnected) { live.delete(key); plug().remove({ key }).catch(() => {}); continue; }
      const r = s.el.getBoundingClientRect();
      const msg = { key, x: Math.round(r.left), y: Math.round(r.top + scrollY), visible: !!r.height && !fullView() && !covered(s.el, r, safe), ...safe };
      const sig = [msg.x, msg.y, msg.visible, msg.top, msg.bottom].join();
      if (sig !== s.last) { s.last = sig; plug().move(msg).catch(() => {}); }
    }
    plug().bannerVisible(dockState()).catch(() => {});
  }

  /* Pastki banner joyi. Yangi ilova (1.13.0): pastki menyu tepasida; menyu yo'q sahifada — eng pastda.
     Eski ilova faqat eng pastda ko'rsata oladi. Menyu ustiga oyna chiqsa yoki yozish boshlansa — yashiriladi. */
  function dockState() {
    let on = !fullView(), above = 0;
    const tab = canFloat && document.querySelector('nav.tabbar');
    const r = tab && tab.getBoundingClientRect();
    if (r && r.height && r.top < innerHeight) {
      above = Math.round(innerHeight - r.top) + 8;
      const y = r.top + r.height / 2;
      if ([r.left + 12, r.left + r.width / 2, r.right - 12].some(x => !tab.contains(document.elementFromPoint(x, y)))) on = false;
      if (document.activeElement?.matches('input:not([type=checkbox]):not([type=radio]), textarea')) on = false;
    }
    if (dockOn) {
      const h = document.documentElement;
      h.classList.toggle('has-float-banner', above > 0);
      h.classList.toggle('has-app-banner', !above);   // pastda turganda menyu bannerga yaqin tushadi (style.css)
      // pastda turganda tizim paneli o'rnini banner egallaydi — sahifa unga joy qoldirmasin
      if (above) { if (h.dataset.sab !== undefined) { h.style.setProperty('--app-sab', h.dataset.sab); delete h.dataset.sab; } }
      else { if (h.dataset.sab === undefined) h.dataset.sab = h.style.getPropertyValue('--app-sab'); h.style.setProperty('--app-sab', '0px'); }
    }
    return { on, above, vw: innerWidth };
  }
  function startTick() {
    if (ticking) return;
    ticking = true;
    setInterval(tick, 150);   // sahifa joylashuvi o'zgarsa (rasmlar, bo'limlar chizilishi) reklama tez ergashsin
    let raf = 0; const soon = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; tick(); }); };
    addEventListener('scroll', soon, { passive: true });
    addEventListener('load', soon);
    try { new ResizeObserver(soon).observe(document.body); } catch {}
    document.addEventListener('fullscreenchange', tick);
    addEventListener('resize', tick);
  }

  /* Ilova sahifa almashganda oldingi sahifaning reklamasini o'zi o'chirmaydi (telefonda tekshirilgan, 2026-12-12): u yangi
     sahifada eski balandligida, kartalar ustida chiqib qolardi. Shuning uchun har bir so'ralgan reklama kalitini yozib
     boramiz va sahifadan chiqishda (yana yangi sahifa ochilganda ham) hammasini o'chiramiz */
  const KEYS = 'dzx_ad_keys';
  const readKeys = () => { try { return JSON.parse(sessionStorage.getItem(KEYS)) || []; } catch { return []; } };
  const rememberKey = k => { try { sessionStorage.setItem(KEYS, JSON.stringify([...readKeys(), k])); } catch {} };
  function dropInline() {
    if (!native() || !plug()) return;
    for (const key of new Set([...readKeys(), ...live.keys()])) plug().remove({ key }).catch(() => {});
    live.clear();
    try { sessionStorage.removeItem(KEYS); } catch {}
  }
  dropInline();                              // oldingi sahifadan qolgani
  addEventListener('pagehide', dropInline);

  async function placeInline(slot, type) {
    const key = type + (++inlineN) + '-' + Date.now();
    const height = type === 'feed' ? Math.round(Math.min(520, innerHeight * 0.62)) : 360;
    slot.innerHTML = `<div class="ad-app" style="height:0"></div>`;
    const box = slot.firstElementChild;
    const width = box.getBoundingClientRect().width;
    if (width < 280) { slot.remove(); return; }
    box.style.height = height + 'px';
    rememberKey(key);
    const r = box.getBoundingClientRect();
    try {
      const res = await plug().inline({ key, type, unit: type === 'feed' ? C.yandexApp.feed : C.yandexApp.native,
        x: Math.round(r.left), y: Math.round(r.top + scrollY), w: Math.round(width), h: height, vw: innerWidth, ...safeArea() });
      if (!box.isConnected) { plug().remove({ key }).catch(() => {}); return; }
      if (res?.height) box.style.height = res.height + 'px';
      live.set(key, { el: box, last: '' });
      startTick();
    } catch { plug().remove({ key }).catch(() => {}); slot.remove(); }   // reklama berilmadi — bo'sh joy qolmaydi
  }

  /* joy ekranga yaqinlashganda yuklanadi */
  function whenNear(el, run) {
    if (!('IntersectionObserver' in window)) return run();
    const io = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { io.disconnect(); run(); } }, { rootMargin: '500px 0px' });
    io.observe(el);
  }

  /* Katalogda kartalar keyin chiziladi: bo'sh ro'yxat ostidagi joy tepada turib, reklama posterlar ustiga tushib qolardi.
     Shuning uchun joydan oldingi ro'yxat (#grid) to'lguncha va joylashuv tinchigunicha kutamiz */
  function whenLaidOut(slot, run) {
    const grid = slot.previousElementSibling && slot.previousElementSibling.id === 'grid' ? slot.previousElementSibling : null;
    if (!grid) return run();
    let n = 0;
    const t0 = Date.now();
    const t = setInterval(() => {
      if (!slot.isConnected) return clearInterval(t);
      if (grid.children.length > 0) n++;
      if (n >= 3 || Date.now() - t0 > 8000) { clearInterval(t); run(); }
    }, 300);
  }

  async function fillApp(slots) {
    const ok = await caps();
    slots.forEach(slot => {
      if (!slot.isConnected) return;
      if (!ok || nativeN >= 4) return slot.remove();   // bir sahifada nativ reklama (2026-12-30: 2 → 4)
      nativeN++;
      slot.innerHTML = MARK;
      whenNear(slot, () => whenLaidOut(slot, () => placeInline(slot, 'native')));
    });
  }

  async function appDock() {
    if (!native() || !plug() || !(await caps())) return;
    if (ytPage() || (adFree() && !AD_TEST)) { plug().banner({ unit: '' }).catch(() => {}); return; }
    const p = page();
    const BANNER_OFF = true;   // pastki banner vaqtincha o'chirilgan (2026-12-11, foydalanuvchi so'rovi) — yoqish: false
    const unit = BANNER_OFF || NO_BANNER.test(p) ? '' : p === 'movie' ? C.yandexApp.bannerMovie : C.yandexApp.banner;
    plug().banner({ unit, ...dockState() }).then(() => {
      if (!unit) return;
      dockOn = true;
      tick();
      startTick();
    }).catch(() => {});

    // lenta — bosh sahifa va kino sahifasining oxirida
    if ((p === 'index' || p === 'movie') && C.yandexApp.feed) {
      setTimeout(() => {
        const foot = document.querySelector('footer');
        if (!foot || document.querySelector('[data-ad-feed]')) return;
        const slot = document.createElement('div');
        slot.className = 'ad-slot ad-feed';
        slot.dataset.adFeed = slot.dataset.adDone = '1';
        slot.style.cssText = 'padding:0 12px';
        slot.innerHTML = MARK;
        foot.before(slot);
        whenNear(slot, () => placeInline(slot, 'feed'));
      }, 2500);
    }
  }

  /* Yopishadigan reklama sahifa menyusini bekitmasin: pastdagisi pastki menyuning TEPASIGA ko'tariladi,
     tepadagisi chiqsa sarlavha pastga suriladi (reklama yopilsa joyiga qaytadi) */
  function makeRoomForSticky() {
    setInterval(() => {
      const nav = document.querySelector('.h5-nav, header.header'), tab = document.querySelector('nav.tabbar');
      const tr = tab && tab.getBoundingClientRect();
      const lift = tr && tr.height && tr.top < innerHeight ? Math.round(innerHeight - tr.top) + 4 : 0;
      let top = 0;
      for (const el of document.body.children) {
        if (el.tagName !== 'DIV' || +getComputedStyle(el).zIndex < 2147483000) continue;
        const box = [...el.querySelectorAll('div')].find(d => getComputedStyle(d).position === 'fixed') || el;
        const r = box.getBoundingClientRect();
        if (!r.height || r.width < innerWidth / 2 || r.height > innerHeight / 2) continue;   // to'liq ekranli emas
        if (r.top <= 1) top = Math.max(top, r.bottom);
        else if (r.top > innerHeight / 2) {
          el.style.translate = lift ? `0 -${lift}px` : '';
          // pastki lenta ekran chetiga yopishmasin: qora fon va ostidan 10px joy (2026-12-29)
          box.style.setProperty('background', '#000', 'important');
          box.style.setProperty('box-sizing', 'content-box', 'important');
          box.style.setProperty('border-bottom', '10px solid #000', 'important');
        }
      }
      if (nav) nav.style.translate = top ? `0 ${Math.round(top) + 22}px` : '';        // 22px — yopish tugmasi
    }, 500);
  }

  /* ---------- Yandex: to'liq ekranli, yopishadigan va lenta bloklari (faqat sayt, monetag bilan bir xil sahifalar) ---------- */
  let extrasDone = false;
  function yandexExtras() {
    const Y = C.yandex, M = C.monetag;
    if (extrasDone || Y.on === false || !M || native() || ytPage()) return;
    const path = location.pathname.replace(/^\/ru(?=\/|$)/, '').replace(/^\/+|\/+$/g, '').replace(/\.html$/, '');
    if (!M.pages.includes(path) && !(M.prefixes || []).some(p => path.startsWith(p))) return;
    try { if (kidsMode()) return; } catch {}
    if (adFree()) return;
    extrasDone = true;
    window.yaContextCb = window.yaContextCb || [];
    loadOnce('ya', 'https://yandex.ru/ads/system/context.js');
    window.yaContextCb.push(() => {
      const show = opts => { try { Ya.Context.AdvManager.render(opts); } catch {} };
      makeRoomForSticky();
      const platform = Ya.Context.AdvManager.getPlatform() === 'desktop' ? 'desktop' : 'touch';
      // bosh sahifada kino taklifi (taklif.js) ochiq bo'lsa — yopishadigan reklama u yopilgandan keyin yuklanadi
      Promise.resolve(window.dzxTaklif).then(() => {
        for (const type of ['floorAd', 'topAd']) {
          const blockId = Y[type] && Y[type][platform];
          if (blockId) show({ blockId, type, platform, darkTheme: true });   // sayt qora — reklama ham qora
        }
      });
      const foot = document.querySelector('footer');
      if (!Y.feed || !foot || !['', 'index', 'movie'].includes(path) && !/^(film|kino)\//.test(path)) return;
      const box = document.createElement('div');
      box.id = 'yaFeed';
      box.style.cssText = 'padding:0 12px';
      foot.before(box);
      show({ blockId: Y.feed, renderTo: box.id, type: 'feed', onError: () => box.remove() });
    });
  }

  /* ---------- Monetag In-Page Push (faqat sayt, tanlangan sahifalar) ---------- */
  let monetagDone = false;
  function monetag() {
    const M = C.monetag;
    if (monetagDone || !M || !M.on || !M.zone || native() || ytPage()) return;
    const page = location.pathname.replace(/^\/ru(?=\/|$)/, '').replace(/^\/+|\/+$/g, '').replace(/\.html$/, '');
    if (!M.pages.includes(page) && !(M.prefixes || []).some(p => page.startsWith(p))) return;
    try { if (kidsMode()) return; } catch {}
    if (adFree()) return;
    monetagDone = true;
    setTimeout(() => {
      if (adFree()) return;   // kutish paytida obuna olingan bo'lsa
      const s = document.createElement('script');
      s.dataset.zone = M.zone;
      s.src = M.src;
      document.body.appendChild(s);
    }, M.delayMs || 0);
  }

  /* ---------- Adsterra Social Bar (faqat sayt, monetag bilan bir xil sahifalar) ---------- */
  let socialDone = false;
  function socialBar() {
    const A = C.adsterra, S = A && A.social, M = C.monetag;
    if (socialDone || !A || !A.on || !S || !S.key || !M || native() || ytPage()) return;
    const page = location.pathname.replace(/^\/ru(?=\/|$)/, '').replace(/^\/+|\/+$/g, '').replace(/\.html$/, '');
    if (!M.pages.includes(page) && !(M.prefixes || []).some(p => page.startsWith(p))) return;
    try { if (kidsMode()) return; } catch {}
    if (adFree()) return;
    socialDone = true;
    setTimeout(() => {
      if (adFree()) return;
      const s = document.createElement('script');
      s.setAttribute('data-cfasync', 'false');
      s.src = `${A.host}/14/${S.key}`;
      document.body.appendChild(s);
    }, S.delayMs || 0);
  }

  /* Birinchi kirish oynasi (js/welcome.js) ochiq turganda yopishadigan/suzuvchi reklama chiqmaydi — u «Keyingi»,
     «O‘tkazib yuborish», «Keyinroq» tugmalarini yopib qo'yardi. Oyna yopilgach yuklanadi. */
  function afterWelcome(fn) {
    const h = document.documentElement;
    if (!h.classList.contains('welcome-lock')) return fn();
    const mo = new MutationObserver(() => { if (!h.classList.contains('welcome-lock')) { mo.disconnect(); fn(); } });
    mo.observe(h, { attributes: true, attributeFilter: ['class'] });
  }
  // Televizorda yopishadigan/suzuvchi reklama yo'q — pult bilan yopib bo'lmaydi va ekranni to'sadi
  const floating = () => afterWelcome(() => { if (document.documentElement.classList.contains('tv-mode')) return; monetag(); socialBar(); yandexExtras(); });

  document.addEventListener('DOMContentLoaded', () => { fill(); appOpen(); appDock(); floating(); });
  if (document.readyState !== 'loading') { fill(); appOpen(); appDock(); floating(); }
  // obuna olinganda — sahifadagi reklamalar darhol yo'qoladi
  document.addEventListener('profilechange', () => { if (adFree()) document.querySelectorAll('.ad-slot').forEach(s => s.remove()); });

  /* ---------- Film o'rtasida reklama ---------- */
  // haqiqatan ko'rilgan vaqt sanaladi (o'tkazib yuborilgan joy hisobga kirmaydi)
  const watched = new WeakMap();
  let midBusy = false;
  document.addEventListener('timeupdate', async e => {
    const v = e.target, M = C.midroll;
    if (!M || !M.vastUrl || midBusy || v.tagName !== 'VIDEO' || v.closest('.ad-preroll')) return;
    const box = v.closest('.player-wrap');
    if (!box || !(v.duration >= M.minMovieMin * 60) || v.duration === Infinity) return;
    let w = watched.get(v);
    if (!w || w.src !== v.currentSrc) watched.set(v, w = { src: v.currentSrc, last: v.currentTime, sum: 0 });
    const d = v.currentTime - w.last;
    w.last = v.currentTime;
    if (d > 0 && d < 2) w.sum += d;
    if (w.sum < M.everyMin * 60 || v.duration - v.currentTime < M.notLastMin * 60 || adFree()) return;
    try { if (kidsMode()) return; } catch {}
    midBusy = true;
    w.sum = 0;
    try {
      const ad = await withTimeout(loadVast(M.vastUrl), 4000);
      if (ad && v.isConnected) {
        v.pause();
        try { await playVast(box, ad); markShown(); }
        finally { if (v.isConnected) v.play().catch(() => {}); }
      }
    } catch {}
    midBusy = false;
  }, true);

  return { fill, preroll, wantsPreroll, adFree };
})();
