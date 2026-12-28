/* ============================================================
   DezoMax — televizor rejimi (Samsung Tizen, LG webOS va boshqa Smart TV)
   ------------------------------------------------------------
   js/common.js televizorni aniqlasa (yoki ?tv=1) shu fayl yuklanadi va <html> ga .tv-mode qo'shiladi.
   - Pult strelkalari: ekrandagi eng yaqin tugma/kartochkaga o'tish (spatial navigation)
   - OK (Enter): bosish; Back (Tizen 10009 / Esc / Backspace): oyna yopiladi → katta ekrandan chiqiladi → orqaga
   - Pleyer katta ekranda: ←/→ — 10 soniya, OK — pauza/davom, ↑/↓ — panelni ko'rsatish
   - Pult media tugmalari (Play/Pause, ⏪, ⏩) — pleyerga
   - Kino boshlanganda pleyer o'zi katta ekranga o'tadi
   ============================================================ */

(function () {
  const KEY = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, ENTER: 13, BACK: 10009, LG_BACK: 461, ESC: 27, BACKSPACE: 8,
                PLAY_PAUSE: 10252, PLAY: 415, PAUSE: 19, STOP: 413, REW: 412, FF: 417 };
  const DIRS = { [KEY.LEFT]: 'left', [KEY.RIGHT]: 'right', [KEY.UP]: 'up', [KEY.DOWN]: 'down' };
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([type="hidden"]):not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

  // Tizen ilovasida pultning media tugmalarini olish uchun ro'yxatdan o'tkazish (brauzerda — jim o'tadi)
  try {
    const tvi = window.tizen && tizen.tvinputdevice;
    if (tvi) ['MediaPlayPause', 'MediaPlay', 'MediaPause', 'MediaStop', 'MediaRewind', 'MediaFastForward', 'ColorF0Red']
      .forEach(k => { try { tvi.registerKey(k); } catch (e) {} });
  } catch (e) {}

  // televizorda: Play Market havolalari yo'q; to'liq ekranda saytning tepa/past menyusi video ustiga chiqmaydi;
  // «keng ko'rinish» (vp-theater) yoqilgan bo'lsa ham to'liq ekran butun ekranni egallaydi
  const css = document.createElement('style');
  css.textContent = `html.tv-mode a[href*="play.google.com"]{display:none!important}
    html.tv-mode.ytp-lock header, html.tv-mode.ytp-lock nav:not(.player-wrap nav){display:none!important}
    html.tv-mode #playerBox.ytp-pseudo-fs{width:100%!important;height:100%!important;min-height:0!important;margin:0!important}
    #tvGate button{font-family:inherit;font-weight:700;font-size:1.5vw;padding:1vw 2.2vw;border-radius:.6vw;border:.2vw solid #3a4150;background:#161b24;color:#fff;cursor:pointer}
    #tvGate button:focus{background:#7ddc3c;border-color:#fff;color:#07090d;outline:none}
    #tvKb{position:fixed;left:0;right:0;bottom:0;z-index:2147483000;padding:1vw 2vw 1.4vw;background:rgba(10,13,18,.97);border-top:.15vw solid #2a303b}
    #tvKb div{display:flex;justify-content:center;gap:.5vw;margin-top:.5vw}
    #tvKb button{min-width:4.6vw;height:3.6vw;padding:0 .8vw;font-family:inherit;font-weight:700;font-size:1.4vw;border-radius:.5vw;border:.15vw solid #3a4150;background:#161b24;color:#fff;cursor:pointer}
    #tvKb button:focus{background:#7ddc3c!important;border-color:#fff!important;color:#07090d!important;outline:none!important}`;
  document.head.appendChild(css);

  /* ---------- QR bilan kirish: telefondagi DezoMax ilovasi skanerlaydi ----------
     place(holder) — QR blokini sahifaga qo'yadi; alive() false bo'lsa to'xtaydi; done() — kirildi; expired() — yangi kod kerak.
     Server eski bo'lsa (404) hech narsa chizilmaydi. */
  const apiUrl = () => (typeof PAY_API !== 'undefined' && PAY_API ? PAY_API : 'https://pay.dezomax.uz');
  const post = async (path, body) => {
    const r = await fetch(apiUrl() + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw r.status;
    return r.json();
  };
  async function tvQr({ size, font, place, alive, done, expired }) {
    const L = (uz, ru) => (typeof LANG !== 'undefined' && LANG === 'ru' ? ru : uz);
    try {
      if (typeof dzxQR !== 'function') await new Promise((ok, no) => {
        const s = document.createElement('script');
        s.src = new URL('js/qrgen.js?v=1', document.baseURI).href;
        s.onload = ok; s.onerror = no;
        document.head.appendChild(s);
      });
      const t = await post('/api/tv/start', { device: typeof deviceInfo === 'function' ? deviceInfo() : null });
      if (!alive()) return;
      const holder = document.createElement('div');
      holder.style.cssText = 'display:flex;align-items:center;justify-content:center;gap:2vw;text-align:left';
      holder.innerHTML = `<div style="flex:none;width:${size};height:${size};border-radius:.6vw;overflow:hidden">${dzxQR('https://dezomax.uz/account.html?tvcode=' + t.code)}</div>
        <div style="font-size:${font};line-height:1.7;color:#b9c0cc;max-width:30vw">${L('Telefonda DezoMax ilovasini oching → Profil → QR skaner va shu kodni skanerlang.', 'Откройте приложение DezoMax на телефоне → Профиль → QR-сканер и отсканируйте код.')}
        <div style="font-size:1.4em;font-weight:800;letter-spacing:.3vw;color:#fff">${t.code}</div></div>`;
      place(holder);
      // qolgan vaqt. Muddat TV soatidan hisoblanadi (soati noto'g'ri TVda kod darhol "eskirmasin")
      const until = Date.now() + 5 * 60000, left = document.createElement('div');
      left.style.cssText = 'margin-top:.6vw;color:#7ddc3c';
      holder.lastElementChild.appendChild(left);
      const tick = () => {
        const s = Math.max(0, Math.round((until - Date.now()) / 1000));
        left.textContent = L('Kod amal qiladi: ', 'Код действует: ') + Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
        if (!left.isConnected) clearInterval(timer);
      };
      const timer = setInterval(tick, 1000);
      tick();
      while (alive() && Date.now() < until) {
        await new Promise(ok => setTimeout(ok, 3000));
        let p;
        try { p = await post('/api/tv/poll', { secret: t.secret }); } catch (e) { if (e === 410) break; continue; }
        if (!p.token || !alive()) continue;
        localStorage.setItem('dezomax_pay_token', p.token);
        localStorage.setItem('dezomax_user', JSON.stringify({ uid: p.uid, method: p.uid.startsWith('tg_') ? 'telegram' : 'google', email: p.email, name: p.name, at: Date.now() }));
        return done();
      }
      if (alive()) expired();
    } catch (e) {}
  }

  /* Kirish sahifasi (televizorda): chapdagi rasm o'rnida QR */
  (function loginQr() {
    if (!/(^|\/)account(\.html)?$/.test(location.pathname)) return;
    const mount = () => {
      const art = document.querySelector('.al-art');
      if (!art || art.dataset.qr) return;
      art.dataset.qr = '1';
      const run = () => tvQr({
        size: '14vw', font: '1.1vw',
        alive: () => art.isConnected,
        place: holder => {
          art.querySelector('.tv-qr')?.remove();
          holder.className = 'tv-qr';
          holder.style.cssText += ';position:absolute;left:0;right:0;top:80px;bottom:0;flex-direction:column;gap:1vw;padding:0 2vw 1vw;text-align:center;background:rgba(4,16,2,.94)';
          art.appendChild(holder);
        },
        done: () => {
          const next = new URLSearchParams(location.search).get('next');
          location.href = new URL(next && /^[a-z]+\.html$/.test(next) ? next : 'tvhome.html', document.baseURI).href;
        },
        expired: run
      });
      run();
    };
    const start = () => {
      const root = document.getElementById('account');
      if (!root) return;
      new MutationObserver(mount).observe(root, { childList: true });
      mount();
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  })();

  /* ---------- Qidiruv: ekran klaviaturasi (pult bilan yozish) ----------
     Qidiruv sahifasi ochilganda yoki maydonda OK bosilganda pastda chiqadi. «Tayyor» yoki Orqaga — yopadi. */
  (function searchKeyboard() {
    if (!/(^|\/)search(\.html)?$/.test(location.pathname)) return;
    const LAYOUTS = {
      uz: ['1234567890', 'qwertyuiop', 'asdfghjkl', 'zxcvbnm'],
      ru: ['1234567890', 'йцукенгшщзхъ', 'фывапролджэ', 'ячсмитьбюё']
    };
    const start = () => {
      const input = document.getElementById('searchInput');
      if (!input) return;
      input.readOnly = true;   // televizorning o'z klaviaturasi ustma-ust chiqmasin
      let lang = typeof LANG !== 'undefined' && LANG === 'ru' ? 'ru' : 'uz';
      const set = v => { input.value = v; input.dispatchEvent(new Event('input', { bubbles: true })); };
      const box = () => document.getElementById('tvKb');

      function close() {
        box()?.remove();
        document.body.style.paddingBottom = '';
        input.focus({ preventScroll: true });
      }
      function draw(focusLabel) {
        const L = (uz, ru) => (lang === 'ru' ? ru : uz);
        const kb = box() || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'tvKb' }));
        kb.setAttribute('role', 'dialog');
        kb.innerHTML = '';
        const row = keys => {
          const r = document.createElement('div');
          for (const [label, fn, wide] of keys) {
            const b = document.createElement('button');
            b.type = 'button';
            b.textContent = label;
            if (wide) b.style.minWidth = wide;
            b.onclick = fn;
            r.appendChild(b);
          }
          kb.appendChild(r);
        };
        const chars = list => [...list].map(c => [c, () => set(input.value + c)]);
        const [digits, a, b, c] = LAYOUTS[lang];
        row(chars(digits));
        row(chars(a));
        row(lang === 'uz' ? [...chars(b), ['o‘', () => set(input.value + 'o‘')], ['g‘', () => set(input.value + 'g‘')]] : chars(b));
        row(chars(c));
        row([
          [lang === 'uz' ? 'РУ' : 'UZ', () => { lang = lang === 'uz' ? 'ru' : 'uz'; draw(lang === 'uz' ? 'РУ' : 'UZ'); }, '7vw'],
          [L('Bo‘sh joy', 'Пробел'), () => set(input.value + ' '), '22vw'],
          [L('O‘chirish', 'Стереть'), () => set(input.value.slice(0, -1)), '10vw'],
          [L('Tozalash', 'Очистить'), () => set(''), '10vw'],
          [L('Tayyor', 'Готово'), close, '10vw']
        ]);
        const all = [...kb.querySelectorAll('button')];
        (all.find(x => x.textContent === focusLabel) || all.find(x => x.textContent === (lang === 'uz' ? 'q' : 'й')))?.focus({ preventScroll: true });
      }
      function open() {
        if (box()) return;
        draw();
        // natijalar klaviatura ustida ko'rinsin
        document.body.style.paddingBottom = box().offsetHeight + 'px';
        scrollTo(0, Math.max(0, input.getBoundingClientRect().top + scrollY - innerHeight * 0.12));
      }

      input.addEventListener('click', open);
      // window + capture: pultning umumiy boshqaruvidan oldin ishlaydi
      addEventListener('keydown', e => {
        const k = e.keyCode, take = () => { e.preventDefault(); e.stopImmediatePropagation(); };
        if (!box()) {
          if (k === KEY.ENTER && document.activeElement === input) { take(); open(); }
          return;
        }
        if (k === KEY.BACK || k === KEY.LG_BACK || k === KEY.ESC) { take(); close(); }
        else if (k === KEY.BACKSPACE) { take(); set(input.value.slice(0, -1)); }
        else if (e.key && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { take(); set(input.value + e.key); }   // oddiy klaviatura ham ishlaydi
      }, true);

      if (!new URLSearchParams(location.search).get('q')) setTimeout(open, 800);
    };
    if (document.readyState === 'complete') start(); else addEventListener('load', start);
  })();

  /* ---------- Televizorda ko'rish — faqat obuna bilan ----------
     Ro'yxat, qidiruv va hisob sahifalari ochiq; qolgan sahifalarda (film, serial, TV, sport) obuna serverdan
     tekshiriladi. Obuna Android ilovada (Google Play) sotiladi, televizorda o'sha Google hisob bilan kiriladi. */
  (function gate() {
    if (/(^|\/)(index|tvhome|search|catalog|account|plans|privacy|terms)?(\.html)?$/.test(location.pathname)) return;
    const OK = 'dzx_tv_sub';
    let token = '';
    try {
      token = localStorage.getItem('dezomax_pay_token') || '';
      if (token && +sessionStorage.getItem(OK) > Date.now()) return;
    } catch (e) {}

    const L = (uz, ru) => (typeof LANG !== 'undefined' && LANG === 'ru' ? ru : uz);
    const box = document.createElement('div');
    box.id = 'tvGate';
    box.setAttribute('role', 'dialog');
    box.style.cssText = 'position:fixed;inset:0;z-index:2147483600;background:#07090d;color:#fff;overflow:hidden';
    const content = document.createElement('div');
    content.style.cssText = 'position:relative;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.6vw;text-align:center;padding:0 10vw;text-shadow:0 .2vw 1vw #000';
    // obuna tasdiqlanmaguncha hech narsa ijro etilmaydi
    const hush = () => {
      document.querySelectorAll('video, audio').forEach(v => v.pause());
      document.querySelectorAll('iframe').forEach(f => f.remove());
      // pleyer fokusni olib qo'ymasin — pult doim shu oynada
      if (!box.contains(document.activeElement)) box.querySelector('button')?.focus();
    };
    document.addEventListener('play', e => e.target.pause(), true);
    setInterval(hush, 500);

    /* Orqa fon: qiya terilgan posterlar devori, o'rtasi qoraytirilgan (matn va QR aniq ko'rinsin) */
    function wall() {
      if (typeof MOVIES === 'undefined') return;
      // faqat haqiqiy afishalar (TMDB) — video kadrlari va bo'sh rasmlar tushmasin
      const list = MOVIES.filter(m => /image\.tmdb\.org/.test(m.vposter || m.poster) && m.franchise !== 'tahlil')
        .map(m => String(m.vposter || m.poster).replace(/\/t\/p\/\w+\//, '/t/p/w185/'));
      const grid = document.createElement('div');
      grid.style.cssText = 'position:absolute;left:-20vw;top:-24vw;width:140vw;display:grid;grid-template-columns:repeat(14,1fr);gap:.8vw;transform:rotate(-12deg);opacity:.75';
      for (let i = 0; i < 98 && list.length; i++) {
        const img = new Image();
        img.alt = '';
        img.style.cssText = 'width:100%;aspect-ratio:2/3;object-fit:cover;border-radius:.5vw;background:#161b24';
        img.onerror = () => { img.style.visibility = 'hidden'; };
        img.src = list.splice(Math.floor(Math.random() * list.length), 1)[0];
        grid.appendChild(img);
      }
      const shade = document.createElement('div');
      shade.style.cssText = 'position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(7,9,13,.94) 0%,rgba(7,9,13,.86) 42%,rgba(7,9,13,.35) 100%)';
      box.prepend(grid, shade);
    }

    function draw(title, text, buttons) {
      content.innerHTML = `<div style="font-size:3vw;font-weight:800">${title}</div>
        <div style="font-size:1.5vw;line-height:1.6;color:#b9c0cc">${text}</div><div style="display:flex;gap:1.2vw;margin-top:1vw"></div>`;
      for (const [label, fn] of buttons) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.onclick = fn;
        content.lastElementChild.appendChild(b);
      }
      box.querySelector('button')?.focus();
    }

    const login = [L('Google bilan kirish', 'Войти через Google'), () => { location.href = new URL('account.html?next=tvhome.html', document.baseURI).href; }];
    const other = [L('Boshqa hisob', 'Другой аккаунт'), () => { try { localStorage.removeItem('dezomax_pay_token'); } catch (e) {} check(); }];
    /* QR bilan kirish. Server eski bo'lsa — faqat Google tugmasi qoladi */
    let qrRun = 0;
    function qrLogin() {
      const run = qrRun;
      tvQr({ size: '15vw', font: '1.4vw', place: h => content.lastElementChild.before(h),
        alive: () => run === qrRun && box.isConnected, done: () => check(), expired: () => check() });
    }
    const home = [L('Bosh sahifa', 'На главную'), () => { location.href = new URL('tvhome.html', document.baseURI).href; }];
    const retry = [L('Qayta tekshirish', 'Проверить ещё раз'), check];
    const howTo = L('Televizorda ko‘rish uchun obuna kerak. Obuna DezoMax Android ilovasida (Google Play) rasmiylashtiriladi,<br>keyin televizorda o‘sha hisob bilan kiring.',
      'Для просмотра на телевизоре нужна подписка. Оформите её в приложении DezoMax для Android (Google Play),<br>затем войдите на телевизоре с тем же аккаунтом.');

    async function check() {
      try { token = localStorage.getItem('dezomax_pay_token') || ''; } catch (e) {}
      qrRun++;
      if (!token) { draw(L('Faqat obuna bilan', 'Только по подписке'), howTo, [login, home]); return qrLogin(); }
      draw(L('Obuna tekshirilmoqda…', 'Проверяем подписку…'), '', [home]);
      try {
        const api = typeof PAY_API !== 'undefined' && PAY_API ? PAY_API : 'https://pay.dezomax.uz';
        const r = await fetch(api + '/api/me', { headers: { Authorization: 'Bearer ' + token } });
        if (r.status === 401) { localStorage.removeItem('dezomax_pay_token'); return check(); }
        if (!r.ok) throw 0;
        const me = await r.json();
        const until = Math.max(...[me.play, me.promo].map(s => (s && s.plan && s.until) || 0));
        if (until > Date.now()) {
          sessionStorage.setItem(OK, Math.min(until, Date.now() + 10 * 60000));
          location.reload();   // sahifa qaytadan ochiladi — kino o'zi boshlanadi
          return;
        }
        draw(L('Obuna topilmadi', 'Подписка не найдена'), howTo, [retry, other, home]);
      } catch (e) {
        draw(L('Serverga ulanib bo‘lmadi', 'Нет связи с сервером'), L('Internetni tekshirib, qayta urinib ko‘ring.', 'Проверьте интернет и повторите.'), [retry, home]);
      }
    }

    box.appendChild(content);
    wall();
    document.body.appendChild(box);
    check();
  })();

  const visible = el => {
    if (el.closest('[hidden], [inert], [aria-hidden="true"]')) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return false;
    const st = getComputedStyle(el);
    return st.visibility !== 'hidden' && st.display !== 'none' && Number(st.opacity) > 0.05;
  };

  // ochiq oyna (modal) bo'lsa — faqat uning ichida yuramiz
  const scopeRoot = () =>
    [...document.querySelectorAll('.offline-modal, .soc-sheet-wrap, .vp-menu:not([hidden]), [role="dialog"]')].filter(visible).pop()
    || (fullPlayer() || document);

  function fullPlayer() {
    const fs = document.fullscreenElement || document.webkitFullscreenElement;
    return fs || document.querySelector('.player-wrap.ytp-pseudo-fs');
  }

  const candidates = root => [...root.querySelectorAll(FOCUSABLE)].filter(el => !el.closest('.vp-ui[hidden]') && visible(el));

  /* Yo'nalish bo'yicha eng yaqin element: asosiy o'q bo'yicha masofa + yon tomonga og'ish (jarima bilan) */
  function nearest(from, dir, list) {
    const a = from.getBoundingClientRect();
    const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bestScore = Infinity;
    for (const el of list) {
      if (el === from || el.contains(from) || from.contains(el)) continue;
      const b = el.getBoundingClientRect();
      const bx = b.left + b.width / 2, by = b.top + b.height / 2;
      let main, side;
      if (dir === 'right') { if (b.left < a.right - 6 && bx <= ax + 4) continue; main = Math.max(0, b.left - a.right); side = Math.abs(by - ay); }
      if (dir === 'left')  { if (b.right > a.left + 6 && bx >= ax - 4) continue; main = Math.max(0, a.left - b.right); side = Math.abs(by - ay); }
      if (dir === 'down')  { if (b.top < a.bottom - 6 && by <= ay + 4) continue; main = Math.max(0, b.top - a.bottom); side = Math.abs(bx - ax); }
      if (dir === 'up')    { if (b.bottom > a.top + 6 && by >= ay - 4) continue; main = Math.max(0, a.top - b.bottom); side = Math.abs(bx - ax); }
      // gorizontal qatorda yurganda boshqa qatorga sakramasin; vertikalda chap-o'ng og'ish kamroq muhim
      const score = main + side * (dir === 'left' || dir === 'right' ? 3 : 0.6);
      if (score < bestScore) { bestScore = score; best = el; }
    }
    return best;
  }

  function focusEl(el) {
    if (!el) return;
    el.focus({ preventScroll: true });
    // gorizontal qatorlar (karusellar) ichida ham ko'rinadigan joyga suriladi
    // shakl (kirish oynasi) ichida faqat ko'rinmay qolsa suriladi — aks holda har bosishda butun oyna qimirlaydi
    const pos = el.closest('.al-card, form') ? 'nearest' : 'center';
    el.scrollIntoView({ block: pos, inline: pos, behavior: 'smooth' });
  }

  function firstFocus() {
    const root = scopeRoot();
    const pref = root === document
      // kino sahifasida avval pleyerning «play» tugmasi — bitta OK bilan qo'yiladi
      ? document.querySelector('#player .ytp-cover:not([hidden])') || document.querySelector('.hero .btn-primary, .hero a.btn, main a.card, main .btn-primary, main a, main button')
      : null;
    const el = (pref && visible(pref)) ? pref : candidates(root)[0];
    focusEl(el);
  }

  function back() {
    if (document.getElementById('tvGate')) {   // obuna oynasi: orqaga yoki bosh sahifaga
      if (history.length > 1) history.back(); else location.href = new URL('tvhome.html', document.baseURI).href;
      return;
    }
    const modal = document.querySelector('.offline-modal');
    if (modal) { modal.remove(); return; }
    const sheet = document.querySelector('.soc-sheet-wrap [data-close]');
    if (sheet) { sheet.click(); return; }
    const menu = document.querySelector('.vp-menu:not([hidden])');
    if (menu) { document.querySelector('#vpGear')?.click(); return; }
    const fp = fullPlayer();
    if (fp && typeof ytToggleFullscreen === 'function') { ytToggleFullscreen(fp.closest('.player-wrap') || fp); return; }
    if (history.length > 1 && !/(^|\/)(index\.html)?$/.test(location.pathname)) { history.back(); return; }
    // bosh sahifada — ilovadan chiqish (Samsung Tizen / LG webOS)
    try {
      if (window.tizen) tizen.application.getCurrentApplication().exit();
      else if (/Web0S|webOS/i.test(navigator.userAgent)) window.close();
    } catch (e) {}
  }

  /* Pleyerga buyruq: faol pleyer konteyneriga klaviatura hodisasi yuboriladi (vplayer/ytplayer o'zi tinglaydi) */
  function playerKey(code) {
    const box = document.querySelector('.player-wrap.ytp');
    if (!box) return false;
    box.dispatchEvent(new KeyboardEvent('keydown', { code, key: code, bubbles: false }));
    return true;
  }

  // boshqargan tugmamiz pleyerning o'z ishlovchisiga ham yetib bormasin (aks holda 20 s suriladi)
  const stop = e => { e.preventDefault(); e.stopPropagation(); };

  document.addEventListener('keydown', e => {
    const k = e.keyCode;
    const tag = (e.target && e.target.tagName) || '';
    const typing = (tag === 'INPUT' && !/^(button|checkbox|radio|range|submit)$/i.test(e.target.type)) || tag === 'TEXTAREA';

    // media tugmalar
    if (k === KEY.PLAY_PAUSE || k === KEY.PLAY || k === KEY.PAUSE) { if (playerKey('Space')) stop(e); return; }
    if (k === KEY.REW) { if (playerKey('ArrowLeft')) stop(e); return; }
    if (k === KEY.FF) { if (playerKey('ArrowRight')) stop(e); return; }
    if (k === KEY.STOP) { const fp = fullPlayer(); if (fp) back(); return; }

    if (k === KEY.BACK || k === KEY.LG_BACK || k === KEY.ESC ||(k === KEY.BACKSPACE && !typing)) { stop(e); back(); return; }

    // katta ekrandagi pleyer: ←/→ — 10 s (pleyerning o'zi qiladi), OK — pauza, ↑/↓ — panel
    const fp = document.getElementById('tvGate') ? null : fullPlayer();
    const menuOpen = document.querySelector('.vp-menu:not([hidden])');
    if (fp && !menuOpen) {
      const box = fp.closest ? (fp.closest('.player-wrap') || fp) : fp;
      if (k === KEY.LEFT || k === KEY.RIGHT) {
        if (!box.contains(document.activeElement) || document.activeElement === box || document.activeElement?.classList.contains('vp-seek')) {
          stop(e); playerKey(k === KEY.LEFT ? 'ArrowLeft' : 'ArrowRight');
          box.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
          return;
        }
      }
      if (k === KEY.ENTER && (document.activeElement === box || !box.contains(document.activeElement))) {
        stop(e); playerKey('Space'); box.dispatchEvent(new MouseEvent('mousemove', { bubbles: true })); return;
      }
      if (k === KEY.UP || k === KEY.DOWN) box.dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
    }

    const dir = DIRS[k];
    if (dir) {
      if (typing && (dir === 'left' || dir === 'right')) return;     // matn ichida kursor yuradi
      const cur = document.activeElement;
      stop(e);
      if (!cur || cur === document.body || !visible(cur)) { firstFocus(); return; }
      const next = nearest(cur, dir, candidates(scopeRoot()));
      if (next) focusEl(next);
      else if (dir === 'up') { window.scrollBy({ top: -innerHeight * 0.6, behavior: 'smooth' }); }
      return;
    }

    if (k === KEY.ENTER) {
      const el = document.activeElement;
      // <div tabindex> kabi elementlar Enter'ni o'zi bosmaydi
      if (el && el !== document.body && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) { stop(e); el.click(); }
    }
  }, true);

  // kino boshlanganda — darhol katta ekranga (televizorda pleyer kichik oynada ko'rinishi noqulay)
  document.addEventListener('click', e => {
    const cover = e.target.closest && e.target.closest('.ytp-cover');
    if (!cover) return;
    const box = cover.closest('.player-wrap');
    setTimeout(() => {
      if (box && box.isConnected && !fullPlayer() && typeof ytToggleFullscreen === 'function') ytToggleFullscreen(box);
      box?.focus({ preventScroll: true });
    }, 400);
  });

  // sahifa ochilganda birinchi tugma tanlangan bo'lsin (pult bilan darhol yurish mumkin)
  const start = () => setTimeout(() => { if (!document.activeElement || document.activeElement === document.body) firstFocus(); }, 700);
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
})();
