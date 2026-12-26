/* DezoMax admin — «Shartnomalar»: litsenziya hujjatlarini yuklash, ko'rish, o'chirish.
   Fayllar to'lov serverining yopiq papkasida (server.js → /admin/contract*), GitHub'ga tushmaydi.
   Kirish — admin'ning GitHub tokeni (cmReq, CM_API: admin-comments.js). */
const ct = { items: [], err: '', loaded: false };
const ctSize = n => n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB';
const ctDate = at => new Date(at).toLocaleDateString('ru-RU');

function ctPaint() {
  const box = document.getElementById('pzCtList');
  if (!box) return;
  if (ct.err) box.innerHTML = `<p class="acc-error">${esc(ct.err)}</p>`;
  else if (!ct.loaded) box.innerHTML = '<div class="mt-loading"><i></i><i></i><i></i></div>';
  else box.innerHTML = ct.items.length ? ct.items.map(c => `
    <div data-id="${esc(c.id)}" style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:10px 0;border-bottom:1px solid rgba(128,128,128,.2)">
      <div style="flex:1;min-width:180px"><b style="word-break:break-all">${esc(c.name)}</b>
        <p class="a4-sub">${ctDate(c.at)} · ${ctSize(c.size)}${c.note ? ' · ' + esc(c.note) : ''}</p></div>
      <button type="button" class="a4-btn" data-ct="open">Yuklab olish</button>
      <button type="button" class="a4-btn" data-ct="delete">O‘chirish</button>
    </div>`).join('') : '<p class="pz-note">Hali shartnoma yuklanmagan.</p>';
}

async function ctLoad() {
  try { ct.items = (await cmReq('/admin/contracts')).items; ct.err = ''; ct.loaded = true; }
  catch (e) { ct.err = e.message; }
  ctPaint();
}

async function ctFetch(path, opts) {
  const r = await fetch(CM_API + path, { ...opts, headers: { authorization: 'GitHub ' + token(), ...(opts?.headers || {}) }, cache: 'no-store' });
  if (!r.ok) throw new Error((await r.json().catch(() => null))?.error || 'Server xatosi (' + r.status + ')');
  return r;
}

function renderContractsView() {
  $('#admView').innerHTML = `
    <header class="pz-top"><div><h1>Shartnomalar</h1><p class="a4-sub">Litsenziya hujjatlari — faqat admin ko‘radi</p></div></header>
    <article class="pz-card pz-mb"><header class="pz-ch"><h2>Shartnoma biriktirish</h2></header>
      <form id="pzCtForm" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center">
        <input type="file" name="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" required>
        <input type="text" name="note" maxlength="300" placeholder="Izoh: kim bilan, qaysi filmlar, muddati" style="flex:1;min-width:220px">
        <button type="submit" class="a4-btn">Yuklash</button>
      </form>
      <p class="pz-note">PDF, rasm yoki Word, 15 MB gacha.</p>
    </article>
    <article class="pz-card"><header class="pz-ch"><h2>Yuklanganlar</h2></header><div id="pzCtList"></div></article>`;
  ctPaint();
  ctLoad();
  $('#pzCtForm').addEventListener('submit', async e => {
    e.preventDefault();
    const form = e.target, file = form.file.files[0], btn = form.querySelector('button');
    if (!file) return;
    if (file.size > 15 * 1048576) return toast('Fayl 15 MB dan katta', true);
    btn.disabled = true;
    try {
      await ctFetch(`/admin/contract?name=${encodeURIComponent(file.name)}&note=${encodeURIComponent(form.note.value.trim())}`,
        { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: file });
      form.reset(); toast('Shartnoma yuklandi'); await ctLoad();
    } catch (er) { toast(er.message, true); }
    btn.disabled = false;
  });
  $('#pzCtList').addEventListener('click', async e => {
    const b = e.target.closest('[data-ct]'); if (!b) return;
    const id = b.closest('[data-id]').dataset.id, it = ct.items.find(x => x.id === id);
    try {
      if (b.dataset.ct === 'delete') {
        if (!confirm(`«${it.name}» butunlay o‘chirilsinmi?`)) return;
        await ctFetch('/admin/contract?action=delete&id=' + id, { method: 'POST' });
        await ctLoad();
      } else {
        const url = URL.createObjectURL(await (await ctFetch('/admin/contract?id=' + id)).blob());
        const a = Object.assign(document.createElement('a'), { href: url, download: it.name });
        a.click(); setTimeout(() => URL.revokeObjectURL(url), 60000);
      }
    } catch (er) { toast(er.message, true); }
  });
}
