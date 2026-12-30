/* Cinematic layer: opening title, scene captions, camera fly-through, letterbox (key C). */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var root = document.documentElement, body = document.body;
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }

  /* film overlays */
  body.appendChild(el('div', 'film-vignette'));
  if (!reduce) { body.appendChild(el('div', 'film-grain')); body.appendChild(el('div', 'film-leak')); }
  body.appendChild(el('div', 'lbox t')); body.appendChild(el('div', 'lbox b'));
  [].forEach.call(body.querySelectorAll('.film-vignette,.film-grain,.film-leak,.lbox'), function (n) { n.setAttribute('aria-hidden', 'true'); });

  /* opening title sequence */
  if (!reduce) {
    var intro = el('div', 'intro',
      '<div class="bar t"></div><div class="bar b"></div>' +
      '<div class="intro-inner"><div class="line"></div>' +
      '<div class="tiny">Player One · Delhi, India</div>' +
      '<div class="big">Bhagyashri Sharma</div>' +
      '<div class="role">Creative Designer &amp; Digital Creator</div>' +
      '<div class="load"><i></i></div><div class="press">Press start</div></div>' +
      '<button class="skip" type="button">Skip intro</button>');
    intro.setAttribute('role', 'presentation');
    body.appendChild(intro); root.classList.add('intro-on');
    var done = false;
    function finish() {
      if (done) return; done = true;
      root.classList.remove('intro-on'); intro.classList.add('out');
      setTimeout(function () { if (intro.parentNode) intro.parentNode.removeChild(intro); }, 1500);
    }
    setTimeout(finish, 5200);
    document.addEventListener('keydown', function (e) { if (!done && (e.key === 'Enter' || e.key === ' ')) finish(); });
    intro.querySelector('.skip').addEventListener('click', finish);
    intro.addEventListener('click', finish);
  }

  /* scene captions */
  var secs = [].slice.call(document.querySelectorAll('main section[id]'));
  var names = { home: 'Home', about: 'About', skills: 'Skills', projects: 'Projects', era: 'The Era', kb: 'KB Studios', pawverse: 'PAWverse', journey: 'Journey', contact: 'Contact' };
  var card = el('div', 'scene-card'); card.setAttribute('aria-hidden', 'true'); body.appendChild(card);
  var hideT = null, current = '';
  function caption(id) {
    if (id === current) return; current = id;
    var n = secs.map(function (s) { return s.id; }).indexOf(id) + 1;
    card.innerHTML = '<b>SCENE ' + (n < 10 ? '0' : '') + n + ' / 0' + secs.length + '</b><span>' + (names[id] || id) + '</span>';
    card.classList.remove('show'); void card.offsetWidth; card.classList.add('show');
    clearTimeout(hideT); hideT = setTimeout(function () { card.classList.remove('show'); }, 2600);
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting && !root.classList.contains('intro-on')) caption(e.target.id); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (s) { io.observe(s); });
  }

  /* camera fly-through: each section's content drifts in depth as you scroll past */
  if (!reduce) {
    var wraps = secs.filter(function (s) { return s.id !== 'home'; }).map(function (s) { return { sec: s, wrap: s.querySelector(':scope > .wrap') }; }).filter(function (o) { return o.wrap; });
    var ticking = false;
    function fly() {
      var vh = window.innerHeight;
      wraps.forEach(function (o) {
        var r = o.sec.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) return;
        var c = (r.top + r.height / 2 - vh / 2) / vh;            // 0 when section is centred
        c = Math.max(-1.2, Math.min(1.2, c));
        var d = Math.min(1, Math.abs(c));
        o.wrap.style.setProperty('--dz', (-d * 140).toFixed(1) + 'px');
        o.wrap.style.setProperty('--rz', (c * 3).toFixed(2) + 'deg');
      });
      ticking = false;
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(fly); } }, { passive: true });
    window.addEventListener('resize', fly); fly();
  }

  /* letterbox toggle */
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      var t = e.target && e.target.tagName; if (t === 'INPUT' || t === 'TEXTAREA') return;
      root.classList.toggle('lb');
    }
  });
})();
