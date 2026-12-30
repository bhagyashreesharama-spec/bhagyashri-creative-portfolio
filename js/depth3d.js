/* Floating 3D sections + smooth scroll depth.
   Uses Motion (the React-free build of Framer Motion) for scroll-linked animation.
   If Motion fails to load, a small fallback does the same job. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var M = window.Motion || null;

  // give extra blocks the same depth treatment the cards already have
  var extra = document.querySelectorAll('.tl-card, .facts li, .socials, .sec-head, .brand-head');
  Array.prototype.forEach.call(extra, function (el) { el.setAttribute('data-depth', ''); });

  var els = Array.prototype.slice.call(document.querySelectorAll('[data-tilt],[data-depth]'));
  var live = new Set();      // elements near the viewport (floated every frame)
  var fallback = [];

  function config(el) {
    var big = el.matches('.sec-head,.brand-head,.socials,.about-photo .frame,.hero-photo .frame');
    return { amp: big ? 5 : 11, tz: big ? 0 : 28 };
  }

  els.forEach(function (el, i) {
    if (el.classList.contains('frame')) return;       // photos are handled by Three.js
    var c = config(el);
    el._ph = i * 0.9;
    function set(p) {
      var d = p - 0.5;                                // -0.5 entering … +0.5 leaving
      el.style.setProperty('--sx', (-d * c.amp * 2).toFixed(2) + 'deg');
      el.style.setProperty('--tz', (Math.cos(d * Math.PI) * c.tz).toFixed(1) + 'px');
    }
    if (reduce) return;
    var ok = false;
    if (M && typeof M.scroll === 'function') {
      try { M.scroll(set, { target: el, offset: ['start end', 'end start'] }); ok = true; } catch (e) { ok = false; }
    }
    if (!ok) fallback.push({ el: el, set: set });
  });

  // hero copy drifts up slowly while the photo scene stays put (parallax layers)
  var heroCopy = document.querySelector('.hero-copy'), hero = document.getElementById('home');
  function heroSet(p) { if (heroCopy) heroCopy.style.setProperty('--hy', (-p * 90).toFixed(1) + 'px'); }
  if (!reduce && hero) {
    var ok2 = false;
    if (M && typeof M.scroll === 'function') {
      try { M.scroll(heroSet, { target: hero, offset: ['start start', 'end start'] }); ok2 = true; } catch (e) { ok2 = false; }
    }
    if (!ok2) fallback.push({ el: hero, set: heroSet, hero: true });
  }

  if (reduce) return;

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) live.add(e.target); else live.delete(e.target); });
    }, { rootMargin: '200px' });
    els.forEach(function (el) { if (!el.classList.contains('frame')) io.observe(el); });
  } else { els.forEach(function (el) { live.add(el); }); }

  function loop(ms) {
    var t = ms / 1000, vh = window.innerHeight;
    live.forEach(function (el) {
      el.style.setProperty('--fy', (Math.sin(t * 0.9 + el._ph) * -5).toFixed(2) + 'px');
    });
    for (var i = 0; i < fallback.length; i++) {
      var f = fallback[i], r = f.el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) continue;
      f.set(f.hero ? Math.min(1, Math.max(0, -r.top / r.height)) : (vh - r.top) / (vh + r.height));
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
