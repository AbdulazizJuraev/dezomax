/* ============================================================
   DezoMax — logotip (images/logo/new logo.svg asosida, sahifaga ichki SVG)
   «DEZO» — oq, «MAX» va plyonka — ko'k → qizil → yashil bo'lib almashib turadigan gradient.
   <body> boshida yuklanadi; .logo-img rasmlarini ichki SVG bilan almashtiradi.
   Qayta yig'ish: scratchpad/build-logo.js (SVG o'zgarsa shu skript qayta ishga tushiriladi).
   ============================================================ */

/* Ko'rinish sozlamalari (2026-11-23): yorug' mavzu va shrift o'lchami — localStorage, sahifa chizilishidan oldin (logo.js <body> boshida) */
try { var dzxD = document.documentElement, dzxT = localStorage.getItem('dzx_theme'), dzxF = localStorage.getItem('dzx_font');
  if (dzxT === 'light') dzxD.setAttribute('data-theme', 'light'); if (dzxF && dzxF !== 'm') dzxD.setAttribute('data-fs', dzxF); } catch (e) {}

/* Tekshiruv rejimi (?debug=1): JavaScript xatosi bo'lsa — ekranning pastida qizil yozuv: xato matni va fayl:qator.
   Oddiy foydalanuvchiga ko'rinmaydi. Yuklanmagan rasm (poster) — xato emas, ko'rsatilmaydi. */
(function () {
  if (!/[?&]debug=1/.test(location.search)) return;
  const shown = new Set();
  const show = (msg, src) => {
    const text = String(msg || 'xato').slice(0, 300) + (src ? ' — ' + src : '');
    if (shown.has(text) || shown.size > 4) return;
    shown.add(text);
    const put = () => {
      let box = document.getElementById('dzxErr');
      if (!box) {
        box = document.createElement('div');
        box.id = 'dzxErr';
        box.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:2147483647;padding:10px 12px;border-radius:12px;background:#7f1d1d;color:#fff;font:12px/1.45 monospace;white-space:pre-wrap;word-break:break-all;max-height:40vh;overflow:auto';
        box.addEventListener('click', () => box.remove());
        document.body.appendChild(box);
      }
      box.textContent += (box.textContent ? '\n\n' : 'XATO (skrinshot qilib yuboring):\n') + text;
    };
    document.body ? put() : addEventListener('DOMContentLoaded', put);
  };
  addEventListener('error', e => {
    if (e.target && e.target !== window && e.target.src) {
      if (e.target.tagName === 'SCRIPT') show('Yuklanmadi: ' + e.target.src.split('/').pop());
      return;
    }
    show(e.message, (e.filename || '').split('/').pop() + ':' + e.lineno + ':' + e.colno);
  }, true);
  addEventListener('unhandledrejection', e => show('Promise: ' + ((e.reason && (e.reason.stack || e.reason.message)) || e.reason)));
})();

(function () {
  /* Yangi logotip (2026-10-20, foydalanuvchi tayyorlagan «DezoSite Name.svg» → images/logo/dezomax-logo-2027.webp?v=2).
     Asl CorelDRAW fayli juda og'ir (~2 MB, 300+ tashqi rasm) — saytda tayyor yengil rasm ishlatiladi. */
  function dezoLogoSVG() {
    return '<img class="logo-svg-el" src="images/logo/dezomax-logo-2027-560.webp?v=2" alt="DezoMax" width="980" height="160" decoding="async">';
  }

  /* .logo-img rasmlarini ichki SVG bilan almashtirish */
  function upgradeLogos(root = document) {
    root.querySelectorAll('img.logo-img, img.acc-about-logo').forEach(img => {
      const span = document.createElement('span');
      span.className = img.className.replace('logo-img', 'logo-svg');
      if (img.classList.contains('acc-about-logo')) span.className = 'logo-svg acc-about-logo';
      span.innerHTML = dezoLogoSVG();
      img.replaceWith(span);
    });
  }

  window.dezoLogoSVG = dezoLogoSVG;
  window.upgradeLogos = upgradeLogos;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => upgradeLogos());
  } else {
    upgradeLogos();
  }
  // akkaunt sahifasi kabi keyin chiziladigan joylar uchun
  new MutationObserver(muts => {
    if (muts.some(m => [...m.addedNodes].some(nd => nd.nodeType === 1 && (nd.matches?.('img.logo-img, img.acc-about-logo') || nd.querySelector?.('img.logo-img, img.acc-about-logo'))))) upgradeLogos();
  }).observe(document.documentElement, { childList: true, subtree: true });
})();

