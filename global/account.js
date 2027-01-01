/* Dezo Global — Google orqali kirish. Ma'lumot shu qurilmada saqlanadi (serverga yuborilmaydi).
   DezoMax akkaunt holatiga tegmaydi: alohida kalit (dzg_user). */
(() => {
  const $ = id => document.getElementById(id);
  const KEY = 'dzg_user';
  const dlg = $('account'), btn = $('accBtn');
  const ICON = btn.innerHTML;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const user = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  const photo = u => /^https:\/\//.test(u.photo || '') ? `<img src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer">` : `<b>${esc((u.name || u.email || '?')[0].toUpperCase())}</b>`;
  const saved = () => { try { return (JSON.parse(localStorage.getItem('dzg_saved')) || []).length; } catch (e) { return 0; } };

  function claims(jwt) {
    const p = jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(decodeURIComponent([...atob(p)].map(c => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join('')));
  }
  function paintButton() {
    const u = user();
    btn.innerHTML = u ? photo(u) : ICON;
    btn.setAttribute('aria-label', u ? 'Your account' : 'Sign in');
  }
  function google_() {
    return new Promise((ok, no) => {
      if (window.google?.accounts?.id) return ok();
      const s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.onload = ok; s.onerror = () => { s.remove(); no(new Error('load')); };
      document.head.appendChild(s);
    });
  }
  async function paint() {
    const u = user(), box = $('accBody');
    if (u) {
      box.innerHTML = `<span class="g-ava">${photo(u)}</span><h3>${esc(u.name || 'Movie lover')}</h3><p>${esc(u.email)}</p><p>${saved()} saved on this device</p>
        <a class="h5-btn is-green" href="#" data-tab="saved" id="accSaved">My saved films</a><button type="button" class="h5-btn is-soft" id="accOut">Sign out</button>`;
      $('accSaved').addEventListener('click', () => dlg.close());
      $('accOut').addEventListener('click', () => { localStorage.removeItem(KEY); window.google?.accounts?.id?.disableAutoSelect(); paintButton(); paint(); });
      return;
    }
    box.innerHTML = '<h3>Sign in</h3><p>Use your Google account. Your profile and saved films stay on this device.</p><div id="gBtn"></div><p class="g-note" id="gErr" hidden></p>';
    try {
      await google_();
      google.accounts.id.initialize({
        client_id: GOOGLE_WEB_CLIENT_ID,
        callback: r => {
          const p = claims(r.credential);
          if (!p.email) return;
          localStorage.setItem(KEY, JSON.stringify({ email: p.email, name: p.name || '', photo: p.picture || '' }));
          paintButton(); paint();
        }
      });
      google.accounts.id.renderButton($('gBtn'), { theme: 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', locale: 'en', width: 260 });
    } catch (e) {
      const err = $('gErr');
      if (err) { err.textContent = 'Could not reach Google. Check your connection.'; err.hidden = false; }
    }
  }
  btn.addEventListener('click', () => { dlg.showModal(); paint(); });
  $('accClose').addEventListener('click', () => dlg.close());
  paintButton();
})();
