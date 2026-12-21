// Contact us page: checks the form and posts it to /api/contact (api/contact.js), which emails our inbox and
// sends the visitor a thank-you note.
(function () {
  var EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;
  var KEYS = ['firstName', 'lastName', 'email', 'company', 'jobTitle', 'role', 'interest'];
  var form = document.getElementById('cu-form'), done = document.getElementById('cu-done');
  var error = document.getElementById('cu-error'), send = document.getElementById('cu-submit');
  var picked = { role: '', interest: '' }, resets = [];
  function el(k) { return document.getElementById('cu-' + k); }
  function value(k) { return k in picked ? picked[k] : el(k).value.trim(); }

  // ---------- messages under the fields ----------
  function problem(k) {
    if (!value(k)) return 'Please complete this required field.';
    if (k === 'email' && !EMAIL_RE.test(value(k))) return 'Please enter a valid email address.';
    return '';
  }
  function mark(k, text) {
    var box = form.querySelector('[data-f="' + k + '"]'), p = box.querySelector('.cu-err');
    box.classList.toggle('bad', !!text);
    if (!text) { if (p) p.remove(); el(k).removeAttribute('aria-invalid'); el(k).removeAttribute('aria-describedby'); return; }
    if (!p) { p = document.createElement('p'); p.className = 'cu-err'; p.id = 'cu-' + k + '-err'; box.appendChild(p); }
    p.textContent = text;
    el(k).setAttribute('aria-invalid', 'true'); el(k).setAttribute('aria-describedby', p.id);
  }
  KEYS.forEach(function (k) {
    if (k in picked) return;
    el(k).addEventListener('input', function () { mark(k, ''); });
    el(k).addEventListener('blur', function () { if (value(k)) mark(k, problem(k)); });
  });

  // ---------- the two dropdowns (button + listbox, usable from the keyboard) ----------
  Object.keys(picked).forEach(function (k) {
    var btn = el(k), box = btn.parentNode, list = el(k + '-list'), opts = [].slice.call(list.children);
    var label = btn.querySelector('.cu-dd-val'), empty = label.textContent, active = 0;
    function isOpen() { return !list.hidden; }
    function hi(i) {
      active = i;
      opts.forEach(function (o, n) { o.classList.toggle('active', n === i); });
      btn.setAttribute('aria-activedescendant', opts[i].id); opts[i].scrollIntoView({ block: 'nearest' });
    }
    function toggle(on) {
      list.hidden = !on; box.classList.toggle('open', on); btn.setAttribute('aria-expanded', String(on));
      if (on) hi(Math.max(0, opts.findIndex(function (o) { return o.textContent === picked[k]; })));
      else btn.removeAttribute('aria-activedescendant');
    }
    function set(v) {
      picked[k] = v; label.textContent = v || empty; box.classList.toggle('is-empty', !v);
      opts.forEach(function (o) { var on = o.textContent === v; o.classList.toggle('sel', on); o.setAttribute('aria-selected', String(on)); });
      mark(k, '');
    }
    resets.push(function () { set(''); });
    btn.addEventListener('click', function () { toggle(!isOpen()); });
    btn.addEventListener('blur', function () { toggle(false); });
    list.addEventListener('mousedown', function (e) { e.preventDefault(); }); // keep focus on the button
    opts.forEach(function (o, i) {
      o.addEventListener('mouseenter', function () { hi(i); });
      o.addEventListener('click', function () { set(o.textContent); toggle(false); });
    });
    btn.addEventListener('keydown', function (e) {
      var last = opts.length - 1;
      if (!isOpen()) { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].indexOf(e.key) !== -1) { e.preventDefault(); toggle(true); } return; }
      if (e.key === 'ArrowDown') { e.preventDefault(); hi(Math.min(last, active + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); hi(Math.max(0, active - 1)); }
      else if (e.key === 'Home') { e.preventDefault(); hi(0); }
      else if (e.key === 'End') { e.preventDefault(); hi(last); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(opts[active].textContent); toggle(false); }
      else if (e.key === 'Escape') { e.preventDefault(); toggle(false); }
      else if (e.key.length === 1) {
        for (var n = 1; n <= opts.length; n++) {
          var i = (active + n) % opts.length;
          if (opts[i].textContent.toLowerCase().indexOf(e.key.toLowerCase()) === 0) { hi(i); break; }
        }
      }
    });
  });

  // ---------- sending ----------
  function fail(text) { error.textContent = text; error.hidden = !text; }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (send.disabled) return;
    var bad = KEYS.filter(function (k) { var p = problem(k); mark(k, p); return p; });
    if (bad.length) { el(bad[0]).focus(); return; }
    var body = { message: el('message').value, website: form.elements.website.value };
    KEYS.forEach(function (k) { body[k] = value(k); });
    fail(''); send.disabled = true; send.textContent = 'Sending…';
    fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (d) {
          if (!r.ok || !d.ok) throw new Error(d.error || 'Something went wrong. Please try again.');
        });
      })
      .then(function () { form.reset(); resets.forEach(function (f) { f(); }); form.hidden = true; done.hidden = false; })
      .catch(function (err) { fail(err instanceof TypeError ? 'Could not reach the server. Please try again.' : err.message); })
      .then(function () { send.disabled = false; send.textContent = 'Submit'; });
  });
  document.getElementById('cu-again').addEventListener('click', function () { done.hidden = true; form.hidden = false; el('firstName').focus(); });
  document.getElementById('cu-close').addEventListener('click', function () {
    var from = document.referrer && new URL(document.referrer).origin === location.origin;
    if (from && history.length > 1) history.back(); else location.href = 'index.html';
  });
})();
