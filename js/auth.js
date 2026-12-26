/* ============================================================
   DezoMax — akkaunt: Google orqali kirish, profil, header'dagi akkaunt tugmasi
   ------------------------------------------------------------
   Kirish faqat Google orqali (js/firebase-config.js → GOOGLE_WEB_CLIENT_ID).
   Sozlama bo'sh bo'lsa — demo rejim. Kirgan Google akkaunt eslab qolinadi.
   Profil (tarif, balans...) shu qurilmada saqlanadi.
   ============================================================ */

const AUTH_USER_KEY = 'dezomax_user';
const AUTH_LAST_KEY = 'dezomax_last_account';
const AUTH_OUT_KEY = 'dezomax_signed_out';
const DEVICE_KEY    = 'dezomax_device_id';
const PROFILE_KEY   = uid => 'dezomax_profile_' + uid;

Object.assign(I18N.uz, {
  'nav.search': 'Qidiruv',
  'nav.account': 'Akkaunt',
  'acc.login': 'Kirish',
  'acc.loginTitle': 'Akkauntga kirish',
  'acc.loginSub': 'Google akkauntingiz bilan bir bosishda kiring. Obuna, balans va sozlamalar akkauntingizga bog‘lanadi.',
  'acc.byPhone': 'Telefon raqam',
  'acc.byGoogle': 'Google',
  'acc.phoneLabel': 'Telefon raqamingiz',
  'acc.sendCode': 'Kod olish',
  'acc.codeLabel': 'SMS kod',
  'acc.codeSent': 'Kod yuborildi:',
  'acc.verify': 'Tasdiqlash',
  'acc.changePhone': 'Raqamni o‘zgartirish',
  'acc.resend': 'Kodni qayta yuborish',
  'acc.googleBtn': 'Google orqali kirish',
  'acc.googleEmail': 'Gmail manzilingiz',
  'acc.googleName': 'Ismingiz',
  'acc.continue': 'Davom etish',
  'acc.lastAccount': 'Avval shu akkaunt bilan kirgansiz',
  'acc.otherAccount': 'Boshqa akkaunt bilan kirish',
  'acc.demoNote': 'Demo rejim: Google hali ulanmagan — Gmail manzilingizni yozing. Ma’lumotlar shu qurilmada saqlanadi.',
  'acc.errGoogleLoad': 'Google bilan bog‘lanib bo‘lmadi. Internetni tekshiring.',
  'acc.demoCode': 'Sinov kodi',
  'acc.errPhone': 'Raqamni to‘liq kiriting',
  'acc.errCode': 'Kod noto‘g‘ri',
  'acc.errEmail': 'Gmail manzilini to‘g‘ri kiriting',
  'acc.errGeneric': 'Xatolik yuz berdi. Qayta urinib ko‘ring.',
  'acc.errPopup': 'Google oynasi yopildi yoki bloklandi',
  'acc.welcome': 'Xush kelibsiz!',
  'acc.logout': 'Akkauntdan chiqish',
  'acc.logoutConfirm': 'Akkauntdan chiqasizmi?',
  'acc.loggedOut': 'Akkauntdan chiqdingiz',
  'acc.terms': 'Kirish orqali foydalanish shartlariga rozilik bildirasiz.',
  'acc.guest': 'Mehmon'
});

