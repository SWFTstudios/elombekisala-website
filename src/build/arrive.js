// The way in: a face asleep, the eye opens, through the pupil, down the shaft and out into the live world.
// Printed straight into the homepage, so it runs before any 3D has loaded. The film is one shot (src/worlds/opening/);
// HOLE is how wide the mouth of the shaft is on each of its last frames, as a share of the picture's height.
// The live world shows through that hole, so the film opens onto it without a cut. If the world isn't ready yet, time slows down.
(function () {
  var d = document, h = d.documentElement, b = d.body, $ = function (i) { return d.getElementById(i) }, HOLE = __HOLE__, FPS = 24, N = __FRAMES__;
  var box = $('fallin'), v = $('fallfilm'), go = $('enter'), skip = $('straight'), calm = matchMedia('(prefers-reduced-motion: reduce)'), seen; try { seen = sessionStorage.getItem('ek-dreamed') } catch (e) {}
  if (!h.classList.contains('dreaming')) return;
  var A = window.__arrive = { state: 'asleep', world: null, ready: function (w) { A.world = w; if (A.state === 'wait') out() }, close: function () { done() } };
  if (seen || location.hash.length > 1) { A.state = 'done'; box.hidden = true; return }
  b.classList.add('intro', 'asleep');
  var up = innerHeight > innerWidth, src = '/assets/dream/fall-' + (up ? 'tall' : 'wide') + (v.canPlayType('video/mp4; codecs="avc1.640028"') ? '.mp4' : '.webm') + '?v=__VER__', asked = 0;
  function fetchFilm() { if (asked) return; asked = 1; v.preload = 'auto'; v.src = src; v.load() }
  var c = navigator.connection || {}; if (!calm.matches && !c.saveData) fetchFilm();
  function done() { A.state = 'done'; b.classList.remove('asleep', 'falling'); box.hidden = true; box.style.cssText = ''; try { v.pause(); v.currentTime = 0 } catch (e) {} }
  // no film: hold the picture until the world is there, then dissolve into it
  function out() { A.state = 'out'; b.classList.remove('intro'); A.world.land(); box.classList.add('melt'); setTimeout(function () { box.classList.remove('melt'); done() }, 900) }
  function wait() { A.state = 'wait'; b.classList.add('falling'); if (A.world) out() }
  function enter() {
    if (A.state !== 'asleep') return; if (calm.matches) return wait(); fetchFilm(); A.state = 'fall'; b.classList.add('falling'); b.classList.remove('intro'); $('fallskip').hidden = false; if (v.currentTime) v.currentTime = 0;
    var started = 0, t0 = performance.now(); var p = v.play(); if (p) p.catch(function () { if (A.state === 'fall') wait() });
    requestAnimationFrame(function tick(now) {
      if (A.state !== 'fall') return; var t = v.currentTime, n = HOLE.length, f = t * FPS - (N - n), left = v.duration - t;
      if (t > 0) { if (!started) { started = 1; box.classList.add('on') } } else if (now - t0 > 6000) return wait();
      // time stretches while the world is still being built
      var first = 0; while (HOLE[first] < .07) first++; var gap = (N - n + first) / FPS - t, r = A.world ? 1 : gap > 1.6 ? 1 : Math.max(.0, Math.min(1, gap / 1.6)); r = r < .08 ? (gap > .04 ? .08 : 0) : r;
      if (r === 0) { if (!v.paused) v.pause() } else { if (v.paused && started && !v.ended) v.play(); if (Math.abs(v.playbackRate - r) > .03) v.playbackRate = r }
      if (A.world && f >= first) {
        var i = Math.min(n - 1, f), a = HOLE[i | 0], z = HOLE[Math.min(n - 1, (i | 0) + 1)], q = a + (z - a) * (i % 1), H = Math.max(innerHeight, innerWidth * (up ? 16 / 9 : 9 / 16)), R = q * H, k = Math.min(1, (q - .07) / .12);
        if (!A.burst) { A.burst = 1; A.world.burst() }
        var m = 'radial-gradient(circle at 50% 50%, rgba(0,0,0,' + (1 - k).toFixed(3) + ') ' + (R * .55).toFixed(0) + 'px, #000 ' + (R * 1.15 + 2).toFixed(0) + 'px)'; box.style.webkitMaskImage = box.style.maskImage = m;
        if (v.ended || left < .03 || R * .55 > Math.hypot(innerWidth, innerHeight) / 2) { $('fallskip').hidden = true; A.world.landed(); return done() }
      }
      requestAnimationFrame(tick)
    })
  }
  go.onclick = enter; skip.onclick = $('fallskip').onclick = function () { $('fallskip').hidden = true; if (A.state === 'asleep' || A.state === 'fall') { try { v.pause() } catch (e) {} wait() } };
  var y = null, I = $('intro'); addEventListener('wheel', function (e) { if (A.state === 'asleep' && e.deltaY > 8) enter() }, { passive: true });
  I.addEventListener('touchstart', function (e) { y = e.touches[0].clientY }, { passive: true }); I.addEventListener('touchmove', function (e) { if (y !== null && y - e.touches[0].clientY > 40) { y = null; enter() } }, { passive: true });
  addEventListener('keydown', function (e) { if (A.state === 'asleep' && (e.key === 'ArrowDown' || e.key === 'PageDown')) enter(); if (A.state === 'fall' && e.key === 'Escape') $('fallskip').click() });
})();