// Pastki panel sahifa boshidanoq (2026-11-25): oldingi sahifada saqlangan nusxa (js/common.js renderTabbar → sessionStorage)
// darhol chiziladi — sahifalar orasida panel yo'qolib-chiqmaydi. common.js keyinroq panelni o'sha joyda qayta chizadi (avatar, sanoqlar).
// 2026-11-26: oddiy panel — shisha effekti va suriladigan kapsula olib tashlandi.
(function () {
  try {
    if (document.querySelector('.tabbar') || innerWidth > 900) return;
    const html = sessionStorage.getItem('dzx_tabbar');
    if (!html || !document.body) return;
    const bar = document.createElement('nav');
    bar.className = 'tabbar';
    bar.setAttribute('aria-label', 'Asosiy menyu');
    bar.innerHTML = html;
    document.body.appendChild(bar);
    // faol bo'lim — joriy manzil bo'yicha
    const here = location.pathname.replace(/\/index\.html$/, '/') + location.search;
    let act = null;
    bar.querySelectorAll('.tabbar-item').forEach(a => {
      a.classList.remove('is-active');
      const u = new URL(a.href, location.href), p = u.pathname.replace(/\/index\.html$/, '/');
      if (p + u.search === here || (!act && p === location.pathname.replace(/\/index\.html$/, '/') && !u.search)) act = a;
    });
    bar.querySelectorAll('.tb-pill').forEach(p => p.remove());   // eski saqlangan nusxadagi kapsula
    if (act) act.classList.add('is-active');
  } catch (e) {}
})();

// Sekin internet rejimi (2026-11-25): 2G/3G, «trafik tejash» yoki tezlik < 1,5 Mbit/s bo'lsa — html.dzx-slow, window.DZX_SLOW.
// Unda: rasmlar kichikroq (YouTube 320 px, TMDB bir pog'ona kichik), bosh sahifa slayderi o'zi aylanmaydi va keyingi rasmni oldindan olmaydi.
(function () {
  try {
    const c = navigator.connection;
    let slow = !!c && (c.saveData || /(^|-)(2g|3g)$/.test(c.effectiveType || '') || (c.downlink && c.downlink < 1.5));
    try { const f = localStorage.getItem('dzx_slow'); if (f === '1') slow = true; else if (f === '0') slow = false; } catch (e) {}   // qo'lda yoqish/o'chirish
    window.DZX_SLOW = slow;
    if (slow) document.documentElement.classList.add('dzx-slow');
  } catch (e) {}
})();

// Telefon: pastki navbardagi «Qidiruv» bosilganda sahifaga o'tmasdan, navbarning o'zida qidiruv ochiladi (js/tabsearch.js, 2026-12-23)
(function () {
  const me = document.currentScript, base = me && me.src ? me.src.replace(/logo\.js(\?.*)?$/, '') : 'js/', ver = me && me.src && (me.src.match(/\?(.*)$/) || [])[1];
  let loading = false;
  // Oldindan yuklash: bosilganda open() sinxron ishlasin (aks holda Android WebView klaviaturani ko'rsatmaydi)
  const preload = () => {
    if (window.dzxTabSearch || loading || innerWidth > 900 || /\/search\.html$/.test(location.pathname)) return;
    loading = true;
    const s = document.createElement('script');
    s.src = base + 'tabsearch.js' + (ver ? '?' + ver : '');
    s.onload = () => { loading = false; if (want) { want = false; window.dzxTabSearch && window.dzxTabSearch.open(); } };
    s.onerror = () => { loading = false; if (want) { want = false; location.href = 'search.html'; } };
    document.head.appendChild(s);
  };
  let want = false;
  if (innerWidth <= 900) (window.requestIdleCallback || (f => setTimeout(f, 1500)))(() => setTimeout(preload, 800));
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('nav.tabbar a[href$="search.html"]');
    if (!a || innerWidth > 900 || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    if (/\/search\.html$/.test(location.pathname)) return;
    e.preventDefault();
    if (window.dzxTabSearch) return window.dzxTabSearch.open();
    if (loading) { want = true; return; }
    loading = true;
    const s = document.createElement('script');
    s.src = base + 'tabsearch.js' + (ver ? '?' + ver : '');
    s.onload = () => { loading = false; window.dzxTabSearch && window.dzxTabSearch.open(); };
    s.onerror = () => { loading = false; location.href = a.href; };
    document.head.appendChild(s);
  }, true);
})();
