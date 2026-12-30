/* DezoMax — bosh sahifa ochilganda pastda kino taklifi (2026-12-30, egasi tasdiqlagan dizayn).
   Ochiq turganda pastki menyu yashirin, pastga yopishadigan reklama esa hali YUKLANMAYDI (ads.js window.dzxTaklif'ni kutadi —
   reklama bekitilmasin). X bosilsa taklif pastga tushadi, menyu va reklama chiqadi; shu kuni qayta chiqmaydi. */
(() => {
  const KEY = 'dzx_taklif_yopildi';
  const day = new Date().toLocaleDateString('en-CA');
  try { if (localStorage.getItem(KEY) === day) return; } catch {}
  let release;
  window.dzxTaklif = new Promise(r => { release = r; });

  const ru = typeof LANG !== 'undefined' && LANG === 'ru';
  const imgOf = m => [m.hposter, m.cover].find(u => u && !/dezocloud\.uz|images\/custom\//.test(u));

  function pick() {
    if (typeof MOVIES === 'undefined') return null;
    let hist = [];
    try { hist = JSON.parse(localStorage.getItem(WATCH_HISTORY_KEY) || '[]'); } catch {}
    const seen = new Set(hist.map(x => x && x.id));
    const hidden = new Set([...(typeof HIDDEN_MOVIES !== 'undefined' ? HIDDEN_MOVIES : []), ...(window.DZX_GONE || [])]);
    const likes = {};
    MOVIES.forEach(m => { if (seen.has(m.id)) (m.genres || []).forEach(g => { likes[g] = (likes[g] || 0) + 1; }); });
    const score = m => (m.genres || []).reduce((s, g) => s + Math.min(3, likes[g] || 0), 0) * 3 + (+m.rating || 0) + Math.max(0, (+m.year || 0) - 2015) / 2;
    const top = MOVIES.filter(m => !seen.has(m.id) && !hidden.has(m.id) && m.video && m.title && imgOf(m) && !/trailer|soon/.test(m.status || ''))
      .map(m => [score(m), m]).sort((a, b) => b[0] - a[0]).slice(0, 40);
    /* har safar boshqacha: eng yaxshi 40 tadan tasodifiy 6 tasi (nomi takrorlanmasin) */
    const names = new Set(), out = [];
    for (const [, m] of top.sort(() => Math.random() - .5)) {
      const n = String(m.title.uz || m.title.ru).toLowerCase();
      if (!names.has(n)) { names.add(n); out.push(m); }
      if (out.length === 6) break;
    }
    return out;
  }

  const CSS = `.dzx-taklif{position:fixed;left:0;right:0;bottom:0;z-index:2147482000;color:#fff;transition:transform .35s ease,opacity .35s;animation:dzx-tk .35s ease-out}
@keyframes dzx-tk{from{transform:translateY(100%)}}
.dzx-taklif.off{transform:translateY(110%);opacity:0}
.dzx-taklif::before{content:"";position:absolute;left:0;right:0;top:36px;bottom:0;background:#161816;border-top:1px solid rgba(255,255,255,.12);border-radius:22px 22px 0 0;box-shadow:0 -12px 34px rgba(0,0,0,.6)}
.dzx-tk-row{position:relative;display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none}
.dzx-tk-row::-webkit-scrollbar{display:none}
.dzx-tk-row a{flex:0 0 100%;scroll-snap-align:start;box-sizing:border-box;display:flex;align-items:flex-end;gap:14px;padding:0 14px 6px;color:inherit;text-decoration:none}
.dzx-tk-row img{flex:none;width:46%;height:150px;border-radius:14px;object-fit:cover;background:#222;border:1px solid rgba(255,255,255,.25);box-shadow:0 8px 20px rgba(0,0,0,.6)}
.dzx-tk-row span{flex:1;min-width:0;padding-bottom:2px}
.dzx-tk-row em{display:block;font-style:normal;color:#c6ff3d;font-size:11px;font-weight:800}
.dzx-tk-row b{padding-right:32px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:15px;font-weight:800;line-height:1.25;margin-top:3px}
.dzx-tk-row small{display:block;color:rgba(255,255,255,.55);font-size:12px;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dzx-tk-row i{display:flex;align-items:center;justify-content:center;height:38px;margin-top:10px;border-radius:12px;background:#c6ff3d;color:#08110a;font-style:normal;font-weight:800;font-size:13.5px}
.dzx-tk-dots{position:relative;display:flex;justify-content:center;gap:5px;padding:4px 0 calc(10px + var(--sab, env(safe-area-inset-bottom, 0px)))}
.dzx-tk-dots u{width:6px;height:6px;border-radius:6px;background:rgba(255,255,255,.25);transition:width .2s}
.dzx-tk-dots u.on{width:16px;background:#c6ff3d}
.dzx-taklif button{position:absolute;right:10px;top:44px;width:32px;height:32px;border-radius:50%;background:#2b2f2c;border:0;display:grid;place-items:center;padding:0;cursor:pointer}
@media (min-width:901px){.dzx-taklif{left:auto;right:20px;bottom:20px;width:390px}.dzx-taklif::before{border-radius:22px;bottom:0}}
html nav.tabbar{transition:transform .35s ease}
@media (max-width:900px){html.dzx-taklif-open body nav.tabbar{transform:translateY(220%)!important;pointer-events:none}}`;

  function show() {
    const films = pick();
    if (!films || !films.length) return release();
    const css = document.createElement('style');
    css.textContent = CSS;
    document.head.appendChild(css);

    const box = document.createElement('div');
    box.className = 'dzx-taklif';
    box.innerHTML = `<div class="dzx-tk-row"></div><div class="dzx-tk-dots"></div>
<button type="button"><svg width="12" height="12" viewBox="0 0 14 14" stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M2 2l10 10M12 2 2 12"/></svg></button>`;
    const row = box.firstElementChild, dots = box.children[1];
    const hideToday = () => { try { localStorage.setItem(KEY, day); } catch {} };
    films.forEach((m, i) => {
      const a = document.createElement('a');
      a.href = typeof FILM_URLS !== 'undefined' && FILM_URLS ? `film/${filmSlug(m)}` : `movie.html?id=${m.id}`;
      a.innerHTML = '<img alt=""><span><em></em><b></b><small></small><i></i></span>';
      const img = a.querySelector('img');
      if (i) img.loading = 'lazy';
      img.src = String(imgOf(m)).replace(/(image\.tmdb\.org\/t\/p\/)(w\d+|original)\//, '$1w500/');
      a.querySelector('em').textContent = ru ? 'Посмотрите сегодня' : 'Bugun ko‘ring';
      a.querySelector('b').textContent = (ru ? m.title.ru : m.title.uz) || m.title.uz || m.title.ru;
      a.querySelector('small').textContent = [m.year, ru ? m.country?.ru : m.country?.uz].filter(Boolean).join(' · ');
      a.querySelector('i').textContent = ru ? 'Смотреть' : 'Tomosha qilish';
      a.addEventListener('click', hideToday);
      row.appendChild(a);
      dots.appendChild(document.createElement('u'));
    });
    const mark = () => [...dots.children].forEach((d, i) => d.classList.toggle('on', i === Math.round(row.scrollLeft / (row.clientWidth || 1))));
    row.addEventListener('scroll', mark, { passive: true });
    mark();
    const x = box.querySelector('button');
    x.setAttribute('aria-label', ru ? 'Закрыть' : 'Yopish');
    x.addEventListener('click', () => {
      hideToday();
      box.classList.add('off');
      document.documentElement.classList.remove('dzx-taklif-open');
      setTimeout(() => { box.remove(); release(); }, 380);
    });
    document.body.appendChild(box);
    document.documentElement.classList.add('dzx-taklif-open');
  }

  /* 3 soniyadan keyin; tanishuv (welcome) oynasi ochiq bo'lsa — yopilguncha kutadi */
  setTimeout(function wait() {
    if (document.documentElement.classList.contains('welcome-lock')) return setTimeout(wait, 1500);
    show();
  }, 3000);
})();
