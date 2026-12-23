/* Admin → Moliya bo'limi (MCHJ): oylik daromad/xarajat va choraklik foyda solig'i.
   Ma'lumot shu qurilmaning localStorage'ida saqlanadi (moliyaviy raqamlar ochiq GitHub repoga tushmasin).
   Boshqa qurilmaga o'tkazish — "Eksport / Import" (JSON). */

const FIN_KEY = 'dzx_finance_v1';
const FIN_MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
let finYear = new Date().getFullYear();

function finLoad() {
  try { const d = JSON.parse(localStorage.getItem(FIN_KEY) || '{}'); return { rate: 15, years: {}, ...d }; }
  catch { return { rate: 15, years: {} }; }
}
function finSave(d) { localStorage.setItem(FIN_KEY, JSON.stringify(d)); }
function finYearData(d, y) {
  if (!d.years[y]) d.years[y] = { m: Array.from({ length: 12 }, () => ({ inc: 0, exp: 0 })), paid: [0, 0, 0, 0] };
  return d.years[y];
}
const finNum = v => Math.max(0, Number(String(v).replace(/\s/g, '').replace(',', '.')) || 0);
const finFmt = n => Math.round(n).toLocaleString('ru-RU').replace(/,/g, ' ');

/* Choraklik foyda solig'i yil boshidan o'sib boruvchi (kumulyativ): chorak solig'i = (yil boshidan soliq) − (oldingi choraklardagi hisoblangan soliq) */
function finCalc(yd, rate) {
  const q = [];
  let cumProfit = 0, cumTax = 0;
  for (let i = 0; i < 4; i++) {
    const ms = yd.m.slice(i * 3, i * 3 + 3);
    const inc = ms.reduce((t, x) => t + x.inc, 0), exp = ms.reduce((t, x) => t + x.exp, 0);
    cumProfit += inc - exp;
    const taxToDate = Math.max(0, cumProfit) * rate / 100;
    q.push({ inc, exp, profit: inc - exp, cumProfit, tax: taxToDate - cumTax, taxToDate });
    cumTax = taxToDate;
  }
  return q;
}

