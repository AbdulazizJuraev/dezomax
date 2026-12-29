/* SINOV (?yangi=1): TOP 10 tepaga, Yangi yil banneri pastroqqa */
(() => {
  if (!document.documentElement.classList.contains('hbo')) return;
  let tries = 0;
  const timer = setInterval(() => {
    const rows = document.getElementById('h5Rows'), top = document.getElementById('h5Top');
    const banner = document.querySelector('.ny-banner');
    if (rows && top && rows.children.length > 4) {
      const kun = document.getElementById('dzxKunlik');   // TOP 10 ob-havo va valyutadan keyin (2026-12-29)
      rows.insertBefore(top, kun ? kun.nextSibling : rows.children[1]);
      if (banner) { const w = banner.parentElement; w.classList.add('h5-sec'); rows.insertBefore(w, top.nextSibling); }
      clearInterval(timer);
    } else if (++tries > 60) clearInterval(timer);
  }, 250);
})();

/* yuqori qator: barcha sahifalarda bir xil — boshida «Bosh sahifa», yangi logo, balandlik.
   Elementlar paydo bo'lishi bilan (chizilishidan oldin) qo'yiladi */
(() => {
  if (!document.documentElement.classList.contains('hbo')) return;
  const ru = () => (typeof LANG !== 'undefined' ? LANG : localStorage.getItem('dzx_lang')) === 'ru';
  const isHome = /(^|\/)(index\.html)?$/.test(location.pathname);
  let sized = null;
  const apply = () => {
    const hd = document.querySelector('header.h5-nav');
    if (!hd) return;
    const n = hd.querySelector('.dzx-navsec');
    if (n && !n.querySelector('.hbo-home')) {
      const h = document.createElement('a');
      h.className = 'hbo-home'; h.href = 'index.html';
      if (isHome) h.setAttribute('aria-current', 'page');
      h.textContent = ru() ? 'Главная' : 'Bosh sahifa';
      n.prepend(h);
    }
    const logo = hd.querySelector('.h5-logo');
    if (logo && !logo.querySelector('.hbo-logo')) logo.innerHTML = '<img class="hbo-logo" src="images/yangi-logo/logo-menyu.svg" alt="DezoMax">';
    if (sized !== hd) {
      sized = hd;
      new ResizeObserver(() => document.documentElement.style.setProperty('--hbonav', hd.offsetHeight + 'px')).observe(hd);
    }
  };
  // common.js yuklanmaydigan sahifalar (biz haqimizda, aloqa, maxfiylik...): eski qator o'rniga yangisi
  const build = () => {
    const old = document.querySelector('header.header');
    if (!old || typeof mountNav5 === 'function' || !matchMedia('(max-width: 860px)').matches) return;
    const L = (uz, r) => (ru() ? r : uz);
    const hd = document.createElement('header');
    hd.className = 'h5 h5-nav';
    hd.innerHTML = `<div class="h5-nav-in"><a class="h5-logo" href="index.html" aria-label="DezoMax"></a>
      <div class="h5-tools"><a class="h5-ava" href="account.html" aria-label="${L('Profil', 'Профиль')}"><svg viewBox="0 0 24 24"><circle cx="12" cy="9" r="4"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/></svg></a></div></div>
      <nav class="dzx-navsec"><a href="catalog.html?type=serial">${L('Seriallar', 'Сериалы')}</a><a href="catalog.html?type=multfilm">${L('Multfilmlar', 'Мультфильмы')}</a><a href="favorites.html">${L('Saqlanganlar', 'Сохранённые')}</a><a href="qiziqarli.html#animals">${L('Tabiat', 'Природа')}</a></nav>`;
    old.replaceWith(hd);
  };
  const favicon = () => {
    document.querySelectorAll('link[rel="icon"]').forEach(l => l.remove());
    const i = document.createElement('link'); i.rel = 'icon'; i.type = 'image/svg+xml'; i.href = 'images/yangi-logo/belgi.svg';
    document.head.appendChild(i);
  };
  const mo = new MutationObserver(apply);
  mo.observe(document.documentElement, { childList: true, subtree: true });
  document.addEventListener('DOMContentLoaded', () => { build(); favicon(); apply(); });
  addEventListener('load', () => { apply(); setTimeout(() => { apply(); mo.disconnect(); }, 1500); });
})();

