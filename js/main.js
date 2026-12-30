/* Bhagyashri Sharma — portfolio motion + interactions */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  $('#year').textContent = new Date().getFullYear();

  /* ---------- Role typer ---------- */
  var roles = ['Creative Designer', 'Digital Creator', 'AI Story Maker', 'Website Designer', 'Cyber Security Learner'];
  var rt = $('#roleText'), ri = 0, ci = 0, del = false;
  function type() {
    var w = roles[ri];
    rt.textContent = w.slice(0, ci);
    if (!del && ci === w.length) { del = true; return setTimeout(type, 1600); }
    if (del && ci === 0) { del = false; ri = (ri + 1) % roles.length; return setTimeout(type, 350); }
    ci += del ? -1 : 1;
    setTimeout(type, del ? 35 : 75);
  }
  if (reduce) { rt.textContent = roles[0]; } else { setTimeout(type, 1400); }

  /* ---------- Nav ---------- */
  var nav = $('#nav'), burger = $('#burger'), links = $('#navLinks');
  function closeMenu() { links.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Open menu'); }
  burger.addEventListener('click', function () {
    var o = links.classList.toggle('open');
    burger.setAttribute('aria-expanded', o ? 'true' : 'false');
    burger.setAttribute('aria-label', o ? 'Close menu' : 'Open menu');
  });
  $$('a', links).forEach(function (a) { a.addEventListener('click', closeMenu); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenu(); closeModal(); } });

  var sections = $$('main section[id]');
  var navA = $$('a', links);

  /* ---------- Reveal ---------- */
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
  $$('.reveal').forEach(function (el) { io.observe(el); });

  /* ---------- Scroll driven: progress, nav, parallax, timeline ---------- */
  var progress = $('#progress'), fill = $('#lineFill'), tl = $('#timeline');
  var stks = $$('.stk').map(function (el) {
    return { el: el, sec: el.closest('section'), sp: parseFloat(el.getAttribute('data-speed')) || 0.1 };
  });
  var ticking = false;
  function onScroll() {
    var y = window.scrollY, vh = window.innerHeight;
    var max = document.documentElement.scrollHeight - vh;
    progress.style.transform = 'scaleX(' + (max > 0 ? y / max : 0) + ')';
    nav.classList.toggle('stuck', y > 30);

    // scroll spy
    var cur = sections[0].id;
    sections.forEach(function (s) { if (s.getBoundingClientRect().top <= vh * 0.35) cur = s.id; });
    navA.forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + cur); });

    // parallax stickers
    if (!reduce) {
      stks.forEach(function (o) {
        var r = o.sec.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        var c = r.top + r.height / 2 - vh / 2;
        o.el.style.setProperty('--py', (-c * o.sp).toFixed(1) + 'px');
      });
    }
    // timeline fill
    var tr = tl.getBoundingClientRect();
    var p = Math.min(1, Math.max(0, (vh * 0.62 - tr.top) / tr.height));
    fill.style.setProperty('--fill', p.toFixed(3));
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();

  /* ---------- 3D tilt ---------- */
  if (fine && !reduce) {
    $$('[data-tilt]').forEach(function (el) {
      var max = parseFloat(el.getAttribute('data-tilt')) || 8;
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--ry', (x * max).toFixed(2) + 'deg');
        el.style.setProperty('--rx', (-y * max).toFixed(2) + 'deg');
      });
      el.addEventListener('mouseleave', function () { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
    // cursor glow
    var g = $('#cursorGlow'), gx = 0, gy = 0, tx = 0, ty = 0;
    window.addEventListener('mousemove', function (e) { tx = e.clientX; ty = e.clientY; g.classList.add('on'); });
    (function loop() { gx += (tx - gx) * 0.12; gy += (ty - gy) * 0.12; g.style.transform = 'translate3d(' + gx + 'px,' + gy + 'px,0)'; requestAnimationFrame(loop); })();
  }

  /* ---------- Project video: hover preview + modal ---------- */
  $$('.proj').forEach(function (card) {
    var v = $('video', card);
    if (!v || !fine || reduce) return;
    card.addEventListener('mouseenter', function () {
      if (!v.getAttribute('src')) v.src = v.getAttribute('data-src');
      var pr = v.play(); if (pr && pr.catch) pr.catch(function () {});
      card.classList.add('playing');
    });
    card.addEventListener('mouseleave', function () { v.pause(); card.classList.remove('playing'); });
  });

  var modal = $('#modal'), mv = $('#modalVideo'), mt = $('#modalTitle'), lastBtn = null;
  $$('.play').forEach(function (b) {
    b.addEventListener('click', function () {
      lastBtn = b;
      mt.innerHTML = b.getAttribute('data-title');
      mv.src = b.getAttribute('data-video');
      modal.hidden = false; document.body.style.overflow = 'hidden';
      var pr = mv.play(); if (pr && pr.catch) pr.catch(function () {});
      $('#modalClose').focus();
    });
  });
  function closeModal() {
    if (modal.hidden) return;
    mv.pause(); mv.removeAttribute('src'); mv.load();
    modal.hidden = true; document.body.style.overflow = '';
    if (lastBtn) lastBtn.focus();
  }
  $('#modalClose').addEventListener('click', closeModal);
  modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });

  /* ---------- Particles + stars canvas ---------- */
  var cv = $('#fx'), cx = cv.getContext('2d'), W, H, dpr, parts = [], shoot = null, mx = -999, my = -999;
  var cols = ['168,85,247', '217,70,239', '139,92,246', '34,211,238', '255,255,255'];
  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(Math.min(130, W * H / 12000));
    parts = [];
    for (var i = 0; i < n; i++) {
      parts.push({
        x: Math.random() * W, y: Math.random() * H, d: Math.random() * 0.9 + 0.1,
        r: Math.random() * 1.7 + 0.4, c: cols[(Math.random() * cols.length) | 0],
        t: Math.random() * 6.28, vx: (Math.random() - 0.5) * 0.12, vy: -Math.random() * 0.18 - 0.03
      });
    }
  }
  function frame(time) {
    cx.clearRect(0, 0, W, H);
    var sy = window.scrollY;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      p.x += p.vx; p.y += p.vy; p.t += 0.02;
      if (p.y < -10) p.y = H + 10; if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10;
      var py = ((p.y - sy * p.d * 0.35) % H + H) % H;
      var dx = p.x - mx, dy = py - my, dist = Math.sqrt(dx * dx + dy * dy), off = 0;
      if (dist < 120) off = (120 - dist) * 0.25;
      var a = (0.35 + 0.65 * Math.abs(Math.sin(p.t))) * (0.35 + p.d * 0.65);
      var x = p.x + (dist < 120 ? dx / (dist || 1) * off : 0), y = py + (dist < 120 ? dy / (dist || 1) * off : 0);
      cx.beginPath(); cx.fillStyle = 'rgba(' + p.c + ',' + a.toFixed(3) + ')';
      cx.shadowColor = 'rgba(' + p.c + ',.9)'; cx.shadowBlur = p.r * 5;
      cx.arc(x, y, p.r, 0, 6.283); cx.fill();
    }
    cx.shadowBlur = 0;
    if (!shoot && Math.random() < 0.0022) shoot = { x: Math.random() * W * 0.8, y: Math.random() * H * 0.4, l: 0 };
    if (shoot) {
      var g = cx.createLinearGradient(shoot.x, shoot.y, shoot.x - 90, shoot.y - 45);
      g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(1, 'rgba(168,85,247,0)');
      cx.strokeStyle = g; cx.lineWidth = 1.6; cx.beginPath(); cx.moveTo(shoot.x, shoot.y); cx.lineTo(shoot.x - 90, shoot.y - 45); cx.stroke();
      shoot.x += 11; shoot.y += 5.5; shoot.l++;
      if (shoot.l > 60) shoot = null;
    }
    if (!reduce && !document.hidden && !window.__stopFx) requestAnimationFrame(frame);
  }
  size(); window.addEventListener('resize', size);
  window.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
  if (reduce) { frame(0); } else { requestAnimationFrame(frame); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !reduce) requestAnimationFrame(frame); });
})();
