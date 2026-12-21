// Home and About: the header stays at the top with no background of its own, white text on the banner picture.
// As the banner scrolls away, solid white comes in behind it step by step with the scrolling (--s, 0 to 1,
// css/site.css) and the text turns dark halfway. Needs <header class="site-head floating light white">
// and a banner marked data-banner; on home the banner's text is also cut off under the header (--cut).
(function () {
  var head = document.querySelector('.site-head.floating'), hero = document.querySelector('[data-banner]');
  if (!head || !hero) return;
  function update() {
    var h = head.offsetHeight, r = hero.getBoundingClientRect();
    document.documentElement.style.setProperty('--head', h + 'px'); // the banner leaves this much room at its top
    hero.style.setProperty('--cut', Math.max(0, h - r.top) + 'px');
    var s = Math.min(1, Math.max(0, (200 - (r.bottom - h)) / 170));
    head.style.setProperty('--s', (s * s * (3 - 2 * s)).toFixed(3));
    head.classList.toggle('white', s < 0.5);
  }
  update();
  if (window.ResizeObserver) { var ro = new ResizeObserver(update); ro.observe(head); ro.observe(hero); }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
})();