/* kino sahifasi (2026-12-20): o'ngda «Kino haqida», pastda takliflar va kino tahlillari. movie.js chaqiradi */
(() => {
  if (!document.documentElement.classList.contains('hbo')) return;
  window.hboMovie = (page, m, info, desc) => {
    const yt = page.querySelector('.m5-yt'), side = page.querySelector('.m5-side');
    if (!yt || !side) return;
    const ru = LANG === 'ru', L = (uz, r) => (ru ? r : uz);
    const about = document.createElement('aside');
    about.className = 'hbo-about';
    const money = n => '$' + (n / 1e6).toLocaleString('ru-RU', { maximumFractionDigits: n < 1e7 ? 2 : 0 }) + ' ' + L('mln', 'млн');
    const norm = x => String(x || '').toLowerCase().replace(/[^a-zа-я0-9]/g, '');
    const draw = () => {
      const db = typeof MARVEL_INFO !== 'undefined' ? MARVEL_INFO : {};
      const names = [m.title && m.title.uz, m.title && m.title.ru].map(norm);
      const mi = db[m.id] || Object.values(db).find(x => names.includes(norm(x.en)) && String(x.date).slice(0, 4) === String(m.year));
      const tm = (window.DZX_MONEY || {})[m.id] || [];   // TMDB (tools/fetch-money.js)
      const budget = m.budget || (mi && mi.budget) || tm[0], gross = m.gross || (mi && mi.gross) || tm[1];
      const cast = (m.cast && m.cast.length ? m.cast : (mi && mi.cast) || []).slice(0, 10);
      const rows = info.filter(([, v]) => v);
      if (budget) rows.push([L('Byudjet', 'Бюджет'), money(budget)]);
      if (gross) rows.push([L('Kassa tushumi', 'Кассовые сборы'), money(gross)]);
      if (budget && gross) rows.push([L('Farqi (tushum − byudjet)', 'Разница (сборы − бюджет)'), (gross < budget ? '−' : '') + money(Math.abs(gross - budget))]);
      about.innerHTML = `<h3>${L('Kino haqida', 'О фильме')}</h3>
        <dl>${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        ${desc && !/^Nomi:/.test(desc) ? `<p>${esc(desc)}</p>` : ''}
        ${cast.length ? `<h4>${L('Aktyorlar', 'Актёры')}</h4><div class="hbo-cast">${cast.map(c => `<a href="search.html?q=${encodeURIComponent(c)}">${esc(c)}</a>`).join('')}</div>` : ''}`;
    };
    draw();
    fetch('js/data-money.json?v=2').then(r => r.json()).then(j => { window.DZX_MONEY = j; draw(); }).catch(() => {});
    if (typeof MARVEL_INFO === 'undefined') { const s = document.createElement('script'); s.src = 'js/marvel-data.js'; s.onload = draw; document.head.appendChild(s); }
    yt.insertBefore(about, side);
    const pr = page.querySelector('#dzxPromo');   // bannerlar: bir qator, qisqa nom, yangi logo
    if (pr) {
      const img = pr.querySelector('.dzx-promo-gp img'); if (img) img.src = 'images/yangi-logo/ilova-128.webp';
      const tg = pr.querySelector('.dzx-promo-tg b'); if (tg) tg.textContent = L('Telegram kanal', 'Telegram-канал');
      const gp = pr.querySelector('.dzx-promo-gp b'); if (gp) gp.textContent = L('DezoMax ilovasi', 'Приложение');
    }
    // telefonda «Kino haqida» sahifada turmaydi — «…yana» oynasi ichida ochiladi (oyna js/social.js da)
    document.addEventListener('click', e => {
      if (!e.target.closest('#socMoreInfo') || !matchMedia('(max-width: 860px)').matches) return;
      const body = document.querySelector('.soc-sheet-body'); if (!body || body.querySelector('.hbo-about')) return;
      body.querySelectorAll('.soc-desc, .soc-info').forEach(x => x.remove());
      const copy = about.cloneNode(true); copy.querySelector('p')?.classList.add('is-open');
      body.appendChild(copy);
    });
    about.addEventListener('click', e => { const p = e.target.closest('p'); if (p) p.classList.toggle('is-open'); });   // telefonda tavsif 3 qator — bosilsa to'liq
    side.classList.add('hbo-more');
    yt.after(side);
    const wide = x => {   // yotiq kadr: YouTube bo'lsa yengil hqdefault
      const u = String(x.hposter || x.cover || '');
      const id = (u.match(/i\.ytimg\.com\/vi(?:_webp)?\/([\w-]{11})\//) || String(x.video || x.trailer || '').match(/(?:[?&]v=|youtu\.be\/|embed\/)([\w-]{11})/) || [])[1];
      return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : u;
    };
    const all = MOVIES.filter(x => x.franchise === 'tahlil' && wide(x)).sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
    const key = norm(title(m)).slice(0, 6);
    const own = all.filter(x => norm(title(x)).includes(key));
    const list = (own.length >= 4 ? own : [...own, ...all.filter(x => !own.includes(x))]).slice(0, 8);
    if (list.length) {
      const sec = document.createElement('section');
      sec.className = 'hbo-review';
      sec.innerHTML = `<h3>${L('Kino tahlillari', 'Кинообзоры')}</h3><div>${list.map(x => `<a href="${movieHref(x)}"><img src="${esc(wide(x))}" alt="" loading="lazy" decoding="async"><b>${esc(title(x))}</b></a>`).join('')}</div>`;
      side.after(sec);
    }
  };
})();

/* ilova + Telegram bannerlari karuseli: har 4 soniyada keyingisiga; barmoq bilan surilsa, biroz kutadi (2026-12-20) */
(function () {
  if (!document.documentElement.classList.contains('hbo')) return;
  let hold = 0;
  const idx = r => Math.round(r.scrollLeft / (r.clientWidth + 12));
  const mark = r => { const d = r.nextElementSibling; if (d && d.className === 'dzx-gpdots') [...d.children].forEach((x, i) => x.classList.toggle('is-on', i === idx(r))); };
  const setup = r => {
    if (r.dataset.car || r.children.length < 2) return;
    r.dataset.car = '1';
    r.insertAdjacentHTML('afterend', '<div class="dzx-gpdots" aria-hidden="true">' + '<i></i>'.repeat(r.children.length) + '</div>');
    r.addEventListener('scroll', () => mark(r), { passive: true });
    ['touchstart', 'pointerdown', 'wheel'].forEach(ev => r.addEventListener(ev, () => { hold = Date.now() + 7000; }, { passive: true }));
    mark(r);
  };
  setInterval(() => {
    document.querySelectorAll('.h5-gp-row').forEach(r => {
      setup(r);
      const b = r.getBoundingClientRect();
      if (document.hidden || Date.now() < hold || r.scrollWidth <= r.clientWidth + 4 || b.bottom < 0 || b.top > innerHeight) return;
      const n = (idx(r) + 1) % r.children.length;
      r.scrollTo({ left: n * (r.clientWidth + 12), behavior: 'smooth' });
    });
  }, 4000);
  const early = setInterval(() => { const r = document.querySelector('.h5-gp-row'); if (r) { setup(r); clearInterval(early); } }, 500);
  setTimeout(() => clearInterval(early), 15000);
})();
