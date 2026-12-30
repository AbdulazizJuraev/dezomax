/* DezoMax — bosh sahifada pastki menyu tepasidagi kichik kino taklifi (2026-12-30, egasi so'rovi).
   X bosilsa — shu kuni boshqa chiqmaydi. */
(() => {
  const KEY = 'dzx_taklif_yopildi';
  const day = new Date().toLocaleDateString('en-CA');
  try { if (localStorage.getItem(KEY) === day) return; } catch {}

  const ru = typeof LANG !== 'undefined' && LANG === 'ru';
  const imgOf = m => [m.hposter, m.cover, m.poster].find(u => u && !/dezocloud\.uz|images\/custom\//.test(u));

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
    return top.length ? top[Math.floor(Math.random() * top.length)][1] : null;
  }

  function show() {
    const m = pick();
    if (!m) return;
    const title = (ru ? m.title.ru : m.title.uz) || m.title.uz || m.title.ru;
    const href = typeof FILM_URLS !== 'undefined' && FILM_URLS ? `film/${filmSlug(m)}` : `movie.html?id=${m.id}`;
    const img = String(imgOf(m)).replace(/(image\.tmdb\.org\/t\/p\/)(w\d+|original)\//, '$1w300/');

    const css = document.createElement('style');
    css.textContent = `.dzx-taklif{position:fixed;left:10px;right:10px;bottom:12px;z-index:900;display:flex;align-items:center;gap:10px;padding:8px;background:rgba(28,31,29,.97);border:1px solid rgba(255,255,255,.1);border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.55);color:#fff;animation:dzx-tk .3s ease-out}
@keyframes dzx-tk{from{opacity:0;transform:translateY(16px)}}
@media (min-width:901px){.dzx-taklif{left:auto;right:20px;width:380px}}
.dzx-taklif a{display:flex;align-items:center;gap:10px;flex:1;min-width:0;color:inherit;text-decoration:none}
.dzx-taklif img{flex:none;width:96px;height:54px;border-radius:10px;object-fit:cover;background:#111}
.dzx-taklif span{flex:1;min-width:0}
.dzx-taklif em{display:block;font-style:normal;color:#c6ff3d;font-size:10.5px;font-weight:800}
.dzx-taklif b,.dzx-taklif small{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dzx-taklif b{font-size:14px;font-weight:800}
.dzx-taklif small{color:rgba(255,255,255,.55);font-size:11.5px}
.dzx-taklif i{flex:none;width:40px;height:40px;border-radius:50%;background:#c6ff3d;display:grid;place-items:center}
.dzx-taklif button{flex:none;width:30px;height:44px;background:none;border:0;display:grid;place-items:center;padding:0;cursor:pointer}`;
    document.head.appendChild(css);

    const box = document.createElement('div');
    box.className = 'dzx-taklif';
    box.innerHTML = `<a><img alt=""><span><em></em><b></b><small></small></span><i><svg width="15" height="15" viewBox="0 0 16 16"><path d="M4.5 2.5v11l9-5.5z" fill="#08110a"/></svg></i></a>
<button type="button"><svg width="13" height="13" viewBox="0 0 14 14" stroke="rgba(255,255,255,.65)" stroke-width="2" stroke-linecap="round"><path d="M2 2l10 10M12 2 2 12"/></svg></button>`;
    box.querySelector('a').href = href;
    box.querySelector('img').src = img;
    box.querySelector('em').textContent = ru ? 'Посмотрите сегодня' : 'Bugun ko‘ring';
    box.querySelector('b').textContent = title;
    box.querySelector('small').textContent = [m.year, ru ? m.country?.ru : m.country?.uz].filter(Boolean).join(' · ');
    box.querySelector('button').setAttribute('aria-label', ru ? 'Закрыть' : 'Yopish');
    document.body.appendChild(box);

    /* pastki menyu va pastga yopishadigan reklama (Yandex floorAd, ads.js) ustida tursin — reklama joyida qoladi */
    const place = () => {
      const tab = document.querySelector('nav.tabbar');
      const r = tab && tab.getBoundingClientRect();
      let top = r && r.height && r.top < innerHeight ? r.top : innerHeight - 4;
      for (const el of document.body.children) {
        if (el.tagName !== 'DIV' || +getComputedStyle(el).zIndex < 2147483000) continue;
        const ad = [...el.querySelectorAll('div')].find(d => getComputedStyle(d).position === 'fixed') || el;
        const a = ad.getBoundingClientRect();
        if (a.height && a.width >= innerWidth / 2 && a.height <= innerHeight / 2 && a.top > innerHeight / 2) top = Math.min(top, a.top);
      }
      if (document.documentElement.classList.contains('has-float-banner')) top -= 62;   // ilovadagi banner yoqilsa
      box.style.bottom = Math.round(innerHeight - top + 8) + 'px';
    };
    place();
    const timer = setInterval(place, 400);
    box.querySelector('button').addEventListener('click', () => {
      try { localStorage.setItem(KEY, day); } catch {}
      clearInterval(timer);
      box.remove();
    });
  }

  /* 3 soniyadan keyin; tanishuv (welcome) oynasi ochiq bo'lsa — yopilguncha kutadi */
  setTimeout(function wait() {
    if (document.documentElement.classList.contains('welcome-lock')) return setTimeout(wait, 1500);
    show();
  }, 3000);
})();
