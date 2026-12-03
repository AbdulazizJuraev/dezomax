/* ============================================================
   Yangi yil bezagi: qor, gulchambar, Qorbobo qalpoqchasi, bayram banneri.
   Faqat 1-dekabrdan 14-yanvargacha ishlaydi (?ny=1 — sinov uchun har doim, ?ny=0 — o'chiq).
   Stillari: css/newyear.css. Rasmlar — shu yerda chizilgan SVG (tashqi fayl yuklanmaydi).
   ============================================================ */
(function () {
  const q = new URLSearchParams(location.search).get('ny');
  const now = new Date(), m = now.getMonth(), d = now.getDate();
  const season = m === 11 || (m === 0 && d <= 14);
  if (q === '0' || (!season && q !== '1')) return;
  const root = document.documentElement;
  if (root.classList.contains('ny')) return;   // ikki marta ulansa ham bir marta ishlaydi
  root.classList.add('ny');
  // stillar — shu skript yonidagi css/newyear.css (versiyasi skriptniki bilan bir xil)
  const me = document.currentScript && document.currentScript.src;
  if (me && !document.querySelector('link[href*="newyear.css"]')) {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = me.replace(/js\/newyear\.js/, 'css/newyear.css');
    document.head.appendChild(l);
  }
  // bayram shrifti (sarlavhalar uchun) — Lobster: lotin, kirill va o'zbekcha ‘ belgisi bor
  if (!document.querySelector('link[href*="family=Lobster"]')) {
    const f = document.createElement('link');
    f.rel = 'stylesheet';
    f.href = 'https://fonts.googleapis.com/css2?family=Lobster&display=swap';
    document.head.appendChild(f);
  }
  // kino ko'rish sahifasi — qor video ustida xalaqit bermasin (gulchambar, qalpoqcha qoladi)
  const player = root.classList.contains('mv-play') || /(^|\/)(movie\.html|film\/|kino\/(?!index\.html))/.test(location.pathname);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || player;
  const ru = /\/ru\//.test(location.pathname) || root.lang === 'ru';
  const L = (uz, r) => (ru ? r : uz);

  /* ---------- SVG rasmlar ---------- */
  const HAT = `<svg class="ny-hat" viewBox="0 0 64 56" aria-hidden="true">
    <path d="M8 40 C14 18 30 4 50 8 C58 10 60 20 54 28 C48 20 40 22 36 30 L30 42 Z" fill="#E3262F"/>
    <path d="M30 14 C38 9 47 9 50 8 C40 12 34 18 30 28 Z" fill="#B5121E" opacity=".55"/>
    <rect x="2" y="36" width="40" height="12" rx="6" fill="#fff"/>
    <circle cx="55" cy="30" r="7" fill="#fff"/></svg>`;

  const SANTA = `<svg class="ny-santa" viewBox="0 0 140 160" aria-hidden="true">
    <ellipse cx="70" cy="152" rx="44" ry="6" fill="#000" opacity=".25"/>
    <path d="M30 150 C26 112 40 92 70 92 C100 92 114 112 110 150 Z" fill="#E3262F"/>
    <path d="M66 94 H74 V150 H66 Z" fill="#fff"/>
    <rect x="30" y="122" width="80" height="11" fill="#2A1A14"/>
    <rect x="62" y="120" width="16" height="15" rx="2" fill="none" stroke="#FFC94A" stroke-width="3"/>
    <path d="M110 112 C122 104 128 88 124 74" stroke="#E3262F" stroke-width="13" stroke-linecap="round" fill="none"/>
    <circle cx="124" cy="70" r="9" fill="#fff"/>
    <path d="M30 112 C22 118 20 128 24 138" stroke="#E3262F" stroke-width="13" stroke-linecap="round" fill="none"/>
    <circle cx="24" cy="140" r="8" fill="#fff"/>
    <circle cx="70" cy="62" r="25" fill="#F6C9A4"/>
    <path d="M42 66 C44 96 58 108 70 108 C82 108 96 96 98 66 C92 76 84 80 70 80 C56 80 48 76 42 66 Z" fill="#fff"/>
    <path d="M56 80 C62 76 66 78 70 81 C74 78 78 76 84 80 C80 86 74 86 70 84 C66 86 60 86 56 80 Z" fill="#F4F4F4" stroke="#E6E6E6"/>
    <circle cx="61" cy="60" r="3" fill="#2A1A14"/><circle cx="79" cy="60" r="3" fill="#2A1A14"/>
    <circle cx="70" cy="70" r="5" fill="#E88A7A"/>
    <circle cx="55" cy="69" r="4.5" fill="#F29C9C" opacity=".6"/><circle cx="85" cy="69" r="4.5" fill="#F29C9C" opacity=".6"/>
    <path d="M40 46 C44 20 70 8 96 18 C108 22 112 34 104 42 C98 32 88 32 84 40 Z" fill="#E3262F"/>
    <rect x="38" y="40" width="64" height="12" rx="6" fill="#fff"/>
    <circle cx="106" cy="44" r="8" fill="#fff"/></svg>`;

  const TREE = `<svg class="ny-tree" viewBox="0 0 100 130" aria-hidden="true">
    <rect x="44" y="108" width="12" height="18" fill="#6B3E1F"/>
    <path d="M50 20 L84 62 H66 L90 92 H68 L96 112 H4 L32 92 H10 L34 62 H16 Z" fill="#1E7A3C"/>
    <path d="M50 20 L84 62 H66 L90 92 H68 L96 112 H50 Z" fill="#165E2E"/>
    <path d="M50 4 L54 14 L64 14 L56 20 L59 30 L50 24 L41 30 L44 20 L36 14 L46 14 Z" fill="#FFC94A"/>
    <circle cx="40" cy="58" r="4" fill="#E3262F"/><circle cx="60" cy="74" r="4" fill="#FFC94A"/>
    <circle cx="34" cy="88" r="4" fill="#7CC4FF"/><circle cx="66" cy="98" r="4" fill="#E3262F"/>
    <circle cx="48" cy="102" r="3.5" fill="#fff"/><circle cx="56" cy="46" r="3.5" fill="#7CC4FF"/></svg>`;

  /* ---------- Gulchambar va qalpoqcha ---------- */
  function garland() {
    const h = document.querySelector('header.h5-nav, header.header');
    if (!h || h.querySelector('.ny-garland')) return;
    const n = Math.max(14, Math.round(innerWidth / 70)), cols = ['#E3262F', '#FFC94A', '#2FD06A', '#7CC4FF'];
    // sim — n ta yoy (viewBox 0..1000), chiroqlar — har yoyning eng past nuqtasida
    let wire = 'M0 4', bulbs = '';
    for (let i = 0; i < n; i++) {
      const x0 = (i / n) * 1000, x1 = ((i + 1) / n) * 1000;
      wire += ` Q ${((x0 + x1) / 2).toFixed(1)} 16 ${x1.toFixed(1)} 4`;
      bulbs += `<i class="ny-bulb" style="left:${(((i + .5) / n) * 100).toFixed(2)}%;--c:${cols[i % 4]}"></i>`;
    }
    const g = document.createElement('div');
    g.className = 'ny-garland';
    g.innerHTML = `<svg viewBox="0 0 1000 22" preserveAspectRatio="none" aria-hidden="true"><path class="ny-wire" d="${wire}" vector-effect="non-scaling-stroke"/></svg>${bulbs}`;
    h.appendChild(g);
    const logo = h.querySelector('.h5-logo, .logo');
    if (logo && !logo.querySelector('.ny-hat')) logo.insertAdjacentHTML('afterbegin', HAT);
  }

  /* ---------- Bayram banneri (bosh sahifa) ---------- */
  function banner() {
    const chips = document.getElementById('h5Chips');
    if (!chips || document.querySelector('.ny-banner')) return;
    const b = document.createElement('section');
    b.className = 'ny-banner';
    b.setAttribute('aria-label', L('Yangi yil', 'Новый год'));
    b.innerHTML = `${SANTA}<div class="ny-txt">
      <div class="ny-kicker">★ ${L('Bayram kayfiyati', 'Праздничное настроение')}</div>
      <h2 class="ny-h">${L('Yangi yil muborak!', 'С Новым годом!')}</h2>
      <div class="ny-hero"><div class="ny-year" aria-label="2027">2027</div>
        <div class="ny-countbox"><div class="ny-count-l">⏳ ${L('Yangi yilgacha qoldi', 'До Нового года осталось')}</div>
        <div class="ny-count" id="nyCount" aria-live="off"></div></div></div>
      <p class="ny-p">${L('Qorbobo siz uchun oilaviy kinolar, multfilmlar va kulgili konsertlarni tayyorlab qo‘ydi — bayram kechalarini DezoMax bilan o‘tkazing.', 'Дед Мороз приготовил для вас семейные фильмы, мультфильмы и юмористические концерты — проведите праздники с DezoMax.')}</p>
      <div class="ny-row"><a class="ny-cta" href="maqola/oilaviy-kino-kechasi.html">🎄 ${L('Bayram uchun kinolar', 'Фильмы на праздники')}</a></div></div>${TREE}`;
    const wrap = document.createElement('div');
    wrap.className = 'h5-wrap';
    wrap.appendChild(b);
    chips.parentElement.before(wrap);
    tick();
    setInterval(tick, 1000);
  }
  function tick() {
    const el = document.getElementById('nyCount');
    if (!el) return;
    const target = new Date(new Date().getFullYear() + (new Date().getMonth() === 0 ? 0 : 1), 0, 1);
    let s = Math.max(0, Math.floor((target - Date.now()) / 1000));
    if (!s || new Date().getMonth() === 0) { el.innerHTML = `<span style="min-width:auto;padding:8px 12px">🎉 ${L('Bayramingiz muborak!', 'С праздником!')}</span>`; return; }
    const D = Math.floor(s / 86400); s %= 86400;
    const H = Math.floor(s / 3600); s %= 3600;
    const M = Math.floor(s / 60), S = s % 60;
    const p = v => String(v).padStart(2, '0');
    el.innerHTML = [[D, L('kun', 'дней')], [p(H), L('soat', 'часов')], [p(M), L('daqiqa', 'минут')], [p(S), L('soniya', 'секунд')]]
      .map(([v, t]) => `<span><b>${v}</b><small>${t}</small></span>`).join('');
  }

  /* ---------- Qor ----------
     Uch qatlam (uzoq — mayda, xira, sekin; yaqin — katta, yumshoq, tez), umumiy shamol (asta kuchayib-susayadi),
     har bir parcha o'z ritmida chayqaladi va aylanadi. Parcha rasmlari oldindan bir marta chiziladi (sprite) —
     har kadrda faqat drawImage, telefonlarda ham yengil. */
  function snow() {
    if (calm) return;
    const c = document.createElement('canvas');
    c.className = 'ny-snow';
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    const x = c.getContext('2d');
    const mobile = matchMedia('(pointer: coarse)').matches;

    // sprite: yumshoq dumaloq parcha (radial gradient) va kristall (6 nurli)
    const sprite = (r, soft, crystal) => {
      const s = Math.ceil(r * 2 + 4), k = document.createElement('canvas');
      k.width = k.height = s;
      const g = k.getContext('2d'), m = s / 2;
      if (crystal) {
        g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineCap = 'round'; g.lineWidth = Math.max(1, r / 7);
        for (let i = 0; i < 6; i++) {
          const t = (Math.PI / 3) * i, cx = Math.cos(t), cy = Math.sin(t);
          g.beginPath(); g.moveTo(m, m); g.lineTo(m + cx * r, m + cy * r); g.stroke();
          for (const p of [.45, .7]) {           // shoxchalar
            const bx = m + cx * r * p, by = m + cy * r * p, l = r * (p === .45 ? .32 : .22);
            for (const d of [-1, 1]) { const u = t + d * Math.PI / 4; g.beginPath(); g.moveTo(bx, by); g.lineTo(bx + Math.cos(u) * l, by + Math.sin(u) * l); g.stroke(); }
          }
        }
        const gl = g.createRadialGradient(m, m, 0, m, m, r * .5);
        gl.addColorStop(0, 'rgba(255,255,255,.9)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gl; g.beginPath(); g.arc(m, m, r * .5, 0, Math.PI * 2); g.fill();
      } else {
        const gr = g.createRadialGradient(m, m, 0, m, m, r);
        gr.addColorStop(0, 'rgba(255,255,255,1)');
        gr.addColorStop(soft, 'rgba(255,255,255,.85)');
        gr.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(m, m, r, 0, Math.PI * 2); g.fill();
      }
      return k;
    };
    // qatlamlar: [ulush, radius oralig'i, tezlik, shaffoflik, yumshoqlik, shamol ta'siri]
    const LAYERS = [
      { share: .55, r: [.7, 1.5], v: [.25, .55], a: [.35, .6], soft: .5, wind: .45 },   // uzoq
      { share: .33, r: [1.6, 2.8], v: [.6, 1.1], a: [.6, .85], soft: .35, wind: .8 },  // o'rta
      { share: .12, r: [3.2, 5.5], v: [1.2, 1.9], a: [.55, .8], soft: .15, wind: 1.2 }  // yaqin (yumshoq, ba'zilari kristall)
    ];
    const sprites = LAYERS.map((L, i) => [0, 1, 2, 3].map(k => sprite(L.r[0] + (L.r[1] - L.r[0]) * k / 3, L.soft, false)));
    const crystals = [6, 8, 10].map(r => sprite(r, 0, true));
    const rnd = (a, b) => a + Math.random() * (b - a);

    let W, H, dpr, flakes = [], run = true, t = 0;
    const mk = (top) => {
      let p = Math.random(), li = 0;
      while (li < LAYERS.length - 1 && p > LAYERS[li].share) { p -= LAYERS[li].share; li++; }
      const L = LAYERS[li], si = Math.floor(Math.random() * 4);
      const crystal = li === 2 && Math.random() < .35;
      const img = crystal ? crystals[Math.floor(Math.random() * 3)] : sprites[li][si];
      return { li, img, crystal, x: rnd(-20, W + 20), y: top ? rnd(-H, H) : rnd(-40, -10),
        v: rnd(L.v[0], L.v[1]), a: rnd(L.a[0], L.a[1]), ph: rnd(0, Math.PI * 2), fr: rnd(.6, 1.6), amp: rnd(.25, .9),
        rot: rnd(0, Math.PI * 2), vr: rnd(-.01, .01) };
    };
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = innerWidth; H = innerHeight;
      c.width = W * dpr; c.height = H * dpr; c.style.width = W + 'px'; c.style.height = H + 'px';
      x.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(mobile ? 90 : 170, Math.max(50, W * H / 9000)));
      while (flakes.length < n) flakes.push(mk(true));
      flakes.length = n;
      flakes.sort((p, q) => p.li - q.li);          // uzoqdagilar oldin chiziladi
    };
    let last = performance.now();
    const frame = now => {
      if (!run) return;
      const dt = Math.min(3, (now - last) / 16.7); last = now; t += dt;
      // shamol: bir necha sekin to'lqinning yig'indisi — vaqti-vaqti bilan esib, keyin tinchiydi
      const wind = Math.sin(t / 420) * .55 + Math.sin(t / 157 + 1.3) * .3 + Math.max(0, Math.sin(t / 900)) * .6;
      x.clearRect(0, 0, W, H);
      for (const f of flakes) {
        const L = LAYERS[f.li];
        f.ph += .012 * f.fr * dt;
        f.y += f.v * dt;
        f.x += (Math.sin(f.ph) * f.amp + wind * L.wind) * dt;
        if (f.y > H + 12 || f.x < -40 || f.x > W + 40) {
          Object.assign(f, mk(false));
          if (wind > .4 && Math.random() < .5) { f.x = -20; f.y = rnd(-20, H * .7); }       // shamol chapdan olib keladi
          else if (wind < -.4 && Math.random() < .5) { f.x = W + 20; f.y = rnd(-20, H * .7); }
        }
        x.globalAlpha = f.a;
        const s = f.img.width;
        if (f.crystal) {
          f.rot += f.vr * dt;
          x.save(); x.translate(f.x, f.y); x.rotate(f.rot); x.drawImage(f.img, -s / 2, -s / 2); x.restore();
        } else x.drawImage(f.img, f.x - s / 2, f.y - s / 2);
      }
      x.globalAlpha = 1;
      requestAnimationFrame(frame);
    };
    size(); addEventListener('resize', size);
    document.addEventListener('visibilitychange', () => { run = !document.hidden; if (run) { last = performance.now(); requestAnimationFrame(frame); } });
    requestAnimationFrame(frame);
  }

  const go = () => { garland(); banner(); snow(); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();