Object.assign(I18N.ru, {
  'nav.search': 'Поиск',
  'nav.account': 'Аккаунт',
  'acc.login': 'Войти',
  'acc.loginTitle': 'Вход в аккаунт',
  'acc.loginSub': 'Войдите в один клик через аккаунт Google. Подписка, баланс и настройки привязываются к аккаунту.',
  'acc.byPhone': 'Номер телефона',
  'acc.byGoogle': 'Google',
  'acc.phoneLabel': 'Ваш номер телефона',
  'acc.sendCode': 'Получить код',
  'acc.codeLabel': 'Код из SMS',
  'acc.codeSent': 'Код отправлен:',
  'acc.verify': 'Подтвердить',
  'acc.changePhone': 'Изменить номер',
  'acc.resend': 'Отправить код ещё раз',
  'acc.googleBtn': 'Войти через Google',
  'acc.googleEmail': 'Ваш адрес Gmail',
  'acc.googleName': 'Ваше имя',
  'acc.continue': 'Продолжить',
  'acc.lastAccount': 'Ранее вы входили с этим аккаунтом',
  'acc.otherAccount': 'Войти с другим аккаунтом',
  'acc.demoNote': 'Демо-режим: Google пока не подключён — введите адрес Gmail. Данные хранятся на этом устройстве.',
  'acc.errGoogleLoad': 'Не удалось связаться с Google. Проверьте интернет.',
  'acc.demoCode': 'Тестовый код',
  'acc.errPhone': 'Введите номер полностью',
  'acc.errCode': 'Неверный код',
  'acc.errEmail': 'Введите корректный адрес Gmail',
  'acc.errGeneric': 'Произошла ошибка. Попробуйте ещё раз.',
  'acc.errPopup': 'Окно Google закрыто или заблокировано',
  'acc.welcome': 'Добро пожаловать!',
  'acc.logout': 'Выйти из аккаунта',
  'acc.logoutConfirm': 'Выйти из аккаунта?',
  'acc.loggedOut': 'Вы вышли из аккаунта',
  'acc.terms': 'Входя, вы соглашаетесь с условиями использования.',
  'acc.guest': 'Гость'
});

const USER_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 20.5c1.4-3.6 4.4-5.5 8-5.5s6.6 1.9 8 5.5"/></svg>';

const readJSON = (key, def = null) => { try { return JSON.parse(localStorage.getItem(key)) ?? def; } catch { return def; } };
const writeJSON = (key, val) => localStorage.setItem(key, JSON.stringify(val));

/* +998901234567 → +998 90 123 45 67 */
function formatPhone(p) {
  const d = String(p || '').replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('998')) {
    return `+998 ${d.slice(3, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}`;
  }
  return p ? '+' + d : '';
}

/* ---------- Qurilma ---------- */

function deviceId() {
  let id = localStorage.getItem(DEVICE_KEY);
  if (!id) {
    id = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    localStorage.setItem(DEVICE_KEY, id);
  }
  return id;
}

const MODEL_KEY = 'dezomax_device_model';
function uaModel(ua) {
  const m = /Android [\d.]+; (?:[a-z]{2}[-_][a-z]{2}; )?([^;)]+?)(?: Build\/[^;)]*)?(?:; wv)?\)/i.exec(ua);
  const v = m ? m[1].trim() : /iPhone/.test(ua) ? 'iPhone' : /iPad/.test(ua) ? 'iPad' : '';
  return v && v !== 'K' && !/^Linux/i.test(v) ? v : '';    // «K» — Chrome yashirgan model
}
function deviceModel() { try { return localStorage.getItem(MODEL_KEY) || uaModel(navigator.userAgent); } catch { return uaModel(navigator.userAgent); } }
const deviceModelReady = (async () => {
  try {
    const h = await navigator.userAgentData?.getHighEntropyValues?.(['model']);
    if (h && h.model) localStorage.setItem(MODEL_KEY, h.model);
  } catch {}
})();

function deviceInfo() {
  const ua = navigator.userAgent;
  // Android ilovasi YouTube uchun o'zini kompyuter brauzeri deb tanishtiradi (DezoMaxApp belgisi bilan)
  if (/DezoMaxApp/.test(ua)) return { id: deviceId(), os: 'Android', app: 'DezoMax App', model: (/DezoMaxApp \(([^)]+)\)/.exec(ua) || [])[1] || deviceModel(), type: 'phone' };
  const os = /Android/i.test(ua) ? 'Android'
    : /iPhone|iPad|iPod/i.test(ua) ? 'iOS'
    : /Windows/i.test(ua) ? 'Windows'
    : /Mac OS/i.test(ua) ? 'macOS'
    : /Linux/i.test(ua) ? 'Linux' : '—';
  const native = !!(window.Capacitor?.isNativePlatform?.());
  const app = native ? 'DezoMax App'
    : /Edg\//.test(ua) ? 'Edge'
    : /OPR\//.test(ua) ? 'Opera'
    : /YaBrowser/.test(ua) ? 'Yandex'
    : /Chrome\//.test(ua) ? 'Chrome'
    : /Firefox\//.test(ua) ? 'Firefox'
    : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  const type = /Mobi|Android|iPhone|iPod/i.test(ua) ? 'phone' : /iPad|Tablet/i.test(ua) ? 'tablet' : 'desktop';
  return { id: deviceId(), os, app, model: type === 'desktop' ? '' : deviceModel(), type };
}

