// TV Spot Index = creative's total TV spots / median TV spots of all creatives × 100.
// Shown as a multiple of the median: index 400 -> "4×".
// "All creatives" = every ad with a video (the leaderboard set) that aired in the same
// date range and channels as the number being compared, so filtered numbers stay fair.
window.SM_INDEX = (function () {
  // keep(r) decides which [day, channel, count, airtime, time] rows count; omit for all rows
  function median(ads, keep) {
    var v = [];
    ads.forEach(function (a) {
      if (!a.video) return;
      var s = 0;
      a.r.forEach(function (r) { if (!keep || keep(r)) s += r[2]; });
      if (s > 0) v.push(s);
    });
    if (!v.length) return 0;
    v.sort(function (x, y) { return x - y; });
    var m = Math.floor(v.length / 2);
    return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
  }
  function index(spots, med) { return med ? spots / med * 100 : 0; }
  // "4×", "2.5×", "12×"
  function label(spots, med) {
    var x = index(spots, med) / 100;
    var n = x >= 10 ? Math.round(x) : Math.round(x * 10) / 10;
    return n + '×';
  }
  return { median: median, index: index, label: label };
})();
