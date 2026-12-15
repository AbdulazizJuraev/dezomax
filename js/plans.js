/* ============================================================
   DezoMax — Obuna rejalari / Тарифы подписки
   ------------------------------------------------------------
   DIQQAT: to'lov tizimi ulanmagan. Tanlangan reja faqat
   localStorage da saqlanadi, hech qanday pul yechilmaydi.
   Haqiqiy to'lovni ulash uchun server tomoni kerak bo'ladi
   (Payme / Click / Stripe hammasi server kalitini talab qiladi).
   ============================================================ */

const PLAN_KEY = 'dezomax_plan';

/* Narxlar so'mda. Yillik — 10 oylik narx (2 oy sovg'a). */
const PLANS = [
  {
    id: 'free',
    price: 0,
    accent: false,
    name: { uz: 'Bepul', ru: 'Бесплатно' },
    tagline: { uz: 'Hozirgidek, reklama bilan', ru: 'Как сейчас, с рекламой' },
    features: {
      uz: ['Barcha film va seriallar', 'Telekanallar jonli efiri', 'Sport bo‘limi', 'Ilovada yuklab olish', 'Reklama bilan'],
      ru: ['Все фильмы и сериалы', 'Прямой эфир телеканалов', 'Раздел спорта', 'Скачивание в приложении', 'С рекламой']
    }
  },
  {
    id: 'standard',                    // Google Play mahsuloti: dezomax_standard
    price: 29000,
    accent: true,
    name: { uz: 'Reklamasiz', ru: 'Без рекламы' },
    tagline: { uz: 'Hech narsa to‘xtatmaydi', ru: 'Ничего не отвлекает' },
    features: {
      uz: ['Bepul rejadagi hammasi', 'Bannerlar yo‘q', 'To‘liq ekranli reklama yo‘q', 'Film oldidan reklama yo‘q'],
      ru: ['Всё из бесплатного тарифа', 'Без баннеров', 'Без полноэкранной рекламы', 'Без рекламы перед фильмом']
    }
  }
];

/* Solishtirish jadvali */
const CMP_ROWS = [
  { label: { uz: 'Narxi (oyiga)', ru: 'Цена (в месяц)' }, vals: ['0', '29 000'] },
  { label: { uz: 'Reklama', ru: 'Реклама' }, vals: [{ uz: 'Bor', ru: 'Есть' }, { uz: 'Yo‘q', ru: 'Нет' }] },
  { label: { uz: 'Filmlar va seriallar', ru: 'Фильмы и сериалы' }, vals: [true, true] },
  { label: { uz: 'Telekanallar', ru: 'Телеканалы' }, vals: [true, true] },
  { label: { uz: 'Ilovada yuklab olish', ru: 'Скачивание в приложении' }, vals: [true, true] }
];

let yearly = false;

const money = n => n.toLocaleString('ru-RU').replace(/,/g, ' ');
const sum = () => (LANG === 'ru' ? 'сум' : 'so‘m');

/* Kirgan foydalanuvchining profili (js/auth.js). Kirmagan bo'lsa — null */
let accProfile = null;

function getPlan() {
  if (accProfile) return accProfile.plan || 'free';
  return localStorage.getItem(PLAN_KEY) || 'free';
}

Object.assign(I18N.uz, {
  'plans.needLogin': 'Tarif tanlash uchun akkauntga kiring',
  'plans.needRelogin': 'Balansdan foydalanish uchun akkauntdan chiqib, qayta kiring',
  'plans.payOff': 'To‘lov tizimi ulanmoqda — tez orada ishga tushadi',
  'plans.error': 'Xatolik yuz berdi, qayta urinib ko‘ring',
  'plans.noMoney': 'Balansda mablag‘ yetarli emas — balansni to‘ldiring',
  'plans.bought': 'Tarif faollashtirildi',
  'plans.playOff': 'Google Play orqali obuna tez orada ishga tushadi',
  'plans.pending': 'To‘lov tasdiqlanishini kutmoqda — tasdiqlangach tarif o‘zi yoqiladi',
  'plans.verifyLater': 'To‘lov qabul qilindi. Tarif bir necha daqiqada yoqiladi — sahifani keyinroq yangilang',
  'plans.owned': 'Bu obuna allaqachon bor',
  'plans.manage': 'Obunani Google Play’da boshqarasiz'
});
Object.assign(I18N.ru, {
  'plans.needLogin': 'Войдите в аккаунт, чтобы выбрать тариф',
  'plans.needRelogin': 'Чтобы пользоваться балансом, выйдите из аккаунта и войдите снова',
  'plans.payOff': 'Платёжная система подключается — скоро заработает',
  'plans.error': 'Произошла ошибка, попробуйте ещё раз',
  'plans.noMoney': 'Недостаточно средств — пополните баланс',
  'plans.bought': 'Тариф активирован',
  'plans.playOff': 'Подписка через Google Play скоро заработает',
  'plans.pending': 'Платёж ожидает подтверждения — тариф включится автоматически',
  'plans.verifyLater': 'Платёж принят. Тариф включится через несколько минут — обновите страницу позже',
  'plans.owned': 'Эта подписка уже оформлена',
  'plans.manage': 'Подписка управляется в Google Play'
});