/* ---------- Profil ---------- */

/* Yangi ro'yxatdan o'tgan foydalanuvchiga 7 kun bepul Standart tarif. Muddat tugagach (js/account.js →
   checkPlanExpiry): balans yetsa obuna yana 7 kunga uzayadi (5 000 so'm), yetmasa — Bepul tarifga qaytadi.
   DIQQAT: profil shu qurilmada saqlanadi — sinov muddati hozircha serverda nazorat qilinmaydi. */
const TRIAL = { plan: 'standard', days: 7, price: 5000 };
/* Obuna/tariflar/7 kun bepul — o'chiq (foydalanuvchi so'rovi, 2026-12-04). Qayta yoqish: firebase-config.js'ga `const SUBSCRIPTIONS_ON = true;` */
const SUBS_ON = typeof SUBSCRIPTIONS_ON !== 'undefined' && !!SUBSCRIPTIONS_ON;

function defaultProfile(user) {
  const now = Date.now();
  const trialUntil = now + TRIAL.days * 86400000;
  if (!SUBS_ON || IS_NATIVE) return freeProfile(user, now);   // ilovada balansdan yechiladigan sinov yo'q — obuna faqat Google Play orqali
  return {
    uid: user.uid,
    method: user.method,
    phone: user.phone || '',
    email: user.email || '',
    name: user.name || '',
    createdAt: now,
    balance: 0,
    plan: TRIAL.plan,
    planUntil: trialUntil,
    trial: true,
    billing: { days: TRIAL.days, price: TRIAL.price },     // keyingi to'lov: har 7 kunda 5 000 so'm
    autoRenew: true,
    subscriptions: [{ id: 's' + now, plan: TRIAL.plan, from: now, until: trialUntil, price: 0, trial: true }],
    devices: [],
    promos: [],
    payments: [],
    notifications: [
      { id: 'trial', at: now + 1, read: false,
        title: { uz: '7 kun bepul boshlandi 🎁', ru: '7 дней бесплатно начались 🎁' },
        text: { uz: 'Standart tarifdan 7 kun bepul foydalaning. Keyin har 7 kun uchun 5 000 so‘m — obunani istalgan vaqtda bekor qilish mumkin.',
                ru: 'Пользуйтесь тарифом Стандарт 7 дней бесплатно. Затем 5 000 сум за каждые 7 дней — подписку можно отменить в любой момент.' } },
      { id: 'welcome', at: now, read: false,
        title: { uz: 'DezoMax’ga xush kelibsiz!', ru: 'Добро пожаловать в DezoMax!' },
        text: { uz: 'O‘zbek kinolari, telekanallar va sport — hammasi bir joyda.',
                ru: 'Узбекское кино, телеканалы и спорт — всё в одном месте.' } }
    ],
    settings: { notifyNew: true, notifySport: true, notifyPromo: true, autoplay: true, quality: 'auto' },
    role: null       // 'adult' | 'child' | 'guest' — birinchi kirishda so'raladi (js/role.js)
  };
}

/* Obunasiz profil: Bepul tarif, sinov va to'lov eslatmalarisiz */
function freeProfile(user, now) {
  return {
    uid: user.uid, method: user.method, phone: user.phone || '', email: user.email || '', name: user.name || '',
    createdAt: now, balance: 0, plan: 'free', planUntil: 0, trial: false, autoRenew: false,
    subscriptions: [], devices: [], promos: [], payments: [],
    notifications: [{ id: 'welcome', at: now, read: false,
      title: { uz: 'DezoMax’ga xush kelibsiz!', ru: 'Добро пожаловать в DezoMax!' },
      text: { uz: 'O‘zbek kinolari, telekanallar va sport — hammasi bir joyda.', ru: 'Узбекское кино, телеканалы и спорт — всё в одном месте.' } }],
    settings: { notifyNew: true, notifySport: true, notifyPromo: true, autoplay: true, quality: 'auto' },
    role: null
  };
}

/* Qurilmani profilga yozib qo'yamiz (yoki oxirgi faollik vaqtini yangilaymiz) */
function touchDevice(profile) {
  const info = deviceInfo();
  const list = profile.devices || (profile.devices = []);
  const cur = list.find(d => d.id === info.id);
  if (cur) Object.assign(cur, info, { lastSeen: Date.now() });
  else list.push({ ...info, addedAt: Date.now(), lastSeen: Date.now() });
}

