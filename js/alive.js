/* Makes the hero feel alive. CSS keyframes already do everything; GSAP (if it loads) takes over with randomised, organic timing. */
(function () {
  'use strict';
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var hero = document.getElementById('home'); if (!hero) return;

  /* ---- drifting purple dust (canvas, no library needed) ---- */
  var cv = hero.querySelector('.hero-dust');
  if (cv && cv.getContext) {
    var cx = cv.getContext('2d'), W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1), P = [], run = true;
    function size() { var r = hero.getBoundingClientRect(); W = r.width; H = r.height; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function make() { return { x: Math.random() * W, y: Math.random() * H, r: .6 + Math.random() * 2.1, vx: (Math.random() - .5) * .16, vy: -.08 - Math.random() * .22, a: .2 + Math.random() * .6, ph: Math.random() * 6.28, tw: .5 + Math.random() * 1.4, hue: Math.random() < .3 ? '217,70,239' : (Math.random() < .5 ? '168,85,247' : '233,213,255') }; }
    function init() { size(); var n = Math.round(Math.min(90, W * H / 14000)); P = []; for (var i = 0; i < n; i++) P.push(make()); }
    init(); window.addEventListener('resize', init);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { run = e[0].isIntersecting; if (run) tick(); }).observe(hero);
    var t0 = performance.now();
    function tick() {
      if (!run) return; var t = (performance.now() - t0) / 1000;
      cx.clearRect(0, 0, W, H);
      for (var i = 0; i < P.length; i++) {
        var p = P[i]; p.x += p.vx + Math.sin(t * .3 + p.ph) * .12; p.y += p.vy;
        if (p.y < -6) { p.y = H + 6; p.x = Math.random() * W; } if (p.x < -6) p.x = W + 6; if (p.x > W + 6) p.x = -6;
        var al = p.a * (.55 + .45 * Math.sin(t * p.tw + p.ph));
        var g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
        g.addColorStop(0, 'rgba(' + p.hue + ',' + al + ')'); g.addColorStop(1, 'rgba(' + p.hue + ',0)');
        cx.fillStyle = g; cx.beginPath(); cx.arc(p.x, p.y, p.r * 4, 0, 6.283); cx.fill();
      }
      requestAnimationFrame(tick);
    }
    tick();
  }

  /* ---- GSAP: breathing, glow, hair, tags ---- */
  var g = window.gsap; if (!g) return;
  document.documentElement.classList.add('gsap-on');
  var S = 'sine.inOut';
  var breath = hero.querySelector('.breath'), base = hero.querySelector('.cut-base'), cut = hero.querySelector('.cutout');
  if (breath) {
    // slow breathing: rises up to 10px with a tiny chest expansion, then settles
    g.timeline({ repeat: -1, yoyo: true, defaults: { ease: S } })
      .to(breath, { y: -10, scaleY: 1.007, scaleX: 1.002, duration: 3.1 })
      .to(breath, { y: -6, scaleY: 1.004, duration: .9 });
  }
  if (cut) g.to(cut, { '--g': 1.15, duration: 2.4, ease: S, repeat: -1, yoyo: true, startAt: { '--g': .35 } });   // glow swells and fades
  var halo = hero.querySelector('.halo');
  if (halo) g.fromTo(halo, { scale: .94, opacity: .6 }, { scale: 1.1, opacity: 1, duration: 2.4, ease: S, repeat: -1, yoyo: true });
  var floor = hero.querySelector('.floor');
  if (floor) g.to(floor, { scaleX: .8, opacity: .65, duration: 3.1, ease: S, repeat: -1, yoyo: true });
  var hr = hero.querySelector('.hair-r'), hl = hero.querySelector('.hair-l');
  function gust(el, a, sk, d) {
    if (!el) return;
    (function go() { g.to(el, { rotation: (Math.random() * 2 - .5) * a, skewX: (Math.random() * 2 - 1) * sk, duration: d * (.7 + Math.random() * .8), ease: S, onComplete: go }); })();
  }
  gust(hr, 2, 2.4, 2.4); gust(hl, 1.6, 1.8, 3);
  // tags: different speed, distance and tilt each
  [['.c1', 7.5, 16, 8, 4], ['.c2', 9.5, 14, 10, 3.5], ['.c3', 6.2, 18, 12, 5], ['.c4', 8.4, 15, 9, 4.5]].forEach(function (c, i) {
    var el = hero.querySelector('.hero-photo .chip' + c[0]); if (!el) return;
    g.set(el, { rotation: (i % 2 ? 1 : -1) * c[4] });
    g.to(el, { y: '+=' + c[2] * (i % 2 ? 1 : -1), x: '+=' + c[3] * (i < 2 ? 1 : -1), rotation: (i % 2 ? -1 : 1) * c[4], duration: c[1] / 2, ease: S, repeat: -1, yoyo: true });
  });
})();
