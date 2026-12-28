/* ============================================================
   DezoMax — QR kod skanerlash (kamera orqali)
   jsQR (js/jsqr.js) faqat ochilganda yuklanadi. Natija:
     - dezomax.uz (yoki zaxira manzil) havolasi bo'lsa — o'sha sahifaga o'tiladi
     - boshqa http(s) havola — yangi oynada ochiladi
     - oddiy matn — nusxalab, ekranda ko'rsatiladi
   ============================================================ */

Object.assign(I18N.uz, {
  'qr.title': 'QR kodni skanerlang',
  'qr.hint': 'Kamerani QR kodga qarating',
  'qr.noCamera': 'Kameraga ruxsat berilmadi yoki topilmadi',
  'qr.textFound': 'Topildi:',
  'qr.copy': 'Nusxalash',
  'qr.copied': 'Nusxalandi'
});
Object.assign(I18N.ru, {
  'qr.title': 'Сканируйте QR-код',
  'qr.hint': 'Наведите камеру на QR-код',
  'qr.noCamera': 'Нет доступа к камере или камера не найдена',
  'qr.textFound': 'Найдено:',
  'qr.copy': 'Копировать',
  'qr.copied': 'Скопировано'
});

let qrLoading = null;
function loadJsQr() {
  if (window.jsQR) return Promise.resolve();
  if (qrLoading) return qrLoading;
  qrLoading = new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = 'js/jsqr.js';
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
  return qrLoading;
}

function ownSiteUrl(text) {
  try {
    const u = new URL(text, location.href);
    return /(^|\.)dezomax\.uz$/i.test(u.hostname) || u.hostname === location.hostname ? u.href : null;
  } catch { return null; }
}

/* ---------- Televizorga kirish: TV ekranidagi QR (account.html?tvcode=XXXXXXXX) ----------
   Ruxsat faqat foydalanuvchi tasdiqlagach beriladi (begona QR hisobni bermasin). */
const tvCodeOf = text => (/[?&]tvcode=([A-Z0-9]{8})\b/.exec(String(text || '')) || [])[1] || '';

function showTvApprove(code) {
  const ru = LANG === 'ru', el = document.createElement('div');
  el.setAttribute('role', 'dialog');
  el.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.88);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:24px;text-align:center';
  el.innerHTML = `
    <h2>${ru ? 'Войти на другом устройстве?' : 'Boshqa qurilmada kirilsinmi?'}</h2>
    <b style="font-size:30px;letter-spacing:4px">${code}</b>
    <p style="max-width:340px">${ru ? 'Разрешайте, только если этот код сейчас на экране вашего телевизора или компьютера. Это устройство получит доступ к вашему аккаунту.' : 'Faqat shu kod hozir o‘z televizoringiz yoki kompyuteringiz ekranida turgan bo‘lsa ruxsat bering. O‘sha qurilma hisobingizga kiradi.'}</p>
    <button type="button" class="btn btn-primary" data-ok>${ru ? 'Разрешить' : 'Ruxsat berish'}</button>
    <button type="button" class="btn" data-no>${ru ? 'Отмена' : 'Bekor qilish'}</button>`;
  document.body.appendChild(el);
  const done = () => { try { sessionStorage.removeItem('dzx_tvcode'); } catch {} el.remove(); };
  el.querySelector('[data-no]').addEventListener('click', done);
  el.querySelector('[data-ok]').addEventListener('click', async e => {
    e.target.disabled = true;
    let msg = ru ? 'Готово — посмотрите на тот экран' : 'Tayyor — o‘sha ekranga qarang';
    try { await Pay._req('POST', '/api/tv/approve', { code }); }
    catch { msg = ru ? 'Не получилось. Обновите код на том экране или войдите заново.' : 'Bo‘lmadi. O‘sha ekrandagi kodni yangilang yoki hisobga qayta kiring.'; }
    el.querySelector('h2').textContent = msg;
    e.target.remove();
    el.querySelector('[data-no]').textContent = ru ? 'Закрыть' : 'Yopish';
  });
}

/* Havola bilan kelinganda (telefon kamerasi): hisobga kirilmagan bo'lsa — kirgandan keyin so'raladi */
(() => {
  let code = tvCodeOf(location.search);
  // Android telefon brauzeri (kamera bilan skanerlangan): tasdiqlash ilovada; ilova yo'q bo'lsa — Play Market
  const ua = navigator.userAgent;
  if (code && /Android/i.test(ua) && !/DezoMax|; wv\)/.test(ua) && !window.Capacitor?.isNativePlatform?.()
      && !document.documentElement.classList.contains('tv-mode')) { openInApp(code); return; }
  try { if (code) sessionStorage.setItem('dzx_tvcode', code); else code = sessionStorage.getItem('dzx_tvcode') || ''; } catch {}
  if (!code) return;
  const wait = setInterval(() => { if (Pay.hasSession()) { clearInterval(wait); showTvApprove(code); } }, 1000);
})();

