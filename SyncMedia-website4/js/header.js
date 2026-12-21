// Home and About: the header stays at the top with no background of its own over the page's banner: white text on
// home's video (.light), the usual dark text on About's light blue (.dark). As the banner scrolls away, solid
// white comes in behind it step by step with the scrolling (--s, 0 to 1, css/site.css); on home the text turns
// dark halfway, and the banner's text is cut off under the header (--cut).
(function () {
  var head = document.querySelector('.site-head.floating');
  var hero = document.querySelector('.hero'), text = document.querySelector('.ab-hero h1');
  if (!head || !(hero || text)) return;
  function update() {
    var h = head.offsetHeight, s;
    document.documentElement.style.setProperty('--head', h + 'px'); // the banner leaves this much room at its top
    if (hero) {
      var r = hero.getBoundingClientRect();
      hero.style.setProperty('--cut', Math.max(0, h - r.top) + 'px');
      s = (200 - (r.bottom - h)) / 170; // how far the banner's fade still is below the header
    } else s = (70 - (text.getBoundingClientRect().top - h)) / 70; // the same for About's first text
    s = Math.min(1, Math.max(0, s));
    head.style.setProperty('--s', (s * s * (3 - 2 * s)).toFixed(3));
    if (hero) head.classList.toggle('white', s < 0.5);
  }
  update();
  if (window.ResizeObserver) { var ro = new ResizeObserver(update); ro.observe(head); ro.observe(hero || text); }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
})();
