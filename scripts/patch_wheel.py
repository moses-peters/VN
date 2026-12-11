p = '/home/claude/vn-src/assets/vn.js'
s = open(p).read()
anchor = "  window.addEventListener('scroll', heroCheck, { passive: true });"
add = '''  // Homepage: one full screen per scroll, like the YSL homepage. Phones use the CSS snap points;
  // with a mouse or trackpad each wheel gesture moves exactly one screen.
  if ($('[data-hp-page]') && window.matchMedia('(pointer: fine)').matches) {
    var hpBusy = 0, hpLast = 0;
    var hpStops = function () {
      var ys = $$('[data-hp-page], [data-hp-page] > div').filter(function (el) {
        return getComputedStyle(el).scrollSnapAlign.indexOf('start') !== -1;
      }).map(function (el) { return Math.round(el.getBoundingClientRect().top + window.scrollY); });
      ys.push(document.documentElement.scrollHeight - window.innerHeight);
      return ys.filter(function (y, i) { return ys.indexOf(y) === i; }).sort(function (a, b) { return a - b; });
    };
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if ($$('[data-vn-menu],[data-vn-cart],[data-vn-popup]').some(function (el) { return !el.hidden; })) return;
      e.preventDefault();
      var now = performance.now(), gap = now - hpLast;
      hpLast = now;
      if (now < hpBusy) { if (gap < 140) hpBusy = Math.max(hpBusy, now + 140); return; }
      if (Math.abs(e.deltaY) < 3) return;
      var stops = hpStops(), y = window.scrollY, i = 0;
      for (var k = 0; k < stops.length; k++) if (Math.abs(stops[k] - y) < Math.abs(stops[i] - y)) i = k;
      var next = stops[i + (e.deltaY > 0 ? 1 : -1)];
      if (next === undefined) return;
      hpBusy = now + 850;
      window.scrollTo({ top: next, behavior: 'smooth' });
    }, { passive: false });
  }
'''
assert anchor in s
assert 'hpStops' not in s
s = s.replace(anchor, add + anchor, 1)
open(p, 'w').write(s)
print('patched')