/* ---------- Google orqali kirish ----------
   - Sayt: Google Identity Services — Google'ning rasmiy "Sign in with Google" tugmasi
   - Android ilova: @capgo/capacitor-social-login — telefondagi Google akkaunt tanlash oynasi
   - Demo (GOOGLE_WEB_CLIENT_ID bo'sh): Gmail manzili qo'lda kiritiladi */

const GOOGLE_ID = (typeof GOOGLE_WEB_CLIENT_ID !== 'undefined' && GOOGLE_WEB_CLIENT_ID) || '';
const IS_NATIVE = !!(window.Capacitor?.isNativePlatform?.());

function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.async = true;
    s.onload = resolve;
    s.onerror = () => reject(new Error('load ' + src));
    document.head.appendChild(s);
  });
}

/* Google ID token (JWT) ichidagi ism, email, rasm */
function decodeJwt(token) {
  try {
    const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(atob(part).split('').map(c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''));
    return JSON.parse(json);
  } catch { return {}; }
}

/* ---------- To'lov serveri (server/server.js): balans va Click to'lovlari ---------- */

const PAY_TOKEN_KEY = 'dezomax_pay_token';
const Pay = {
  enabled: () => typeof PAY_API !== 'undefined' && !!PAY_API,
  // Click to'lovlari (balans to'ldirish, tarif sotib olish) — js/firebase-config.js PAYMENTS_ON
  payments() { return this.enabled() && (typeof PAYMENTS_ON === 'undefined' || PAYMENTS_ON); },
  token: () => { try { return localStorage.getItem(PAY_TOKEN_KEY) || ''; } catch { return ''; } },
  hasSession() { return this.enabled() && !!this.token(); },
  clear() { try { localStorage.removeItem(PAY_TOKEN_KEY); } catch {} },

  async _req(method, path, body) {
    const headers = { 'Content-Type': 'application/json' };
    const tk = this.token();
    if (tk) headers.Authorization = 'Bearer ' + tk;
    let r;
    try { r = await fetch(String(PAY_API).replace(/\/+$/, '') + path, { method, headers, body: body ? JSON.stringify(body) : undefined }); }
    catch { throw Object.assign(new Error('network'), { code: 'network' }); }
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) { this.clear(); throw Object.assign(new Error('auth'), { code: 'auth' }); }
    if (!r.ok) throw Object.assign(new Error(j.error || 'xato'), { code: r.status === 402 ? 'funds' : 'server', data: j });
    return j;
  },
  /* Google ID token → server sessiya tokeni (kirishda bir marta) */
  async login(idToken) {
    await deviceModelReady;
    const j = await this._req('POST', '/api/login', { idToken, device: deviceInfo() });
    try { localStorage.setItem(PAY_TOKEN_KEY, j.token); } catch {}
    return j;
  },
  me() { return this._req('GET', '/api/me'); },
  /* Qurilmalar serverda saqlanadi — telefon kompyuterni, kompyuter telefonni ko'radi */
  async devices() { await deviceModelReady; return this._req('POST', '/api/device', { device: deviceInfo() }).then(j => j.devices || []); },
  removeDevice(id) { return this._req('POST', '/api/devices/remove', { id }).then(j => j.devices || []); },
  order(amount) { return this._req('POST', '/api/order', { amount }); },
  spend(amount, plan, days) { return this._req('POST', '/api/spend', { amount, kind: 'plan', plan, days }); },
  /* Google Play obunasi: xariddan keyin server Google'dan tekshiradi (server.js → /api/play/verify) */
  playVerify(productId, purchaseToken) { return this._req('POST', '/api/play/verify', { productId, purchaseToken }); },
  playSync() { return this._req('POST', '/api/play/sync'); },
  /* Promokod (serverda): to'g'ri bo'lsa «Reklamasiz» tarifi N kunga. Xato kodlari: 404 — yo'q, 409 — ishlatilgan, 410 — tugagan, 429 — ko'p urinish */
  promoRedeem(code) { return this._req('POST', '/api/promo/redeem', { code }); }
};