/* Ilovani ochish; o'rnatilmagan bo'lsa Android o'zi Play Market sahifasiga olib boradi (browser_fallback_url) */
function openInApp(code) {
  const ru = LANG === 'ru', el = document.createElement('div');
  const store = 'https://play.google.com/store/apps/details?id=uz.dezomax.app';
  const link = `intent://tv?code=${code}#Intent;scheme=dezomax;package=uz.dezomax.app;S.browser_fallback_url=${encodeURIComponent(store)};end`;
  el.setAttribute('role', 'dialog');
  el.style.cssText = 'position:fixed;inset:0;z-index:100000;background:#07090d;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center';
  el.innerHTML = `
    <h2>${ru ? 'Вход по QR' : 'QR bilan kirish'}</h2>
    <p style="max-width:340px">${ru ? 'Подтвердите вход в приложении DezoMax. Если его нет, откроется Play Маркет.' : 'Kirishni DezoMax ilovasida tasdiqlang. Ilova bo‘lmasa, Play Market ochiladi.'}</p>
    <a class="btn btn-primary" href="${link}">${ru ? 'Открыть приложение' : 'Ilovada ochish'}</a>
    <p style="max-width:340px;font-size:13px;opacity:.65">${ru ? 'Если приложение уже установлено, но не открылось: обновите его или отсканируйте код внутри приложения (Профиль → QR-сканер).' : 'Ilova bor bo‘lsa-yu ochilmasa: uni yangilang yoki kodni ilova ichida skanerlang (Profil → QR skaner).'}</p>`;
  document.body.appendChild(el);
  setTimeout(() => { location.href = link; }, 300);   // brauzer to'ssa — tugma qoladi
}

async function openQrScanner() {
  let stream = null;
  const el = document.createElement('div');
  el.className = 'qr-scan';
  el.innerHTML = `
    <button type="button" class="qr-scan-close" aria-label="${esc(t('acc.back'))}">${ICONS.left || '←'}</button>
    <h1>${esc(t('qr.title'))}</h1>
    <div class="qr-scan-frame">
      <video class="qr-scan-video" playsinline muted autoplay></video>
      <div class="qr-scan-box"></div>
    </div>
    <p class="qr-scan-hint">${esc(t('qr.hint'))}</p>
    <div class="qr-scan-result" id="qrResult" hidden></div>`;
  document.body.appendChild(el);
  document.documentElement.classList.add('welcome-lock');

  const close = () => {
    try { stream?.getTracks().forEach(tr => tr.stop()); } catch {}
    document.documentElement.classList.remove('welcome-lock');
    el.remove();
  };
  el.querySelector('.qr-scan-close').addEventListener('click', close);

  try {
    await loadJsQr();
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
  } catch {
    el.querySelector('.qr-scan-frame').hidden = true;
    el.querySelector('.qr-scan-hint').hidden = true;
    const r = el.querySelector('#qrResult');
    r.hidden = false;
    r.innerHTML = `<p>${esc(t('qr.noCamera'))}</p>`;
    return;
  }

  const video = el.querySelector('.qr-scan-video');
  video.srcObject = stream;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  let raf = null, done = false;

  const tick = () => {
    if (done) return;
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const code = window.jsQR(img.data, img.width, img.height, { inversionAttempts: 'dontInvert' });
      if (code && code.data) { done = true; onFound(code.data); return; }
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  function onFound(text) {
    cancelAnimationFrame(raf);
    try { stream.getTracks().forEach(tr => tr.stop()); } catch {}
    const own = ownSiteUrl(text);
    if (own && tvCodeOf(own)) { close(); showTvApprove(tvCodeOf(own)); return; }   // ilovadan chiqmasdan
    if (own) { location.href = own; return; }
    if (/^https?:\/\//i.test(text)) { window.open(text, '_blank', 'noopener'); close(); return; }

    el.querySelector('.qr-scan-frame').hidden = true;
    el.querySelector('.qr-scan-hint').hidden = true;
    const r = el.querySelector('#qrResult');
    r.hidden = false;
    r.innerHTML = `
      <small>${esc(t('qr.textFound'))}</small>
      <p class="qr-scan-text">${esc(text)}</p>
      <button type="button" class="btn btn-primary" id="qrCopy">${esc(t('qr.copy'))}</button>`;
    r.querySelector('#qrCopy').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(text); if (typeof toast === 'function') toast(t('qr.copied')); } catch {}
    });
  }
}
