/* ============================================================
   DezoMax TV — televizor uchun alohida bosh sahifa (tvhome.html)
   Pult: ◀ ▶ ▲ ▼ — yurish, OK — ochish, Back — menyuga, menyudan — ilovadan chiqish.
   Kino sahifasi, telekanallar va qidiruv — saytning o'z sahifalari (js/tvmode.js bilan).
   Reklama skriptlari bu sahifada yuklanmaydi. Eski televizorlar uchun sodda JS («?.» ishlatilmaydi).
   ============================================================ */
(function () {
  var ru = false;
  try {
    ru = localStorage.getItem('dezomax_lang') === 'ru';
    if (/[?&]tv=0\b/.test(location.search)) { localStorage.setItem('dzx_tv', '0'); location.replace('index.html'); return; }
  } catch (e) {}
  var L = function (uz, r) { return ru ? r : uz; };

  var name = function (m) { var t = m.title || {}; return (ru ? t.ru : t.uz) || t.uz || t.ru || ''; };
  var playable = function (m) { return !!(m.video && String(m.video).trim()) || !!(m.eps && m.eps.length); };
  var poster = function (m) { return String(m.vposter || m.poster || m.cover || '').replace(/\/t\/p\/w\d+\//, '/t/p/w342/'); };
  var backdrop = function (m) { return String(m.cover || m.hposter || m.poster || ''); };
  // kartochka 16:9 — keng kadr, bo'lmasa poster
  var wide = function (m) { return backdrop(m).replace(/\/t\/p\/(w\d+|original)\//, '/t/p/w500/'); };
  // bitta serialning qismlari qatorda bir marta
  var key = function (m) { return name(m).toLowerCase().replace(/[\s.,:–—-]*\d+\s*-?\s*(qism|seriya|серия)(\s.*)?$/i, '').trim(); };

  var all = MOVIES.filter(function (m) { return playable(m) && poster(m) && m.franchise !== 'tahlil'; });
  // o'zbekcha interfeysda avval o'zbek tilidagilar
  var lang = ru ? 'ru' : 'uz';
  var mine = function (m) { return (m.audio || m.lang || (m.franchise === 'uzbek' ? 'uz' : '')) === lang ? 1 : 0; };
  var newest = function (a, b) { return mine(b) - mine(a) || (b.addedAt || 0) - (a.addedAt || 0) || (b.year || 0) - (a.year || 0); };
  var best = function (a, b) { return (b.rating || 0) - (a.rating || 0); };
  var fr = function (k) { return function (m) { return m.franchise === k; }; };

  function row(uz, r, test, sort) {
    var seen = {}, out = [], list = all.filter(test).sort(sort || newest);
    for (var i = 0; i < list.length && out.length < 20; i++) {
      var k = key(list[i]);
      if (!seen[k]) { seen[k] = 1; out.push(list[i]); }
    }
    return { title: L(uz, r), items: out };
  }
  var yes = function () { return true; };
  var isFilm = function (m) { return m.type === 'film'; };
  var isSerial = function (m) { return m.type === 'serial'; };
  var isToon = function (m) { return m.type === 'multfilm'; };

  var TABS = [
    { id: 'home', label: L('Bosh sahifa', 'Главная'), rows: function () { return [
      row('Yangi qo‘shilganlar', 'Новинки', yes), row('Eng yuqori reyting', 'Высокий рейтинг', function (m) { return m.rating; }, best),
      row('O‘zbek kinolari', 'Узбекское кино', fr('uzbek')), row('Gollivud', 'Голливуд', fr('hollywood')),
      row('Marvel', 'Marvel', fr('marvel')), row('Hind kinolari', 'Индийское кино', fr('hind')),
      row('Doramalar', 'Дорамы', fr('dorama')), row('Multfilmlar', 'Мультфильмы', isToon)]; } },
    { id: 'film', label: L('Filmlar', 'Фильмы'), rows: function () { return [
      row('Yangi filmlar', 'Новые фильмы', isFilm), row('Eng yuqori reyting', 'Высокий рейтинг', function (m) { return isFilm(m) && m.rating; }, best),
      row('Klassika', 'Классика', fr('klassika')), row('DC', 'DC', fr('dc'))]; } },
    { id: 'serial', label: L('Seriallar', 'Сериалы'), rows: function () { return [
      row('Yangi seriallar', 'Новые сериалы', isSerial), row('Eng yuqori reyting', 'Высокий рейтинг', function (m) { return isSerial(m) && m.rating; }, best),
      row('Anime', 'Аниме', fr('anime'))]; } },
    { id: 'toon', label: L('Multfilmlar', 'Мультфильмы'), rows: function () { return [
      row('Yangi multfilmlar', 'Новые мультфильмы', isToon), row('Eng yuqori reyting', 'Высокий рейтинг', function (m) { return isToon(m) && m.rating; }, best)]; } },
    { id: 'tv', label: 'TV', url: 'tv.html' },
    { id: 'sport', label: 'Sport', url: 'sport.html' },
    { id: 'search', label: L('Qidiruv', 'Поиск'), url: 'search.html' }
  ];

  var menu = document.getElementById('menu'), box = document.getElementById('rows');
  var rows = [], tab = 0, r = 0, m = 0, cols = [], inMenu = false;

  var tabs = TABS.map(function (t, i) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = t.label;
    b.addEventListener('click', function () { choose(i); });
    menu.appendChild(b);
    return b;
  });

  function choose(i) {
    if (TABS[i].url) { save(); location.href = TABS[i].url; return; }
    tab = i; r = 0; cols = []; inMenu = false;
    build(); paint();
  }

  function build() {
    rows = TABS[tab].rows().filter(function (x) { return x.items.length; });
    box.innerHTML = '';
    rows.forEach(function (data, ri) {
      var sec = document.createElement('section'); sec.className = 'row';
      var h = document.createElement('h2'); h.textContent = data.title;
      var track = document.createElement('div'); track.className = 'track';
      data.items.forEach(function (movie, ci) {
        var card = document.createElement('div'); card.className = 'card';
        var p = document.createElement('div'); p.className = 'poster';
        var img = document.createElement('img'); img.alt = name(movie); img.dataset.src = wide(movie);
        // keng kadr ochilmasa — poster, u ham bo'lmasa faqat nomi qoladi
        img.onerror = function () { if (!img.dataset.alt) { img.dataset.alt = '1'; img.src = poster(movie); } else img.style.display = 'none'; };
        var cap = document.createElement('span'); cap.textContent = name(movie);
        p.appendChild(img); p.appendChild(cap); card.appendChild(p);
        card.addEventListener('mouseenter', function () { r = ri; cols[ri] = ci; inMenu = false; paint(true); });
        card.addEventListener('click', function () { r = ri; cols[ri] = ci; open(); });
        track.appendChild(card);
      });
      sec.appendChild(h); sec.appendChild(track); box.appendChild(sec);
    });
  }

  var current = function () { return rows[r] && rows[r].items[cols[r] || 0]; };

  /* Tepadagi rasm: avval 1280 px (darhol chiqadi), pult to'xtagach asl o'lchami (TMDB «original», odatda 4K).
     Ro'yxatdagi boshqa rasmlar (YouTube, o'zimizdagi) borligicha — ularning 4K nusxasi yo'q. */
  var heroTimer = 0, heroNow = '';
  function hero(url) {
    var bg = document.getElementById('bg');
    var set = function (u) { bg.style.backgroundImage = 'url("' + u.replace(/"/g, '%22') + '")'; };
    var tmdb = /image\.tmdb\.org\/t\/p\/[^/]+\//;
    if (url === heroNow) return;
    heroNow = url;
    clearTimeout(heroTimer);
    set(url.replace(tmdb, 'image.tmdb.org/t/p/w1280/'));
    if (!tmdb.test(url)) return;
    heroTimer = setTimeout(function () {
      var full = url.replace(tmdb, 'image.tmdb.org/t/p/original/'), img = new Image();
      img.onload = function () { if (heroNow === url) set(full); };
      img.src = full;
    }, 500);
  }

  function paint(noScroll) {
    var secs = box.children;
    for (var i = 0; i < secs.length; i++) {
      var sec = secs[i], cards = sec.lastChild.children, c = cols[i] || 0;
      sec.className = i < r ? 'row past' : 'row';
      for (var j = 0; j < cards.length; j++) {
        cards[j].className = !inMenu && i === r && j === c ? 'card focus' : 'card';
        // rasm faqat ko'rinadigan qator va kartalar uchun yuklanadi — televizor xotirasi kam
        var img = cards[j].querySelector('img');
        if (img && img.dataset.src && i >= r - 1 && i < r + 7 && j >= c - 3 && j < c + 8) { img.src = img.dataset.src; img.removeAttribute('data-src'); }
      }
      if (!noScroll && cards.length) sec.lastChild.style.transform = 'translateX(-' + Math.max(0, c - 1) * (cards[0].offsetWidth + parseFloat(getComputedStyle(cards[0]).marginRight)) + 'px)';
    }
    if (!noScroll && secs.length) box.style.transform = 'translateY(-' + r * secs[0].offsetHeight + 'px)';
    tabs.forEach(function (b, i) { b.className = (inMenu && i === m ? 'focus' : '') + (i === tab ? ' on' : ''); });

    var movie = current();
    if (!movie) return;
    hero(backdrop(movie));
    document.getElementById('title').textContent = name(movie);
    var meta = document.getElementById('meta');
    meta.textContent = [movie.year, movie.duration ? movie.duration + L(' daq', ' мин') : ''].filter(Boolean).join('  •  ');
    if (movie.rating) { var s = document.createElement('b'); s.textContent = '★ ' + movie.rating; meta.insertBefore(s, meta.firstChild); }
    var d = movie.desc ? String((ru ? movie.desc.ru : movie.desc.uz) || '') : '';
    // Telegram'dan kelgan «📹 Sifati: … 📆 Yil: …» ro'yxati tavsif emas
    document.getElementById('desc').textContent = /Sifati|Janr:|Davlat:/.test(d) ? '' : d;
  }

  function save() {
    try { sessionStorage.setItem('dzx_tvhome', JSON.stringify({ tab: tab, r: r, cols: cols })); } catch (e) {}
  }
  function open() {
    var movie = current();
    if (!movie) return;
    save();
    location.href = 'movie.html?id=' + movie.id + '&play=1&auto=1';   // OK — kino darhol qo'yiladi
  }
  function exit() {
    try {
      if (window.tizen) window.tizen.application.getCurrentApplication().exit();
      else if (/Web0S|webOS/i.test(navigator.userAgent)) window.close();
    } catch (e) {}
  }

  document.addEventListener('keydown', function (e) {
    var k = e.keyCode, back = k === 10009 || k === 461 || k === 27 || k === 8;
    if (!back && k !== 13 && !(k >= 37 && k <= 40)) return;
    e.preventDefault();
    if (back) {
      if (inMenu) return exit();
      inMenu = true; m = tab;
    } else if (inMenu) {
      if (k === 37) m = Math.max(0, m - 1);
      else if (k === 39) m = Math.min(TABS.length - 1, m + 1);
      else if (k === 40) inMenu = false;
      else if (k === 13) return choose(m);
    } else {
      var n = cols[r] || 0;
      if (k === 37) cols[r] = Math.max(0, n - 1);
      else if (k === 39) cols[r] = Math.min(rows[r].items.length - 1, n + 1);
      else if (k === 40) r = Math.min(rows.length - 1, r + 1);
      else if (k === 38) { if (r > 0) r--; else { inMenu = true; m = tab; } }
      else if (k === 13) return open();
    }
    paint();
  });

  // kino sahifasidan qaytilganda — o'sha joydan davom etadi
  try {
    var s = JSON.parse(sessionStorage.getItem('dzx_tvhome') || 'null');
    if (s && TABS[s.tab] && !TABS[s.tab].url) { tab = s.tab; r = s.r || 0; cols = s.cols || []; }
  } catch (e) {}
  build();
  r = Math.max(0, Math.min(r, rows.length - 1));
  paint();
})();
