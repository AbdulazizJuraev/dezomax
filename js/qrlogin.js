/* ============================================================
   DezoMax — QR bilan kirish: telefondagi DezoMax ilovasi skanerlaydi
   ------------------------------------------------------------
   account.html (televizor va kompyuter) kirish sahifasida chapdagi rasm o'rniga QR chiqadi.
   Televizordagi obuna oynasi (js/tvmode.js) ham shu fayldagi window.dzxQrLogin ni ishlatadi.
   ============================================================ */

(function () {
  const apiUrl = () => (typeof PAY_API !== 'undefined' && PAY_API ? PAY_API : 'https://pay.dezomax.uz');
  const post = async (path, body) => {
    const r = await fetch(apiUrl() + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) throw r.status;
    return r.json();
  };

  /* place(holder) — QR blokini sahifaga qo'yadi; alive() false bo'lsa to'xtaydi; done() — kirildi; expired() — yangi kod kerak.
     Server javob bermasa hech narsa chizilmaydi. */
  window.dzxQrLogin = async function ({ size, font, place, alive, done, expired }) {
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
      // qolgan vaqt. Muddat shu qurilma soatidan hisoblanadi (soati noto'g'ri TVda kod darhol "eskirmasin")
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
        if (document.hidden) continue;   // yashirin varaq serverni bezovta qilmaydi
        let p;
        try { p = await post('/api/tv/poll', { secret: t.secret }); } catch (e) { if (e === 410) break; continue; }
        if (!p.token || !alive()) continue;
        localStorage.setItem('dezomax_pay_token', p.token);
        localStorage.setItem('dezomax_user', JSON.stringify({ uid: p.uid, method: p.uid.startsWith('tg_') ? 'telegram' : 'google', email: p.email, name: p.name, at: Date.now() }));
        localStorage.removeItem('dezomax_signed_out');
        return done();
      }
      if (alive()) expired();
    } catch (e) {}
  };

  /* Kirish sahifasi: televizorda va keng ekranli kompyuterda. Telefonda chiqmaydi (o'z ekranini skanerlab bo'lmaydi). */
  if (!/(^|\/)account(\.html)?$/.test(location.pathname)) return;
  const isTv = () => document.documentElement.classList.contains('tv-mode');
  const wanted = () => isTv() || (!window.Capacitor?.isNativePlatform?.() && matchMedia('(min-width: 900px) and (pointer: fine)').matches);
  const mount = () => {
    const art = document.querySelector('.al-art');
    if (!art || art.dataset.qr || !wanted()) return;
    art.dataset.qr = '1';
    const run = () => window.dzxQrLogin({
      size: 'min(14vw, 270px)', font: 'clamp(13px, 1.1vw, 21px)',
      alive: () => art.isConnected,
      place: holder => {
        art.querySelector('.tv-qr')?.remove();
        holder.className = 'tv-qr';
        holder.style.cssText += ';position:absolute;left:0;right:0;top:80px;bottom:0;flex-direction:column;gap:1vw;padding:0 2vw 1vw;text-align:center;background:rgba(4,16,2,.94)';
        art.appendChild(holder);
      },
      done: () => {
        const next = new URLSearchParams(location.search).get('next');
        if (next && /^[a-z]+\.html$/.test(next)) location.href = new URL(next, document.baseURI).href;
        else if (isTv()) location.href = new URL('tvhome.html', document.baseURI).href;
        else location.reload();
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