/* ---------- Promokod tarifi: server holati profilga yoziladi (reklamani o'chirish profildan o'qiladi, js/ads.js adFree) ---------- */
const Promo = {
  /* me — Pay.me() javobi. Profil o'zgargan bo'lsa true. Google Play obunasi bor bo'lsa unga tegmaydi */
  apply(profile, me) {
    if (!profile || !me) return false;
    const pr = me.promo || {};
    if (profile.planSource === 'google_play' && profile.planUntil > Date.now()) return false;
    if (pr.plan && pr.until > Date.now()) {
      const changed = profile.plan !== pr.plan || profile.planUntil !== pr.until || profile.planSource !== 'promo';
      Object.assign(profile, { plan: pr.plan, planUntil: pr.until, planSource: 'promo', autoRenew: false });
      return changed;
    }
    if (profile.planSource === 'promo') {                       // promokod muddati tugagan
      Object.assign(profile, { plan: 'free', planUntil: null, planSource: null });
      return true;
    }
    return false;
  },
  async sync(profile) {
    if (!profile || !Pay.hasSession()) return false;
    let me;
    try { me = await Pay.me(); } catch { return false; }
    const changed = this.apply(profile, me);
    if (changed) await Auth.saveProfile(profile);
    return changed;
  }
};

/* ---------- Google Play Billing (ilovada tarif obunasi, 2026-11-27) ----------
   Ilovada (1.10.0+, BillingPlugin.java) pullik tarif Google Play orqali sotiladi — Play qoidasi shuni talab qiladi.
   Saytda va eski ilovalarda — avvalgidek (Click balansi). Tarifning haqiqiy holati serverda (Google'dan tekshirilgan). */
const PlayBilling = {
  PRODUCTS: { standard: 'dezomax_standard', premium: 'dezomax_premium' },
  plugin: () => (IS_NATIVE && window.Capacitor?.Plugins?.DezoBilling) || null,
  available() { return !!this.plugin() && Pay.enabled(); },
  manageUrl: product => 'https://play.google.com/store/account/subscriptions?package=uz.dezomax.app' + (product ? '&sku=' + product : ''),

  /* {standard: {monthly: '29 000 UZS', yearly: '…'}, …} — narx Google'dan (valyuta va soliq bilan) */
  async prices() {
    const pl = this.plugin();
    if (!pl) return null;
    try {
      const { products } = await pl.products({ ids: Object.values(this.PRODUCTS) });
      const out = {};
      for (const pr of products || []) {
        const plan = Object.keys(this.PRODUCTS).find(k => this.PRODUCTS[k] === pr.id);
        if (plan) out[plan] = Object.fromEntries((pr.plans || []).map(x => [x.basePlan, x.price]));
      }
      return Object.keys(out).length ? out : null;
    } catch { return null; }
  },

  /* Server javobini profilga yozish. O'zgargan bo'lsa — true */
  apply(profile, st) {
    if (!profile || !st) return false;
    if (st.plan) {
      const changed = profile.plan !== st.plan || profile.planUntil !== st.until || profile.planSource !== 'google_play';
      Object.assign(profile, { plan: st.plan, planUntil: st.until, planSource: 'google_play', autoRenew: false });   // uzaytirishni Google o'zi qiladi
      return changed;
    }
    if (profile.planSource === 'google_play') {               // Google'da bekor qilingan yoki muddati tugagan
      Object.assign(profile, { plan: 'free', planUntil: null, planSource: null });
      return true;
    }
    return false;
  },

  /* Sahifa ochilganda: Google'dagi holatni olish + to'lovdan keyin server tasdiqlay olmagan xaridlarni qayta yuborish */
  async sync(profile) {
    if (!profile || !Pay.hasSession()) return false;
    let st = null;
    try { st = await Pay.playSync(); } catch { return false; }
    const pl = this.plugin();
    if (pl) {
      try {
        const { purchases } = await pl.owned();
        for (const p of purchases || []) if (!p.acknowledged) { try { st = await Pay.playVerify(p.productId, p.purchaseToken); } catch {} }
      } catch {}
    }
    const changed = this.apply(profile, st);
    if (changed) await Auth.saveProfile(profile);
    return changed;
  }
};

