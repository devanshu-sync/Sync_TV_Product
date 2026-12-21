// brand.html?b=<brand>: a preview of the cross-media campaign dashboard, scaled to fit the window below the
// header (no scrolling) and blurred under a lock popup that always stays. Every number on it is random demo
// data, new on each visit; none of it is real. Ported from the dashboard's Analytics.jsx.
(function () {
  const C = { total: '#D4892A', tv: '#7B6CE6', ctv: '#2E9C8F', mobile: '#C855C2', pc: '#4A86D0' };
  const PLATFORMS = [['Total Campaign', C.total], ['Linear TV', C.tv], ['CTV', C.ctv], ['Mobile', C.mobile], ['Computer', C.pc]];
  const AGES = ['13-17', '18-20', '21-24', '25-29', '30-34', '35-39', '40-44', '45-49', '50-54', '55-64', '65+'];
  const TV_PUBS = ['Digital', 'RCTI', 'SCTV', 'Trans TV', 'Indosiar', 'MNCTV', 'Trans 7', 'GTV', 'ANTV', 'Metro TV', 'tvOne'];
  const WEB_PUBS = ['streamly.id', 'videohub.id', 'newsdaily.id', 'musicbox.id', 'shortsnap', 'sportsfeed', 'techtalk.id', 'gamezone', 'resepku.id', 'allsports'];
  const page = document.getElementById('an-page'), wrap = document.getElementById('an-wrap');
  const brand = (new URLSearchParams(location.search).get('b') || '').trim();
  if (brand) {
    document.getElementById('an-brand').textContent = brand;
    document.title = brand + ' — Brand analytics · SyncMedia';
  }

  // wide ranges, so every change is big enough to see through the blur
  const n = (a, b) => Math.round(a + Math.random() * (b - a));
  const each = (list, fn) => list.map(fn).join('');
  const card = (title, body, cls) => `<section class="an-card${cls ? ' ' + cls : ''}"><h2>${title}</h2>${body}</section>`;
  const legend = (items) => `<div class="an-legend">${each(items, ([l, c]) => `<span><i style="background:${c}"></i>${l}</span>`)}</div>`;

  function ring([label, color]) {
    const pct = n(10, 95), len = 2 * Math.PI * 34;
    return `<div class="an-ring"><svg viewBox="0 0 84 84" width="96" height="96"><circle cx="42" cy="42" r="34" fill="none" stroke="#ECEEF3" stroke-width="7"/>` +
      `<circle cx="42" cy="42" r="34" fill="none" stroke="${color}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(pct / 100) * len} ${len}" transform="rotate(-90 42 42)"/>` +
      `<text x="42" y="48" text-anchor="middle" class="an-ring-v">${pct}%</text></svg><span>${label}</span></div>`;
  }
  function bars(values, colors, max, { labels, height = 150, unit, gap = 10 }) {
    return `<div class="an-bars" style="height:${height}px">` + each(values, (v, i) => `<div class="an-bar-col" style="margin-right:${gap}px">` +
      (unit ? `<span class="an-bar-v">${v}${unit}</span>` : '') +
      `<div class="an-bar" style="height:${(v / max) * 100}%;background:${colors[i % colors.length]}"></div>` +
      (labels ? `<span class="an-bar-l">${labels[i]}</span>` : '') + '</div>') + '</div>';
  }
  function donut() {
    const share = PLATFORMS.map(() => n(4, 50)), total = share.reduce((s, x) => s + x, 0), len = 2 * Math.PI * 70;
    let at = 0;
    return '<svg viewBox="0 0 200 200" class="an-donut">' + each(share, (v, i) => {
      const seg = (v / total) * len, from = at; at += seg;
      return `<circle cx="100" cy="100" r="70" fill="none" stroke="${PLATFORMS[i][1]}" stroke-width="30" stroke-dasharray="${seg} ${len}" stroke-dashoffset="${-from}" transform="rotate(-90 100 100)"/>`;
    }) + '</svg>';
  }
  function venn() {
    const oval = (cx, cy, rx, ry, deg, c) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" transform="rotate(${deg} ${cx} ${cy})" fill="${c}" fill-opacity=".12" stroke="${c}" stroke-opacity=".5"/>`;
    return '<svg viewBox="0 0 520 320" class="an-venn">' + oval(190, 185, 95, 165, -38, C.tv) + oval(235, 140, 85, 150, -38, C.pc) +
      oval(285, 140, 85, 150, 38, C.mobile) + oval(330, 185, 95, 165, 38, C.ctv) +
      each([[150, 190], [215, 85], [305, 85], [370, 190], [260, 120], [205, 135], [315, 135], [230, 175], [290, 175], [260, 215], [195, 235], [325, 235], [235, 260], [285, 260], [260, 290]],
        ([x, y]) => `<text x="${x}" y="${y}" text-anchor="middle" class="an-venn-v">${(Math.random() * 40).toFixed(2)}%</text>`) + '</svg>';
  }
  const FOUR = [C.tv, C.ctv, C.mobile, C.pc];
  const groups = () => '<div class="an-groups">' + each(['F', 'M'].flatMap((g) => AGES.map((a) => g + ' ' + a)), (l) =>
    `<div class="an-group"><div class="an-group-bars">${each([n(10, 100), n(5, 90), n(5, 90), n(2, 60)], (v, i) => `<i style="height:${v}%;background:${FOUR[i]}"></i>`)}</div><span>${l}</span></div>`) + '</div>';

  wrap.innerHTML =
    card('Campaign Target Performance', `<div class="an-rings">${each(PLATFORMS, ring)}</div>`, 'an-s4') +
    card('Audience Reach %', each(PLATFORMS, ([l, c]) => { const v = n(5, 95); return `<div class="an-hbar"><div><span>${l}</span><b>${v}%</b></div><i><s style="width:${v}%;background:${c}"></s></i></div>`; })) +
    card('Tracked Ads', bars(PLATFORMS.map(() => n(5, 145)), PLATFORMS.map((p) => p[1]), 150, { unit: 'M', gap: 18 }) + legend(PLATFORMS)) +
    card('Average Frequency', each(PLATFORMS, ([l, c]) => `<div class="an-freq"><span><i style="background:${c}"></i>${l}</span><b>${(1 + Math.random() * 59).toFixed(1)}x</b></div>`)) +
    card('Audience Share by Platform', donut() + legend([['Cross platform', C.total], ['Linear TV only', C.tv], ['CTV only', C.ctv], ['Mobile only', C.mobile], ['Computer only', C.pc]])) +
    card('Cross-Platform Deduplication Reach', venn() + legend(PLATFORMS.slice(1)), 'an-s2') +
    card('Campaign Reach by Age and Gender', groups() + legend(PLATFORMS.slice(1)), 'an-s2') +
    card('Digital vs TV Publisher Audience', bars(TV_PUBS.map(() => n(20, 195)), TV_PUBS.map((_, i) => (i ? '#4B3FAE' : '#A99BF0')), 200, { labels: TV_PUBS, height: 190, gap: 6 }), 'an-s2') +
    card('Digital Publisher Audience', bars(WEB_PUBS.map(() => n(15, 195)), [C.ctv], 200, { labels: WEB_PUBS, height: 190, gap: 6 }), 'an-s2') +
    '<p class="an-note">Demo data for illustration only · Unique audience estimates</p>';

  // fill the space under the header exactly: pick the layout width whose height, scaled to the screen's
  // height, is also exactly the screen's width (a few passes, as the height shifts a little with the width)
  function fit() {
    wrap.style.transform = 'none';
    let width = 1640, s;
    for (let k = 0; k < 4; k++) {
      wrap.style.width = width + 'px';
      s = page.clientHeight / wrap.offsetHeight;
      width = Math.max(1100, Math.round(page.clientWidth / s));
    }
    wrap.style.width = width + 'px';
    s = Math.min(page.clientWidth / width, page.clientHeight / wrap.offsetHeight);
    wrap.style.transform = `scale(${s})`;
  }
  fit();
  window.addEventListener('resize', fit);
  window.addEventListener('load', fit);
})();
