/* DezoMax admin — «Dezo Global» (2026-12-31): global/settings.json va global/films.json.
   Saqlash main'ga commit qiladi (getFile/putFile — admin.js), sayt 2–3 daqiqada yangilanadi. admin.js'dan keyin yuklanadi. */
const dg = { rows: null, set: null, sha: {}, dirty: false };

async function dgRead(name) {
  const f = await getFile('global/' + name);
  if (!f) throw new Error('global/' + name + ' topilmadi (avval saytga chiqarilishi kerak)');
  dg.sha[name] = f.sha;
  return JSON.parse(b64decode(f.content));
}
const dgYtId = s => (String(s).trim().match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/) || String(s).trim().match(/^([\w-]{11})$/) || [])[1];

function dgPaint() {
  const box = document.getElementById('dgBody');
  if (!box || !dg.rows) return;
  const s = dg.set, field = (k, label, attrs = '') => `<label class="pz-note" style="display:block;margin-bottom:10px">${label}<input class="acc-input" data-set="${k}" value="${esc(String(s[k] ?? ''))}" ${attrs}></label>`;
  box.innerHTML = `
    <article class="pz-card" style="margin-bottom:16px"><header class="pz-ch"><h2>Sozlamalar</h2></header>
      ${field('notice', 'E’lon (tepada chiqadi, bo‘sh bo‘lsa — yo‘q)', 'maxlength="160"')}
      ${field('footer', 'Sahifa osti matni', 'maxlength="300"')}
      ${field('telegram', 'Telegram kanal havolasi', 'type="url"')}
      ${field('slideSeconds', 'Slayder almashish vaqti (soniya)', 'type="number" min="3" max="60"')}
    </article>
    ${dg.rows.map((r, i) => `<article class="pz-card" style="margin-bottom:16px" data-row="${i}">
      <header class="pz-ch"><h2>${esc(r.name)} <small class="pz-mut">${r.items.length} ta</small></h2></header>
      <label class="pz-note" style="display:block;margin-bottom:10px">Qator nomi (inglizcha)<input class="acc-input" data-name value="${esc(r.name)}"></label>
      <form data-add style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-bottom:12px">
        <input class="acc-input" name="url" placeholder="YouTube havolasi" required>
        <input class="acc-input" name="title" placeholder="Inglizcha nomi" maxlength="80" required>
        <button type="submit" class="a4-btn">Qo‘shish</button>
      </form>
      <div class="pz-clist" style="max-height:320px;overflow:auto">${r.items.map((x, j) => `<article class="pz-c" data-item="${j}">
        <div class="pz-c-main"><b>${esc(x.title)}</b> <span class="pz-mut">· ${esc(x.id)}</span></div>
        <div class="pz-c-act"><button type="button" class="a4-btn" data-up>Yuqoriga</button><button type="button" class="a4-btn" data-del>O‘chirish</button></div>
      </article>`).join('')}</div>
    </article>`).join('')}`;
}

async function dgLoad() {
  try {
    [dg.set, dg.rows] = [await dgRead('settings.json'), await dgRead('films.json')];
    dg.dirty = false;
    dgPaint();
  } catch (e) { const box = document.getElementById('dgBody'); if (box) box.innerHTML = `<p class="pz-note" style="color:#ff8a80">${esc(e.message)}</p>`; }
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

function renderGlobalView() {
  $('#admView').innerHTML = `
    <header class="pz-top">
      <div><h1>Dezo Global</h1><p class="a4-sub">Faqat ruxsatingiz bor yoki ochiq litsenziyali videolarni qo‘shing</p></div>
      <div class="pz-top-r"><a class="a4-btn" href="global/" target="_blank" rel="noopener">Saytni ochish</a> <button type="button" class="a4-btn" id="dgSave" style="background:#c6ff3d;color:#08110a;border-color:#c6ff3d;font-weight:800">Saqlash</button></div>
    </header>
    <div id="dgBody"><div class="mt-loading"><i></i><i></i><i></i></div></div>`;
  const body = $('#dgBody');
  body.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.set) dg.set[t.dataset.set] = t.type === 'number' ? +t.value || 10 : t.value;
    else if (t.matches('[data-name]')) dg.rows[t.closest('[data-row]').dataset.row].name = t.value;
    else return;
    dg.dirty = true;
  });
  body.addEventListener('submit', e => {
    e.preventDefault();
    const row = dg.rows[e.target.closest('[data-row]').dataset.row], f = e.target.elements;
    const id = dgYtId(f.url.value);
    if (!id) return toast('YouTube havolasi noto‘g‘ri', true);
    if (dg.rows.some(r => r.items.some(x => x.id === id))) return toast('Bu video allaqachon bor', true);
    row.items.unshift({ id, title: f.title.value.trim(), year: '', note: '' });
    dg.dirty = true; dgPaint(); toast('Qo‘shildi — «Saqlash»ni bosing');
  });
  body.addEventListener('click', e => {
    const b = e.target.closest('[data-up],[data-del]'); if (!b) return;
    const items = dg.rows[b.closest('[data-row]').dataset.row].items, j = +b.closest('[data-item]').dataset.item;
    if (b.matches('[data-del]')) items.splice(j, 1);
    else if (j) items.splice(j - 1, 0, ...items.splice(j, 1));
    dg.dirty = true; dgPaint();
  });
  $('#dgSave').addEventListener('click', e => dgSave(e.currentTarget));
  if (dg.dirty) dgPaint(); else dgLoad();
}
