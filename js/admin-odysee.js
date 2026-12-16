/* Admin → Odysee bo'limi (admin.js'dan keyin ulanadi).
   Server: DezoCloud /api/tg/odysee/... (admin'ning DezoCloud kaliti bilan). Ikki ish:
   1) qurilmadagi videoni Odysee'ga yuklash; 2) «Huquqim bor» ro'yxatidagi sayt videolarini server navbat bilan o'tkazadi. */

const ODY_API = '/api/tg/odysee';
const ODY_CHUNK = 16 * 1024 * 1024;
const odyState = { status: null, queue: { items: [], working: false }, sel: new Set(), pick: new Set(), busy: false, note: '', pct: 0, timer: null, qual: null };
const ODY_STATES = { ready: 'Tayyor', queued: 'Navbatda', uploading: 'Yuklanmoqda', publishing: 'Nashr qilinmoqda', done: 'Odysee’da ✓', failed: 'Xato' };

const ODY_QUAL = { '4k': '4K', 1080: '1080p', 720: '720p', sd: 'SD' };
const odyBadge = t => { const k = odyState.qual?.get(t); return k ? `<span class="ody-q is-${k}">${ODY_QUAL[k]}</span>` : ''; };
const odyToken = u => (String(u || '').match(/^https?:\/\/(?:www\.)?dezocloud\.uz\/[sv]\/([\w-]+)/i) || [])[1] || '';
const odyPost = (path, body) => dc(ODY_API + path, { method: 'POST', body: JSON.stringify(body) });

/* Saytdagi DezoCloud videolari (kino va qismlar) */
function odySiteVideos() {
  const out = [], seen = new Set();
  for (const m of allMovies()) {
    const name = m.title?.uz || m.title?.ru || String(m.id);
    const add = (url, title) => { const t = odyToken(url); if (t && !seen.has(t)) { seen.add(t); out.push({ token: t, title, id: m.id, poster: m.poster || '' }); } };
    add(m.video, name);
    (m.parts || []).forEach((p, i) => add(p?.video, `${name} — ${i + 1}-qism`));
  }
  return out;
}

/* Ro'yxat qatoridagi kichik poster (yo'q yoki ochilmasa — bo'sh ramka) */
const odyPoster = src => `<span class="ody-pst">${src ? `<img src="${esc(src)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">` : ''}</span>`;

/* Kinodagi videoni Odysee havolasiga almashtirish (eskisi videoDc'da qoladi) */
async function odyLinkMovie(match, url) {
  const hit = m => match(m) || (m.parts || []).some(p => p && match(p, true));
  if (!customList.some(hit)) throw new Error('Bu kino admin ro‘yxatida topilmadi — havolani kino formasida qo‘lda qo‘ying');
  await saveCustom(list => {
    for (const m of list) {
      if (match(m)) { if (odyToken(m.video)) m.videoDc = m.video; m.video = url; }
      for (const p of m.parts || []) if (p && match(p, true)) { if (odyToken(p.video)) p.videoDc = p.video; p.video = url; }
    }
    return list;
  }, 'Admin: video Odysee havolasiga almashtirildi');
}

