/* Dezo Global — DezoMax bosh sahifasi ko'rinishida. Faqat rasmiy/ochiq litsenziyali videolar (films.json). */
(() => {
  const $ = id => document.getElementById(id);
  const PLAY = '<svg viewBox="0 0 16 16"><path d="M4 2.5v11l9-5.5z" fill="#04160B"/></svg>';
  const INFO = '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>';
  const MARK = '<svg viewBox="0 0 24 24"><path d="M6 3.5h12v17l-6-4-6 4z"/></svg>';
  const deck = $('h5Deck'), box = $('h5Rows'), q = $('q'), dlg = $('player');
  let rows = [], all = [], picks = [], cur = 0, tab = 'home', timer, delay = 10000, hero = {};
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TM = 'https://image.tmdb.org/t/p/';
  const thumb = (x, big) => x.img ? x.img : /^(dc|mp4):/.test(x.id) ? 'data:image/gif;base64,R0lGODlhAQABAIAAABERESH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==' : x.poster ? TM + (big && x.backdrop ? 'w1280' + x.backdrop : 'w342' + x.poster) : x.id.startsWith('ia:') ? `https://archive.org/services/img/${x.id.slice(3)}` : x.id.startsWith('rt:') ? `https://rutube.ru/api/video/${x.id.slice(3)}/thumbnail/?redirect=1` : `https://i.ytimg.com/vi/${x.id}/${big ? 'maxresdefault' : 'mqdefault'}.jpg`;
  // maxresdefault bo'lmasa — mqdefault (16:9, qora hoshiyasiz)
  const big = (x, cls = '') => `<img${cls} src="${thumb(x, true)}" alt="" loading="lazy" decoding="async" onload="if(this.naturalWidth<200)this.src=this.src.replace('maxresdefault','mqdefault')" onerror="this.onerror=null;this.src=this.src.replace('maxresdefault','mqdefault')">`;
  const meta = x => [x.year, x.kind, x.note].filter(Boolean).join(' · ');
  const saved = () => { try { return JSON.parse(localStorage.getItem('dzg_saved')) || []; } catch (e) { return []; } };
  const isSaved = id => saved().includes(id);
  function toggle(id) {
    const s = saved();
    try { localStorage.setItem('dzg_saved', JSON.stringify(s.includes(id) ? s.filter(x => x !== id) : [id, ...s])); } catch (e) {}
    drawHero(); if (tab === 'saved') render();
  }

  const dur = x => x.d ? `<span class="g-d">${esc(x.d)}</span>` : '';
  const card = x => `<a class="h5-poster is-land" href="#" data-play="${x.id}" aria-label="${esc(x.title)}"><img src="${thumb(x)}" alt="" loading="lazy" decoding="async"><span class="h5-shade"></span>${dur(x)}<span class="h5-info"><span class="h5-t">${esc(x.title)}</span><span class="h5-m">${esc(meta(x))}</span></span></a>`;
  // posteri bor qator — tik posterlar (Cinema dizayni), qolganlari — 16:9
  const poster = x => `<a class="g-p" href="#" data-play="${x.id}" aria-label="${esc(x.title)}"><img src="${thumb(x)}" alt="" loading="lazy" decoding="async">${x.poster ? '' : `<span>${esc(x.title)}</span>`}${dur(x)}</a>`;
  // katta kanalda minglab video: qator avval 40 ta, «More» bosilganda yana 200 ta
  const more = {};
  const moreBtn = (title, n) => n > 0 ? `<button type="button" class="h5-btn is-soft" data-more="${esc(title)}" style="flex:none;align-self:center">More (${n})</button>` : '';
  const section = (title, items) => {
    const tall = items.some(x => x.poster);
    const rest = items.slice(40);
    more[title] = { rest, draw: tall ? poster : card };
    items = items.slice(0, 40);
    return `<section class="h5-sec h5-wrap"><div class="h5-head"><h2>${esc(title)}</h2></div><div class="${tall ? 'g-row' : 'h5-row is-land'}">${items.map(tall ? poster : card).join('')}${moreBtn(title, rest.length)}</div></section>`;
  };
  function drawHero() {
    const x = picks[cur];
    if (!x) return;
    $('h5Title').textContent = x.title;
    $('h5Title').classList.toggle('is-long', x.title.length > 16);
    $('h5Meta').innerHTML = meta(x).split(' · ').map(t => `<span>${esc(t)}</span>`).join('');
    $('h5Acts').innerHTML = `<a class="h5-btn is-green" href="#" data-play="${x.id}">${PLAY}Watch</a><a class="h5-btn is-soft" href="#" data-info="${x.id}">${INFO}Details</a><button class="h5-btn is-soft is-ic${isSaved(x.id) ? ' is-on' : ''}" type="button" data-save="${x.id}" aria-label="Save">${MARK}</button>`;
    [...deck.children].forEach((d, i) => { d.style.opacity = i === cur ? 1 : 0; d.style.zIndex = i === cur ? 10 : 1; d.classList.toggle('is-on', i === cur); });
    [...$('h5Dots').children].forEach((d, i) => d.classList.toggle('is-on', i === cur));
  }
  function go(i) {
    cur = (i + picks.length) % picks.length;
    drawHero();
    clearTimeout(timer);
    timer = setTimeout(() => go(cur + 1), delay);
  }
  function buildHero() {
    picks = (hero.ids || []).map(id => all.find(x => x.id === id)).filter(Boolean);
    if (!picks.length) picks = all.filter(x => x.backdrop).slice(0, 12);
    if (!picks.length) picks = rows.flatMap(r => r.items.slice(0, 4)).slice(0, 8);
    if (hero.random) picks.sort(() => Math.random() - .5);
    deck.innerHTML = picks.map(x => `<button type="button" class="h5-dk" data-info="${x.id}" aria-label="${esc(x.title)}" style="background:#111;opacity:0">${big(x)}</button>`).join('');
    $('h5Dots').innerHTML = picks.map(() => '<i></i>').join('');
    go(0);
  }

  function render() {
    const s = q.value.trim().toLowerCase(), home = tab === 'home';
    $('h5Hero').hidden = !home;
    $('searchBox').hidden = home;
    let html = '';
    if (home) html = section('Top picks', rows.flatMap(r => r.items.filter(x => x.poster).slice(0, 2))) + rows.map(r => section(r.name, r.items)).join('');
    else {
      const src = tab === 'saved' ? [{ name: 'Saved', items: saved().map(id => all.find(x => x.id === id)).filter(Boolean) }] : rows.filter(r => tab === 'search' || r.tab === tab);
      html = src.map(r => ({ ...r, items: r.items.filter(x => x.title.toLowerCase().includes(s)) })).filter(r => r.items.length).map(r => section(r.name, r.items)).join('');
      if (!html) html = `<div class="g-empty">${tab === 'saved' && !s ? 'Nothing saved yet' : 'Nothing found'}</div>`;
    }
    box.innerHTML = html;
  }

  function show(x, autoplay) {
    $('name').textContent = x.title;
    $('about').textContent = [meta(x), x.d, x.about].filter(Boolean).join('. ');
    $('frame').innerHTML = autoplay
      ? /^(dc|mp4):/.test(x.id) ? `<video src="${x.id.startsWith('dc:') ? 'https://dezomax.uz/dc/' + x.id.slice(3) : esc(x.id.slice(4))}" controls autoplay playsinline style="position:absolute;inset:0;width:100%;height:100%;background:#000"></video>` : `<iframe src="${x.id.startsWith('ia:') ? `https://archive.org/embed/${x.id.slice(3)}?autoplay=1` : x.id.startsWith('rt:') ? `https://rutube.ru/play/embed/${x.id.slice(3)}?skinColor=c6ff3d` : `https://www.youtube-nocookie.com/embed/${x.id}?autoplay=1&rel=0&playsinline=1`}" allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen title="${esc(x.title)}"></iframe>`
      : `<a class="h5-btn is-green" href="#" data-play="${x.id}">${PLAY}Watch</a>`;
    if (!dlg.open) dlg.showModal();
  }
  function open(t) {
    tab = t; q.value = '';
    document.querySelectorAll('.tabbar-item').forEach(b => b.classList.toggle('is-active', b.dataset.tab === t));
    document.querySelectorAll('.dzx-navsec a').forEach(a => { a.classList.toggle('hbo-home', a.dataset.tab === t); a.toggleAttribute('aria-current', a.dataset.tab === t); });
    render(); scrollTo(0, 0);
    if (t === 'search') q.focus();
  }

  document.addEventListener('click', e => {
    const el = e.target.closest('[data-play],[data-info],[data-save],[data-tab],[data-more]');
    if (!el) return;
    e.preventDefault();
    if (el.dataset.tab) return open(el.dataset.tab);
    if (el.dataset.more) {
      const m = more[el.dataset.more], row = el.parentElement;
      el.insertAdjacentHTML('beforebegin', m.rest.splice(0, 200).map(m.draw).join(''));
      el.remove();
      row.insertAdjacentHTML('beforeend', moreBtn(el.dataset.more, m.rest.length));
      return;
    }
    if (el.dataset.save) return toggle(el.dataset.save);
    const x = all.find(y => y.id === (el.dataset.play || el.dataset.info));
    if (x) show(x, !!el.dataset.play);
  });
  let x0 = null;
  $('h5Hero').addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  $('h5Hero').addEventListener('touchend', e => { const d = x0 === null ? 0 : e.changedTouches[0].clientX - x0; if (Math.abs(d) > 45) go(cur + (d < 0 ? 1 : -1)); x0 = null; });
  $('close').onclick = () => dlg.close();
  dlg.addEventListener('close', () => { $('frame').innerHTML = ''; });
  q.addEventListener('input', render);

  // admin paneldan o'zgartiriladigan sozlamalar (settings.json) — yuklanmasa standart holat qoladi
  function applySettings(s) {
    if (s.hero && s.hero.delay >= 3) delay = s.hero.delay * 1000;
    hero = s.hero || {};
    if (s.footer) $('about2').textContent = s.footer;
    if (s.notice) { $('notice').textContent = s.notice; $('notice').hidden = false; }
    if (/^https:\/\//.test(s.telegram || '')) { $('tg').href = s.telegram; $('tg').hidden = false; }
  }
  const load = f => fetch(f, { cache: 'no-cache' }).then(r => r.json());
  // admin'da yoqilgan rasmiy kanallar — har biri alohida qator
  const channels = () => load('channels.json').then(l => Promise.all(l.filter(c => c.on).map(c =>
    load(`ch/${c.id}.json`).then(items => ({ tab: c.tab, name: c.name, about: c.src === 'tg' ? `From the Telegram channel “${c.name}”.` : c.src === 'yt' ? `From the YouTube channel “${c.name}”.` : c.src === 'web' ? `From “${c.name}”.` : `From the RuTube channel “${c.name}”. In Russian.`, items })).catch(() => null)
  ))).then(l => l.filter(Boolean)).catch(() => []);
  Promise.all([load('films.json'), load('settings.json').catch(() => ({})), channels()]).then(([d, s, ch]) => {
    applySettings(s);
    d = d.concat(ch);
    rows = d.filter(r => r.visible !== false && r.items.length);
    rows.forEach(r => r.items.forEach(x => { x.kind = x.id.startsWith('ia:') ? 'Movie' : r.tab === 'films' ? 'Short film' : 'Cartoon'; x.about = r.about; }));
    all = rows.flatMap(r => r.items);
    buildHero(); render();
  }).catch(() => { box.innerHTML = '<div class="g-empty">Could not load the list. Please reload.</div>'; });
})();
