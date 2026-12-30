/* Gaming layer: HUD + XP bar, levels, achievements, crosshair, click sparks, optional 8-bit sound. */
(function () {
  'use strict';
  var root = document.documentElement, body = document.body;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }

  /* ----- sound (off by default; toggle with the SFX button or the M key) ----- */
  var ac = null, sfx = false;
  function tone(f, d, type, vol, slide, delay) {
    if (!sfx) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      var t0 = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
      o.type = type || 'square'; o.frequency.setValueAtTime(f, t0);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + d);
      g.gain.setValueAtTime(vol || 0.035, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + d + 0.02);
    } catch (e) { /* audio unavailable */ }
  }
  function jingle() { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.16, 'square', 0.04, 0, i * 0.09); }); }

  /* ----- scanlines ----- */
  var scan = el('div', 'game-scan'); scan.setAttribute('aria-hidden', 'true'); body.appendChild(scan);

  /* ----- HUD ----- */
  var secs = [].slice.call(document.querySelectorAll('main section[id]'));
  var hud = el('div', 'hud',
    '<img class="hud-av" src="images/stickers/a02.png" alt="">' +
    '<div class="hud-main">' +
      '<div class="hud-top"><b>BHAGYASHRI</b><span class="hud-lv" id="hudLv">LV 01</span></div>' +
      '<div class="xp" role="progressbar" aria-label="Page progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="xpFill"></i></div>' +
      '<div class="hud-sub"><span><span class="hud-xp" id="hudXp">0%</span> · QUESTS <span id="hudQ">0</span>/' + secs.length + '</span>' +
      '<button class="sfx" id="sfxBtn" type="button" aria-pressed="false" title="Toggle sound (M)">SFX OFF</button></div>' +
    '</div>');
  body.appendChild(hud);
  var lv = document.getElementById('hudLv'), xp = document.getElementById('xpFill'), hq = document.getElementById('hudQ'), hx = document.getElementById('hudXp');
  var xpBar = hud.querySelector('.xp'), sfxBtn = document.getElementById('sfxBtn');
  function setSfx(v) { sfx = v; sfxBtn.textContent = v ? 'SFX ON' : 'SFX OFF'; sfxBtn.setAttribute('aria-pressed', v ? 'true' : 'false'); if (v) tone(660, 0.08, 'square', 0.05, 990); }
  sfxBtn.addEventListener('click', function () { setSfx(!sfx); });

  function onScroll() {
    var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    var p = Math.max(0, Math.min(1, window.scrollY / max)), pc = Math.round(p * 100);
    xp.style.width = pc + '%'; hx.textContent = pc + '%'; xpBar.setAttribute('aria-valuenow', pc);
  }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ----- achievements + levels ----- */
  var trophy = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4h8v5a4 4 0 0 1-8 0V4z"/><path d="M8 6H5v2a3 3 0 0 0 3 3M16 6h3v2a3 3 0 0 1-3 3M12 13v4M8.5 20h7M10 17h4"/></svg>';
  var ach = {
    home: ['Game Started', 'You entered the portfolio'],
    about: ['Know the Player', 'Read the player profile'],
    skills: ['Skill Tree Opened', 'Skills and interests found'],
    projects: ['Portfolio Explorer', 'Seven website projects spotted'],
    era: ['Behind the Screen', 'Found the website reels'],
    kb: ['Story Mode', 'Visited KB Studios'],
    pawverse: ['Kindness Unlocked', 'Visited PAWverse Collective'],
    journey: ['Quest Log Read', 'Followed the journey so far'],
    contact: ['Final Level', 'Contact options unlocked']
  };
  var wrap = el('div', 'toast-wrap'); wrap.setAttribute('aria-live', 'polite'); body.appendChild(wrap);
  function toast(title, sub, label) {
    var t = el('div', 'toast', trophy + '<div><small>' + (label || 'ACHIEVEMENT UNLOCKED') + '</small><strong>' + title + '</strong><em>' + sub + '</em></div>');
    wrap.appendChild(t); void t.offsetWidth; t.classList.add('show'); jingle();
    setTimeout(function () { t.classList.remove('show'); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 700); }, 3400);
  }
  var seen = {}, count = 0;
  function visit(id) {
    if (seen[id]) return; seen[id] = true; count++;
    lv.textContent = 'LV ' + (count < 10 ? '0' : '') + count; hq.textContent = count;
    lv.classList.remove('up'); void lv.offsetWidth; lv.classList.add('up');
    if (ach[id]) toast(ach[id][0], ach[id][1]);
    if (count === secs.length) setTimeout(function () { toast('100% Complete', 'Every section explored', 'GAME COMPLETE'); }, 1500);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting && !root.classList.contains('intro-on')) visit(e.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (s) { io.observe(s); });
  }
  // first scene is announced once the boot screen is gone
  (function waitIntro() { if (root.classList.contains('intro-on')) return setTimeout(waitIntro, 250); visit('home'); })();

  /* ----- crosshair + sparks + sfx on interaction ----- */
  var hot = 'a,button,.skill,.proj,.reel,.c-card,.play,[data-tilt]';
  if (fine && !reduce) {
    var xh = el('div', 'xhair'); xh.setAttribute('aria-hidden', 'true'); body.appendChild(xh);
    var tx = 0, ty = 0, cx = 0, cy = 0;
    window.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY; xh.classList.add('on');
      var t = e.target && e.target.closest ? e.target.closest('a,button,.play,.reel') : null;
      xh.classList.toggle('hot', !!t);
    }, { passive: true });
    document.addEventListener('mouseleave', function () { xh.classList.remove('on'); });
    (function loop() { cx += (tx - cx) * 0.25; cy += (ty - cy) * 0.25; xh.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)'; requestAnimationFrame(loop); })();
    window.addEventListener('pointerdown', function (e) {
      xh.classList.add('down');
      for (var i = 0; i < 10; i++) {
        var s = el('span', 'spark'), a = Math.PI * 2 * i / 10 + Math.random() * 0.5, d = 26 + Math.random() * 30;
        s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px';
        s.style.setProperty('--dx', Math.cos(a) * d + 'px'); s.style.setProperty('--dy', Math.sin(a) * d + 'px');
        body.appendChild(s); (function (n) { setTimeout(function () { if (n.parentNode) n.parentNode.removeChild(n); }, 650); })(s);
      }
    });
    window.addEventListener('pointerup', function () { xh.classList.remove('down'); });
  }
  var lastHover = null;
  document.addEventListener('pointerover', function (e) {
    var t = e.target.closest ? e.target.closest('a,button,.skill,.proj,.reel,.c-card') : null;
    if (t && t !== lastHover) tone(900, 0.04, 'square', 0.02); lastHover = t;
  });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('a,button')) tone(520, 0.1, 'square', 0.05, 240); });

  /* ----- keys: M = sound, G = whole game layer on/off ----- */
  document.addEventListener('keydown', function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target && e.target.tagName; if (t === 'INPUT' || t === 'TEXTAREA') return;
    if (e.key === 'm' || e.key === 'M') setSfx(!sfx);
    if (e.key === 'g' || e.key === 'G') root.classList.toggle('nogame');
  });
})();
