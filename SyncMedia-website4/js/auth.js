// Sign-in state for every page (Google SSO, see api/auth/*).
// - Signed out, every way in goes to the full login page (login.html), which returns to where the
//   visitor was: the header "Log In" button, Enter in the header search, picking a brand suggestion
//   (returns to that brand's page), and the "Log in" button on the locked brand page.
// - Once signed in, "Log In" becomes an account menu and search works normally.
// - Pages with <body data-auth-required="Feature name"> are hidden behind a sign-in card.
// Other scripts can read window.SM_AUTH.user (null when signed out), await SM_AUTH.ready, and call
// SM_AUTH.prompt(label, next) to send the visitor to the login page.
(function () {
  var A = window.SM_AUTH = { user: null, checked: false, config: {} };

  A.logout = function () {
    return fetch('/api/auth/logout', { method: 'POST', credentials: 'same-origin' })
      .catch(function () {}).then(function () { location.reload(); });
  };

  var css = document.createElement('style');
  css.textContent =
    'body[data-auth-required]:not(.sm-authed) main{visibility:hidden}' +
    'main[hidden]{display:none !important}' +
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

  // ---------- login page ----------
  // Every "log in" path goes to the full login page, which returns to `next` after signing in.
  function here() { return location.pathname.replace(/^\//, '') + location.search + location.hash.replace(/^#login$/, ''); }
  function loginUrl(next) {
    var n = next || here();
    return 'login.html' + (n ? '?next=' + encodeURIComponent(n) : '');
  }
  function openLogin(next) { location.href = loginUrl(next); }
  A.loginUrl = loginUrl;
  // label is kept for callers like brand-search.js (prompt(name, url)); only `next` matters now
  A.prompt = function (label, next) { openLogin(next); };

  // ---------- header search ----------
  // Signed out: typing and brand suggestions work, but Enter (or picking a suggestion, see
  // brand-search.js) goes to the login page. The leaderboard table doesn't filter until sign-in.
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
      if (A.checked) openLogin(); else A.ready.then(function () { if (!A.user) openLogin(); else form.requestSubmit(); });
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
    if (btn) btn.href = loginUrl();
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
      '<a href="' + esc(loginUrl()) + '">Log in</a></div>';
    main.parentNode.insertBefore(wall, main);
    main.hidden = true; // hidden, not removed: the page's own scripts (chart redraw on resize) still use it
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
        document.dispatchEvent(new CustomEvent('sm-auth', { detail: A.user }));
        return A;
      });
  }
  A.ready = new Promise(function (res) {
    function go() { start(); A.ready.then(res); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  });
})();