const Auth = {
  mode: GOOGLE_ID ? 'google' : 'demo',
  native: IS_NATIVE,

  user() { return readJSON(AUTH_USER_KEY); },
  lastAccount() {
    const last = readJSON(AUTH_LAST_KEY);
    return last && last.method === 'google' ? last : null;     // eski telefon raqamli yozuvlar e'tiborga olinmaydi
  },

  /* Sayt: Google tugmasini chizish. onUser(user) — muvaffaqiyatli kirganda */
  async renderGoogleButton(el, onUser, onError, look = {}) {
    if (!GOOGLE_ID || IS_NATIVE) return false;
    await loadScript('https://accounts.google.com/gsi/client');
    google.accounts.id.initialize({
      client_id: GOOGLE_ID,
      ux_mode: 'popup',
      // shu qurilmada avval kirgan va o'zi chiqmagan bo'lsa — Google o'zi kiritadi
      auto_select: !!this.lastAccount() && !localStorage.getItem(AUTH_OUT_KEY),
      use_fedcm_for_prompt: true,
      callback: async resp => {
        try {
          const p = decodeJwt(resp.credential);
          if (!p.email) throw new Error('no email');
          onUser(await this._finish({ uid: 'google_' + p.sub, method: 'google', email: p.email, name: p.name || '', photo: p.picture || '' }, resp.credential));
        } catch (e) { onError && onError(e); }
      }
    });
    google.accounts.id.renderButton(el, {
      theme: look.theme || 'filled_black', size: 'large', shape: 'pill', text: look.text || 'continue_with',
      width: Math.min(400, Math.max(200, el.clientWidth || 300)),
      locale: LANG === 'ru' ? 'ru' : 'uz'
    });
    if (!this.user()) google.accounts.id.prompt();     // bir bosishda kirish (One Tap)
    return true;
  },

  /* Ilova: telefondagi Google akkauntlardan tanlash. Demo: opts = { email, name } */
  async signInGoogle(opts = {}) {
    if (!GOOGLE_ID) {
      const email = String(opts.email || '').trim().toLowerCase();
      return this._finish({ uid: 'google_' + email.replace(/[^a-z0-9]/g, '_'), method: 'google', email, name: opts.name || email.split('@')[0] });
    }
    const SL = window.Capacitor?.Plugins?.SocialLogin;
    if (!SL) throw Object.assign(new Error('plugin'), { code: 'plugin' });
    if (!this._slReady) {
      await SL.initialize({ google: { webClientId: GOOGLE_ID } });
      this._slReady = true;
    }
    // scopes BERILMAYDI: plagin qo'shimcha scope uchun MainActivity o'zgartirishni talab qiladi,
    // ism, email va rasm esa Google ID token ichida baribir keladi
    const res = await SL.login({ provider: 'google', options: {} });
    const r = res.result || {};
    const p = r.profile || {};
    const jwt = r.idToken ? decodeJwt(r.idToken) : {};
    const email = p.email || jwt.email;
    if (!email) throw new Error('no email');
    return this._finish({
      uid: 'google_' + (p.id || jwt.sub || email),
      method: 'google', email,
      name: p.name || jwt.name || '',
      photo: p.imageUrl || jwt.picture || ''
    }, r.idToken);
  },

  async _finish(user, idToken) {
    user.at = Date.now();
    // to'lov serveriga kirish (balans, Click). Server o'chiq/yo'q bo'lsa — sayt baribir ishlayveradi
    Pay.lastError = '';
    if (Pay.enabled() && !idToken) Pay.lastError = 'Google token kelmadi';
    if (Pay.enabled() && idToken) { try { await Pay.login(idToken); } catch (e) { Pay.lastError = e.message || String(e); console.warn('pay login', e.message); } }
    writeJSON(AUTH_USER_KEY, user);
    localStorage.removeItem(AUTH_OUT_KEY);
    // keyingi safar tezkor kirish uchun Google akkaunt eslab qolinadi
    writeJSON(AUTH_LAST_KEY, { method: 'google', email: user.email, name: user.name || '', photo: user.photo || '' });

    const profile = await this.loadProfile(user);
    ['email', 'name', 'photo'].forEach(k => { if (user[k]) profile[k] = user[k]; });
    profile.method = 'google';
    touchDevice(profile);
    await this.saveProfile(profile);
    renderAccountButtons();
    return user;
  },

  async signOut() {
    try {
      if (IS_NATIVE && GOOGLE_ID) await window.Capacitor.Plugins.SocialLogin?.logout({ provider: 'google' });
      else if (window.google?.accounts?.id) google.accounts.id.disableAutoSelect();
    } catch {}
    localStorage.removeItem(AUTH_USER_KEY);
    localStorage.setItem(AUTH_OUT_KEY, '1');           // o'zi chiqdi — avtomatik qayta kiritilmaydi
    Pay.clear();
    renderAccountButtons();
  },

  /* Profil shu qurilmada saqlanadi (server ulanmagan) */
  async loadProfile(user = this.user()) {
    if (!user) return null;
    return Object.assign(defaultProfile(user), readJSON(PROFILE_KEY(user.uid)) || {});
  },

  async saveProfile(profile) {
    writeJSON(PROFILE_KEY(profile.uid), profile);
    document.dispatchEvent(new CustomEvent('profilechange', { detail: profile }));
  }
};

