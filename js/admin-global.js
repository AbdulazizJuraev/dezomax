/* DezoMax admin — «Dezo Global» (2026-12-31): kirishdagi tanlovdan ochiladi. Sozlamalar DezoMax «Sayt» bo'limidagi kabi:
   katta slayder, bosh sahifa qatorlari, umumiy. global/settings.json va global/films.json ga yozadi (main → sayt). */
const dg = { rows: null, set: null, sha: {}, dirty: false };
const DG_DELAYS = [5, 7, 10, 15, 20, 30, 45, 60];

async function dgRead(name) {
  const f = await getFile('global/' + name);
  if (!f) throw new Error('global/' + name + ' topilmadi (avval saytga chiqarilishi kerak)');
  dg.sha[name] = f.sha;
  return JSON.parse(b64decode(f.content));
}
const dgYtId = s => (String(s).trim().match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/) || String(s).trim().match(/^([\w-]{11})$/) || [])[1];
const dgAll = () => dg.rows.flatMap(r => r.items);
const dgBtns = (i, n) => `<span class="adm-pick-btns"><button type="button" data-move="-1" ${i ? '' : 'disabled'} aria-label="Yuqoriga">↑</button><button type="button" data-move="1" ${i < n - 1 ? '' : 'disabled'} aria-label="Pastga">↓</button><button type="button" data-del class="adm-del" aria-label="O‘chirish">✕</button></span>`;
const dgItem = (x, i, n) => `<article class="pz-c" data-item="${i}" style="display:flex;align-items:center;gap:10px"><div class="pz-c-main" style="flex:1;min-width:0"><b>${esc(x.title)}</b></div>${dgBtns(i, n)}</article>`;
const dgList = html => `<div class="pz-clist" style="max-height:300px;overflow:auto;margin-bottom:12px">${html}</div>`;
const dgFold = (key, title, note, body) => `<details class="adm-sec adm-fold" data-fold="${key}"${dg.open === key ? ' open' : ''}><summary class="adm-sec-head"><h3>${title}</h3><small>${note}</small></summary>${body}</details>`;

function dgPaint() {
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
        <form data-add style="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin:10px 0"><input class="acc-input" name="url" placeholder="YouTube havolasi" required><input class="acc-input" name="title" placeholder="Inglizcha nomi" maxlength="80" required><button type="submit" class="btn btn-ghost">Video qo‘shish</button></form>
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
    dg.dirty = false;
    dgPaint();
  } catch (e) { const box = document.getElementById('dgBody'); if (box) box.innerHTML = `<p class="acc-error">${esc(e.message)}</p>`; }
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

function renderGlobalApp() {
  $('#admin').innerHTML = `<div style="max-width:760px;margin:0 auto;padding:18px 14px 110px">
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:14px">
      <button type="button" class="btn btn-ghost" id="dgBack">← Tanlov</button><h1 style="font-size:22px;margin-right:auto">Dezo Global</h1>
      <a class="btn btn-ghost" href="global/" target="_blank" rel="noopener">Saytni ochish</a></div>
    <p class="acc-muted" style="margin-bottom:14px">Faqat ruxsatingiz bor yoki ochiq litsenziyali videolarni qo‘shing.</p>
    <div id="dgBody"><div class="mt-loading"><i></i><i></i><i></i></div></div>
    <div class="adm-actions" style="margin-top:14px"><button type="button" class="btn btn-primary" id="dgSave">Saytga saqlash</button></div></div>`;
  const body = $('#dgBody');
  const rowOf = t => dg.rows[t.closest('[data-row]').dataset.row];
  const change = () => { dg.dirty = true; dgPaint(); };
  $('#dgBack').addEventListener('click', renderChooser);
  $('#dgSave').addEventListener('click', e => dgSave(e.currentTarget));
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
    const f = e.target.elements, id = dgYtId(f.url.value);
    if (!id) return toast('YouTube havolasi noto‘g‘ri', true);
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
  if (dg.dirty) dgPaint(); else dgLoad();
}
