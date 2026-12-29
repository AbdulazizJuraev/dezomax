/* ============================================================
   DezoMax — kino sahifasida like/dislike, ulashish va izohlar
   Ma'lumot to'lov serverida (server/server.js: /social, /api/react, /api/comment).
   Baho va izoh — faqat kirgan foydalanuvchi (Google/Telegram); ko'rish — hamma.
   Guruhli seriallarda baho va izohlar butun serialga (guruh kartasiga) yoziladi.
   ============================================================ */

Object.assign(I18N.uz, {
  'soc.like': 'Yoqdi',
  'soc.dislike': 'Yoqmadi',
  'soc.share': 'Ulashish',
  'soc.copy': 'Havolani nusxalash',
  'soc.copied': 'Havola nusxalandi',
  'soc.comments': 'Izohlar',
  'soc.ytComments': 'Video izohlari',
  'soc.ytAll': 'Barcha izohlar asl videoda',
  'soc.ytMore': 'Yana {n} ta izoh',
  'soc.ytViews': 'shundan asl videoda',
  'soc.placeholder': 'Fikringizni yozing…',
  'soc.send': 'Yuborish',
  'soc.login': 'Baho berish va izoh yozish uchun kiring',
  'soc.loginBtn': 'Kirish',
  'soc.empty': 'Hali izoh yo‘q — birinchi bo‘lib yozing',
  'soc.delete': 'O‘chirish',
  'soc.delAsk': 'Izoh o‘chirilsinmi?',
  'soc.more': 'Yana ko‘rsatish',
  'soc.off': 'Izohlar vaqtincha ishlamayapti',
  'soc.now': 'hozirgina',
  'soc.min': 'daq. oldin',
  'soc.hour': 'soat oldin',
  'soc.day': 'kun oldin',
  'soc.views': 'marta ko‘rilgan',
  'soc.added': 'Yuklangan',
  'soc.times': 'marta',
  'soc.yana': '…yana',
  'soc.about': 'Tavsifi',
  'soc.likes': 'Layklar',
  'soc.viewsT': 'Tomoshalar',
  'soc.yearT': 'Yili',
  'soc.rateOff': 'Baholash vaqtincha ishlamayapti — tez orada yoqiladi'
});
Object.assign(I18N.ru, {
  'soc.like': 'Нравится',
  'soc.dislike': 'Не нравится',
  'soc.share': 'Поделиться',
  'soc.copy': 'Скопировать ссылку',
  'soc.copied': 'Ссылка скопирована',
  'soc.comments': 'Комментарии',
  'soc.ytComments': 'Комментарии к видео',
  'soc.ytAll': 'Все комментарии в исходном видео',
  'soc.ytMore': 'Ещё {n} комментариев',
  'soc.ytViews': 'из них в исходном видео',
  'soc.placeholder': 'Напишите своё мнение…',
  'soc.send': 'Отправить',
  'soc.login': 'Войдите, чтобы оценивать и комментировать',
  'soc.loginBtn': 'Войти',
  'soc.empty': 'Комментариев пока нет — будьте первым',
  'soc.delete': 'Удалить',
  'soc.delAsk': 'Удалить комментарий?',
  'soc.more': 'Показать ещё',
  'soc.off': 'Комментарии временно недоступны',
  'soc.now': 'только что',
  'soc.min': 'мин. назад',
  'soc.hour': 'ч. назад',
  'soc.day': 'дн. назад',
  'soc.views': 'просмотров',
  'soc.added': 'Добавлено',
  'soc.times': 'просмотров',
  'soc.yana': '…ещё',
  'soc.about': 'Описание',
  'soc.likes': 'Нравится',
  'soc.viewsT': 'Просмотры',
  'soc.yearT': 'Год',
  'soc.rateOff': 'Оценки временно недоступны — скоро заработают'
});

/* ⋯ menyusi ikonkalari (2026-11-30) */
const MORE_IC = {
  dots: DZ_IC.more,
  save: DZ_IC.save,
  dl: '<svg viewBox="0 0 24 24" aria-hidden="true" class="mi"><path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/></svg>',
  flag: '<svg viewBox="0 0 24 24" aria-hidden="true" class="mi"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg>'
};
const SOC_ICONS = {
  yt: '<svg class="soc-yt-ico" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z"/><path fill="#fff" d="M9.6 15.6V8.4l6.2 3.6z"/></svg>',
  up: DZ_IC.like,
  down: DZ_IC.dislike,
  share: DZ_IC.share,
  tg: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.4 4.6L2.9 11.7c-1.2.5-1.2 1.2-.2 1.5l4.7 1.5 1.8 5.6c.2.6.1.9.8.9.5 0 .7-.2 1-.5l2.3-2.2 4.8 3.5c.9.5 1.5.2 1.7-.8l3.1-14.7c.3-1.3-.5-1.9-1.5-1.4zM8.3 14.4l9.6-6.1c.5-.3.9-.1.5.2l-8.1 7.3-.3 3.4-1.7-4.8z"/></svg>',
  wa: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.8 11.9 11.9 0 0 0 4.6 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3z"/></svg>',
  fb: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 8.5V6.8c0-.8.2-1.3 1.4-1.3H17V2.3A22 22 0 0 0 14.6 2C12.3 2 10.7 3.4 10.7 6v2.5H8V12h2.7v10H14V12h2.7l.4-3.5H14z"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>',
  send: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4z"/></svg>'
};

