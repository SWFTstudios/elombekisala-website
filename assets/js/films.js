// The service film shots. Each still shows the end of its shot; the shot itself loads when it is nearly on screen, plays once
// when it arrives, and again when pointed at. The street on the services page is wound forward by scrolling.
(function () {
  var calm = matchMedia('(prefers-reduced-motion: reduce)').matches, c = navigator.connection || {}; if (calm || c.saveData || !('IntersectionObserver' in window)) return;
  var webm = !document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028"');
  var load = function (f) { var v = f.querySelector('video'); if (!v.src) { v.preload = 'auto'; v.src = v.getAttribute(webm ? 'data-webm' : 'data-mp4'); v.load() } return v };
  var play = function (f) { var v = load(f); if (!v.paused) return; v.currentTime = 0; var p = v.play(); if (p) p.then(function () { f.classList.add('on') }, function () {}) };
  var fold = document.querySelector('[data-fold]'), near = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { near.unobserve(e.target); load(e.target) } }) }, { rootMargin: '60% 0px' }),
    seen = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { seen.unobserve(e.target); play(e.target) } }) }, { threshold: .55 });
  document.querySelectorAll('[data-film]').forEach(function (f) { if (!f.querySelector('video') || (fold && fold.contains(f))) return; near.observe(f); seen.observe(f); var host = f.closest('a') || f; host.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') play(f) }) });
  if (!fold || !fold.querySelector('video')) return;
  var ff = fold.querySelector('[data-film]'), v = load(ff), at = 0, t0 = 0, busy = 0;
  var step = function (now) {
    busy = 0; if (!v.duration) return; if (!t0) t0 = now; var r = fold.getBoundingClientRect(); if (r.bottom < 0) return;
    var s = Math.max(0, Math.min(1, -r.top / (r.height - innerHeight))), k = Math.min(1, (now - t0) / 2600), want = Math.max(.3 * k * k * (3 - 2 * k), Math.min(1, s * 1.15)); at += (want - at) * .14;
    var t = Math.min(v.duration - .02, at * v.duration); if (!v.seeking && Math.abs(v.currentTime - t) > .012) v.currentTime = t; if (k < 1 || Math.abs(want - at) > .001) ask()
  }, ask = function () { if (!busy) { busy = 1; requestAnimationFrame(step) } };
  // iPhones only draw a video that has been played once
  v.addEventListener('loadeddata', function () { var p = v.play(); var go = function () { v.pause(); v.currentTime = 0; ff.classList.add('on'); ask() }; p ? p.then(go, go) : go() }, { once: true });
  addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask);
})();