/* Ilovada (DezoBilling bor bo'lsa) pullik tarif Google Play orqali: narxlar Google'dan */
let playPrices = null;

async function buyWithPlay(p, id) {
  const base = yearly ? 'yearly' : 'monthly';
  if (!Pay.hasSession()) { toast(t('plans.needRelogin')); return; }
  if (!playPrices || !playPrices[id] || !playPrices[id][base]) { toast(t('plans.playOff')); return; }
  let me;
  try { me = await Pay.me(); } catch (ex) { toast(ex.code === 'auth' ? t('plans.needRelogin') : t('plans.error')); return; }
  let r;
  try { r = await PlayBilling.plugin().buy({ product: PlayBilling.PRODUCTS[id], basePlan: base, account: me.playAcct }); }
  catch (ex) {
    const m = String(ex && ex.message || '');
    if (m === 'canceled') return;
    toast(m === 'owned' ? t('plans.owned') : t('plans.error'));
    return;
  }
  if (r.pending) { toast(t('plans.pending')); return; }
  let st;
  try { st = await Pay.playVerify(r.productId, r.purchaseToken); } catch { toast(t('plans.verifyLater')); return; }   // keyingi ochilishda PlayBilling.sync qayta yuboradi
  if (!st.plan) { toast(t('plans.pending')); return; }
  PlayBilling.apply(p, st);
  p.subscriptions.unshift({ id: 's' + Date.now(), plan: st.plan, from: Date.now(), until: st.until, price: 0, method: 'google_play' });
  localStorage.setItem(PLAN_KEY, st.plan);
  accProfile = p;
  await Auth.saveProfile(p);
  renderPlans();
  toast(t('plans.bought'));
}

async function setPlan(id) {
  const user = Auth.user();
  if (!user) {
    toast(t('plans.needLogin'));
    setTimeout(() => { location.href = 'account.html?next=plans.html'; }, 900);
    return;
  }
  const p = accProfile || await Auth.loadProfile(user);
  const plan = PLANS.find(x => x.id === id);
  const days = yearly ? 365 : 30;
  const price = yearly ? plan.price * 10 : plan.price;
  const now = Date.now();

  // Google Play obunasi: bekor qilish va almashtirish faqat Google Play'da (bu yerda o'chirib qo'yilsa, pul yechilaveradi)
  if (p.planSource === 'google_play' && p.planUntil > now) {
    toast(t('plans.manage'));
    setTimeout(() => { location.href = PlayBilling.manageUrl(PlayBilling.PRODUCTS[p.plan]); }, 900);
    return;
  }
  if (id !== 'free' && PlayBilling.available()) return buyWithPlay(p, id);

  if (id === 'free') {
    p.plan = 'free';
    p.planUntil = null;
  } else {
    // Balans serverda (Click orqali to'ldirilgan haqiqiy pul): yechish ham serverda, u ikki marta yechmaydi
    if (Pay.payments()) {
      if (!Pay.hasSession()) { toast(t('plans.needRelogin')); return; }
      try {
        const r = await Pay.spend(price, id, days);
        p.balance = r.balance;
      } catch (ex) {
        if (ex.code === 'funds') {
          toast(t('plans.noMoney'));
          setTimeout(() => { location.href = 'account.html#balance'; }, 1400);
        } else toast(ex.code === 'auth' ? t('plans.needRelogin') : t('plans.error'));
        return;
      }
    } else {
      toast(t('plans.payOff'));           // to'lov tizimi ulanmaguncha pullik tarif sotib olinmaydi
      return;
    }
    p.plan = id;
    p.planUntil = now + days * 86400000;
    p.subscriptions.unshift({ id: 's' + now, plan: id, from: now, until: p.planUntil, price });
  }

  localStorage.setItem(PLAN_KEY, id);
  accProfile = p;
  await Auth.saveProfile(p);
  renderPlans();
  toast(id === 'free' ? t('plans.saved') : t('plans.bought'));
}

