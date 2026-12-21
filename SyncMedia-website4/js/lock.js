// Brand analytics (brand.html) is a preview: the page shows blurred behind a popup that leads to Contact us.
// The header above it still works, the page still scrolls, and the popup's close button goes home.
(function () {
  var css = document.createElement('style');
  css.textContent =
    'main{filter:blur(9px);pointer-events:none;user-select:none}' +
    '.sm-lock{position:fixed;inset:0;z-index:15;pointer-events:none;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(15,27,61,.28);font-family:Rubik,system-ui,sans-serif;animation:sm-in .2s ease-out}' +
    '.sm-lock .card{pointer-events:auto;box-sizing:border-box;position:relative;width:min(440px,100%);text-align:center;padding:40px 36px 36px;border-radius:12px;overflow:hidden;isolation:isolate;background:#F5F6F8;box-shadow:0 24px 60px rgba(15,27,61,.25)}' +
    // the sky-and-hill illustration sits faintly behind the popup's content
    '.sm-lock .card::before{content:"";position:absolute;inset:0;z-index:-1;background:url(images/lock-bg.jpg) center 62%/cover no-repeat;opacity:.6}' +
    '.sm-lock .x{position:absolute;top:18px;right:18px;width:40px;height:40px;display:flex;align-items:center;justify-content:center;border-radius:50%;color:#A3A9B4}' +
    '.sm-lock .x:hover{background:#E6E8EC;color:#5A6680}' +
    '.sm-lock .art{display:block;width:132px;height:auto;margin:0 auto 22px}' +
    '.sm-lock h2{margin:0 0 10px;font-size:27px;font-weight:700;color:#2E3138}' +
    '.sm-lock p{margin:0 auto 28px;max-width:330px;font-size:15px;line-height:1.55;color:#3F4652}' +
    '.sm-lock .go{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;width:min(300px,100%);padding:16px 24px;border-radius:999px;background:#E35D0B;color:#FFFFFF;font-weight:700;font-size:19px;box-shadow:0 10px 22px rgba(227,93,11,.3)}' +
    '.sm-lock .go:hover{background:#C44F07;color:#FFFFFF}' +
    '.sm-lock .go:focus-visible{outline:3px solid #2E3138;outline-offset:3px}' +
    '@keyframes sm-in{from{opacity:0}to{opacity:1}}';
  document.head.appendChild(css);

  // padlock with a key on its ring
  var LOCK_ART = '<svg class="art" viewBox="0 0 140 130" aria-hidden="true">' +
    '<path d="M38 58V38a28 28 0 0 1 56 0v20" fill="none" stroke="#A9D8F5" stroke-width="12" stroke-linecap="round"/>' +
    '<ellipse cx="102" cy="40" rx="13" ry="9" fill="none" stroke="#9DB7C9" stroke-width="5" transform="rotate(25 102 40)"/>' +
    '<rect x="96" y="58" width="11" height="52" rx="4" fill="#BFE3F8"/>' +
    '<rect x="104" y="86" width="9" height="6" rx="2" fill="#BFE3F8"/><rect x="104" y="97" width="7" height="6" rx="2" fill="#BFE3F8"/>' +
    '<circle cx="101.5" cy="56" r="16" fill="#BFE3F8"/><circle cx="101.5" cy="56" r="6" fill="#D9E8F1"/>' +
    '<rect x="18" y="56" width="76" height="66" rx="12" fill="#4FB3EC"/>' +
    '<circle cx="56" cy="84" r="8" fill="#E8F6FF"/><rect x="52.5" y="86" width="7" height="20" rx="3.5" fill="#E8F6FF"/>' +
    '</svg>';

  var main = document.querySelector('main');
  main.setAttribute('inert', ''); main.setAttribute('aria-hidden', 'true');
  var lock = document.createElement('div');
  lock.className = 'sm-lock';
  lock.innerHTML = '<div class="card" role="dialog" aria-labelledby="sm-lock-h">' +
    '<a class="x" href="index.html" aria-label="Close and go to the home page"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"></path></svg></a>' +
    LOCK_ART +
    '<h2 id="sm-lock-h">Unlock brand analytics</h2>' +
    '<p>See daily TV spots, channels and creatives for every brand. To know more, contact us.</p>' +
    '<a class="go" href="contact.html">Contact us</a></div>';
  document.body.appendChild(lock);
  // centred in the space below the header, which is taller on phones
  function fit() { lock.style.top = document.querySelector('.site-head').offsetHeight + 'px'; }
  fit(); window.addEventListener('resize', fit); window.addEventListener('load', fit);
  lock.querySelector('.go').focus({ preventScroll: true });
})();