const socApi = () => (typeof PAY_API !== 'undefined' && PAY_API ? String(PAY_API).replace(/\/+$/, '') : '');
const socToken = () => (typeof Pay !== 'undefined' ? Pay.token() : '');
const socLoggedIn = () => !!socToken();

async function socReq(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (socToken()) headers.Authorization = 'Bearer ' + socToken();
  // kirgan foydalanuvchi so'rovi alohida manzilda (&u=1) — Cloudflare keshidagi umumiy javob bilan aralashmaydi (2026-11-20)
  const r = await fetch(socApi() + path + (method === 'GET' && socToken() ? (path.includes('?') ? '&' : '?') + 'u=1' : ''), { method, headers, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && typeof Pay !== 'undefined') Pay.clear();
  if (!r.ok) throw Object.assign(new Error(j.error || 'xato'), { status: r.status });
  return j;
}

function socTime(at) {
  const s = Math.max(0, (Date.now() - at) / 1000);
  if (s < 60) return t('soc.now');
  if (s < 3600) return `${Math.floor(s / 60)} ${t('soc.min')}`;
  if (s < 86400) return `${Math.floor(s / 3600)} ${t('soc.hour')}`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} ${t('soc.day')}`;
  return new Date(at).toLocaleDateString(LANG === 'ru' ? 'ru-RU' : 'uz-UZ');
}

// 1 043 → «1 ming», 2 500 000 → «2,5 mln» (YouTube'dagidek)
const socFmt = n => {
  const f = (v, u) => `${(Math.floor(v * 10) / 10).toString().replace('.', ',').replace(',0', '')} ${u}`;
  if (n >= 1e6) return f(n / 1e6, LANG === 'ru' ? 'млн' : 'mln');
  if (n >= 1e3) return f(n / 1e3, LANG === 'ru' ? 'тыс.' : 'ming');
  return String(n);
};

function socToast(msg) {
  let el = document.querySelector('.soc-toast');
  if (!el) { el = document.createElement('div'); el.className = 'soc-toast'; document.body.appendChild(el); }
  el.textContent = msg;
  el.classList.add('is-on');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('is-on'), 2200);
}

const SOC_MONTHS = {
  uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr'],
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
};
// 12 345 ko'rinishida (to'liq son, bo'sh joy bilan)
const socNum = n => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

/* Ilovada ham (localhost) ulashish havolasi — saytning ochiq manzili */
/* Chiroyli manzil (2026-12-04): dezomax.uz/film/<nom>-<id>.html, qism bo'lsa ?part=N (1-qism — parametrsiz) */
function socShareUrl(m, part) {
  const seo = !part && typeof SEO_PAGES !== 'undefined' && SEO_PAGES[m.id];
  const path = seo ? `kino/${seo}.html` : `film/${filmSlug(m)}`;
  return 'https://dezomax.uz/' + path + (part > 1 ? `?part=${part}` : '');
}

/* Tugmalar qatori yonga suriladi (overflow), shuning uchun ichidagi menyu kesilib ko'rinmay qolardi —
   menyuni ekranga nisbatan joylaymiz; sahifa surilsa yopiladi (2026-12-29) */
function socFloat(menu, btn) {
  const r = btn.getBoundingClientRect();
  Object.assign(menu.style, { position: 'fixed', right: 'auto', bottom: 'auto', zIndex: 3000 });
  const w = menu.offsetWidth, h = menu.offsetHeight;
  menu.style.left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8)) + 'px';
  menu.style.top = (r.bottom + h + 8 > window.innerHeight && r.top - h - 8 > 0 ? r.top - h - 8 : r.bottom + 8) + 'px';
  addEventListener('scroll', () => { menu.hidden = true; }, { once: true, capture: true, passive: true });
}

function initSocial(m, part, opts = {}) {
  const bar = document.getElementById('mvSocial');
  const stats = document.getElementById('mvStats');
  const box = document.getElementById('comments');
  if (!bar || !box || !m) return;
  const api = socApi();
  const shareUrl = socShareUrl(m, part);
  const shareText = title(m) + (part ? ` · ${LANG === 'ru' ? part + ' серия' : part + '-qism'}` : '') + ' — DezoMax';
  let state = { views: null, likes: 0, dislikes: 0, mine: 0, total: 0, comments: [] }, shown = 20, busy = false, down = false;   // down — server bu imkoniyatni hali bilmaydi / ishlamayapti
  // YouTube'dagi raqamlar (DezoCloud /api/yt/info, 6 soat kesh): ko'rishlar va layklar bizning sonlarga qo'shiladi
  let yt = null, ytOpen = false;
  const YT_SHOW = 3;   // YouTube izohlaridan avval nechtasi ko'rinadi
  const ytId = (String(opts.video || '').match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/) || [])[1] || '';
  const views = () => state.views === null && !yt ? null : (state.views || 0) + (yt?.views || 0);
  const likes = () => (state.likes || 0) + (yt?.likes || 0);

  /* ---- ko'rishlar soni va yuklangan sana (pleyer ostida, chapda) ---- */
  // YouTube'dagidek: «12 345 marta · 3 kun oldin …yana» — «yana» tavsif oynasini ochadi
  const drawStats = () => {
    if (!stats) return;
    const parts = [];
    if (views() !== null) parts.push(`<span>${socNum(views())} ${esc(t('soc.views'))}</span>`);
    if (likes()) parts.push(`<span>${socNum(likes())} ${LANG === 'ru' ? 'лайков' : 'layk'}</span>`);
    if (opts.addedAt) parts.push(`<span>${esc(socTime(opts.addedAt))}</span>`);
    else if (opts.year) parts.push(`<span>${opts.year}</span>`);
    stats.innerHTML = `<button type="button" class="mv-stats-btn" id="socMoreInfo">${parts.join('')}<b>${esc(t('soc.yana'))}</b></button>`;
    stats.querySelector('#socMoreInfo').addEventListener('click', openInfo);
  };

  /* ---- «Tavsifi» oynasi: layklar, tomoshalar, sana, tavsif ---- */
  function openInfo() {
    closeInfo();
    const d = opts.addedAt ? new Date(opts.addedAt) : null;
    const mo = d ? (SOC_MONTHS[LANG] || SOC_MONTHS.uz)[d.getMonth()] : '';
    const desc = typeof opts.desc === 'function' ? opts.desc() : opts.desc;
    const tile = (big, small) => `<div class="soc-tile"><b>${esc(String(big))}</b><small>${esc(small)}</small></div>`;
    const el = document.createElement('div');
    el.className = 'soc-sheet-wrap';
    el.innerHTML = `
      <div class="soc-sheet-back" data-close></div>
      <div class="soc-sheet" role="dialog" aria-modal="true" aria-label="${esc(t('soc.about'))}">
        <i class="soc-sheet-grip"></i>
        <div class="soc-sheet-head"><h3>${esc(t('soc.about'))}</h3><button type="button" class="soc-sheet-x" data-close aria-label="×">✕</button></div>
        <div class="soc-sheet-body">
          <h4>${esc(opts.title || title(m))}</h4>
          <div class="soc-tiles">
            ${tile(socFmt(likes()), t('soc.likes'))}
            ${tile(views() !== null ? socNum(views()) : '—', t('soc.viewsT'))}
            ${d ? tile(d.getFullYear(), LANG === 'ru' ? `${d.getDate()} ${mo}` : `${d.getDate()}-${mo}`) : tile(opts.year || '—', t('soc.yearT'))}
          </div>
          ${yt && yt.views ? `<p class="soc-yt-note">${SOC_ICONS.yt} ${esc(socNum(yt.views))} ${esc(t('soc.times'))} — ${esc(t('soc.ytViews'))}</p>` : ''}
          ${desc ? `<div class="soc-desc">${esc(desc)}</div>` : ''}
          ${(opts.info || []).length ? `
          <dl class="mv-info soc-info">
            ${opts.info.map(([k, v], i) => `
              <div class="mv-info-item${i === opts.info.length - 1 && opts.info.length % 2 ? ' is-wide' : ''}"><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}
          </dl>` : ''}
        </div>
      </div>`;
    document.body.appendChild(el);
    document.documentElement.classList.add('soc-lock');
    requestAnimationFrame(() => el.classList.add('is-open'));
    el.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeInfo));
    el._key = e => { if (e.key === 'Escape') closeInfo(); };
    document.addEventListener('keydown', el._key);
  }
  function closeInfo() {
    const el = document.querySelector('.soc-sheet-wrap');
    if (!el) return;
    document.removeEventListener('keydown', el._key);
    document.documentElement.classList.remove('soc-lock');
    el.classList.remove('is-open');
    setTimeout(() => el.remove(), 250);
  }
  // ko'rish — pleyerni birinchi bosganda bir marta sanaladi (server bir IP'ni 6 soatda bir marta sanaydi)
  const playerBox = document.getElementById('playerBox');
  if (playerBox && api) {
    playerBox.addEventListener('click', () => {
      fetch(api + '/view', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ movie: m.id }), keepalive: true })
        .then(r => r.json()).then(j => { if (typeof j.views === 'number') { state.views = j.views; drawStats(); } }).catch(() => {});
    }, { once: true, capture: true });
  }

  /* ---- like / dislike / ulashish ---- */
  const drawBar = () => {
    bar.innerHTML = `
      <div class="soc-rate${api ? '' : ' is-off'}">
        <button type="button" class="soc-btn${state.mine === 1 ? ' is-on' : ''}" data-rate="1" aria-pressed="${state.mine === 1}" title="${esc(t('soc.like'))}">${SOC_ICONS.up}<b>${socFmt(likes())}</b></button>
        <i class="soc-sep"></i>
        <button type="button" class="soc-btn${state.mine === -1 ? ' is-on' : ''}" data-rate="-1" aria-pressed="${state.mine === -1}" title="${esc(t('soc.dislike'))}">${SOC_ICONS.down}<b>${socFmt(state.dislikes)}</b></button>
      </div>
      <div class="soc-share-wrap">
        <button type="button" class="soc-btn soc-pill" id="socShare">${SOC_ICONS.share}<b>${esc(t('soc.share'))}</b></button>
        <div class="soc-menu" id="socMenu" hidden>
          <a href="https://t.me/dezomaxuserbot?start=film-${m.id}" target="_blank" rel="noopener">${SOC_ICONS.tg}<span>${LANG === 'ru' ? 'Открыть в Telegram-боте' : 'Telegram botda ochish'}</span></a>
          <a href="https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}" target="_blank" rel="noopener">${SOC_ICONS.tg}<span>Telegram</span></a>
          <a href="https://wa.me/?text=${encodeURIComponent(shareText + ' ' + shareUrl)}" target="_blank" rel="noopener">${SOC_ICONS.wa}<span>WhatsApp</span></a>
          <a href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}" target="_blank" rel="noopener">${SOC_ICONS.fb}<span>Facebook</span></a>
          <button type="button" id="socCopy">${SOC_ICONS.link}<span>${esc(t('soc.copy'))}</span></button>
        </div>
      </div>
      <button type="button" class="soc-btn soc-pill yt-x${favOn() ? ' is-on' : ''}" data-yt="fav">${MORE_IC.save}<b>${favOn() ? (LANG === 'ru' ? 'Сохранено' : 'Saqlangan') : (LANG === 'ru' ? 'Сохранить' : 'Saqlash')}</b></button>
      <button type="button" class="soc-btn soc-pill yt-x" data-yt="dl">${MORE_IC.dl}<b>${LANG === 'ru' ? 'Скачать' : 'Yuklab olish'}</b></button>
      <button type="button" class="soc-btn soc-pill yt-x" data-yt="report">${MORE_IC.flag}<b>${LANG === 'ru' ? 'Пожаловаться' : 'Shikoyat'}</b></button>
      <div class="soc-share-wrap soc-more-wrap">
        <button type="button" class="soc-btn soc-dots" id="socMore" aria-label="${LANG === 'ru' ? 'Ещё' : 'Yana'}" aria-haspopup="menu">${MORE_IC.dots}</button>
        <div class="soc-menu soc-more-menu" id="socMoreMenu" role="menu" hidden>
          <button type="button" data-more="fav" role="menuitem">${MORE_IC.save}<span>${favOn() ? (LANG === 'ru' ? 'Сохранено' : 'Saqlangan') : (LANG === 'ru' ? 'Сохранить' : 'Saqlash')}</span></button>
          <button type="button" data-more="dl" role="menuitem">${MORE_IC.dl}<span>${LANG === 'ru' ? 'Скачать' : 'Yuklab olish'}</span></button>
          <button type="button" data-more="report" role="menuitem">${MORE_IC.flag}<span>${LANG === 'ru' ? 'Пожаловаться' : 'Shikoyat qilish'}</span></button>
        </div>
      </div>`;
    const more = bar.querySelector('#socMoreMenu');
    // telefondagi alohida tugmalar — «⋯» menyusidagi amalning o'zi
    bar.querySelectorAll('[data-yt]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); more.querySelector(`[data-more="${b.dataset.yt}"]`).click(); }));
    bar.querySelector('#socMore').addEventListener('click', e => { e.stopPropagation(); bar.querySelector('#socMenu').hidden = true; more.hidden = !more.hidden; if (!more.hidden) socFloat(more, e.currentTarget); });
    more.addEventListener('click', e => {
      const b = e.target.closest('[data-more]');
      if (!b) return;
      more.hidden = true;
      if (b.dataset.more === 'fav') {
        if (typeof toggleFav !== 'function') return;
        const on = toggleFav(m.id);
        socToast(on ? (LANG === 'ru' ? 'Сохранено в «Избранное»' : '«Saqlanganlar»ga qo‘shildi') : (LANG === 'ru' ? 'Удалено из избранного' : 'Saqlanganlardan olib tashlandi'));
        drawBar();
      } else if (b.dataset.more === 'dl') {
        // ilovada — telefonga yuklab olish (js/offline.js tugmasi), saytda — faqat ilovada mumkinligi haqida
        const dl = document.querySelector('#mvDl button');
        if (dl) dl.click();
        else socToast(LANG === 'ru' ? 'Скачивание доступно в приложении DezoMax для Android' : 'Yuklab olish DezoMax Android ilovasida mavjud');
      } else openReport();
    });
    drawStats();
    if (typeof paintDlPills === 'function') paintDlPills();

    bar.querySelectorAll('[data-rate]').forEach(b => b.addEventListener('click', () => rate(+b.dataset.rate)));
    const menu = bar.querySelector('#socMenu');
    bar.querySelector('#socShare').addEventListener('click', async e => {
      e.stopPropagation();
      // telefonda — tizimning o'z ulashish oynasi (Telegram, Instagram, SMS…)
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        try { await navigator.share({ title: shareText, url: shareUrl }); return; } catch (er) { if (er && er.name === 'AbortError') return; }
      }
      menu.hidden = !menu.hidden;
      if (!menu.hidden) socFloat(menu, e.currentTarget);
    });
    bar.querySelector('#socCopy').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(shareUrl); }
      catch {
        const ta = document.createElement('textarea'); ta.value = shareUrl; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch {} ta.remove();
      }
      menu.hidden = true;
      socToast(t('soc.copied'));
    });
    menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => { menu.hidden = true; }));
    drawPlayerRate();
    likePop();
  };
  // «Yoqdi» bosilganda YouTube'dagidek animatsiya (qayta chizilsa ham davom etadi)
  let popAt = 0;
  const likePop = () => {
    const dt = Date.now() - popAt;
    if (dt > 700) return;
    document.querySelectorAll('[data-rate="1"], [data-prate="1"]').forEach(b => { b.classList.add('soc-pop'); b.style.setProperty('--pd', -dt + 'ms'); });
  };
  document.addEventListener('click', e => {
    const menu = document.getElementById('socMenu');
    if (menu && !menu.hidden && !e.target.closest('.soc-share-wrap')) menu.hidden = true;
    const mm = document.getElementById('socMoreMenu');
    if (mm && !mm.hidden && !e.target.closest('.soc-more-wrap')) mm.hidden = true;
  });
  document.addEventListener('keydown', e => { const mm = document.getElementById('socMoreMenu'); if (e.key === 'Escape' && mm) mm.hidden = true; });
  const favOn = () => typeof isFav === 'function' && isFav(m.id);

  /* ---- Shikoyat: Google bilan kirish → sabab + skrinshot + izoh → pay.dezomax.uz/feedback (admin «Sharhlar»ga tushadi, saytda ko'rinmaydi) ---- */
  /* rasmni kichraytirib JPEG qiladi — server 700 KB gacha qabul qiladi */
  function shrinkShot(file) {
    return new Promise((resolve, reject) => {
      const img = new Image(), u = URL.createObjectURL(file);
      img.onload = () => {
        URL.revokeObjectURL(u);
        let max = 1280, out = '';
        do {
          const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
          const c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(img.naturalWidth * k)); c.height = Math.max(1, Math.round(img.naturalHeight * k));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          out = c.toDataURL('image/jpeg', .72);
          max = Math.round(max * .75);
        } while (out.length > 600000 && max > 300);
        resolve(out);
      };
      img.onerror = () => { URL.revokeObjectURL(u); reject(new Error('img')); };
      img.src = u;
    });
  }

  function openReport() {
    closeInfo();
    const ru = LANG === 'ru';
    const R = ru ? ['Видео не воспроизводится', 'Плохой звук или перевод', 'Не тот фильм', 'Неприемлемый контент', 'Другое']
      : ['Video ishlamayapti', 'Ovoz yoki tarjima yomon', 'Boshqa kino qo‘yilgan', 'Nomaqbul kontent', 'Boshqa'];
    const signed = typeof Pay !== 'undefined' && Pay.hasSession();
    const el = document.createElement('div');
    el.className = 'soc-sheet-wrap';
    el.innerHTML = `
      <div class="soc-sheet-back" data-close></div>
      <form class="soc-sheet soc-report" role="dialog" aria-modal="true" aria-label="${ru ? 'Пожаловаться' : 'Shikoyat qilish'}">
        <i class="soc-sheet-grip"></i>
        <div class="soc-sheet-head"><h3>${ru ? 'Пожаловаться' : 'Shikoyat qilish'}</h3><button type="button" class="soc-sheet-x" data-close aria-label="×">✕</button></div>
        <div class="soc-sheet-body">
          <h4>${esc(opts.title || title(m))}</h4>
          ${signed ? `<div class="soc-rep-list">${R.map((r, i) => `<label class="soc-rep"><input type="radio" name="why" value="${esc(r)}"${i ? '' : ' checked'}><span>${esc(r)}</span></label>`).join('')}</div>
          <label class="soc-rep-shot"><input type="file" accept="image/*"><span>${ru ? '📷 Прикрепить скриншот проблемы' : '📷 Muammo skrinshotini biriktiring'}</span><img alt="" hidden></label>
          <textarea class="soc-rep-text" maxlength="500" placeholder="${ru ? 'Подробнее (необязательно)' : 'Batafsil (ixtiyoriy)'}"></textarea>
          <p class="soc-rep-err" hidden></p>
          <button type="submit" class="soc-rep-send">${ru ? 'Отправить' : 'Yuborish'}</button>`
          : `<p class="soc-rep-note">${ru ? 'Чтобы отправить жалобу, войдите через Google.' : 'Shikoyat yuborish uchun Google akkauntingiz bilan kiring.'}</p>
          <div class="soc-rep-google"></div>
          <p class="soc-rep-err" hidden></p>`}
        </div>
      </form>`;
    document.body.appendChild(el);
    document.documentElement.classList.add('soc-lock');
    requestAnimationFrame(() => el.classList.add('is-open'));
    el.querySelectorAll('[data-close]').forEach(b => b.addEventListener('click', closeInfo));
    el._key = e => { if (e.key === 'Escape') closeInfo(); };
    document.addEventListener('keydown', el._key);
    const form = el.querySelector('form'), err = el.querySelector('.soc-rep-err');
    const fail = msg => { err.textContent = msg; err.hidden = false; };
    if (!signed) return reportLogin(el.querySelector('.soc-rep-google'), fail);

    const send = el.querySelector('.soc-rep-send'), pick = el.querySelector('.soc-rep-shot input'), prev = el.querySelector('.soc-rep-shot img');
    let shot = '';
    pick.addEventListener('change', async () => {
      shot = ''; prev.hidden = true; err.hidden = true;
      if (!pick.files[0]) return;
      try { shot = await shrinkShot(pick.files[0]); prev.src = shot; prev.hidden = false; }
      catch (_) { fail(ru ? 'Не удалось открыть картинку' : 'Rasmni ochib bo‘lmadi'); }
    });
    form.addEventListener('submit', async e => {
      e.preventDefault();
      if (!shot) return fail(ru ? 'Прикрепите скриншот' : 'Skrinshot biriktiring');
      const why = form.why.value, more = el.querySelector('textarea').value.trim();
      const text = `Shikoyat: ${why}\nKino: ${opts.title || title(m)} (#${m.id}${part ? ', ' + part + '-qism' : ''})\n${location.href}${more ? '\n\n' + more : ''}`;
      send.disabled = true; err.hidden = true;
      try {
        await deviceModelReady;   // telefon modeli (Android Chrome) — auth.js
        const r = await fetch('https://pay.dezomax.uz/feedback', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + Pay.token() },
          body: JSON.stringify({ text, kind: 'xato', report: true, shot, device: deviceInfo(), src: /DezoMaxApp/.test(navigator.userAgent) || window.Capacitor ? 'app' : 'web' }) });
        if (r.status === 401) { Pay.clear(); return openReport(); }   // sessiya eskirgan — qayta kirish
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || '');
        closeInfo(); socToast(ru ? 'Спасибо! Жалоба отправлена' : 'Rahmat! Shikoyatingiz yuborildi');
      } catch (er) {
        fail((!ru && er.message && !/fetch/i.test(er.message)) ? er.message : (ru ? 'Не удалось отправить. Попробуйте позже.' : 'Yuborib bo‘lmadi. Birozdan keyin qayta urinib ko‘ring.'));
        send.disabled = false;
      }
    });
  }

  /* shikoyat oynasidagi Google kirish: saytda Google tugmasi, ilovada telefondagi akkaunt tanlash */
  function reportLogin(box, fail) {
    const ru = LANG === 'ru';
    const no = () => fail(ru ? 'Не удалось войти. Попробуйте ещё раз.' : 'Kirib bo‘lmadi. Qayta urinib ko‘ring.');
    const done = () => { if (Pay.hasSession()) openReport(); else no(); };
    if (typeof Auth === 'undefined' || typeof Pay === 'undefined') return no();
    if (Auth.native) {
      box.innerHTML = `<button type="button" class="soc-rep-send">${ru ? 'Войти через Google' : 'Google orqali kirish'}</button>`;
      box.firstChild.addEventListener('click', () => Auth.signInGoogle().then(done, no));
    } else Auth.renderGoogleButton(box, done, no).then(ok => { if (!ok) no(); }, no);
  }

  /* ---- pleyer panelida ham like/dislike (fonsiz, vaqt va «1x» orasida) ---- */
  const prateHTML = () => `
    <button type="button" class="ytp-btn soc-pbtn${state.mine === 1 ? ' is-on' : ''}" data-prate="1" aria-label="${esc(t('soc.like'))}">${SOC_ICONS.up}<span>${socFmt(likes())}</span></button>
    <button type="button" class="ytp-btn soc-pbtn${state.mine === -1 ? ' is-on' : ''}" data-prate="-1" aria-label="${esc(t('soc.dislike'))}">${SOC_ICONS.down}<span>${socFmt(state.dislikes)}</span></button>`;
  const drawPlayerRate = () => {
    const pb = document.getElementById('playerBox');
    if (!pb || !api) return;
    let wrap = pb.querySelector('.soc-prate');
    if (!wrap) {
      // o'z pleyerimizda — o'ng pastki «tabletka» ichida (#vpRate), YouTube pleyerida — katta ekran tugmasidan oldin
      const slot = pb.querySelector('#vpRate'), anchor = pb.querySelector('#ytpFs');
      if (!slot && !anchor) return;
      wrap = document.createElement('span');
      wrap.className = 'soc-prate';
      slot ? slot.appendChild(wrap) : anchor.before(wrap);
      wrap.addEventListener('click', e => {
        const b = e.target.closest('[data-prate]');
        if (b) { e.stopPropagation(); rate(+b.dataset.prate); }
      });
    }
    wrap.innerHTML = prateHTML();
  };
  // pleyer qayta chizilganda (kino ↔ treyler) tugmalar qayta qo'yiladi
  const pbox = document.getElementById('playerBox');
  if (pbox && api) new MutationObserver(() => { if (!pbox.querySelector('.soc-prate')) drawPlayerRate(); }).observe(pbox, { childList: true, subtree: true });

  const needLogin = () => { box.querySelector('.soc-login')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); socToast(t('soc.login')); };

  async function rate(v) {
    if (!api || busy) return;
    if (down) return socToast(t('soc.rateOff'));
    const next = state.mine === v ? 0 : v, guest = !socLoggedIn();
    // darhol ko'rsatamiz, server javobi bilan tuzatamiz
    const prev = { ...state };
    if (state.mine === 1) state.likes--; if (state.mine === -1) state.dislikes--;
    if (next === 1) state.likes++; if (next === -1) state.dislikes++;
    state.mine = next; if (next === 1) popAt = Date.now(); drawBar();
    busy = true;
    try { Object.assign(state, await socReq('POST', '/api/react', { movie: m.id, value: next, ...(guest ? { guest: dzxGuest() } : {}) })); if (guest) dzxGuestMine(m.id, next); }
    catch (er) { state = prev; if (er.status === 401) needLogin(); else if (er.status === 404) { down = true; socToast(t('soc.rateOff')); } else socToast(er.message); }
    finally { busy = false; drawBar(); }
  }

  /* ---- izohlar ---- */
  const commentHTML = c => `
    <div class="soc-c" data-id="${c.id}">
      <span class="soc-ava" style="background:hsl(${[...c.name].reduce((a, ch) => a + ch.charCodeAt(0), 0) % 360} 55% 42%)">${esc((c.name.trim()[0] || '?').toUpperCase())}</span>
      <div class="soc-c-body">
        <div class="soc-c-head"><b>${esc(c.name)}</b><small>${esc(socTime(c.at))}</small>
          ${c.canDelete ? `<button type="button" class="soc-del" data-del="${c.id}">${esc(t('soc.delete'))}</button>` : ''}</div>
        <p>${esc(c.text)}</p>
      </div>
    </div>`;

  const drawComments = () => {
    const list = state.comments.slice(0, shown);
    const card = document.getElementById('ytCom');
    if (card) {
      const first = state.comments[0] || (typeof yt !== 'undefined' && yt && yt.comments && yt.comments[0]);
      card.querySelector('small').textContent = socFmt((state.total || 0) + ((typeof yt !== 'undefined' && yt && yt.commentCount) || 0)).replace(/^0$/, '');
      if (first && first.text) card.querySelector('span').textContent = first.text;
    }
    box.innerHTML = `
      <div class="section-head"><i class="bar"></i><h2>${esc(t('soc.comments'))}</h2><span class="soc-count">${state.total || ''}</span></div>
      ${!api ? `<p class="acc-muted">${esc(t('soc.off'))}</p>` : socLoggedIn() ? `
        <form class="soc-form" id="socForm">
          <span class="soc-ava soc-ava-me">${esc(((typeof Auth !== 'undefined' && Auth.user()?.name) || '?').trim()[0]?.toUpperCase() || '?')}</span>
          <div class="soc-form-main">
            <textarea id="socText" rows="1" maxlength="1000" placeholder="${esc(t('soc.placeholder'))}"></textarea>
            <div class="soc-form-row"><small id="socErr" class="soc-err" hidden></small>
              <button class="btn btn-primary btn-sm" type="submit" id="socSend" disabled>${SOC_ICONS.send}<span>${esc(t('soc.send'))}</span></button></div>
          </div>
        </form>` : `
        <div class="soc-login"><span>${esc(t('soc.login'))}</span><a class="btn btn-primary btn-sm" href="account.html?next=${encodeURIComponent(window.DZX_ID ? 'movie.html?id=' + window.DZX_ID : location.pathname.split('/').pop() + location.search)}">${esc(t('soc.loginBtn'))}</a></div>`}
      <div class="soc-list">
        ${list.length ? list.map(commentHTML).join('') : api ? `<p class="acc-muted soc-empty">${esc(t('soc.empty'))}</p>` : ''}
      </div>
      ${state.comments.length > shown ? `<button class="btn btn-ghost soc-more" type="button" id="socMore">${esc(t('soc.more'))}</button>` : ''}
      ${yt && yt.comments && yt.comments.length ? `
      <div class="soc-yt">
        <div class="soc-yt-head">${SOC_ICONS.yt}<b>${esc(t('soc.ytComments'))}</b>${yt.commentCount ? `<span>${esc(socFmt(yt.commentCount))}</span>` : ''}</div>
        <div class="soc-list soc-yt-list${ytOpen ? ' is-open' : ''}">${yt.comments.map(c => `
          <div class="soc-c is-yt">
            ${c.avatar ? `<img class="soc-ava" src="${esc(c.avatar)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith(Object.assign(document.createElement('span'),{className:'soc-ava',textContent:'${esc((c.author.replace('@', '')[0] || '?').toUpperCase())}'}))">` : `<span class="soc-ava">${esc((c.author.replace('@', '')[0] || '?').toUpperCase())}</span>`}
            <div class="soc-c-body">
              <div class="soc-c-head"><b>${esc(c.author)}</b><small>${esc(c.time)}</small></div>
              <p>${esc(c.text)}</p>
              ${c.likes ? `<small class="soc-c-likes">${SOC_ICONS.up}${esc(socFmt(c.likes))}</small>` : ''}
            </div>
          </div>`).join('')}</div>
        ${!ytOpen && yt.comments.length > YT_SHOW ? `<button class="soc-yt-toggle" type="button" id="socYtMore">${esc(t('soc.ytMore').replace('{n}', yt.comments.length - YT_SHOW))}</button>` : ''}
      </div>` : ''}`;

    const form = box.querySelector('#socForm');
    if (form) {
      const ta = form.querySelector('#socText'), send = form.querySelector('#socSend'), err = form.querySelector('#socErr');
      const fit = () => { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 220) + 'px'; send.disabled = ta.value.trim().length < 2; };
      ta.addEventListener('input', fit);
      ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) form.requestSubmit(); });
      form.addEventListener('submit', async e => {
        e.preventDefault();
        const text = ta.value.trim();
        if (text.length < 2) return;
        send.disabled = true; err.hidden = true;
        try {
          const c = await socReq('POST', '/api/comment', { movie: m.id, text });
          state.comments.unshift(c); state.total++;
          drawComments();
        } catch (er) {
          if (er.status === 401) { drawComments(); return needLogin(); }
          err.textContent = er.status === 404 ? t('soc.off') : er.message; err.hidden = false; send.disabled = false;
        }
      });
    }
    box.querySelector('#socMore')?.addEventListener('click', () => { shown += 30; drawComments(); });
    box.querySelector('#socYtMore')?.addEventListener('click', () => { ytOpen = true; drawComments(); });
    box.querySelectorAll('[data-del]').forEach(b => b.addEventListener('click', async () => {
      if (!confirm(t('soc.delAsk'))) return;
      b.disabled = true;
      try {
        await socReq('POST', '/api/comment/delete', { id: +b.dataset.del });
        state.comments = state.comments.filter(c => c.id !== +b.dataset.del); state.total = Math.max(0, state.total - 1);
        drawComments();
      } catch (er) { b.disabled = false; socToast(er.message); }
    }));
  };

  drawStats();
  drawBar();
  drawComments();
  if (ytId) {
    fetch((socApi() ? socApi() + '/api/yt/info?v=' : 'https://dezocloud.uz/api/yt/info?v=') + ytId).then(r => r.ok ? r.json() : null).then(j => {
      if (!j || typeof j.views !== 'number') return;
      yt = j; drawStats(); drawBar(); drawComments();
    }).catch(() => {});
  }
  if (!api) return;
  socReq('GET', `/social?movie=${m.id}`)
    .then(j => { state = { ...state, ...j }; if (!socLoggedIn()) state.mine = dzxGuestMine(m.id); if (typeof j.views !== 'number') state.views = null; drawStats(); drawBar(); drawComments(); })
    .catch(() => { down = true; box.querySelector('.soc-list').innerHTML = `<p class="acc-muted">${esc(t('soc.off'))}</p>`; });
}
