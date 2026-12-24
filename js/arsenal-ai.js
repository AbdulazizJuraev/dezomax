/* Arsenal AI — ko'rinishi: «Ultron»dagi kabi to'q sariq gologramma shar (canvas 2D).
   Shar qatlamlari: uchta yorqin oltin halqa, ingichka to‘r, orbitalar, sirtdagi ma’lumot yozuvlari,
   ichki to‘r shar, porlab turgan yadro va atrofdagi cho‘g‘ zarralari.
   ArsenalAI.mount(canvas) — chizishni boshlaydi; canvas sahifadan olib tashlansa, o'zi to'xtaydi.
   ArsenalAI.say(matn)    — gapiradi; gapirayotganda shar kengayadi, yadro kuchayadi, halqalar tezlashadi. */
const ArsenalAI = (() => {
  let level = 0, target = 0, speaking = false, punch = 0;
  let listening = false, mic = 0, dragged = 0;
  let appStates = [];   // halqalar tartibida dasturlar holati: 'on' | 'off' | ...
  const Voice = window.Capacitor?.Plugins?.ArsenalVoice || null;     // APK'da native TTS
  Voice?.addListener?.('word', () => { punch = 1; });

  // gapirish: APK'da Android TTS, brauzerda speechSynthesis. O'zbekcha ovoz bo'lmasa — turkcha (lotinni yaqin o'qiydi)
  async function say(text) {
    stop();
    speaking = true; punch = 1;
    try {
      if (Voice) { await Voice.speak({ text }); return; }
      const ss = window.speechSynthesis;
      if (!ss) { await new Promise(r => setTimeout(r, 1500)); return; }
      const vs = ss.getVoices();
      const u = new SpeechSynthesisUtterance(text);
      u.voice = vs.find(v => /^uz/i.test(v.lang)) || vs.find(v => /^tr/i.test(v.lang)) || null;
      u.lang = u.voice ? u.voice.lang : 'tr-TR';
      u.pitch = .9;
      u.onboundary = () => { punch = 1; };
      await new Promise(r => { u.onend = u.onerror = r; ss.speak(u); });
    } catch (e) {} finally { speaking = false; }
  }
  function stop() {
    speaking = false;
    if (Voice) Voice.stop().catch(() => {}); else window.speechSynthesis?.cancel();
  }
  window.speechSynthesis?.getVoices();   // ovozlar ro'yxati oldindan yuklansin

  // 3x3 burish matritsalari
  const mul = (a, b) => [0, 1, 2].map(i => [0, 1, 2].map(j => a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j]));
  const rotX = a => [[1, 0, 0], [0, Math.cos(a), -Math.sin(a)], [0, Math.sin(a), Math.cos(a)]];
  const rotY = a => [[Math.cos(a), 0, Math.sin(a)], [0, 1, 0], [-Math.sin(a), 0, Math.cos(a)]];
  const rotZ = a => [[Math.cos(a), -Math.sin(a), 0], [Math.sin(a), Math.cos(a), 0], [0, 0, 1]];

  function mount(cv) {
    const ctx = cv.getContext('2d');
    const small = matchMedia('(max-width: 640px)').matches;
    const F = small ? 650 : 950;           // yorug' bo'laklar soni
    let W = 0, H = 0, R = 0, t = 0, last = performance.now();
    const born = last;

    const fit = () => {
      const dpr = Math.min(devicePixelRatio || 1, 2), r = cv.getBoundingClientRect();
      W = r.width; H = r.height; R = Math.min(W, H) * 0.34;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(cv);

    // qatlamlar: r — radius, share — bo'laklar ulushi, band — kenglik (1 = butun shar, kichik = halqa),
    // sp — aylanish tezligi, tx/tz — o'z o'qining og'ishi
    // doimiy urug' — shar har ochilganda bir xil ko'rinadi
    let seed = 20261024;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const rand = (a, b) => a + rnd() * (b - a);

    // barmoq / sichqoncha: surish — aylantirish (inersiya bilan), ikki barmoq bilan siqish — kattalashtirish
    let yaw = 0, pitch = 0, vYaw = 0, vPitch = 0, zoom = 1;
    const pts = new Map();
    let pinch0 = 0, zoom0 = 1, moved = 0;
    cv.style.touchAction = 'none';
    cv.addEventListener('pointerdown', e => { try { cv.setPointerCapture(e.pointerId); } catch (x) {} pts.set(e.pointerId, [e.clientX, e.clientY]); moved = 0;
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a[0] - b[0], a[1] - b[1]); zoom0 = zoom; } });
    cv.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1];
      pts.set(e.pointerId, [e.clientX, e.clientY]);
      if (pts.size === 2) {
        const [a, b] = [...pts.values()];
        zoom = Math.max(.7, Math.min(1.3, zoom0 * Math.hypot(a[0] - b[0], a[1] - b[1]) / (pinch0 || 1)));
        moved += 99; return;
      }
      moved += Math.abs(dx) + Math.abs(dy);
      vYaw = dx * .012; vPitch = dy * .008;
      yaw += vYaw; pitch = Math.max(-1, Math.min(1, pitch + vPitch));
    });
    const up = e => { pts.delete(e.pointerId); if (moved > 8) dragged = Date.now(); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('wheel', e => { e.preventDefault(); zoom = Math.max(.7, Math.min(1.3, zoom * (e.deltaY < 0 ? 1.06 : .94))); }, { passive: false });

    // sekin telefonda o'zi yengillashadi: 0 — to'liq, 1 — porlashsiz, 2 — yozuvlar ham yarmi
    let quality = 0, slowFor = 0, fastFor = 0, ema = 16;
    const TAU = 6.283;

    // bitta aylana (birlik radius): tekisligi XY; SEG bo'lakka bo'lingan
    const SEG = 72;
    const circle = Array.from({ length: SEG + 1 }, (_, j) => [Math.cos(j / SEG * TAU), Math.sin(j / SEG * TAU), 0]);

    // uchta yorqin oltin halqa — sharning «karkasi»
    const gold = [
      { r: 1.02, w: 1,   tilt: rotZ(.12) },
      { r: 1.00, w: .85, tilt: mul(rotZ(-.3), rotY(1.25)) },
      { r: .98,  w: .55, tilt: mul(rotZ(.22), rotX(1.45)) }
    ];
    // ingichka to'r: bir tomonda zich meridianlar «yelpig'ichi» va kenglik aylanalari
    const fan = Array.from({ length: 26 }, (_, i) => rotY(i * .052));
    const lats = Array.from({ length: 11 }, (_, i) => { const y = -.92 + i * .184; return { y, r: Math.sqrt(1 - y * y) }; });
    // 8 ta orbita (har bir dasturga bittadan): gorizontalga yaqin, uzuq yoylar
    const orbits = Array.from({ length: 8 }, (_, i) => ({
      r: rand(1.06, 1.34), y: (i - 3.5) * .17 + rand(-.05, .05), span: rand(3.6, TAU), off: rnd() * TAU,
      sp: rand(.12, .4) * (i % 2 ? -1 : 1), tilt: mul(rotZ(rand(-.12, .12)), rotX(rand(-.12, .12)))
    }));

    // sirtdagi ma'lumot yozuvlari: kenglik bo'ylab joylashgan, shar bilan birga oqadi
    const TAGS = ['SYNC OK', 'AES-256', 'sha256', '0x7F', 'kernel.d', 'ping 12ms', 'PATCH /', 'sys.bind()', 'node.7', 'TCP/SYN', 'async()', 'mesh[i]', 'vec3', 'ai.think', '200 OK', 'git push', 'cache', 'HLS', '.m3u8', 'uplink', 'core::run', '1011', '0xA3F9', 'DezoMax', 'stream', 'fn scan', '{ }', '=>', 'ACK', 'io.wait'];
    const tags = Array.from({ length: small ? 220 : 380 }, () => ({
      lat: Math.asin(rnd() * 2 - 1) * .96, lon: rnd() * TAU, r: rand(.88, 1.2),
      sp: rand(.08, .3), txt: TAGS[rnd() * TAGS.length | 0], sw: rand(2, 9)
    }));
    // atrofdagi cho'g' zarralari
    const embers = Array.from({ length: small ? 45 : 80 }, () => ({
      a: rnd() * TAU, d: rand(1.1, 1.36), s: rand(.6, 2.6), sp: rand(-.09, .09), ph: rnd() * TAU
    }));
    const ease = x => x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3);

    const B = 4;   // chuqurlik qatlamlari: orqadagilar xira, oldingilar yorqin
    function frame(now) {
      if (!cv.isConnected) { ro.disconnect(); return; }
      requestAnimationFrame(frame);
      if (document.hidden || !W) return;
      const raw = now - last, dt = Math.min(raw / 1000, .05); last = now; t += dt;
      // kadr vaqti: 2 s davomida sekin bo'lsa — sifat pasayadi, 6 s tez bo'lsa — qaytadi
      ema += (raw - ema) * .05;
      if (raw < 200) {
        if (ema > 28) { slowFor += raw; fastFor = 0; if (slowFor > 2000 && quality < 2) { quality++; slowFor = 0; } }
        else if (ema < 18) { fastFor += raw; slowFor = 0; if (fastFor > 6000 && quality > 0) { quality--; fastFor = 0; } }
      }
      // inersiya: qo'yib yuborilgandan keyin sekin to'xtaydi
      if (!pts.size) { yaw += vYaw; pitch = Math.max(-1, Math.min(1, pitch + vPitch)); vYaw *= .94; vPitch *= .9; }
      // gapirayotganda: nutqqa o'xshash tebranish + har bir so'zda urilish; tinglayotganda — mikrofon balandligi
      punch = Math.max(0, punch - dt * 3);
      const aim = speaking ? Math.min(1, .35 + .3 * Math.abs(Math.sin(t * 13) * Math.sin(t * 7.3)) + punch * .5)
        : listening ? Math.min(1, .2 + mic * .8) : target;
      level += (aim - level) * Math.min(1, dt * (speaking || listening ? 14 : 6));
      const cx = W / 2, cy = H / 2;

      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';

      // kichik ekranda yozuv va zarralar ham kichrayib, kamayadi (1 — katta shar)
      const sc = Math.max(.15, Math.min(1, R / 280));
      const view = mul(rotX(pitch - .14), rotY(yaw));
      const build = ease((now - born) / 700);
      const spin = 1 + level * 2.5;
      const rad = R * zoom * (.75 + .25 * build) * (1 + Math.sin(t * 1.4) * .012 + level * .08);
      const P = (m, v, r) => [cx + (m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2]) * r, cy + (m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2]) * r, m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2]];
      // aylanani orqa va old yarmiga ajratib yo'lga qo'shadi
      const trace = (back, front, m, r, n = SEG, dy = 0) => {
        let prev = null;
        for (let j = 0; j <= n; j++) {
          const v = circle[j], p = dy === 0 ? P(m, v, r) : P(m, [v[0], dy, v[1]], r);
          if (prev) { const path = p[2] > 0 ? front : back; path.moveTo(prev[0], prev[1]); path.lineTo(p[0], p[1]); }
          prev = p;
        }
      };
      const glow = (x, y, r, stops) => {
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        stops.forEach(([o, c]) => g.addColorStop(o, c));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
      };

      // umumiy iliq tuman
      ctx.globalAlpha = build;
      glow(cx, cy, rad * 1.45, [[0, `rgba(255,140,20,${.11 + level * .06})`], [.6, 'rgba(255,90,5,.055)'], [1, 'rgba(255,70,0,0)']]);

      // to'r: meridian yelpig'ichi va kengliklar
      const mesh = mul(view, rotY(t * .34 * spin));
      const mb = new Path2D(), mf = new Path2D();
      for (const f of fan) trace(mb, mf, mul(mesh, f), rad * .97);
      const ml = mul(mesh, rotZ(.12));
      for (const l of lats) {
        let prev = null;
        for (let j = 0; j <= SEG; j++) {
          const p = P(ml, [circle[j][0] * l.r, l.y, circle[j][1] * l.r], rad * .97);
          if (prev) { const path = p[2] > 0 ? mf : mb; path.moveTo(prev[0], prev[1]); path.lineTo(p[0], p[1]); }
          prev = p;
        }
      }
      ctx.lineWidth = .6;
      ctx.strokeStyle = 'rgba(255,115,15,.09)'; ctx.stroke(mb);
      ctx.strokeStyle = `rgba(255,150,25,${.2 + level * .1})`; ctx.stroke(mf);

      // orbitalar ('off' dastur — qizil, miltillaydi)
      const ob = new Path2D(), of = new Path2D(), bad = new Path2D();
      orbits.forEach((o, i) => {
        const off = appStates[i] === 'off';
        const m = mul(view, mul(o.tilt, rotY(o.off + t * o.sp * spin)));
        const n = Math.round(o.span / TAU * SEG), r = rad * o.r, dy = (o.y / o.r) || .001;
        const ring = Math.sqrt(Math.max(.1, 1 - dy * dy * .5));
        let prev = null;
        for (let j = 0; j <= n; j++) {
          const p = P(m, [circle[j][0] * ring, dy, circle[j][1] * ring], r);
          if (prev && j % 17) { const path = off ? bad : p[2] > 0 ? of : ob; path.moveTo(prev[0], prev[1]); path.lineTo(p[0], p[1]); }
          prev = p;
        }
      });
      ctx.lineWidth = 1;
      ctx.strokeStyle = 'rgba(255,100,10,.2)'; ctx.stroke(ob);
      ctx.strokeStyle = `rgba(255,140,25,${.42 + level * .25})`; ctx.stroke(of);

      // sirtdagi yozuvlar
      const lists = Array.from({ length: B }, () => []);
      const nTags = Math.max(28, tags.length * sc * sc | 0);
      for (let i = 0; i < nTags; i += quality > 1 ? 2 : 1) {
        const g = tags[i], a = g.lon + t * g.sp * spin, c = Math.cos(g.lat);
        const [x, y, z] = P(view, [c * Math.cos(a), Math.sin(g.lat), c * Math.sin(a)], rad * g.r);
        if (Math.random() < dt / g.sw) g.txt = TAGS[Math.random() * TAGS.length | 0];
        lists[Math.max(0, Math.min(B - 1, (z + 1) / 2 * B | 0))].push(x, y, g.txt);
      }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      lists.forEach((list, b) => {
        const k = b / (B - 1), h = Math.max(4 + k * 3, R / 120 * (2.4 + k * 2));
        ctx.font = `600 ${h}px ui-monospace, Menlo, Consolas, monospace`;
        ctx.fillStyle = `rgba(255,${120 + k * 85 | 0},${15 + k * 45 | 0},${.22 + k * (.6 + level * .18)})`;
        for (let i = 0; i < list.length; i += 3) {
          ctx.fillText(list[i + 2], list[i], list[i + 1]);
          if (b === B - 1 && i % 12 === 0) ctx.fillRect(list[i] - h * 3, list[i + 1] + h * .8, h * 2.4, 1.2 * sc);
        }
      });

      // oltin halqalar: keng xira nur + o'rta + ingichka yorqin chiziq
      const gm = mul(view, rotY(t * .5 * spin));
      for (const g of gold) {
        const back = new Path2D(), front = new Path2D();
        trace(back, front, mul(gm, g.tilt), rad * g.r);
        for (const [path, k] of [[back, .45], [front, 1]]) {
          ctx.strokeStyle = `rgba(255,120,0,${.11 * k})`; ctx.lineWidth = 17 * g.w * R / 200; ctx.stroke(path);
          ctx.strokeStyle = `rgba(255,170,10,${.38 * k})`; ctx.lineWidth = 6 * g.w * R / 200; ctx.stroke(path);
          ctx.strokeStyle = `rgba(255,228,90,${(.75 + level * .25) * k})`; ctx.lineWidth = 2.2 * g.w * R / 200; ctx.stroke(path);
        }
      }

      // gorizontal yorug'lik chizig'i (skaner)
      const sy = cy + Math.sin(t * .7) * rad * .5;
      const lg = ctx.createLinearGradient(cx - rad * 1.4, 0, cx + rad * 1.4, 0);
      lg.addColorStop(0, 'rgba(255,150,20,0)'); lg.addColorStop(.5, `rgba(255,200,70,${.35 + level * .3})`); lg.addColorStop(1, 'rgba(255,150,20,0)');
      ctx.fillStyle = lg; ctx.fillRect(cx - rad * 1.4, sy, rad * 2.8, 1.2);
      ctx.fillRect(cx - rad * 1.4, cy, rad * 2.8, 1);

      // ichki to'r shar — teskari aylanadi
      const im = mul(view, mul(rotZ(.4), rotY(-t * 1.1 * spin)));
      const inner = new Path2D();
      for (let i = 0; i < 7; i++) trace(inner, inner, mul(im, rotY(i * TAU / 14)), rad * .36);
      for (const tx of [1.57, 1.15, -1.15]) trace(inner, inner, mul(im, rotX(tx)), rad * .42);
      ctx.strokeStyle = `rgba(255,160,35,${.34 + level * .25})`; ctx.lineWidth = .9; ctx.stroke(inner);

      // yadro
      const pulse = .5 + .5 * Math.sin(t * 2.4), cr = rad * (.17 + pulse * .015 + level * .09);
      glow(cx, cy, cr * 2.6, [[0, 'rgba(255,240,150,.95)'], [.25, 'rgba(255,205,50,.8)'], [.42, `rgba(255,150,15,${.4 + level * .3})`], [1, 'rgba(255,80,0,0)']]);

      // cho'g' zarralari
      for (let i = 0, n = Math.max(14, embers.length * sc | 0); i < n; i++) {
        const e = embers[i], es = e.s * sc;
        const a = e.a + t * e.sp, d = rad * (e.d + Math.sin(t * .6 + e.ph) * .04);
        const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d;
        const k = build * (.35 + .65 * Math.abs(Math.sin(t * 1.3 + e.ph)));
        ctx.fillStyle = `rgba(255,95,10,${k * .2})`; ctx.beginPath(); ctx.arc(x, y, es * 2.6, 0, TAU); ctx.fill();
        ctx.fillStyle = `rgba(255,150,30,${k * .85})`; ctx.beginPath(); ctx.arc(x, y, es, 0, TAU); ctx.fill();
      }

      // ishlamayotgan dasturlar orbitasi: oddiy ustma-ust chizish (qo'shib chizilsa oltin ustida to'q sariqqa aylanadi)
      const blink = .35 + .65 * (Math.sin(t * 9) > -.2 ? 1 : 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.lineWidth = 1.6; ctx.strokeStyle = `rgba(255,45,35,${build * .95 * blink})`; ctx.stroke(bad);
      ctx.globalCompositeOperation = 'lighter';

      ctx.globalAlpha = 1;
      // porlash (bloom): kadrning xiralashtirilgan nusxasini ustiga qo'shamiz
      if (quality === 0) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.filter = `blur(${Math.max(1.5, (small ? 4 : 6) * sc) * Math.min(devicePixelRatio || 1, 2)}px)`;
        ctx.globalAlpha = .2 + level * .1;
        ctx.drawImage(cv, 0, 0);
        ctx.restore();
      }
      ctx.lineCap = 'butt';
      ctx.globalCompositeOperation = 'source-over';
    }
    requestAnimationFrame(frame);
  }

  return {
    mount, say, stop,
    get speaking() { return speaking; },
    talk(v) { target = Math.max(0, Math.min(1, v)); },
    setApps(states) { appStates = states; },                                  // halqa = dastur; 'off' — qizil
    listen(on) { listening = on; if (!on) mic = 0; },                         // tinglash holati
    hear(v) { mic = Math.max(0, Math.min(1, v)); if (v > .5) punch = 1; },    // mikrofon balandligi 0..1
    get justDragged() { return Date.now() - dragged < 350; }                  // surishdan keyin bosish hisoblanmaydi
  };
})();