function renderOdyseeView() {
  const box = $('#admView');
  box.innerHTML = `
    <section class="adm-sec">
      <div class="adm-sec-head"><span class="adm-sec-icon">${A4_ICONS.server}</span><h3>Odysee</h3><small id="odyAcc">tekshirilmoqda…</small></div>
      <div class="adm-row adm-row-2">
        <label class="adm-field"><span class="adm-label">Kanal</span><select class="acc-input" id="odyCh"></select></label>
        <label class="adm-field"><span class="adm-label">Til</span><select class="acc-input" id="odyLang"><option value="uz">O‘zbek</option><option value="ru">Rus</option><option value="en">Ingliz</option></select></label>
        <label class="adm-field"><span class="adm-label">Depozit (LBC)</span><input class="acc-input" id="odyBid" type="number" min="0.0001" step="0.001" value="0.01"></label>
        <label class="adm-field"><span class="adm-label">Teglar</span><input class="acc-input" id="odyTags" placeholder="kino, uzbek"></label>
        <label class="adm-field"><span class="adm-label">Qaysi kinoga bog‘lansin (ixtiyoriy)</span><input class="acc-input" id="odyMovie" list="odyMovies" placeholder="Kino nomi yoki ID"><datalist id="odyMovies"></datalist></label>
        <label class="adm-field"><span class="adm-label">Tavsif</span><input class="acc-input" id="odyDesc" placeholder="Hamma fayllarga"></label>
      </div>
      <label class="adm-drop">
        <input type="file" id="odyFile" accept="video/*">
        <span class="adm-drop-icon">${ADM_ICONS.upload}</span>
        <span class="adm-drop-text"><b>Video yuklash</b><small>Nashr doimiy — faqat huquqingiz bor videoni yuklang</small></span>
      </label>
      <p id="odyNote"></p>
    </section>
    <section class="adm-sec">
      <div class="adm-sec-head"><span class="adm-sec-icon">${A4_ICONS.server}</span><h3>Saytdagi videolarni o‘tkazish</h3><small>faqat «Huquqim bor» deb qo‘shilganlar</small></div>
      <label class="ody-row"><input type="checkbox" id="odyAll"><b>Hammasini tanlash</b><small id="odyCount"></small></label>
      <div id="odyList" class="ody-grid"></div>
      <div class="ody-actions">
        <button type="button" class="a4-btn" id="odyRun">Tanlanganlarni o‘tkazish</button>
        <button type="button" class="a4-btn" id="odyStop" hidden>To‘xtatish</button>
        <button type="button" class="a4-btn" id="odyRemove">Ro‘yxatdan olib tashlash</button>
        <button type="button" class="a4-btn" id="odyAddOpen">+ Video qo‘shish («Huquqim bor»)</button>
      </div>
      <div id="odyPicker" hidden>
        <label class="adm-field"><span class="adm-label">Sayt videolaridan qidirish (DezoCloud’dagilar)</span><input class="acc-input" id="odyFind" type="search" placeholder="Kino nomi"></label>
        <label class="adm-field"><span class="adm-label">Sifati</span><select class="acc-input" id="odyQual"><option value="">Hammasi</option></select></label>
        <label class="ody-row"><input type="checkbox" id="odyPickAll"><b>Topilganlarning hammasi</b><small id="odyPickCount"></small></label>
        <div id="odyPickList" class="ody-grid"></div>
        <label class="ody-row"><input type="checkbox" id="odyRights"><span>Belgilangan videolarni Odysee’ga joylashga huquqim bor</span></label>
        <div class="ody-actions"><button type="button" class="a4-btn" id="odyAdd" disabled>Ro‘yxatga qo‘shish</button></div>
      </div>
    </section>`;

  $('#odyMovies').innerHTML = allMovies().slice(0, 5000).map(m => `<option value="${m.id}">${esc(m.title?.uz || '')}</option>`).join('');
  $('#odyFile').addEventListener('change', e => { const f = e.target.files[0]; if (f) odyUpload(f); e.target.value = ''; });
  $('#odyAll').addEventListener('change', e => {
    odyState.sel = new Set(e.target.checked ? odyState.queue.items.filter(odyRunnable).map(i => i.id) : []);
    odyDrawQueue();
  });
  $('#odyList').addEventListener('change', e => {
    const id = e.target.dataset.id;
    if (!id) return;
    e.target.checked ? odyState.sel.add(id) : odyState.sel.delete(id);
    odyDrawQueue();
  });
  $('#odyList').addEventListener('click', async e => {
    const b = e.target.closest('[data-link]');
    if (!b) return;
    e.preventDefault();
    const it = odyState.queue.items.find(i => i.id === b.dataset.link);
    const v = it && odySiteVideos().find(x => x.token === it.token);
    if (!it?.url || !v) return odySay('Bu video saytda topilmadi (yoki havola allaqachon qo‘yilgan)');
    if (!confirm(`«${it.title}» saytda endi Odysee pleyerida ochiladi. Almashtiraymi?`)) return;
    b.disabled = true;
    try { await odyLinkMovie(o => odyToken(o.video) === v.token, it.url); odySay(`«${it.title}» kinoga qo‘shildi ✓`); }
    catch (err) { odySay(err.message); b.disabled = false; }
  });
  $('#odyRun').addEventListener('click', odyRun);
  $('#odyStop').addEventListener('click', () => odyQueueCall('/queue/stop', {}));
  $('#odyRemove').addEventListener('click', () => { if (odyState.sel.size && confirm(`${odyState.sel.size} ta video ro‘yxatdan olib tashlansinmi? (Odysee’dagi nashrga tegmaydi)`)) odyQueueCall('/queue/remove', { ids: [...odyState.sel] }); });
  $('#odyAddOpen').addEventListener('click', () => { $('#odyPicker').hidden = !$('#odyPicker').hidden; odyDrawPicker(); odyLoadQual(); });
  $('#odyFind').addEventListener('input', () => { $('#odyPickAll').checked = false; odyDrawPicker(); });
  $('#odyQual').addEventListener('change', () => { $('#odyPickAll').checked = false; odyState.pick.clear(); odyDrawPicker(); });
  $('#odyPickAll').addEventListener('change', e => { odyFound().forEach(v => e.target.checked ? odyState.pick.add(v.token) : odyState.pick.delete(v.token)); odyDrawPicker(); });
  $('#odyPickList').addEventListener('change', e => { const t = e.target.dataset.token; if (t) { e.target.checked ? odyState.pick.add(t) : odyState.pick.delete(t); odyDrawPicker(); } });
  $('#odyRights').addEventListener('change', odyDrawPicker);
  $('#odyAdd').addEventListener('click', odyAdd);

  odySay(odyState.note);
  odyLoad();
}

