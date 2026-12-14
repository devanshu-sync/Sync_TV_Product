// Sign-in state for every page (Google SSO, see api/auth/*).
// - Signed out, the header "Log In" button and Enter in the header search go to the full login page
//   (login.html), which returns to where the visitor was.
// - Picking a brand suggestion opens that brand's page; signed out it shows blurred behind a lock
//   popup whose orange "Continue" button goes to the login page.
// - Once signed in, "Log In" becomes an account menu and search works normally.
// - Pages with <body data-auth-required="Feature name"> get that blur + lock popup when signed out.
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
    // signed out (and until we know): the page shows, blurred and not clickable, behind the lock popup
    'body[data-auth-required]:not(.sm-authed) main{filter:blur(7px);pointer-events:none;user-select:none}' +
    'body.sm-locked{overflow:hidden}' +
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
    '.sm-lock{position:fixed;inset:0;z-index:60;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(15,27,61,.28);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);font-family:Rubik,system-ui,sans-serif;animation:sm-in .2s ease-out}' +
    '.sm-lock .card{box-sizing:border-box;position:relative;width:min(440px,100%);text-align:center;padding:40px 36px 36px;border-radius:12px;overflow:hidden;isolation:isolate;background:#F5F6F8;box-shadow:0 24px 60px rgba(15,27,61,.25)}' +
    // the sky-and-hill illustration sits faintly behind the popup's content
    '.sm-lock .card::before{content:"";position:absolute;inset:0;z-index:-1;background:url(images/lock-bg.jpg) center 62%/cover no-repeat;opacity:.38}' +
    '.sm-lock .x{position:absolute;top:18px;right:18px;width:40px;height:40px;display:flex;align-items:center;justify-content:center;border-radius:50%;color:#A3A9B4}' +
    '.sm-lock .x:hover{background:#E6E8EC;color:#5A6680}' +
    '.sm-lock .art{display:block;width:132px;height:auto;margin:0 auto 22px}' +
    '.sm-lock h2{margin:0 0 10px;font-size:27px;font-weight:700;color:#2E3138}' +
    '.sm-lock p{margin:0 auto 28px;max-width:330px;font-size:15px;line-height:1.55;color:#6B7280}' +
    '.sm-lock .go{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:min(300px,100%);padding:16px 24px;border-radius:999px;background:#E35D0B;color:#FFFFFF;font-weight:700;font-size:19px;box-shadow:0 10px 22px rgba(227,93,11,.3)}' +
    '.sm-lock .go:hover{background:#C44F07;color:#FFFFFF}' +
    '.sm-lock .go:focus-visible{outline:3px solid #2E3138;outline-offset:3px}' +
    '@keyframes sm-in{from{opacity:0}to{opacity:1}}';
  document.head.appendChild(css);

  // padlock with a key on its ring, for the lock popup
  var LOCK_ART = '<svg class="art" viewBox="0 0 140 130" aria-hidden="true">' +
    '<path d="M38 58V38a28 28 0 0 1 56 0v20" fill="none" stroke="#A9D8F5" stroke-width="12" stroke-linecap="round"/>' +
    '<ellipse cx="102" cy="40" rx="13" ry="9" fill="none" stroke="#9DB7C9" stroke-width="5" transform="rotate(25 102 40)"/>' +
    '<rect x="96" y="58" width="11" height="52" rx="4" fill="#BFE3F8"/>' +
    '<rect x="104" y="86" width="9" height="6" rx="2" fill="#BFE3F8"/><rect x="104" y="97" width="7" height="6" rx="2" fill="#BFE3F8"/>' +
    '<circle cx="101.5" cy="56" r="16" fill="#BFE3F8"/><circle cx="101.5" cy="56" r="6" fill="#E3EDF3"/>' +
    '<rect x="18" y="56" width="76" height="66" rx="12" fill="#4FB3EC"/>' +
    '<circle cx="56" cy="84" r="8" fill="#E8F6FF"/><rect x="52.5" y="86" width="7" height="20" rx="3.5" fill="#E8F6FF"/>' +
    '</svg>';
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
  // Signed out, the page still loads but stays blurred behind a lock popup whose orange "Continue" button goes
  // to the login page (and back here after signing in). The close button returns to the home page.
  function renderWall() {
    var feature = document.body.getAttribute('data-auth-required');
    if (feature === null) return;
    if (A.user) { document.body.classList.add('sm-authed'); return; }
    var main = document.querySelector('main');
    if (main) { main.setAttribute('inert', ''); main.setAttribute('aria-hidden', 'true'); }
    var lock = document.createElement('div');
    lock.className = 'sm-lock';
    lock.innerHTML = '<div class="card" role="dialog" aria-modal="true" aria-labelledby="sm-lock-h">' +
      '<a class="x" href="index.html" aria-label="Close and go to the home page"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></a>' +
      LOCK_ART +
      '<h2 id="sm-lock-h">Unlock ' + esc(feature || 'this page') + '</h2>' +
      '<p>Sign in with your Google account to see daily TV spots, channels and creatives for every brand.</p>' +
      '<a class="go" href="' + esc(loginUrl()) + '">Continue</a></div>';
    document.body.appendChild(lock);
    document.body.classList.add('sm-locked');
    lock.querySelector('.go').focus();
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
