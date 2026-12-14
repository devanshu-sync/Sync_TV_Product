// Brand analytics page: brand.html?b=<brand name>. Reads window.SM_DATA from data/leaderboard.js.
(function () {
  var D = window.SM_DATA;
  var MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  var MONTHS_L = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var WD_L = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  var CH_LOGO = { 'RCTI': 'rcti.png', 'MNC TV': 'mnc-tv.png', 'GTV': 'gtv.png', 'iNews': 'inews.png', 'Metro TV': 'metro-tv.png', 'Trans TV': 'trans-tv.png', 'Trans 7': 'trans-7.png' };
  var nf = new Intl.NumberFormat('en-US');
  var $ = function (id) { return document.getElementById(id); };
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dt(i) { var p = D.days[i].split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
  function fmtDay(i, year) { var d = dt(i); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + (year ? ' ' + d.getUTCFullYear() : ''); }
  function fmtAir(s) { var h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); if (m === 60) { h++; m = 0; } return h ? h + 'h ' + String(m).padStart(2, '0') + 'm' : m + 'm'; }
  function posterOf(v) { return v.replace(/^videos\//, 'posters/').replace(/\.mp4$/, '.jpg'); }
  // creative title: the export's label, unless it is just a recording id
  function titleOf(a) { return a.label && !/^live-/.test(a.label) ? a.label : a.product && a.product !== a.brand ? a.brand + ' — ' + a.product : a.brand + ' TV spot'; }

  if (!D) { $('b-name').textContent = 'Data missing'; return; }
  var want = (new URLSearchParams(location.search).get('b') || '').trim().toLowerCase();
  var ads = D.ads.filter(function (a) { return a.brand.toLowerCase() === want; });
  if (!ads.length) {
    $('b-name').textContent = want ? 'Brand not found' : 'Pick a brand';
    $('b-sub').textContent = 'Search for a brand in the box above to see its TV analytics.';
    $('an-body').hidden = true;
    document.querySelector('.cre-sec').hidden = true;
    return;
  }
  var brand = ads[0].brand, LAST = D.days.length - 1;
  document.title = brand + ' — TV analytics · SyncMedia';
  $('b-name').textContent = brand + ' analytics';
  $('crumb-b').textContent = brand;
  var cats = {}; ads.forEach(function (a) { cats[a.category] = 1; });
  $('b-sub').textContent = Object.keys(cats).join(' · ') + ' · TV activity on ' + D.channels.length + ' Indonesian channels';

  // ---------- filter options ----------
  var usedCh = {}; ads.forEach(function (a) { a.r.forEach(function (r) { usedCh[r[1]] = (usedCh[r[1]] || 0) + r[2]; }); });
  $('f-ch').insertAdjacentHTML('beforeend', Object.keys(usedCh).sort(function (x, y) { return usedCh[y] - usedCh[x]; }).map(function (k) {
    return '<option value="' + k + '">' + esc(D.channels[k]) + '</option>';
  }).join(''));
  var seen = {};
  function adTot(a) { return a.r.reduce(function (s, r) { return s + r[2]; }, 0); }
  $('f-cre').insertAdjacentHTML('beforeend', ads.slice().sort(function (x, y) { return adTot(y) - adTot(x); }).map(function (a) {
    var t = titleOf(a) + ' · ' + Math.round(a.dur) + 's';
    seen[t] = (seen[t] || 0) + 1;
    return '<option value="' + esc(a.id) + '">' + esc(t + (seen[t] > 1 ? ' (' + seen[t] + ')' : '')) + '</option>';
  }).join(''));

  var DEF = { range: 0, ch: '', cre: '', metric: 'spots', gran: 'd', sort: { k: 'i', dir: 1 }, all: false, allCre: false };
  var state = JSON.parse(JSON.stringify(DEF));

  // ---------- aggregation ----------
  function compute() {
    var from = state.range ? Math.max(0, LAST - state.range + 1) : 0;
    var spots = [], air = [], chs = {}, perAd = {}, i;
    for (i = 0; i < D.days.length; i++) { spots.push(0); air.push(0); }
    ads.forEach(function (a) {
      if (state.cre && a.id !== state.cre) return;
      a.r.forEach(function (r) {
        if (r[0] < from) return;
        if (state.ch !== '' && r[1] !== +state.ch) return;
        spots[r[0]] += r[2]; air[r[0]] += r[3];
        chs[r[1]] = (chs[r[1]] || 0) + r[2];
        var p = perAd[a.id] || (perAd[a.id] = { spots: 0, air: 0, first: Infinity, last: -1 });
        p.spots += r[2]; p.air += r[3]; p.first = Math.min(p.first, r[0]); p.last = Math.max(p.last, r[0]);
      });
    });
    var vals = state.metric === 'air' ? air : spots;
    var b = [];
    if (state.gran === 'd') { for (i = from; i <= LAST; i++) b.push({ s: i, e: i }); }
    else if (state.gran === 'w') { for (i = from; i <= LAST; i += 7) b.push({ s: i, e: Math.min(i + 6, LAST) }); }
    else {
      for (i = from; i <= LAST; i++) {
        var m = D.days[i].slice(0, 7);
        if (!b.length || b[b.length - 1].m !== m) b.push({ s: i, e: i, m: m }); else b[b.length - 1].e = i;
      }
    }
    var total = 0;
    b.forEach(function (x, k) { x.i = k; x.v = 0; for (var j = x.s; j <= x.e; j++) x.v += vals[j]; total += x.v; });
    b.forEach(function (x) { x.p = total ? x.v / total : 0; });
    var tS = 0, tA = 0; for (i = from; i <= LAST; i++) { tS += spots[i]; tA += air[i]; }
    return { from: from, b: b, total: total, spots: tS, air: tA, chs: chs, perAd: perAd };
  }

  function fmtV(v) { return state.metric === 'air' ? fmtAir(v) : nf.format(v); }
  function labelShort(x) {
    if (state.gran === 'd') return fmtDay(x.s);
    if (state.gran === 'w') return fmtDay(x.s);
    var d = dt(x.s); return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
  }
  function labelLong(x) {
    var d = dt(x.s);
    if (state.gran === 'd') return '<span class="wd">' + WD_L[d.getUTCDay()] + ',</span> ' + d.getUTCDate() + ' ' + MONTHS_L[d.getUTCMonth()] + ' ' + d.getUTCFullYear();
    if (state.gran === 'w') return '<span class="wd">Week of</span> ' + fmtDay(x.s) + ' – ' + fmtDay(x.e, true);
    var full = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate(), days = x.e - x.s + 1;
    return MONTHS_L[d.getUTCMonth()] + ' ' + d.getUTCFullYear() + (days < full ? ' <span class="wd">(' + days + ' days)</span>' : '');
  }

  // ---------- render ----------
  var C;
  function render() {
    C = compute();
    var GN = { d: 'Days', w: 'Weeks', m: 'Months' };
    $('c-title').textContent = (state.metric === 'air' ? 'Airtime' : 'TV spots') + ' / ' + GN[state.gran];
    $('c-note').textContent = fmtDay(C.from, true) + ' – ' + fmtDay(LAST, true) + ' · periods without spots show as zero';
    $('n-spots').textContent = nf.format(C.spots);
    $('n-air').textContent = fmtAir(C.air);
    $('n-ch').textContent = Object.keys(C.chs).length;
    $('th-v').textContent = state.metric === 'air' ? 'Airtime' : 'Count';
    $('f-date-v').innerHTML = esc($('f-date').selectedOptions[0].textContent) + ' <span>· ' + fmtDay(C.from) + ' – ' + fmtDay(LAST) + '</span>';
    ['f-ch', 'f-cre'].forEach(function (id) {
      var s = $(id); s.parentNode.dataset.v = s.selectedOptions[0].textContent; s.parentNode.classList.toggle('set', s.value !== '');
    });
    document.querySelectorAll('.m-h[data-m]').forEach(function (b) { b.setAttribute('aria-checked', b.dataset.m === state.metric); });
    document.querySelectorAll('input[name="gran"]').forEach(function (r) { r.checked = r.value === state.gran; });
    renderChannels();
    drawChart();
    renderTable();
    renderCreatives();
  }

  function renderChannels() {
    var list = Object.keys(C.chs).sort(function (x, y) { return C.chs[y] - C.chs[x]; });
    var max = list.length ? C.chs[list[0]] : 1;
    $('ch-list').innerHTML = list.length ? list.map(function (c) {
      var name = D.channels[c], f = CH_LOGO[name];
      return '<span class="nm" title="' + esc(name) + '">' + (f ? '<img src="images/channels/' + f + '" alt="' + esc(name) + '">' : esc(name)) + '</span>' +
        '<span class="v">' + nf.format(C.chs[c]) + ' <span style="color:#8A94AA">(' + Math.round(C.chs[c] / C.spots * 100) + '%)</span></span>' +
        '<span class="tr" aria-hidden="true"><span style="width:' + (C.chs[c] / max * 100) + '%"></span></span>';
    }).join('') : '<span style="color:#5A6680">No spots</span>';
  }

  // ---------- smooth line chart ----------
  var chartEl = $('chart'), tip = $('tip'), G = null;
  function niceMax(v) { if (v <= 0) return 4; var p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 4 ? 4 : n <= 6 ? 6 : n <= 8 ? 8 : 10) * p; }
  // monotone cubic curve through the points, so it never dips below zero between them
  function smooth(pts) {
    var n = pts.length, d = [], m = [], i;
    for (i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
    var s = 'M' + pts[0][0] + ',' + pts[0][1];
    for (i = 0; i < n - 1; i++) {
      var h = (pts[i + 1][0] - pts[i][0]) / 3;
      s += 'C' + (pts[i][0] + h) + ',' + (pts[i][1] + m[i] * h) + ' ' + (pts[i + 1][0] - h) + ',' + (pts[i + 1][1] - m[i + 1] * h) + ' ' + pts[i + 1][0] + ',' + pts[i + 1][1];
    }
    return s;
  }
  function drawChart() {
    var b = C.b, W = Math.max(chartEl.clientWidth, 320), H = 320, ml = 56, mr = 24, mt = 12, mb = 40;
    var iw = W - ml - mr, ih = H - mt - mb, n = b.length, air = state.metric === 'air';
    var rawMax = Math.max.apply(null, b.map(function (x) { return x.v; }));
    var max = air ? Math.max(60, niceMax(rawMax / 60) * 60) : niceMax(rawMax);
    var x = function (k) { return ml + (n === 1 ? iw / 2 : k / (n - 1) * iw); };
    var y = function (v) { return mt + ih - v / max * ih; };
    var s = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc($('c-title').textContent + ' for ' + brand) + '. The table below lists every value.">' +
      '<defs><linearGradient id="g-area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F5FD6" stop-opacity=".2"/><stop offset="1" stop-color="#1F5FD6" stop-opacity="0"/></linearGradient></defs><g class="grid">';
    var ax = '<g class="axis">';
    [0, .5, 1].forEach(function (f) {
      var v = max * f, yy = y(v);
      s += '<line x1="' + ml + '" x2="' + (W - mr) + '" y1="' + yy + '" y2="' + yy + '"/>';
      ax += '<text x="' + (ml - 14) + '" y="' + (yy + 5) + '" text-anchor="end">' + (air ? fmtAir(v) : nf.format(v)) + '</text>';
    });
    s += '<line x1="' + ml + '" x2="' + ml + '" y1="' + mt + '" y2="' + (mt + ih) + '"/></g>';
    var pts = b.map(function (p, k) { return [x(k), y(p.v)]; });
    if (n > 1) {
      var line = smooth(pts);
      s += '<path d="' + line + 'L' + pts[n - 1][0] + ',' + (mt + ih) + 'L' + pts[0][0] + ',' + (mt + ih) + 'Z" fill="url(#g-area)"/><path class="ln" d="' + line + '"/>';
    }
    var every = Math.max(1, Math.ceil(n / 6));
    b.forEach(function (p, k) {
      if (k % every === 0 || (k === n - 1 && (n - 1) % every > every / 2)) {
        var anchor = n > 1 && k === 0 ? 'start' : n > 1 && k === n - 1 ? 'end' : 'middle';
        ax += '<text x="' + x(k) + '" y="' + (H - 10) + '" text-anchor="' + anchor + '">' + labelShort(p) + '</text>';
      }
    });
    s += '<line class="cross" id="cross" y1="' + mt + '" y2="' + (mt + ih) + '" visibility="hidden"/>';
    s += '<circle class="dot" id="dot" r="6"' + (n === 1 ? ' cx="' + pts[0][0] + '" cy="' + pts[0][1] + '"' : ' visibility="hidden"') + '/>';
    s += '<rect class="hit" x="' + ml + '" y="' + mt + '" width="' + iw + '" height="' + ih + '"/>';
    chartEl.innerHTML = s + ax + '</g></svg>';
    G = { W: W, x: x, y: y, n: n, ml: ml, iw: iw };
  }
  function hover(k) {
    var p = C.b[k], svg = chartEl.querySelector('svg'), sc = svg.getBoundingClientRect().width / G.W;
    var cx = G.x(k), cy = G.y(p.v), cross = $('cross'), dot = $('dot');
    cross.setAttribute('x1', cx); cross.setAttribute('x2', cx); cross.setAttribute('visibility', 'visible');
    dot.setAttribute('cx', cx); dot.setAttribute('cy', cy); dot.setAttribute('visibility', 'visible');
    tip.innerHTML = '<b>' + labelLong(p).replace(/<[^>]+>/g, '') + '</b><span class="tv">' + fmtV(p.v) + '</span> ' + (state.metric === 'air' ? 'airtime' : 'spots') +
      '<br>' + (p.p * 100).toFixed(1) + '% of the period';
    var box = chartEl.getBoundingClientRect(), card = chartEl.parentNode.getBoundingClientRect();
    tip.style.left = Math.min(Math.max(box.left - card.left + cx * sc, 100), card.width - 100) + 'px';
    tip.style.top = (box.top - card.top + cy * sc) + 'px';
    tip.hidden = false;
    document.querySelectorAll('#tbl tbody tr').forEach(function (r) { r.classList.toggle('on', +r.dataset.i === k); });
  }
  function unhover() {
    tip.hidden = true;
    var c = $('cross'), d = $('dot'); if (c) c.setAttribute('visibility', 'hidden'); if (d && G && G.n > 1) d.setAttribute('visibility', 'hidden');
    document.querySelectorAll('#tbl tbody tr.on').forEach(function (r) { r.classList.remove('on'); });
  }
  chartEl.addEventListener('mousemove', function (e) {
    if (!G) return;
    var r = chartEl.querySelector('svg').getBoundingClientRect(), px = (e.clientX - r.left) * G.W / r.width;
    var k = G.n === 1 ? 0 : Math.round((px - G.ml) / G.iw * (G.n - 1));
    hover(Math.max(0, Math.min(G.n - 1, k)));
  });
  chartEl.addEventListener('mouseleave', unhover);
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(drawChart, 120); });

  // ---------- table ----------
  var ROWS = 10;
  function renderTable() {
    var k = state.sort.k, dir = state.sort.dir;
    var rows = C.b.slice().sort(function (a, b) { return ((k === 'i' ? a.i - b.i : a.v - b.v) || a.i - b.i) * dir; });
    var shown = state.all ? rows : rows.slice(0, ROWS);
    var maxP = Math.max.apply(null, C.b.map(function (x) { return x.p; })) || 1;
    $('tbl').querySelector('tbody').innerHTML = shown.map(function (x) {
      return '<tr data-i="' + x.i + '"><td>' + labelLong(x) + '</td><td>' + fmtV(x.v) + '</td><td>' + (x.p * 100).toFixed(2) + '%<span class="bar" style="width:' + Math.round(x.p / maxP * 80) + 'px" aria-hidden="true"></span></td></tr>';
    }).join('');
    document.querySelectorAll('#tbl th button').forEach(function (b) {
      if (b.dataset.k === k) b.setAttribute('aria-sort', dir > 0 ? 'ascending' : 'descending'); else b.removeAttribute('aria-sort');
    });
    var more = document.querySelector('.tbl-more'); if (more) more.remove();
    if (rows.length > ROWS) {
      $('tbl').insertAdjacentHTML('afterend', '<button type="button" class="tbl-more">' + (state.all ? 'Show fewer' : 'Show all ' + rows.length + ' rows') + '</button>');
      document.querySelector('.tbl-more').addEventListener('click', function () { state.all = !state.all; renderTable(); });
    }
  }
  document.querySelector('#tbl thead').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var k = b.dataset.k === 'p' ? 'v' : b.dataset.k;
    state.sort = state.sort.k === k ? { k: k, dir: -state.sort.dir } : { k: k, dir: k === 'i' ? 1 : -1 };
    renderTable();
  });

  // ---------- creatives ----------
  var CRE_ROW = 4, cre = [], med = 0;
  function renderCreatives() {
    cre = ads.filter(function (a) { return a.video && C.perAd[a.id]; }).map(function (a) {
      var p = C.perAd[a.id]; return { a: a, spots: p.spots, air: p.air, first: p.first, last: p.last };
    }).sort(function (x, y) { return y.spots - x.spots; });
    // TV Spot Index: compared with the median of all creatives (every brand) in the same dates and channels
    med = SM_INDEX.median(D.ads, function (r) { return r[0] >= C.from && (state.ch === '' || r[1] === +state.ch); });
    $('cre-note').textContent = cre.length ? 'Matches the filters below, sorted by TV spots · hover to preview, click to play with sound' : '';
    var shown = state.allCre ? cre : cre.slice(0, CRE_ROW);
    $('cre').innerHTML = !cre.length ? '<div class="empty">No video creatives for ' + esc(brand) + ' with these filters.</div>' :
      shown.map(function (c, i) {
        var a = c.a, title = titleOf(a);
        return '<button type="button" class="cre" data-i="' + i + '" aria-label="Play ' + esc(title) + '">' +
          '<div class="m"><img src="' + esc(posterOf(a.video)) + '" alt="" loading="lazy" decoding="async">' +
          '<span class="p" aria-hidden="true"><svg width="14" height="16" viewBox="0 0 14 16"><path d="M2 1l11 7-11 7z" fill="currentColor"/></svg></span>' +
          '<span class="x" title="TV Spot Index ' + Math.round(SM_INDEX.index(c.spots, med)) + '">' + SM_INDEX.label(c.spots, med) + '</span>' +
          '<span class="d">' + Math.round(a.dur) + 's</span></div>' +
          '<div class="b"><div class="t">' + esc(title) + '</div>' +
          '<div class="s">' + fmtAir(c.air) + ' airtime' + ' · ' + fmtDay(c.first) + ' – ' + fmtDay(c.last) + '</div></div></button>';
      }).join('');
    var more = document.querySelector('.cre-more'); if (more) more.remove();
    if (cre.length > CRE_ROW) {
      $('cre').insertAdjacentHTML('afterend', '<button type="button" class="btn-soft sm cre-more" style="margin:20px auto 0;display:flex">' + (state.allCre ? 'Show fewer creatives' : 'Show all ' + cre.length + ' creatives') + '</button>');
      document.querySelector('.cre-more').addEventListener('click', function () { state.allCre = !state.allCre; stopPreview(); renderCreatives(); });
    }
  }

  // hover preview (muted), created only when needed
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cur = null;
  function stopPreview() {
    if (!cur) return;
    var v = cur.querySelector('video'); if (v) { v.pause(); v.removeAttribute('src'); v.load(); v.remove(); }
    cur.classList.remove('previewing'); cur = null;
  }
  function startPreview(el) {
    if (el === cur || reduce) return;
    stopPreview(); cur = el;
    var a = cre[+el.dataset.i].a, v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.poster = posterOf(a.video); v.src = a.video;
    v.setAttribute('aria-hidden', 'true');
    el.querySelector('.m').insertBefore(v, el.querySelector('.m .p'));
    el.classList.add('previewing');
    v.play().catch(function () {});
  }
  var grid = $('cre');
  grid.addEventListener('mouseover', function (e) { var c = e.target.closest('.cre'); if (c) startPreview(c); });
  grid.addEventListener('mouseleave', stopPreview);

  var modal = $('modal'), mv = $('modal-video');
  grid.addEventListener('click', function (e) {
    var c = e.target.closest('.cre'); if (!c) return;
    var it = cre[+c.dataset.i]; stopPreview();
    mv.poster = posterOf(it.a.video); mv.src = it.a.video;
    $('modal-t').textContent = titleOf(it.a);
    $('modal-s').textContent = SM_INDEX.label(it.spots, med) + ' TV spots · ' + fmtAir(it.air) + ' airtime · ' + it.a.dur.toFixed(1) + 's';
    modal.classList.add('open'); mv.play().catch(function () {}); $('modal-x').focus();
    modal._from = c;
  });
  function closeModal() { if (!modal.classList.contains('open')) return; mv.pause(); mv.removeAttribute('src'); mv.load(); modal.classList.remove('open'); if (modal._from) modal._from.focus(); }
  $('modal-x').addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

  // ---------- filter events ----------
  $('f-date').addEventListener('change', function () { state.range = +this.value; state.all = false; render(); });
  $('f-ch').addEventListener('change', function () { state.ch = this.value; render(); });
  $('f-cre').addEventListener('change', function () { state.cre = this.value; render(); });
  document.querySelectorAll('.m-h[data-m]').forEach(function (b) {
    b.addEventListener('click', function () { if (state.metric !== b.dataset.m) { state.metric = b.dataset.m; render(); } });
  });
  $('gran').addEventListener('change', function (e) { if (e.target.name === 'gran') { state.gran = e.target.value; state.all = false; render(); } });
  $('reset').addEventListener('click', function () {
    state = JSON.parse(JSON.stringify(DEF));
    $('f-date').value = '0'; $('f-ch').value = ''; $('f-cre').value = '';
    stopPreview(); render();
  });

  render();
})();