function odySay(text) {
  odyState.note = text || '';
  const el = $('#odyNote');
  if (el) el.textContent = odyState.note + (odyState.busy ? ` ${odyState.pct}%` : '');
  if ($('#odyFile')) $('#odyFile').disabled = odyState.busy;
}

async function odyLoad() {
  try {
    const [s, q] = await Promise.all([dc(ODY_API + '/status'), dc(ODY_API + '/queue')]);
    odyState.status = s; odyState.queue = q;
  } catch (e) {
    if (view === 'odysee' && $('#odyAcc')) $('#odyAcc').textContent = e.message;
    return;
  }
  if (view !== 'odysee' || !$('#odyAcc')) return;
  const s = odyState.status;
  $('#odyAcc').textContent = s.connected
    ? `ulangan${s.channels?.[0] ? ' · ' + s.channels[0].name : ''}${s.balance != null ? ` · balans ${s.balance.toFixed(3)} LBC` : ''}`
    : 'ulanmagan — old.dezocloud.uz/odysee sahifasida ulang';
  $('#odyCh').innerHTML = (s.channels || []).map(c => `<option value="${esc(c.id)}" data-name="${esc(c.name)}">${esc(c.name)}</option>`).join('') || '<option value="">Anonim</option>';
  odyDrawQueue();
  odyPoll();
}

function odyPoll() {
  clearTimeout(odyState.timer);
  if (!odyState.queue.working) return;
  odyState.timer = setTimeout(async () => {
    if (view !== 'odysee') return;
    try { odyState.queue = await dc(ODY_API + '/queue'); odyDrawQueue(); } catch {}
    odyPoll();
  }, 5000);
}

/* Sifat ro'yxati serverdan bir marta olinadi (kalit → sifat) */
async function odyLoadQual() {
  if (!odyState.qual) {
    try {
      const r = await dc(ODY_API + '/quality');
      odyState.qual = new Map(Object.keys(ODY_QUAL).flatMap(k => (r[k] || []).map(t => [t, k])));
    } catch (e) { return odySay('Sifat ma’lumoti olinmadi: ' + e.message); }
    odyDrawQueue();
  }
  const sel = $('#odyQual');
  if (!sel) return;
  const n = {};
  for (const v of odySiteVideos()) { const k = odyState.qual.get(v.token); if (k) n[k] = (n[k] || 0) + 1; }
  const cur = sel.value;
  sel.innerHTML = '<option value="">Hammasi</option>' + Object.entries(ODY_QUAL).sort(([a], [b]) => ['4k', '1080', '720', 'sd'].indexOf(a) - ['4k', '1080', '720', 'sd'].indexOf(b))
    .map(([k, label]) => `<option value="${k}">${label} (${n[k] || 0})</option>`).join('');
  sel.value = cur;
  odyDrawPicker();
}

