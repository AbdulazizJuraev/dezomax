/* ============================================================
   DezoMax — Ilovalar sahifasi (ilovalar.html, 2026-11-30)
   Qurilma plitkalari: bosilsa ostida yo'riqnoma ochiladi.
   Orqa fonda chiziqli qurilma rasmlari — har 5 soniyada almashadi.
   DezoMax'ning alohida ilovasi faqat Android'da (Google Play); qolganlari — brauzer orqali.
   ============================================================ */
if (typeof initLayout === 'function') initLayout();   // umumiy menyu (DezoMax 5.0), til, akkaunt tugmasi
(function () {
  const ru = LANG === 'ru';
  const L = (uz, r) => (ru ? r : uz);
  const PLAY = 'https://play.google.com/store/apps/details?id=uz.dezomax.app';
  const SITE = 'https://dezomax.uz';
  const ic = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

  const DEVICES = [
    { k: 'android', name: 'Android', sub: L('Telefon va planshet', 'Телефоны и планшеты'), badge: L('Ilova', 'Приложение'),
      icon: ic('<path d="M7 9h10v8a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1zM7 9a5 5 0 0 1 10 0M9.5 6.2 8.3 4.5M14.5 6.2l1.2-1.7M10 7.4h.01M14 7.4h.01M5 10v5M19 10v5M10 18v2.5M14 18v2.5"/>'),
      steps: [L('Google Play’da «DezoMax» ilovasini oching', 'Откройте приложение «DezoMax» в Google Play'), L('«O‘rnatish» tugmasini bosing', 'Нажмите «Установить»'), L('Ilovani ochib, kino tanlang — tayyor', 'Откройте приложение и выберите фильм — готово')],
      btn: [PLAY, L('Google Play’dan yuklab olish', 'Скачать в Google Play'), true] },
    { k: 'iphone', name: 'iPhone · iPad', sub: L('Safari orqali', 'Через Safari'),
      icon: ic('<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 5h3M11 18.5h2"/>'),
      steps: [L('Safari’da dezomax.uz saytini oching', 'Откройте dezomax.uz в Safari'), L('Pastdagi «Ulashish» tugmasini bosing', 'Нажмите кнопку «Поделиться» внизу'), L('«Bosh ekranga qo‘shish»ni tanlang — DezoMax ilova kabi ochiladi', 'Выберите «На экран Домой» — DezoMax откроется как приложение')],
      btn: [SITE, L('Saytni ochish', 'Открыть сайт')] },
    { k: 'pc', name: L('Kompyuter', 'Компьютер'), sub: 'Windows · macOS · Linux',
      icon: ic('<rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M1.5 19.5h21M9 16.5l-.5 3M15 16.5l.5 3"/>'),
      steps: [L('Chrome, Edge yoki boshqa brauzerda dezomax.uz ni oching', 'Откройте dezomax.uz в Chrome, Edge или другом браузере'), L('Manzil qatoridagi «O‘rnatish» belgisini bosing (Chrome/Edge)', 'Нажмите значок «Установить» в адресной строке (Chrome/Edge)'), L('DezoMax alohida oynada, ilova kabi ochiladi', 'DezoMax откроется в отдельном окне, как приложение')],
      btn: [SITE, L('Saytni ochish', 'Открыть сайт')] },
    { k: 'tv', name: 'Smart TV', sub: L('Samsung · LG · boshqalar', 'Samsung · LG · другие'),
      icon: ic('<rect x="2.5" y="4" width="19" height="12.5" rx="1.5"/><path d="M8 20h8M12 16.5V20"/>'),
      steps: [L('Televizordagi brauzerni oching (Internet / Web Browser)', 'Откройте браузер на телевизоре (Internet / Web Browser)'), L('Manzilga dezomax.uz yozing', 'Введите адрес dezomax.uz'), L('Sahifani sevimlilarga qo‘shing — keyingi safar bir bosishda ochiladi', 'Добавьте страницу в закладки — в следующий раз откроется в одно нажатие')],
      btn: [SITE, L('Saytni ochish', 'Открыть сайт')] },
    { k: 'atv', name: 'Android TV', sub: L('Televizor va pristavkalar', 'Телевизоры и приставки'),
      icon: ic('<rect x="2.5" y="4" width="19" height="12.5" rx="1.5"/><path d="M8 20h8M12 16.5V20M9.5 8.5l5 1.75-5 1.75z"/>'),
      steps: [L('Televizordagi brauzerda dezomax.uz ni oching', 'Откройте dezomax.uz в браузере телевизора'), L('Sahifani sevimlilarga qo‘shing — keyingi safar bir bosishda ochiladi', 'Добавьте страницу в закладки — в следующий раз откроется в одно нажатие'), L('Kinoni tanlab, to‘liq ekranda tomosha qiling', 'Выберите фильм и смотрите на весь экран')],
      btn: [SITE, L('Saytni ochish', 'Открыть сайт')] },
    { k: 'tg', name: 'Telegram', sub: L('Yangi kinolar haqida xabar', 'Новости о новых фильмах'),
      icon: ic('<path d="M21.5 4.5 2.8 11.6c-.9.4-.9 1.6.1 1.9l4.6 1.4 1.8 5.6c.3.8 1.3 1 1.9.4l2.6-2.5 4.8 3.5c.7.5 1.6.1 1.8-.7L23 5.7c.2-.9-.7-1.6-1.5-1.2zM7.5 14.9l10.7-6.8-8.3 8.1"/>'),
      steps: [L('Telegram’da @dezomaxuz kanalini oching', 'Откройте канал @dezomaxuz в Telegram'), L('«Obuna bo‘lish» tugmasini bosing', 'Нажмите «Подписаться»'), L('Yangi kinolar qo‘shilganda birinchi bo‘lib bilasiz', 'Узнавайте о новых фильмах первыми')],
      btn: ['https://t.me/dezomaxuz', L('Kanalni ochish', 'Открыть канал'), true] }
  ];

  /* Orqa fondagi qurilmalar — AI bilan yaratilgan o'zimizning 3D rasmlar (images/apps/*.webp, shaffof fon), har biri o'z joyida, 5 s da almashadi */
  const ART = [
    { k: 'tv', pos: 'is-tr' },
    { k: 'phone', pos: 'is-r' },
    { k: 'laptop', pos: 'is-l' },
    { k: 'remote', pos: 'is-bl' },
    { k: 'tablet', pos: 'is-tl' }
  ];

  const grid = document.getElementById('apGrid'), det = document.getElementById('apDet'), bg = document.getElementById('apBg');
  const h = document.querySelector('.ap-h');
  if (h && h.dataset[ru ? 'ru' : 'uz']) h.innerHTML = h.dataset[ru ? 'ru' : 'uz'].replace(/&lt;br&gt;/g, '<br>');
  document.title = L('Ilovalar — DezoMax', 'Приложения — DezoMax');

  grid.innerHTML = DEVICES.map(d => `<button type="button" class="ap-t" role="listitem" data-k="${d.k}" aria-expanded="false">
      ${d.badge ? `<span class="ap-badge">${d.badge}</span>` : ''}<span class="ap-ic">${d.icon}</span><b>${esc(d.name)}</b><small>${esc(d.sub)}</small></button>`).join('');

  grid.addEventListener('click', e => {
    const t = e.target.closest('.ap-t');
    if (!t) return;
    const d = DEVICES.find(x => x.k === t.dataset.k);
    const open = t.classList.contains('is-on');
    grid.querySelectorAll('.ap-t').forEach(x => { x.classList.remove('is-on'); x.setAttribute('aria-expanded', 'false'); });
    if (open) { det.hidden = true; return; }
    t.classList.add('is-on'); t.setAttribute('aria-expanded', 'true');
    const [href, label, ext] = d.btn;
    det.innerHTML = `<div class="ap-det-h"><span class="ap-ic">${d.icon}</span><div><b>${esc(d.name)}</b><small>${esc(d.sub)}</small></div></div>
      <ol>${d.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
      <a class="ap-go" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}>${esc(label)} →</a>`;
    det.hidden = false;
    det.classList.remove('is-in'); void det.offsetWidth; det.classList.add('is-in');
    if (det.getBoundingClientRect().bottom > innerHeight) det.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });

  bg.innerHTML = ART.map((a, i) => `<img class="ap-art is-${a.k} ${a.pos}${i ? '' : ' is-on'}" src="images/apps/${a.k}.webp" alt="" decoding="async"${i ? ' loading="lazy"' : ''}>`).join('');
  const arts = [...bg.children];
  let cur = 0;
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setInterval(() => {
    if (document.hidden) return;
    arts[cur].classList.remove('is-on');
    cur = (cur + 1) % arts.length;
    arts[cur].classList.add('is-on');
  }, 5000);

  if (typeof applyI18n === 'function') applyI18n();
  const y = document.getElementById('year'); if (y) y.textContent = new Date().getFullYear();
})();
