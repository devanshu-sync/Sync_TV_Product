// Sign-in state for every page (Google SSO, see api/auth/*).
// - One small login popup (over a blurred page) with "Continue with Google" inside it. It opens from:
//   the header "Log In" button, Enter in the header search, picking a brand suggestion, and the
//   locked brand page.
// - Once signed in, "Log In" becomes an account menu and search works normally.
// - Pages with <body data-auth-required="Feature name"> are hidden behind a sign-in card.
// Other scripts can read window.SM_AUTH.user (null when signed out), await SM_AUTH.ready, and call
// SM_AUTH.prompt(label, next) to open the popup.
(function () {
  var A = window.SM_AUTH = { user: null, checked: false, config: {} };

  A.logout = function () {
    return fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' })
      .catch(function () {}).then(function () { location.reload(); });
  };

  var css = document.createElement('style');
  css.textContent =
    'body[data-auth-required]:not(.sm-authed) main{visibility:hidden}' +
    '.sm-modal{position:fixed;inset:0;z-index:100;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(15,27,61,.35);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);animation:sm-fade .18s ease-out}' +
    '.sm-modal[hidden]{display:none}' +
    '@keyframes sm-fade{from{opacity:0}to{opacity:1}}' +
    '@keyframes sm-pop{from{opacity:0;transform:translateY(8px) scale(.98)}to{opacity:1;transform:none}}' +
    '.sm-modal .box{position:relative;overflow:hidden;width:min(400px,100%);box-sizing:border-box;padding:0 28px 22px;background:#FFFFFF;border-radius:16px;box-shadow:0 24px 60px rgba(15,27,61,.28);text-align:center;font-family:Rubik,system-ui,sans-serif;color:#0F1B3D;animation:sm-pop .2s ease-out}' +
    '.sm-modal .photo{position:relative;height:170px;margin:0 -28px 18px;background:#0F1B3D url(images/family-tv.jpg) 72% 30%/cover no-repeat}' +
    '.sm-modal .photo::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,24,64,.55) 0%,rgba(8,24,64,.05) 45%,rgba(255,255,255,0) 70%,#FFFFFF 100%)}' +
    '.sm-modal .logo{position:absolute;z-index:1;top:18px;left:22px;height:26px;width:auto;display:block}' +
    '.sm-modal h2{margin:0;font-size:22px;font-weight:700;line-height:1.3}' +
    '.sm-modal .sub{margin:2px 0 0;font-size:17px;color:#34405A}' +
    '.sm-modal .ctx{margin:12px 0 0;font-size:14px;line-height:1.5;color:#5A6680}' +
    '.sm-modal .ctx q{font-weight:600;color:#0F1B3D}' +
    '.sm-modal .gsi{display:flex;justify-content:center;min-height:44px;margin-top:22px}' +
    '.sm-modal .dev{display:flex;width:100%;align-items:center;justify-content:center;padding:12px 20px;border:1px solid #C9D3E6;border-radius:999px;background:#FFFFFF;font:600 15px Rubik,system-ui,sans-serif;color:#0F1B3D;cursor:pointer}' +
    '.sm-modal .dev:hover{border-color:#1F5FD6}' +
    '.sm-modal .msg:empty{display:none}' +
    '.sm-modal .msg{margin-top:12px;padding:10px 12px;border-radius:10px;font-size:13px;line-height:1.5;text-align:left}' +
    '.sm-modal .msg.warn{background:#FFF7E6;border:1px solid #F5D9A1;color:#6B4A00}' +
    '.sm-modal .msg.err{background:#FDEDEE;border:1px solid #F3C2C6;color:#9B1C2A}' +
    '.sm-modal .msg code{font-family:ui-monospace,Menlo,monospace;font-size:12px}' +
    '.sm-modal .busy{margin-top:12px;font-size:14px;color:#5A6680}' +
    '.sm-modal .fine{margin:18px 0 0;font-size:12px;color:#7A8499}' +
    '.sm-modal .x{position:absolute;z-index:2;top:12px;right:12px;width:34px;height:34px;border:0;border-radius:50%;background:rgba(255,255,255,.9);cursor:pointer;display:flex;align-items:center;justify-content:center}' +
    '.sm-modal .x:hover{background:#FFFFFF}' +
    'body.sm-noscroll{overflow:hidden}' +
    '.sm-acct{position:relative;text-transform:none;letter-spacing:0}' +
    '.sm-acct>button{display:inline-flex;align-items:center;gap:10px;padding:6px 14px 6px 6px;border:1px solid #D5DEEE;border-radius:999px;background:#FFFFFF;font:600 15px Rubik,system-ui,sans-serif;color:#0F1B3D;cursor:pointer}' +
    '.sm-acct>button:hover{border-color:#1F5FD6}' +
    '.sm-av{width:34px;height:34px;border-radius:50%;object-fit:cover;flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;background:#1F5FD6;color:#FFFFFF;font-weight:700;font-size:15px}' +
    '.sm-menu{position:absolute;right:0;top:calc(100% + 8px);z-index:45;min-width:240px;padding:8px;background:#FFFFFF;border:1px solid #E2E8F2;border-radius:12px;box-shadow:0 12px 32px rgba(15,27,61,.16);font-family:Rubik,system-ui,sans-serif}' +
    '.sm-menu[hidden]{display:none}' +
    '.sm-menu .who{padding:8px 12px 10px;border-bottom:1px solid #EEF2F8;margin-bottom:6px}' +
    '.sm-menu .who b{display:block;font-size:15px;color:#0F1B3D}.sm-menu .who span{font-size:13px;color:#5A6680;word-break:break-all}' +
    '.sm-menu button{display:block;width:100%;text-align:left;padding:10px 12px;border:0;border-radius:8px;background:none;font:500 15px Rubik,system-ui,sans-serif;color:#0F1B3D;cursor:pointer}' +
    '.sm-menu button:hover{background:#E3ECFB}' +
    '.sm-wall{display:flex;justify-content:center;padding:96px 20px 120px;font-family:Rubik,system-ui,sans-serif}' +
    '.sm-wall .card{max-width:460px;text-align:center;padding:40px 36px;border:1px solid #E2E8F2;border-radius:16px;box-shadow:0 12px 32px rgba(15,27,61,.08);background:#FFFFFF}' +
    '.sm-wall .ic{width:56px;height:56px;margin:0 auto 18px;border-radius:50%;background:#E3ECFB;display:flex;align-items:center;justify-content:center}' +
    '.sm-wall h2{margin:0 0 10px;font-size:26px;color:#0F1B3D}' +
    '.sm-wall p{margin:0 0 24px;font-size:16px;line-height:1.55;color:#34405A}' +
    '.sm-wall a{display:inline-flex;padding:12px 34px;border-radius:999px;background:#1F5FD6;color:#FFFFFF;font-weight:700;font-size:17px}' +
    '.sm-wall a:hover{background:#1747A6;color:#FFFFFF}';
  document.head.appendChild(css);

  var LOCK = '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#1F5FD6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg>';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ---------- the login popup ----------
  var modal, lastFocus, nextUrl = null, gsiLoaded = null;
  function buildModal() {
    modal = document.createElement('div');
    modal.className = 'sm-modal';
    modal.hidden = true;
    modal.innerHTML = '<div class="box" role="dialog" aria-modal="true" aria-labelledby="sm-modal-h">' +
      '<button type="button" class="x" aria-label="Close"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#5A6680" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></button>' +
      '<div class="photo"><img class="logo" src="images/sync-logo-white.png" alt="SYNC"></div>' +
      '<h2 id="sm-modal-h">Welcome to SyncMedia</h2>' +
      '<p class="sub">Please log in to continue</p>' +
      '<p class="ctx" hidden></p>' +
      '<div class="gsi" aria-live="polite"></div>' +
      '<div class="busy" role="status" hidden>Signing you in…</div>' +
      '<div class="msg" role="alert"></div>' +
      '<p class="fine">We use your Google name and email to sign you in and keep a short log of sign-ins.</p></div>';
    document.body.appendChild(modal);
    modal.querySelector('.x').addEventListener('click', closeLogin);
    modal.addEventListener('mousedown', function (e) { if (e.target === modal) closeLogin(); });
    modal.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); closeLogin(); }
      else if (e.key === 'Tab') { // keep focus inside the popup
        var f = modal.querySelectorAll('button,[tabindex="0"],iframe'), first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }
  function note(kind, html) { var m = modal.querySelector('.msg'); m.className = 'msg' + (kind ? ' ' + kind : ''); m.innerHTML = html || ''; }
  function busy(on) { modal.querySelector('.busy').hidden = !on; }

  function signedIn() {
    if (nextUrl) location.href = nextUrl; else location.reload();
  }
  function post(url, body) {
    busy(true); note();
    return fetch(url, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok) throw new Error(d.error || 'Login failed.'); }); })
      .then(signedIn)
      .catch(function (e) { busy(false); note('err', esc(e.message)); });
  }

  function loadGoogle(clientId) {
    if (gsiLoaded) return gsiLoaded;
    gsiLoaded = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client';
      s.async = true;
      s.onload = function () {
        window.google.accounts.id.initialize({
          client_id: clientId, ux_mode: 'popup', auto_select: false,
          callback: function (r) {
            if (!r.credential) return note('err', 'Google did not return a sign-in credential.');
            post('/api/auth/google', { credential: r.credential });
          }
        });
        res();
      };
      s.onerror = function () { gsiLoaded = null; rej(); };
      document.head.appendChild(s);
    });
    return gsiLoaded;
  }
  function renderSignIn() {
    var box = modal.querySelector('.gsi');
    var c = A.config;
    note(); busy(false);
    if (c.clientId) {
      if (box.firstChild && box.dataset.kind === 'google') return; // already rendered
      box.innerHTML = ''; box.dataset.kind = 'google';
      loadGoogle(c.clientId).then(function () {
        window.google.accounts.id.renderButton(box, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', width: 300, logo_alignment: 'left' });
      }, function () { box.dataset.kind = ''; note('err', 'Could not load Google sign-in. Check your connection and try again.'); });
    } else if (c.devLogin) {
      if (box.dataset.kind !== 'dev') {
        box.dataset.kind = 'dev';
        box.innerHTML = '<button type="button" class="dev">Continue in dev mode →</button>';
        box.querySelector('button').addEventListener('click', function () { post('/api/auth/dev-login'); });
      }
      note('warn', 'Google sign-in isn\'t set up on this machine, so this local-only button stands in. Set <code>GOOGLE_CLIENT_ID</code> in <code>.env.local</code> for real Google sign-in.');
    } else if (A.checked && !c.clientId) {
      box.innerHTML = ''; box.dataset.kind = '';
      note('err', 'Sign-in isn\'t available right now. Please try again later.');
    }
  }

  // label: what the visitor was after (shown as context); next: page to open after signing in
  function openLogin(label, next) {
    if (!modal) buildModal();
    nextUrl = next || null;
    var ctx = modal.querySelector('.ctx');
    ctx.hidden = !label;
    ctx.innerHTML = label ? 'to see results for <q>' + esc(label) + '</q>' : '';
    lastFocus = document.activeElement;
    if (lastFocus && lastFocus.blur) lastFocus.blur();
    modal.hidden = false;
    document.body.classList.add('sm-noscroll');
    modal.querySelector('.x').focus();
    if (A.checked) renderSignIn(); else A.ready.then(function () { if (A.user) { closeLogin(); signedIn(); } else renderSignIn(); });
  }
  function closeLogin() {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('sm-noscroll');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  A.prompt = openLogin;

  // ---------- header search ----------
  // Signed out: typing and brand suggestions work, but Enter (or picking a suggestion, see
  // brand-search.js) opens the login popup. The leaderboard table doesn't filter until sign-in.
  var input;
  function setupSearch() {
    input = document.querySelector('input[type="search"][id^="ad-search"]');
    if (!input || !input.form) return;
    var form = input.form;
    form.addEventListener('submit', function (e) {
      if (A.user) return;
      e.preventDefault(); e.stopImmediatePropagation(); // runs before the page's own submit handlers
      var q = input.value.trim();
      if (!q) return;
      if (A.checked) openLogin(q); else A.ready.then(function () { if (!A.user) openLogin(q); else form.requestSubmit(); });
    }, true);
  }
  function unlockSearch() {
    if (!input) return;
    if (input.value) input.dispatchEvent(new Event('input')); // apply what was typed before we knew
    else if (document.activeElement === input) input.dispatchEvent(new Event('focus'));
  }

  // ---------- header Log In button / account menu ----------
  function setupLoginButton() {
    var btn = document.getElementById('sm-login');
    if (btn) btn.addEventListener('click', function (e) { if (!A.user) { e.preventDefault(); openLogin(); } });
  }
  function renderAccount() {
    var btn = document.getElementById('sm-login');
    if (!btn || !A.user) return;
    var u = A.user, first = (u.name || u.email).split(' ')[0];
    var av = u.picture
      ? '<img class="sm-av" src="' + esc(u.picture) + '" alt="" referrerpolicy="no-referrer">'
      : '<span class="sm-av" aria-hidden="true">' + esc(first.charAt(0).toUpperCase()) + '</span>';
    var box = document.createElement('div');
    box.className = 'sm-acct';
    box.innerHTML = '<button type="button" aria-haspopup="menu" aria-expanded="false" aria-controls="sm-menu">' + av + '<span>' + esc(first) + '</span>' +
      '<svg width="12" height="7" viewBox="0 0 12 7" aria-hidden="true"><path d="M0 0h12L6 7z" fill="#5A6680"></path></svg></button>' +
      '<div class="sm-menu" id="sm-menu" role="menu" hidden><div class="who"><b>' + esc(u.name) + '</b><span>' + esc(u.email) + '</span></div>' +
      '<button type="button" role="menuitem" data-logout>Log out</button></div>';
    btn.replaceWith(box);
    var toggle = box.querySelector('button'), menu = box.querySelector('.sm-menu');
    function set(open) { menu.hidden = !open; toggle.setAttribute('aria-expanded', String(open)); }
    toggle.addEventListener('click', function () { set(menu.hidden); });
    box.querySelector('[data-logout]').addEventListener('click', A.logout);
    document.addEventListener('mousedown', function (e) { if (!box.contains(e.target)) set(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') set(false); });
  }

  // ---------- whole-page gate (brand analytics) ----------
  function renderWall() {
    var feature = document.body.getAttribute('data-auth-required');
    if (feature === null) return;
    if (A.user) { document.body.classList.add('sm-authed'); return; }
    var main = document.querySelector('main');
    if (!main) return;
    var wall = document.createElement('section');
    wall.className = 'sm-wall';
    wall.innerHTML = '<div class="card"><div class="ic">' + LOCK + '</div>' +
      '<h2>Log in to access ' + esc(feature || 'this feature') + '</h2>' +
      '<p>Sign in with your Google account to see daily TV spots, channels and creatives for every brand.</p>' +
      '<a href="login.html">Log in</a></div>';
    wall.querySelector('a').addEventListener('click', function (e) { e.preventDefault(); openLogin(); });
    main.parentNode.insertBefore(wall, main);
    main.remove(); // nothing on the page reads it once we've decided the visitor is signed out
    openLogin();
  }

  function start() {
    setupSearch();
    setupLoginButton();
    A.ready = fetch('/api/auth/session', { credentials: 'same-origin', cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .catch(function () { return {}; })
      .then(function (d) {
        A.config = d || {};
        A.user = (d && d.user) || null;
        A.checked = true;
        if (A.user) unlockSearch();
        renderAccount();
        renderWall();
        if (modal && !modal.hidden && !A.user) renderSignIn();
        document.dispatchEvent(new CustomEvent('sm-auth', { detail: A.user }));
        return A;
      });
  }
  A.ready = new Promise(function (res) {
    function go() { start(); A.ready.then(res); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  });
})();