const odyRunnable = i => i.state === 'ready' || i.state === 'failed';

function odyDrawQueue() {
  const list = $('#odyList');
  if (!list) return;
  const items = odyState.queue.items;
  // tayyor bo'lmaganlari tepada; ekranda ko'pi bilan 200 qator (tanlash hammasiga ishlaydi)
  const rows = [...items].sort((a, b) => (a.state === 'done') - (b.state === 'done')).slice(0, 198);
  const posters = new Map(odySiteVideos().map(v => [v.token, v.poster]));
  list.innerHTML = rows.map(i => `
    <label class="ody-card"><input type="checkbox" data-id="${esc(i.id)}" ${odyState.sel.has(i.id) ? 'checked' : ''}>
      ${odyPoster(posters.get(i.token))}${odyBadge(i.token)}<b>${esc(i.title)}</b><small>${i.size ? fmtSize(i.size) : ''}</small>
      <span class="ody-st is-${esc(i.state)}" title="${esc(i.error || '')}">${esc(ODY_STATES[i.state] || i.state)}${i.state === 'uploading' ? ` ${i.progress}%` : ''}${i.error ? ': ' + esc(i.error) : ''}</span>
      ${i.url ? `<a href="${esc(i.url)}" target="_blank" rel="noopener">ochish ↗</a><button type="button" class="a4-btn" data-link="${esc(i.id)}">Kinoga qo‘shish</button>` : ''}
    </label>`).join('') || '<p class="ody-empty">Ro‘yxat bo‘sh. «+ Video qo‘shish» orqali huquqingiz bor videolarni qo‘shing.</p>';
  const done = items.filter(i => i.state === 'done').length;
  $('#odyCount').textContent = `${items.length} ta video · ${done} tasi o‘tgan`;
  $('#odyRun').textContent = `Tanlanganlarni o‘tkazish (${odyState.sel.size})`;
  $('#odyRun').disabled = !odyState.sel.size;
  $('#odyStop').hidden = !odyState.queue.working;
}

async function odyQueueCall(path, body) {
  try {
    odyState.queue = await odyPost(path, body);
    odyState.sel.clear();
    if ($('#odyAll')) $('#odyAll').checked = false;
    odyDrawQueue();
    odyPoll();
  } catch (e) { odySay(e.message); }
}

function odyOpts() {
  const ch = $('#odyCh').selectedOptions[0];
  return {
    channelId: ch?.value || '', channelName: ch?.dataset.name || '',
    language: $('#odyLang').value, bid: $('#odyBid').value,
    tags: $('#odyTags').value.split(',').map(t => t.trim()).filter(Boolean),
    description: $('#odyDesc').value.trim()
  };
}

function odyRun() {
  const ids = [...odyState.sel];
  const need = ids.length * (+$('#odyBid').value || 0.01);
  const bal = odyState.status?.balance;
  const low = bal != null && need > bal ? `\n\nDiqqat: depozit uchun ${need.toFixed(2)} LBC kerak, balansda ${bal.toFixed(3)}. Yetganicha o‘tadi.` : '';
  if (!confirm(`${ids.length} ta video Odysee’ga nashr qilinadi. Nashr doimiy. Davom etaymi?${low}`)) return;
  odyQueueCall('/queue/run', { ids, opts: odyOpts() });
}

function odyFound() {
  const q = norm($('#odyFind').value || '');
  const qual = $('#odyQual').value;
  const have = new Set(odyState.queue.items.map(i => i.token));
  return odySiteVideos().filter(v => !have.has(v.token) && (!qual || odyState.qual?.get(v.token) === qual) && (!q || norm(v.title).includes(q)));
}

function odyDrawPicker() {
  if (!$('#odyPicker') || $('#odyPicker').hidden) return;
  const found = odyFound();
  $('#odyPickList').innerHTML = found.slice(0, 120).map(v => `
    <label class="ody-card"><input type="checkbox" data-token="${esc(v.token)}" ${odyState.pick.has(v.token) ? 'checked' : ''}>${odyPoster(v.poster)}${odyBadge(v.token)}<b>${esc(v.title)}</b></label>`).join('')
    || '<p class="ody-empty">Mos video topilmadi.</p>';
  $('#odyPickCount').textContent = `${found.length} ta topildi · ${odyState.pick.size} ta belgilandi`;
  $('#odyAdd').disabled = !odyState.pick.size || !$('#odyRights').checked;
}