/* ---------- Header: akkaunt tugmasi ---------- */

function accountLabel(u) {
  if (!u) return t('acc.login');
  return u.name || u.email || formatPhone(u.phone);
}

function avatarHTML(u, cls = 'avatar') {
  if (!u) return `<span class="${cls} is-guest">${USER_ICON}</span>`;
  // kirishda tanlangan personaj (Kattalar / Bolalar / Mehmon — js/role.js) — uning rasmi
  const role = (readJSON(PROFILE_KEY(u.uid)) || {}).role;
  if (/^(adult|child|guest)$/.test(role || '')) return `<span class="${cls} is-role role-pick-c-${role}"><img src="images/role/${role}.webp" alt=""></span>`;
  if (u.photo) return `<span class="${cls}"><img src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer"></span>`;
  const src = u.name || u.email || '';
  const letter = src ? src.trim()[0].toUpperCase() : '';
  return `<span class="${cls}">${letter ? esc(letter) : USER_ICON}</span>`;
}

function renderAccountButtons() {
  const u = Auth.user();
  document.querySelectorAll('[data-account-btn]').forEach(a => {
    a.innerHTML = avatarHTML(u, 'avatar avatar-sm');
    a.classList.toggle('is-in', !!u);
    a.title = accountLabel(u);
    a.setAttribute('aria-label', t('nav.account'));
    if (location.pathname.endsWith('account.html')) a.classList.add('is-active');
  });
}

const DEVICE_PING_KEY = 'dezomax_device_ping';
async function pingDevice() {
  if (!Auth.user() || !Pay.hasSession()) return;
  try { if (Date.now() - Number(localStorage.getItem(DEVICE_PING_KEY) || 0) < 60000) return; } catch {}
  try {
    await Pay.devices();
    try { localStorage.setItem(DEVICE_PING_KEY, String(Date.now())); } catch {}
  } catch (e) {
    if (e.code === 'auth') { await Auth.signOut(); if (location.pathname.endsWith('account.html')) location.reload(); }
  }
}
setTimeout(pingDevice, 2500);

/* Promokod tarifi boshqa qurilmada yoqilgan yoki muddati tugagan bo'lsa — har sahifada emas, 10 daqiqada bir marta tekshiriladi */
const PROMO_SYNC_KEY = 'dezomax_promo_sync';
async function syncPromo() {
  const u = Auth.user();
  if (!u || !Pay.hasSession()) return;
  try { if (Date.now() - Number(localStorage.getItem(PROMO_SYNC_KEY) || 0) < 600000) return; } catch {}
  try {
    const p = await Auth.loadProfile(u);
    try { localStorage.setItem(PROMO_SYNC_KEY, String(Date.now())); } catch {}
    await Promo.sync(p);                  // o'zgarsa — saveProfile 'profilechange' yuboradi (reklama darhol yo'qoladi)
  } catch {}
}
setTimeout(syncPromo, 4000);

document.addEventListener('DOMContentLoaded', renderAccountButtons);
if (document.readyState !== 'loading') renderAccountButtons();
document.addEventListener('langchange', renderAccountButtons);
// personaj tanlanganda yoki profil o'zgarganda — tepadagi va pastki menyudagi rasm darhol yangilanadi
document.addEventListener('profilechange', () => {
  renderAccountButtons();
  if (typeof renderTabbar === 'function' && document.querySelector('.tabbar')) renderTabbar();
});
