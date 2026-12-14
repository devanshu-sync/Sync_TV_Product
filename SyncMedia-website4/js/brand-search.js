// Brand suggestions for the header search box. Picking a brand opens brand.html?b=<brand>.
// Needs data/leaderboard.js (window.SM_DATA) loaded first.
(function () {
  var D = window.SM_DATA;
  var input = document.querySelector('input[type="search"][id^="ad-search"]');
  if (!D || !input || !input.form) return;
  var form = input.form;

  var nf = new Intl.NumberFormat('en-US');
  var byName = {};
  D.ads.forEach(function (a) {
    var b = byName[a.brand] || (byName[a.brand] = { name: a.brand, cat: a.category, spots: 0 });
    a.r.forEach(function (r) { b.spots += r[2]; });
  });
  var brands = Object.keys(byName).map(function (k) { return byName[k]; })
    .sort(function (x, y) { return y.spots - x.spots; });

  var css = document.createElement('style');
  css.textContent =
    '.bs-list{position:absolute;left:0;right:0;top:calc(100% + 8px);z-index:40;margin:0;padding:8px;list-style:none;background:#FFFFFF;border:1px solid #E2E8F2;border-radius:12px;box-shadow:0 12px 32px rgba(15,27,61,.16);max-height:380px;overflow:auto;text-align:left;text-transform:none;letter-spacing:0}' +
    '.bs-list[hidden]{display:none}' +
    '.bs-h{padding:8px 12px 6px;font:600 12px Rubik,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#5A6680}' +
    '.bs-o{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:8px;cursor:pointer;font:500 15px Rubik,system-ui,sans-serif;color:#0F1B3D}' +
    '.bs-o[aria-selected="true"],.bs-o:hover{background:#E3ECFB}' +
    '.bs-o b{font-weight:700}.bs-o .c{color:#5A6680;font-size:13px}' +
    '.bs-o .n{margin-left:auto;color:#34405A;font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap}';
  document.head.appendChild(css);

  form.style.position = 'relative';
  var list = document.createElement('ul');
  list.className = 'bs-list';
  list.id = input.id + '-brands';
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', 'Brands');
  list.hidden = true;
  form.appendChild(list);
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-expanded', 'false');

  var shown = [], active = -1;
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function url(name) { return 'brand.html?b=' + encodeURIComponent(name); }
  function go(name) {
    // signed out: go to the login page (js/auth.js); after signing in it opens this brand
    if (window.SM_AUTH && !window.SM_AUTH.user && window.SM_AUTH.prompt) { close(); window.SM_AUTH.prompt(name, url(name)); return; }
    location.href = url(name);
  }

  function render() {
    var q = input.value.trim().toLowerCase();
    shown = q ? brands.filter(function (b) { return b.name.toLowerCase().indexOf(q) !== -1; })
      .sort(function (x, y) { return (x.name.toLowerCase().indexOf(q) !== 0) - (y.name.toLowerCase().indexOf(q) !== 0) || y.spots - x.spots; })
      .slice(0, 8) : brands.slice(0, 6);
    active = -1;
    if (!shown.length) { close(); return; }
    list.innerHTML = '<li class="bs-h" role="presentation">' + (q ? 'Brands' : 'Top brands') + '</li>' +
      shown.map(function (b, i) {
        var n = esc(b.name), k = q ? b.name.toLowerCase().indexOf(q) : -1;
        if (k !== -1) n = esc(b.name.slice(0, k)) + '<b>' + esc(b.name.slice(k, k + q.length)) + '</b>' + esc(b.name.slice(k + q.length));
        return '<li class="bs-o" role="option" id="' + list.id + '-' + i + '" data-i="' + i + '" aria-selected="false"><span>' + n +
          ' <span class="c">' + esc(b.cat) + '</span></span><span class="n">' + nf.format(b.spots) + ' spots</span></li>';
      }).join('');
    list.hidden = false;
    input.setAttribute('aria-expanded', 'true');
  }
  function close() { list.hidden = true; active = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
  function mark(i) {
    var opts = list.querySelectorAll('.bs-o');
    opts.forEach(function (o) { o.setAttribute('aria-selected', 'false'); });
    active = i;
    if (i >= 0 && opts[i]) { opts[i].setAttribute('aria-selected', 'true'); opts[i].scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', opts[i].id); }
  }

  input.addEventListener('input', render);
  input.addEventListener('focus', render);
  input.addEventListener('blur', function () { setTimeout(close, 150); });
  input.addEventListener('keydown', function (e) {
    if (list.hidden) { if (e.key === 'ArrowDown') render(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); mark(Math.min(active + 1, shown.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); mark(Math.max(active - 1, -1)); }
    else if (e.key === 'Escape') { close(); }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); e.stopImmediatePropagation(); go(shown[active].name); }
  });
  list.addEventListener('mousedown', function (e) {
    var o = e.target.closest('.bs-o'); if (!o) return;
    e.preventDefault(); go(shown[+o.dataset.i].name);
  });
  // Enter: an exact brand name opens its page. On pages without their own search (no leaderboard
  // table), Enter opens the best matching brand.
  form.addEventListener('submit', function (e) {
    var q = input.value.trim().toLowerCase(); if (!q) return;
    var exact = brands.filter(function (b) { return b.name.toLowerCase() === q; })[0];
    if (exact) { e.preventDefault(); go(exact.name); return; }
    if (!document.getElementById('rows')) { e.preventDefault(); if (shown.length) go(shown[0].name); }
  });
})();