async function odyAdd() {
  if (!$('#odyRights').checked) return;
  const items = odySiteVideos().filter(v => odyState.pick.has(v.token)).map(v => ({ token: v.token, title: v.title }));
  $('#odyAdd').disabled = true;
  let added = 0, bad = 0;
  try {
    for (let i = 0; i < items.length; i += 2000) {
      const r = await odyPost('/queue', { items: items.slice(i, i + 2000) });
      odyState.queue = r; added += r.added; bad += r.bad.length;
    }
    odyState.pick.clear();
    $('#odyRights').checked = false; $('#odyPickAll').checked = false; $('#odyPicker').hidden = true;
    odySay(`${added} ta video ro‘yxatga qo‘shildi${bad ? ` · ${bad} tasi serverda topilmadi` : ''}`);
    odyDrawQueue();
  } catch (e) { odySay(e.message); }
}

async function odyUpload(file) {
  if (odyState.busy) return;
  const opts = odyOpts();
  const want = $('#odyMovie').value.trim();
  const movie = want ? allMovies().find(m => String(m.id) === want || norm(m.title?.uz || '') === norm(want)) : null;
  if (want && !movie) return odySay('Bunday kino topilmadi — ro‘yxatdan tanlang yoki maydonni bo‘sh qoldiring');
  const title = movie?.title?.uz || file.name.replace(/\.[^.]+$/, '');
  if (!confirm(`«${title}» Odysee’ga nashr qilinadi. Nashr doimiy, huquqingiz borligini tasdiqlaysizmi?`)) return;
  const guard = e => { e.preventDefault(); e.returnValue = ''; };
  addEventListener('beforeunload', guard);
  odyState.busy = true; odyState.pct = 0;
  try {
    odySay('Yuklanmoqda…');
    const { id } = await odyPost('/start', { filename: file.name, size: file.size, mime: file.type || 'video/mp4' });
    let off = 0, fails = 0;
    while (off < file.size) {
      const r = await fetch(`${DC_URL}${ODY_API}/chunk/${id}?offset=${off}`, {
        method: 'PUT', headers: { Authorization: 'Bearer ' + dcKey(), 'Content-Type': 'application/octet-stream' },
        body: file.slice(off, off + ODY_CHUNK)
      }).catch(() => null);
      const j = r ? await r.json().catch(() => ({})) : {};
      if (r?.ok) { off = j.offset; fails = 0; }
      else if (r?.status === 409 && Number.isFinite(j.offset)) off = j.offset;
      else if (++fails > 5 || (r && r.status < 500)) throw new Error(j.error || 'Internet uzildi — qayta urining');
      else await new Promise(ok => setTimeout(ok, 3000 * fails));
      odyState.pct = Math.floor(off / file.size * 100);
      odySay('Yuklanmoqda…');
    }
    const p = await odyPost('/finish/' + id, { ...opts, title });
    let res = { state: 'pending' };
    for (let i = 0; i < 360 && res.state === 'pending'; i++) {
      odySay('Nashr qilinmoqda…');
      await new Promise(ok => setTimeout(ok, 10000));
      res = await dc(`${ODY_API}/result/${encodeURIComponent(p.queryId)}?channel=${encodeURIComponent(p.channelName)}`).catch(() => ({ state: 'pending' }));
    }
    odyState.busy = false;
    if (res.state !== 'done') throw new Error(res.error || 'Nashr hali tasdiqlanmadi — Odysee’da tekshiring');
    odySay(`Tayyor ✓ ${res.url}`);
    if (movie && confirm(`«${title}» saytda endi Odysee pleyerida ochilsinmi?`)) {
      await odyLinkMovie((o, part) => !part && o.id === movie.id, res.url);
      odySay(`Tayyor ✓ kinoga qo‘shildi: ${res.url}`);
    }
  } catch (e) {
    odyState.busy = false;
    odySay(e.message);
  } finally {
    odyState.busy = false;
    removeEventListener('beforeunload', guard);
  }
}