/* ---------- Chizish ---------- */

/* Kartochka: nom, narx, tugma va imkoniyatlar ro'yxati. Rasm yuklanmaydi (yengil). */
function planHTML(p) {
  const cur = getPlan() === p.id;
  const price = yearly ? Math.round(p.price * 10) : p.price;
  const gp = p.price && playPrices && playPrices[p.id] && playPrices[p.id][yearly ? 'yearly' : 'monthly'];   // ilovada — Google narxi
  const per = yearly
    ? (LANG === 'ru' ? 'в год' : 'yiliga')
    : (LANG === 'ru' ? 'в месяц' : 'oyiga');
  const amount = price === 0 ? (LANG === 'ru' ? 'Бесплатно' : 'Bepul') : gp ? esc(gp) : money(price);
  const unit = price === 0 ? '' : gp ? `/ ${per}` : `${sum()} / ${per}`;
  const label = cur ? t('plans.current') : p.price ? (LANG === 'ru' ? 'Оформить подписку' : 'Obuna bo‘lish') : t('plans.choose');

  return `
  <div class="sub-card sub-${p.id}${p.accent ? ' is-popular' : ''}${cur ? ' is-current' : ''}">
    <div class="sub-top">
      <h3 class="sub-name">${esc(p.name[LANG] || p.name.uz)}</h3>
    </div>
    <p class="sub-desc">${esc(p.tagline[LANG] || p.tagline.uz)}</p>
    <div class="sub-price"><b>${amount}</b>${unit ? ` <span>${unit}</span>` : ''}</div>
    <button class="sub-btn" type="button" data-plan="${p.id}" ${cur ? 'disabled' : ''}>${label}</button>
    <ul class="sub-feats">${(p.features[LANG] || p.features.uz).map(f => `<li>${esc(f)}</li>`).join('')}</ul>
  </div>`;
}

function renderPlans() {
  const box = document.getElementById('plans');

  const toggle = `
    <div class="plan-toggle">
      <button class="${yearly ? '' : 'is-active'}" data-yearly="0">${LANG === 'ru' ? 'Помесячно' : 'Oylik'}</button>
      <button class="${yearly ? 'is-active' : ''}" data-yearly="1">${LANG === 'ru' ? 'Годовой · −17%' : 'Yillik · −17%'}</button>
    </div>`;

  box.innerHTML = toggle + `<div class="sub-row">${PLANS.map(planHTML).join('')}</div>`;

  box.querySelectorAll('[data-yearly]').forEach(b => b.addEventListener('click', () => {
    yearly = b.dataset.yearly === '1';
    renderPlans();
  }));
  box.querySelectorAll('[data-plan]').forEach(b =>
    b.addEventListener('click', () => setPlan(b.dataset.plan)));
}

function renderCmp() {
  const tbl = document.getElementById('cmp');
  const tick = '<span class="cmp-yes">✓</span>';
  const dash = '<span class="cmp-no">—</span>';

  const cell = v => {
    if (v === true) return tick;
    if (v === false) return dash;
    if (typeof v === 'object') return esc(v[LANG] || v.uz);
    return esc(v);
  };

  tbl.innerHTML = `
    <thead>
      <tr>
        <th>${t('plans.feature')}</th>
        ${PLANS.map(p => `<th>${esc(p.name[LANG] || p.name.uz)}</th>`).join('')}
      </tr>
    </thead>
    <tbody>
      ${CMP_ROWS.map(r => `
        <tr>
          <td>${esc(r.label[LANG] || r.label.uz)}</td>
          ${r.vals.map(v => `<td>${cell(v)}</td>`).join('')}
        </tr>`).join('')}
    </tbody>`;
}

/* Kichik xabar oynasi */
function toast(msg) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('is-in'));
  setTimeout(() => { el.classList.remove('is-in'); setTimeout(() => el.remove(), 300); }, 2600);
}

/* ---------- Ishga tushirish ---------- */

initLayout();
renderPlans();
renderCmp();
document.querySelector('.plans-notice-icon').innerHTML = ICONS.info;
document.getElementById('year').textContent = new Date().getFullYear();

if (Auth.user()) {
  Auth.loadProfile().then(async p => {
    accProfile = p; renderPlans();
    if (PlayBilling.available() && await PlayBilling.sync(p)) { localStorage.setItem(PLAN_KEY, p.plan); renderPlans(); }
  });
}
if (PlayBilling.available()) PlayBilling.prices().then(x => { playPrices = x; if (x) renderPlans(); });

document.addEventListener('langchange', () => {
  renderPlans();
  renderCmp();
  applyI18n();
});
