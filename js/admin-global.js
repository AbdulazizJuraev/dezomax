/* DezoMax admin — «Dezo Global» (2026-12-31): kirishdagi tanlovdan ochiladi. Sozlamalar DezoMax «Sayt» bo'limidagi kabi:
   katta slayder, bosh sahifa qatorlari, umumiy. global/settings.json va global/films.json ga yozadi (main → sayt). */
const dg = { rows: null, set: null, sha: {}, dirty: false, view: 'home', q: '' };
const DG_DELAYS = [5, 7, 10, 15, 20, 30, 45, 60];

async function dgRead(name) {
  const f = await getFile('global/' + name);
  if (!f) throw new Error('global/' + name + ' topilmadi (avval saytga chiqarilishi kerak)');
  dg.sha[name] = f.sha;
  return JSON.parse(b64decode(f.content));
}
// video manzili: YouTube → 11 belgili id, RuTube → «rt:» + 32 belgili id
const dgVid = s => {
  s = String(s).trim();
  const ia = s.match(/archive\.org\/(?:details|embed)\/([\w.-]+)/i);
  if (ia) return 'ia:' + ia[1];
  const rt = s.match(/rutube\.ru\/(?:video|play\/embed|shorts)\/([0-9a-f]{32})/i);
  if (rt) return 'rt:' + rt[1].toLowerCase();
  return (s.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/) || s.match(/^([\w-]{11})$/) || [])[1];
};
const dgThumb = id => id.startsWith('ia:') ? `https://archive.org/services/img/${id.slice(3)}` : id.startsWith('rt:') ? `https://rutube.ru/api/video/${id.slice(3)}/thumbnail/?redirect=1` : `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
const dgAll = () => dg.rows.flatMap(r => r.items);
// ulangan kanallar videolari — films.json da emas, global/ch/<id>.json da (saytda alohida qator)
const dgChLoad = async () => {
  dg.chv = await Promise.all((dg.ch || []).filter(c => c.on).map(async c => ({
    name: c.name, items: await fetch(`global/ch/${c.id}.json`, { cache: 'no-cache' }).then(r => r.json()).catch(() => [])
  })));
};
const dgBtns = (i, n) => `<span class="adm-pick-btns"><button type="button" data-move="-1" ${i ? '' : 'disabled'} aria-label="Yuqoriga">↑</button><button type="button" data-move="1" ${i < n - 1 ? '' : 'disabled'} aria-label="Pastga">↓</button><button type="button" data-del class="adm-del" aria-label="O‘chirish">✕</button></span>`;
const dgItem = (x, i, n) => `<article class="pz-c" data-item="${i}" style="display:flex;align-items:center;gap:10px"><div class="pz-c-main" style="flex:1;min-width:0"><b>${esc(x.title)}</b></div>${dgBtns(i, n)}</article>`;
const dgList = html => `<div class="pz-clist" style="max-height:300px;overflow:auto;margin-bottom:12px">${html}</div>`;
const dgFold = (key, title, note, body) => `<details class="adm-sec adm-fold" data-fold="${key}"${dg.open === key ? ' open' : ''}><summary class="adm-sec-head"><h3>${title}</h3><small>${note}</small></summary>${body}</details>`;

function dgPaint() {
  if (dg.view !== 'site') return dgView();
  const box = document.getElementById('dgBody');
  if (!box || !dg.rows) return;
  const s = dg.set, h = s.hero, all = dgAll(), picked = h.ids.map(id => all.find(x => x.id === id)).filter(Boolean);
  const field = (k, label, attrs = '') => `<div class="adm-field"><label class="adm-label">${label}</label><input class="acc-input" data-set="${k}" value="${esc(String(s[k] ?? ''))}" ${attrs}></div>`;
  box.innerHTML = dgFold('hero', 'Katta slayder (karusel)', `${picked.length} ta video`, `
      <div class="adm-field"><label class="adm-label">Har bir slayd necha soniya ko‘rinsin</label>
        <div class="adm-seg">${DG_DELAYS.map(n => `<button type="button" data-sec="${n}" class="${h.delay === n ? 'is-active' : ''}">${n} s</button>`).join('')}</div></div>
      <label class="adm-rights"><input type="checkbox" data-random${h.random ? ' checked' : ''}><span><b>Tasodifiy tartib</b></span></label>
      <label class="adm-label">Slayderdagi videolar (bo‘sh bo‘lsa — har qatordan o‘zi oladi)</label>
      <div data-hero>${dgList(picked.map((x, i) => dgItem(x, i, picked.length)).join(''))}</div>
      <select class="acc-input" data-heroadd><option value="">Video qo‘shish…</option>${all.filter(x => !h.ids.includes(x.id)).map(x => `<option value="${esc(x.id)}">${esc(x.title)}</option>`).join('')}</select>`)
    + dgFold('rows', 'Bosh sahifa qatorlari', `${dg.rows.filter(r => r.visible !== false).length} ta ko‘rinadi`, `
      <div class="adm-rows">${dg.rows.map((r, i) => `<div class="adm-rowcard${r.visible === false ? ' is-off' : ''}" data-row="${i}">
        <div class="adm-rowcard-head"><span class="adm-pick-n">${i + 1}</span><b>${esc(r.name || 'Yangi qator')}</b>${dgBtns(i, dg.rows.length).replace(/data-move/g, 'data-rowmove').replace('data-del', 'data-rowdel')}</div>
        <div class="adm-field"><label class="adm-label">Nomi (inglizcha)</label><input class="acc-input" data-name value="${esc(r.name)}"></div>
        <label class="acc-toggle"><span><b>Saytda ko‘rsatish</b></span><input type="checkbox" data-visible${r.visible !== false ? ' checked' : ''}><i></i></label>
        <form data-add style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin:10px 0"><input class="acc-input" name="url" placeholder="YouTube, RuTube yoki archive.org havolasi" required><input class="acc-input" name="title" placeholder="Inglizcha nomi" maxlength="80" required><button type="submit" class="btn btn-ghost">Video qo‘shish</button></form>
        ${dgList(r.items.map((x, j) => dgItem(x, j, r.items.length)).join(''))}
      </div>`).join('')}</div>
      <button class="btn btn-ghost adm-addrow" type="button" data-addrow>Yangi qator qo‘shish</button>`)
    + dgFold('common', 'Umumiy', 'e’lon, matn, Telegram', field('notice', 'E’lon (bo‘sh bo‘lsa — chiqmaydi)', 'maxlength="160"')
      + field('footer', 'Sahifa osti matni', 'maxlength="300"') + field('telegram', 'Telegram kanal havolasi', 'type="url"'));
}

async function dgLoad() {
  try {
    [dg.set, dg.rows] = [await dgRead('settings.json'), await dgRead('films.json')];
    dg.set.hero = { ids: [], delay: 10, random: true, ...(dg.set.hero || {}) };
    dg.ch = await dgRead('channels.json').catch(() => []);
    await dgChLoad();
    dg.dirty = false;
    dgView();
  } catch (e) { const box = document.getElementById('admView'); if (box) box.innerHTML = `<p class="acc-error">${esc(e.message)}</p>`; }
}

async function dgSave(btn) {
  if (!dg.rows) return;
  btn.disabled = true;
  try {
    for (const [name, data] of [['settings.json', dg.set], ['films.json', dg.rows]]) {
      const r = await putFile('global/' + name, b64encode(JSON.stringify(data, null, 1) + '\n'), 'Admin: Dezo Global — ' + name, dg.sha[name]);
      dg.sha[name] = r.content.sha;
    }
    dg.dirty = false;
    toast('Saqlandi. Sayt 2–3 daqiqada yangilanadi');
  } catch (e) { toast(e.message, true); }
  btn.disabled = false;
}

const dgMove = (list, i, step) => { const [x] = list.splice(i, 1); list.splice(i + step, 0, x); };


/* ---------- Qobiq: DezoMax panelidek (a4 uslublari) ---------- */

const DG_NAV = () => [['home', 'Panel', NAV_ICONS.home], ['list', 'Videolar', NAV_ICONS.list], ['add', 'Video qo‘shish', NAV_ICONS.plus], ['ch', 'Kanallar', A4_ICONS.rutube], ['site', 'Sayt', A4_ICONS.layout]];

function renderGlobalApp(view) {
  dg.view = view || 'home';
  const on = v => dg.view === v ? 'is-on' : '';
  $('#admin').innerHTML = `
    <div class="a4${dg.view === 'home' ? ' is-home' : ''}">
      <aside class="a4-side" id="a4Side">
        <div class="a4-lrow"><a class="a4-logo" href="admin.html"><img class="a4-wm" src="images/logo/dezomax-logo-2027.webp?v=2" alt="DezoMax" width="156" height="26"><span class="a4-tag">Global</span></a></div>
        <div class="a4-grp">Dezo Global</div>
        ${DG_NAV().map(([v, l, ic]) => `<button type="button" class="a4-it ${on(v)}" data-go="${v}">${ic}<span>${l}</span></button>`).join('')}
        <button type="button" class="a4-it" id="dgBack">${A4_ICONS.out}<span>DezoMax / Global tanlovi</span></button>
        <a class="a4-it" href="global/" target="_blank" rel="noopener">${A4_ICONS.layout}<span>Saytni ochish</span></a>
      </aside>
      <div class="a4-scrim" id="a4Scrim" hidden></div>
      <div class="a4-main">
        <div class="a4-top">
          <button type="button" class="a4-burger" id="a4Burger" aria-label="Menyu">${A4_ICONS.menu}</button>
          <label class="a4-srch">${A4_ICONS.search}<input id="a4Search" type="search" placeholder="Video qidirish — nomi bo‘yicha" value="${esc(dg.q)}"></label>
          <span class="a4-gap"></span>
          <button type="button" class="a4-add" data-go="add">${NAV_ICONS.plus}<span>Video qo‘shish</span></button>
        </div>
        <div class="a4-ct"><div id="admView"><div class="mt-loading"><i></i><i></i><i></i></div></div></div>
      </div>
      <nav class="a4-tabs">
        <button type="button" data-go="home" class="${on('home')}">${NAV_ICONS.home}<span>Panel</span></button>
        <button type="button" data-go="list" class="${on('list')}">${NAV_ICONS.list}<span>Videolar</span></button>
        <button type="button" data-go="add" class="a4-plus" aria-label="Video qo‘shish">${NAV_ICONS.plus}</button>
        <button type="button" data-go="site" class="${on('site')}">${A4_ICONS.layout}<span>Sayt</span></button>
        <button type="button" id="a4MenuTab">${A4_ICONS.menu}<span>Menyu</span></button>
      </nav>
    </div>`;
  const root = $('#admin .a4'), side = $('#a4Side'), scrim = $('#a4Scrim');
  const openSide = v => { side.classList.toggle('is-open', v); scrim.hidden = !v; };
  $('#a4Burger').addEventListener('click', () => openSide(true));
  $('#a4MenuTab').addEventListener('click', () => openSide(true));
  scrim.addEventListener('click', () => openSide(false));
  $('#dgBack').addEventListener('click', renderChooser);
  root.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { if (b.dataset.go === 'list') dg.q = ''; renderGlobalApp(b.dataset.go); window.scrollTo(0, 0); } });
  $('#a4Search').addEventListener('keydown', e => { if (e.key !== 'Enter') return; dg.q = e.target.value.trim(); renderGlobalApp('list'); });
  if (dg.rows) dgView(); else dgLoad();
}

function dgView() {
  const box = document.getElementById('admView');
  if (!box || !dg.rows) return;
  if (dg.view === 'site') return dgSiteView(box);
  if (dg.view === 'add') return dgAddView(box);
  if (dg.view === 'ch') return dgChView(box);
  if (dg.view === 'list') return dgListView(box);
  dgHomeView(box);
}

function dgHomeView(box) {
  const all = dgAll(), hidden = dg.rows.filter(r => r.visible === false), hid = hidden.reduce((n, r) => n + r.items.length, 0);
  const empty = dg.rows.filter(r => !r.items.length);
  const chv = dg.chv || [], chn = chv.reduce((n, r) => n + r.items.length, 0), total = all.length + chn;
  const att = [
    empty.length && ['o', 'Bo‘sh qatorlar', 'saytda ko‘rinmaydi', empty.length],
    hidden.length && ['b', 'Yashirilgan qatorlar', hidden.map(r => esc(r.name)).join(', '), hidden.length],
    !dg.set.notice && ['b', 'E’lon yozilmagan', 'xohlasangiz «Sayt» bo‘limida yozasiz', 0]
  ].filter(Boolean);
  const todo = empty.length + hidden.length;
  const kpi = (go, label, value, note) => `<button class="pz-kpi" type="button" data-go="${go}"><p class="pz-kl">${label}</p><p class="pz-kv">${value}</p><p class="pz-kf">${note}</p></button>`;
  box.innerHTML = `
    <div class="dz-hero">
      <h1><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>${todo ? `${todo} ta ish bor` : 'Hammasi joyida'}</h1>
      <div class="dz-badges"><span><b>VIDEO</b>${total}</span><span><b>YASHIRIN</b>${hid}</span></div>
    </div>
    <div class="dz-ovals">
      <button type="button" data-go="list">${NAV_ICONS.list}Videolar</button>
      <button type="button" data-go="ch">${A4_ICONS.rutube}Kanallar</button>
      <button type="button" data-go="site">${A4_ICONS.layout}Sayt</button>
    </div>
    <header class="pz-top"><div><h1>Panel</h1><p class="a4-sub">Dezo Global · ${uzDate(new Date())}</p></div></header>
    <div class="pz-kpis">
      ${kpi('list', '<span class="pz-live"></span>Saytda', total - hid, `${all.length} qo‘lda · ${chn} kanaldan${hid ? ` · ${hid} yashirilgan` : ''}`)}
      ${kpi('site', 'Qatorlar', dg.rows.length + chv.length, `${dg.rows.length - hidden.length + chv.length} ta ko‘rinadi`)}
      ${kpi('site', 'Slayder', dg.set.hero.ids.length || 'Avto', `${dg.set.hero.delay} soniya`)}
      ${kpi('site', 'E’tibor talab', todo, todo ? 'ko‘rib chiqish →' : 'muammo yo‘q')}
    </div>
    <article class="pz-card"><header class="pz-ch"><h2>Diqqat talab qiladi</h2></header>
      <div class="ars-att">${att.map(([c, t, sub, n]) => `<div class="ars-att-it"><i class="is-${c}"></i><span><b>${t}</b><small>${sub}</small></span><em class="is-${c}">${n}</em><button class="a4-btn" type="button" data-go="site">Ko‘rish</button></div>`).join('') || '<p class="a4-sub">Hammasi joyida.</p>'}</div></article>`;
}

function dgListView(box) {
  const q = dg.q.toLowerCase();
  const list = dg.rows.flatMap((r, i) => r.items.map(x => ({ x, r, i }))).filter(o => o.x.title.toLowerCase().includes(q));
  const found = (dg.chv || []).flatMap(r => r.items.filter(x => x.title.toLowerCase().includes(q)).map(x => ({ x, r })));
  const shown = found.slice(0, 100);   // minglab video — qolgani qidiruv orqali
  box.innerHTML = `<header class="pz-top"><div><h1>Videolar</h1><p class="a4-sub">${list.length + found.length} ta${q ? ` · «${esc(dg.q)}»` : ''}</p></div></header>
    <div class="pz-clist">${list.map(({ x, r, i }) => `<article class="pz-c" style="display:flex;align-items:center;gap:12px">
      <img src="${esc(dgThumb(x.id))}" alt="" loading="lazy" style="width:96px;aspect-ratio:16/9;object-fit:cover;border-radius:10px;flex:none">
      <div class="pz-c-main" style="flex:1;min-width:0"><b>${esc(x.title)}</b><p class="pz-note">${esc(r.name)}</p></div>
      <button type="button" class="a4-btn" data-remove="${esc(x.id)}">O‘chirish</button></article>`).join('')}${shown.map(({ x, r }) => `<article class="pz-c" style="display:flex;align-items:center;gap:12px">
      <img src="${esc(x.img || (/^(dc|mp4):/.test(x.id) ? '' : dgThumb(x.id)))}" alt="" loading="lazy" style="width:96px;aspect-ratio:16/9;object-fit:cover;border-radius:10px;flex:none">
      <div class="pz-c-main" style="flex:1;min-width:0"><b>${esc(x.title)}</b><p class="pz-note">Kanal: ${esc(r.name)}</p></div></article>`).join('') || (list.length ? '' : '<p class="a4-sub">Hech narsa topilmadi</p>')}</div>
    ${found.length > shown.length ? `<p class="a4-sub">Yana ${found.length - shown.length} ta kanal videosi bor — nomi bo‘yicha qidiring.</p>` : ''}`;
  box.querySelectorAll('[data-remove]').forEach(b => b.addEventListener('click', async () => {
    if (!confirm('Bu video Dezo Global’dan o‘chirilsinmi?')) return;
    const id = b.dataset.remove;
    dg.rows.forEach(r => { r.items = r.items.filter(x => x.id !== id); });
    dg.set.hero.ids = dg.set.hero.ids.filter(x => x !== id);
    await dgSave(b); dgView();
  }));
}

function dgAddView(box) {
  box.innerHTML = `<header class="pz-top"><div><h1>Video qo‘shish</h1></div></header>
    <article class="pz-card"><header class="pz-ch"><h2>RuTube yoki YouTube’dan</h2></header>
      <p class="pz-note" style="margin-bottom:12px">Faqat ruxsatingiz bor yoki ochiq litsenziyali videolarni qo‘shing.</p>
      <form id="dgAdd" style="display:grid;gap:10px">
        <input class="acc-input" name="url" placeholder="YouTube, RuTube yoki archive.org havolasi" required>
        <input class="acc-input" name="title" placeholder="Inglizcha nomi" maxlength="80" required>
        <select class="acc-input" name="row">${dg.rows.map((r, i) => `<option value="${i}">${esc(r.name)}</option>`).join('')}</select>
        <button type="submit" class="btn btn-primary">Saytga qo‘shish</button>
      </form></article>`;
  $('#dgAdd').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target.elements, id = dgVid(f.url.value), row = dg.rows[f.row.value];
    if (!id) return toast('Havola noto‘g‘ri: YouTube yoki RuTube video manzilini qo‘ying', true);
    if (dgAll().some(x => x.id === id)) return toast('Bu video allaqachon bor', true);
    if (!row) return toast('Avval «Sayt» bo‘limida qator yarating', true);
    row.items.unshift({ id, title: f.title.value.trim(), year: '', note: '' });
    await dgSave(e.submitter); renderGlobalApp('list');
  });
}

function dgSiteView(box) {
  box.innerHTML = `<header class="pz-top"><div><h1>Sayt</h1></div></header><div id="dgBody"></div>
    <div class="adm-actions" style="margin-top:14px"><button type="button" class="btn btn-primary" id="dgSave">Saytga saqlash</button></div>`;
  dgBind($('#dgBody'));
  $('#dgSave').addEventListener('click', e => dgSave(e.currentTarget));
  dgPaint();
}

function dgBind(body) {
  const rowOf = t => dg.rows[t.closest('[data-row]').dataset.row];
  const change = () => { dg.dirty = true; dgPaint(); };
  body.addEventListener('toggle', e => { if (e.target.open) dg.open = e.target.dataset.fold; }, true);
  body.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.set) dg.set[t.dataset.set] = t.value;
    else if (t.matches('[data-name]')) rowOf(t).name = t.value;
    else return;
    dg.dirty = true;
  });
  body.addEventListener('change', e => {
    const t = e.target;
    if (t.matches('[data-random]')) { dg.set.hero.random = t.checked; dg.dirty = true; }
    else if (t.matches('[data-visible]')) { rowOf(t).visible = t.checked; change(); }
    else if (t.matches('[data-heroadd]') && t.value) { dg.set.hero.ids.push(t.value); change(); }
  });
  body.addEventListener('submit', e => {
    e.preventDefault();
    const f = e.target.elements, id = dgVid(f.url.value);
    if (!id) return toast('Havola noto‘g‘ri: YouTube yoki RuTube video manzilini qo‘ying', true);
    if (dgAll().some(x => x.id === id)) return toast('Bu video allaqachon bor', true);
    rowOf(e.target).items.unshift({ id, title: f.title.value.trim(), year: '', note: '' });
    change(); toast('Qo‘shildi — «Saytga saqlash»ni bosing');
  });
  body.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.sec) { dg.set.hero.delay = +b.dataset.sec; return change(); }
    if (b.hasAttribute('data-addrow')) { dg.rows.unshift({ tab: 'films', name: 'New row', about: '', visible: true, items: [] }); return change(); }
    const row = b.closest('[data-row]'), i = row && +row.dataset.row;
    if (b.dataset.rowmove) { dgMove(dg.rows, i, +b.dataset.rowmove); return change(); }
    if (b.hasAttribute('data-rowdel')) { if (confirm('Bu qator o‘chirilsinmi?')) { dg.rows.splice(i, 1); change(); } return; }
    const item = b.closest('[data-item]'); if (!item) return;
    const list = b.closest('[data-hero]') ? dg.set.hero.ids : dg.rows[i].items, j = +item.dataset.item;
    if (b.dataset.move) dgMove(list, j, +b.dataset.move); else if (b.hasAttribute('data-del')) list.splice(j, 1); else return;
    change();
  });
}

/* ---------- RuTube, YouTube va Telegram kanallari (videolar ro'yxatini tools/global-channels.py yasaydi, .github/workflows/global-channels.yml) ---------- */

async function dgChView(box) {
  box.innerHTML = '<div class="mt-loading"><i></i><i></i><i></i></div>';
  try { dg.ch = await dgRead('channels.json'); } catch (e) { box.innerHTML = `<p class="acc-error">${esc(e.message)}</p>`; return; }
  if (dg.view === 'ch') dgChPaint(box);
}

function dgChPaint(box) {
  const on = dg.ch.filter(c => c.on), src = dg.src || 'rt';
  const of = k => dg.ch.filter(c => (c.src || 'rt') === k), list = of(src);   // ro'yxat — tanlangan manbaniki
  box.innerHTML = `<header class="pz-top"><div><h1>Kanallar</h1><p class="a4-sub">${on.length} ta ulangan · saytda ${on.reduce((n, c) => n + c.count, 0)} ta video</p></div></header>
    <article class="pz-card" style="margin-bottom:14px"><header class="pz-ch"><h2>Kanal qo‘shish</h2></header>
      <div class="adm-seg" style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;margin-bottom:10px">${[['rt', 'RuTube'], ['yt', 'YouTube'], ['tg', 'Telegram'], ['web', 'Sayt']].map(([k, n]) => `<button type="button" data-src="${k}" class="${src === k ? 'is-active' : ''}">${n}<small style="display:block;opacity:.7">${of(k).length}</small></button>`).join('')}</div>
      <p class="pz-note" style="margin-bottom:12px">${src === 'web' ? 'Sahifa, RSS, archive.org to‘plami yoki mp4 havolasi. Ochiq turgan videolar topiladi, 3–10 daqiqada chiqadi.' : src === 'tg' ? 'DezoCloud akkaunti egasi yoki admini bo‘lgan kanal. Yangi videolar har 30 daqiqada o‘zi tushadi.' : 'Kanalning hamma videosi olinadi va 3–10 daqiqada chiqadi.'} O‘zingizniki yoki ruxsatingiz bor kanalni qo‘shing.</p>
      <form id="dgCh" style="display:grid;gap:10px"><input class="acc-input" name="url" placeholder="${{ rt: 'rutube.ru/channel/123456/', yt: 'youtube.com/@kanal', tg: 't.me/kanal_nomi', web: 'https://sayt.com/videolar' }[src]}" required><select class="acc-input" name="tab"><option value="films">Kinolar</option><option value="cartoons">Multfilmlar</option></select><button type="submit" class="btn btn-primary">Kanalni qo‘shish</button></form></article>
    <div class="pz-clist">${!list.length ? '<p class="pz-note">Bu bo‘limda hali qo‘shilgani yo‘q</p>' : list.map(c => `<article class="pz-c" style="display:flex;align-items:center;gap:12px">
      ${dgLogo(c)}
      <div class="pz-c-main" style="flex:1;min-width:0"><b>${esc(c.name)}</b>${c.total != null
        ? `<p style="margin:2px 0;font-weight:700">${c.count} ta video olindi</p><p class="pz-note">${{ yt: 'YouTube kanalida', tg: 'Telegram kanalida', web: 'Saytda topilgani' }[c.src] || 'RuTube kanalida'} ${c.total} ta${c.on ? ' · ulangan' : ''}</p>`
        : `<p class="pz-note">${c.error ? 'O‘qilmadi — ' + esc(c.why || 'havolani tekshiring') : 'Videolar olinmoqda — birozdan keyin qayta oching'}${c.on ? ' · ulangan' : ''}</p>`}
        <a class="pz-note" href="${esc(dgChUrl(c))}" target="_blank" rel="noopener">${c.src === 'web' ? 'Saytni ko‘rish' : 'Kanalni ko‘rish'}</a></div>
      <button type="button" class="a4-btn" data-ch="${esc(String(c.id))}">${c.on ? 'O‘chirish' : 'Qo‘shish'}</button></article>`).join('')}</div>`;
  const set = async (c, value, btn) => {
    btn.disabled = true;
    c.on = value;
    const added = !dg.ch.includes(c);
    if (added) dg.ch.push(c);
    try {
      const r = await putFile('global/channels.json', b64encode(JSON.stringify(dg.ch, null, 1) + '\n'), 'Admin: Dezo Global — channels.json', dg.sha['channels.json']);
      dg.sha['channels.json'] = r.content.sha;
      await dgChLoad();
      toast('Saqlandi. Sayt 2–3 daqiqada yangilanadi');
    } catch (e) { c.on = !value; if (added) dg.ch.pop(); toast(e.message, true); }
    dgChPaint(box);
  };
  box.querySelectorAll('[data-ch]').forEach(b => b.addEventListener('click', () => { const c = dg.ch.find(x => String(x.id) === b.dataset.ch); set(c, !c.on, b); }));
  box.querySelectorAll('[data-src]').forEach(b => b.addEventListener('click', () => { dg.src = b.dataset.src; dgChPaint(box); }));
  $('#dgCh').addEventListener('submit', async e => {
    e.preventDefault();
    const url = e.target.elements.url.value.trim(), tab = e.target.elements.tab.value, btn = e.submitter;
    if (src === 'tg') {
      btn.disabled = true;
      try {
        const t = await dc('/api/tg/resolve?link=' + encodeURIComponent(url));   // admin.js — DezoCloud
        const old = dg.ch.find(x => x.id === 'tg' + t.id);
        if (old?.on) { toast('Bu kanal allaqachon ulangan'); btn.disabled = false; return; }
        await set(old || { id: 'tg' + t.id, name: t.title, tab, total: null, count: 0, on: false, src: 'tg' }, true, btn);
      } catch (ex) { toast(ex.message, true); btn.disabled = false; }
      return;
    }
    if (src === 'web') {
      if (!/^https:\/\/[^\s"'<>]+\.[^\s"'<>]+$/i.test(url)) return toast('Havola https:// bilan boshlansin', true);
      const old = dg.ch.find(x => x.url === url);
      if (old?.on) return toast('Bu sayt allaqachon ulangan');
      return set(old || { id: 'web' + Date.now().toString(36), name: new URL(url).hostname, tab, total: null, count: 0, on: false, src: 'web', url }, true, btn);
    }
    const id = src === 'yt' ? dgYtRef(url) : +(url.match(/rutube\.ru\/(?:channel|video\/person|metainfo\/tv)\/(\d+)/i) || [])[1];
    if (!id) return toast(src === 'yt' ? 'Kanal havolasi youtube.com/@kanal ko‘rinishida bo‘lsin' : 'Kanal havolasi rutube.ru/channel/123456/ ko‘rinishida bo‘lsin', true);
    const c = dg.ch.find(x => String(x.id).toLowerCase() === String(id).toLowerCase());
    if (!c) return set({ id, name: src === 'yt' ? String(id) : `RuTube kanal ${id}`, tab, total: null, count: 0, on: false, ...(src === 'yt' ? { src: 'yt' } : {}) }, true, e.submitter);
    if (c.on) return toast('Bu kanal allaqachon ulangan');
    set(c, true, e.submitter);
  });
}
// kanal surati; yo'q yoki ochilmasa (Telegram) — bosh harfi
const dgLogo = c => `<span style="position:relative;flex:none;width:52px;height:52px;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:#2a3142;font-weight:800;font-size:1.2rem">${esc([...String(c.name)][0] || '?')}${c.logo ? `<img src="${esc(c.logo)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover">` : ''}</span>`;
const dgChUrl = c => c.src === 'web' ? c.url : c.src === 'tg' ? 'https://web.telegram.org/' : c.src !== 'yt' ? `https://rutube.ru/channel/${c.id}/` : `https://www.youtube.com/${String(c.id).startsWith('UC') ? 'channel/' : ''}${c.id}`;
// YouTube kanal havolasi → «UC…», «@nom», «c/nom» yoki «user/nom» (UC id ni tools/global-channels.py aniqlaydi)
const dgYtRef = s => {
  if (/^@[^\s/?#]+$/.test(s)) return s;
  if (/^UC[\w-]{22}$/.test(s)) return s;
  const m = s.match(/youtube\.com\/(?:channel\/(UC[\w-]{22})|(@[^\s/?#]+)|((?:c|user)\/[^\s/?#]+))/i);
  return m && (m[1] || m[2] || m[3]);
};
