/* DezoMax admin — «Promokodlar» (2026-12-15).
   Kodlar to'lov serverida (server/server.js → /admin/promos, /admin/promo). Kirish — GitHub token (cmReq, admin-comments.js).
   Har bir kod «Reklamasiz» tarifini N kunga beradi; bir akkaunt bir kodni bir marta ishlatadi. admin-comments.js'dan keyin yuklanadi. */
const pr = { items: [], err: '', loading: false };

const prDate = t => { if (!t) return 'muddatsiz'; const d = new Date(t); return `${d.getDate()}-${UZ_MON[d.getMonth()]} ${d.getFullYear()}`; };

function prPaint() {
  const box = document.getElementById('pzPrList');
  if (!box) return;
  if (pr.err) { box.innerHTML = `<p class="pz-note" style="color:#ff8a80">${esc(pr.err)}</p>`; return; }
  if (!pr.items.length) { box.innerHTML = '<p class="pz-note">Hali promokod yo‘q. Yuqoridagi shakldan yarating.</p>'; return; }
  const now = Date.now();
  box.innerHTML = `<div class="pz-clist">${pr.items.map(p => {
    const over = p.expiresAt && p.expiresAt < now;
    const full = p.maxUses > 0 && p.uses >= p.maxUses;
    const state = over ? 'muddati tugagan' : full ? 'ishlatib bo‘lingan' : 'faol';
    return `<article class="pz-c" data-code="${esc(p.code)}">
      <div class="pz-c-main">
        <b style="font-family:monospace;font-size:1.05em;letter-spacing:.06em">${esc(p.code)}</b>
        <span class="pz-mut"> · ${p.days} kun · ${p.uses}/${p.maxUses || '∞'} ishlatilgan · ${esc(state)}${p.expiresAt ? ' · ' + prDate(p.expiresAt) + ' gacha' : ''}</span>
        ${p.note ? `<p class="pz-note">${esc(p.note)}</p>` : ''}
      </div>
      <div class="pz-c-act">
        <button type="button" class="a4-btn" data-pr="copy">Nusxalash</button>
        <button type="button" class="a4-btn" data-pr="delete">O‘chirish</button>
      </div>
    </article>`;
  }).join('')}</div>`;
}

async function prLoad() {
  pr.loading = true;
  try { pr.items = (await cmReq('/admin/promos')).items; pr.err = ''; }
  catch (e) { pr.err = e.message; }
  pr.loading = false;
  prPaint();
}

function renderPromoView() {
  $('#admView').innerHTML = `
    <header class="pz-top">
      <div><h1>Promokodlar</h1><p class="a4-sub">Kod kiritgan foydalanuvchiga «Reklamasiz» tarifi bepul yoqiladi</p></div>
      <div class="pz-top-r"><button type="button" class="pz-ib" id="pzPrRe" title="Yangilash" aria-label="Yangilash">${ITEM_ICONS.sync}</button></div>
    </header>
    <div class="pz-grid g21">
      <div>
        <article class="pz-card" style="margin-bottom:16px"><header class="pz-ch"><h2>Yangi promokod</h2></header>
          <form id="pzPrForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;align-items:end">
            <label class="pz-note">Kod <small>(bo‘sh qolsa — o‘zi yaratadi)</small><input class="acc-input" name="code" maxlength="24" autocomplete="off" placeholder="masalan: YANGIYIL"></label>
            <label class="pz-note">Necha kunga<input class="acc-input" name="days" type="number" min="1" max="3650" value="30" required></label>
            <label class="pz-note">Necha kishi ishlatadi <small>(0 — cheksiz)</small><input class="acc-input" name="maxUses" type="number" min="0" max="1000000" value="1" required></label>
            <label class="pz-note">Kod necha kun amal qiladi <small>(0 — muddatsiz)</small><input class="acc-input" name="expiresDays" type="number" min="0" max="3650" value="0"></label>
            <label class="pz-note" style="grid-column:1/-1">Izoh (faqat sizga)<input class="acc-input" name="note" maxlength="100" autocomplete="off" placeholder="masalan: Telegram konkursi g‘olibi"></label>
            <button type="submit" class="a4-add" style="grid-column:1/-1">Yaratish</button>
          </form>
          <p class="pz-note" id="pzPrMsg" hidden></p>
        </article>
        <div id="pzPrList"><div class="mt-loading"><i></i><i></i><i></i></div></div>
      </div>
      <aside class="pz-stack">
        <article class="pz-card"><header class="pz-ch"><h2>Qanday ishlaydi</h2></header>
          <p class="pz-note">Foydalanuvchi saytda yoki ilovada <b>Akkaunt → Promokod</b> bo‘limiga kodni kiritadi.</p>
          <p class="pz-note">Bitta akkaunt bitta kodni faqat bir marta ishlatadi. Yangi kod bor muddatga <b>qo‘shiladi</b>.</p>
          <p class="pz-note">Kodni <b>o‘chirsangiz</b>, uni ishlatgan foydalanuvchilardan ham tarif olinadi.</p>
          <p class="pz-note">Foydalanuvchi akkauntga Google orqali kirgan bo‘lishi kerak.</p></article>
      </aside>
    </div>`;
  prLoad();
  $('#pzPrRe').addEventListener('click', prLoad);
  const msg = $('#pzPrMsg');
  $('#pzPrForm').addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, v = Object.fromEntries(new FormData(f));
    const btn = f.querySelector('button[type=submit]'); btn.disabled = true;
    try {
      const r = await cmReq('/admin/promo', { action: 'create', code: v.code, days: +v.days, maxUses: +v.maxUses, expiresDays: +v.expiresDays, note: v.note });
      msg.hidden = false; msg.innerHTML = `Tayyor: <b style="font-family:monospace;letter-spacing:.06em">${esc(r.code)}</b> — ${r.days} kun`;
      try { await navigator.clipboard.writeText(r.code); msg.innerHTML += ' (nusxalandi)'; } catch {}
      f.elements.code.value = '';
      await prLoad();
    } catch (er) { toast(er.message, true); }
    btn.disabled = false;
  });
  $('#pzPrList').addEventListener('click', async e => {
    const b = e.target.closest('[data-pr]'); if (!b) return;
    const code = b.closest('[data-code]').dataset.code;
    if (b.dataset.pr === 'copy') { try { await navigator.clipboard.writeText(code); toast('Nusxalandi: ' + code); } catch { toast(code); } return; }
    if (!confirm(`«${code}» o‘chirilsinmi? Uni ishlatgan foydalanuvchilar tarifni yo‘qotadi.`)) return;
    b.disabled = true;
    try { await cmReq('/admin/promo', { action: 'delete', code }); toast('Promokod o‘chirildi'); await prLoad(); }
    catch (er) { b.disabled = false; toast(er.message, true); }
  });
}