function renderFinanceView() {
  const d = finLoad(), yd = finYearData(d, finYear), box = $('#admView');
  const q = finCalc(yd, d.rate);
  const totInc = yd.m.reduce((t, x) => t + x.inc, 0), totExp = yd.m.reduce((t, x) => t + x.exp, 0);
  const totTax = q[3].taxToDate, totPaid = yd.paid.reduce((t, x) => t + x, 0);
  const years = [...new Set([...Object.keys(d.years).map(Number), finYear - 1, finYear, finYear + 1])].sort();

  box.innerHTML = `
    <section class="adm-sec">
      <div class="adm-sec-head"><span class="adm-sec-icon">${A4_ICONS.layout}</span><h3>Moliya — MCHJ</h3><small>so‘m</small></div>
      <div class="adm-row adm-row-2">
        <label class="adm-field"><span class="adm-label">Yil</span><select class="acc-input" id="finYear">${years.map(y => `<option${y === finYear ? ' selected' : ''}>${y}</option>`).join('')}</select></label>
        <label class="adm-field"><span class="adm-label">Foyda solig‘i stavkasi (%)</span><input class="acc-input" id="finRate" type="number" min="0" max="100" step="0.5" value="${d.rate}"></label>
      </div>
      <p class="adm-hint">Foyda = daromad − xarajat. Soliq yil boshidan o‘sib boruvchi hisoblanadi. Stavka va muddatlarni buxgalter bilan tekshiring — bu hisob-kitob taxminiy.</p>
    </section>
    <section class="adm-sec">
      <div class="adm-sec-head"><h3>Oylik daromad va xarajat — ${finYear}</h3></div>
      <div style="overflow-x:auto"><table class="fin-t" style="width:100%;border-collapse:collapse;min-width:420px">
        <thead><tr><th align="left">Oy</th><th align="right">Daromad</th><th align="right">Xarajat</th><th align="right">Foyda</th></tr></thead>
        <tbody>${yd.m.map((x, i) => `<tr>
          <td>${FIN_MONTHS[i]}</td>
          <td align="right"><input class="acc-input fin-in" data-i="${i}" data-k="inc" inputmode="numeric" value="${x.inc ? finFmt(x.inc) : ''}" placeholder="0" style="text-align:right;max-width:150px"></td>
          <td align="right"><input class="acc-input fin-in" data-i="${i}" data-k="exp" inputmode="numeric" value="${x.exp ? finFmt(x.exp) : ''}" placeholder="0" style="text-align:right;max-width:150px"></td>
          <td align="right">${finFmt(x.inc - x.exp)}</td></tr>`).join('')}
        </tbody>
        <tfoot><tr><th align="left">Jami</th><th align="right">${finFmt(totInc)}</th><th align="right">${finFmt(totExp)}</th><th align="right">${finFmt(totInc - totExp)}</th></tr></tfoot>
      </table></div>
    </section>
    <section class="adm-sec">
      <div class="adm-sec-head"><h3>Choraklik foyda solig‘i — ${finYear}</h3></div>
      <div style="overflow-x:auto"><table class="fin-t" style="width:100%;border-collapse:collapse;min-width:520px">
        <thead><tr><th align="left">Chorak</th><th align="right">Daromad</th><th align="right">Xarajat</th><th align="right">Foyda (yil boshidan)</th><th align="right">Soliq</th><th align="right">To‘langan</th><th align="right">Qoldiq</th></tr></thead>
        <tbody>${q.map((r, i) => `<tr>
          <td>${i + 1}-chorak</td><td align="right">${finFmt(r.inc)}</td><td align="right">${finFmt(r.exp)}</td>
          <td align="right">${finFmt(r.cumProfit)}</td><td align="right"><b>${finFmt(r.tax)}</b></td>
          <td align="right"><input class="acc-input fin-paid" data-q="${i}" inputmode="numeric" value="${yd.paid[i] ? finFmt(yd.paid[i]) : ''}" placeholder="0" style="text-align:right;max-width:120px"></td>
          <td align="right">${finFmt(r.tax - yd.paid[i])}</td></tr>`).join('')}
        </tbody>
        <tfoot><tr><th align="left">Yil</th><th></th><th></th><th></th><th align="right">${finFmt(totTax)}</th><th align="right">${finFmt(totPaid)}</th><th align="right">${finFmt(totTax - totPaid)}</th></tr></tfoot>
      </table></div>
      <div class="ody-actions">
        <button type="button" class="a4-btn" id="finExport">Eksport (JSON)</button>
        <label class="a4-btn" style="cursor:pointer">Import<input type="file" id="finImport" accept="application/json" hidden></label>
      </div>
    </section>`;

  const commit = () => { finSave(d); renderFinanceView(); };
  $('#finYear').onchange = e => { finYear = Number(e.target.value); renderFinanceView(); };
  $('#finRate').onchange = e => { d.rate = Math.min(100, finNum(e.target.value)); commit(); };
  box.querySelectorAll('.fin-in').forEach(el => el.onchange = () => { yd.m[+el.dataset.i][el.dataset.k] = finNum(el.value); commit(); });
  box.querySelectorAll('.fin-paid').forEach(el => el.onchange = () => { yd.paid[+el.dataset.q] = finNum(el.value); commit(); });
  $('#finExport').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }));
    a.download = 'moliya.json'; a.click(); URL.revokeObjectURL(a.href);
  };
  $('#finImport').onchange = async e => {
    try {
      const j = JSON.parse(await e.target.files[0].text());
      if (!j || typeof j.years !== 'object') throw 0;
      if (!confirm('Shu qurilmadagi moliya ma’lumoti almashtirilsinmi?')) return;
      finSave({ rate: 15, ...j }); renderFinanceView();
    } catch { alert('Fayl noto‘g‘ri'); }
  };
}
