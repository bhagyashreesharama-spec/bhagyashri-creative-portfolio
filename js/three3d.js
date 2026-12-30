/* 3D layer (Three.js). Adds: neon floating-shapes background with scroll parallax,
   and 3D versions of the two portrait photos. Everything is optional: if Three.js or
   WebGL is unavailable the normal 2D site stays exactly as it was. */
(function () {
  'use strict';
  if (!window.THREE) return;
  var T = THREE;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mobile = window.innerWidth < 800;

  try {
    var tc = document.createElement('canvas');
    if (!(tc.getContext('webgl') || tc.getContext('experimental-webgl'))) return;
  } catch (e) { return; }

  var mouse = { x: 0, y: 0, px: window.innerWidth / 2, py: window.innerHeight / 2 };
  window.addEventListener('pointermove', function (e) {
    mouse.x = e.clientX / window.innerWidth * 2 - 1;
    mouse.y = e.clientY / window.innerHeight * 2 - 1;
    mouse.px = e.clientX; mouse.py = e.clientY;
  }, { passive: true });

  var smooth = { y: window.scrollY, vy: 0 };

  function glowTexture(inner, outer) {
    var c = document.createElement('canvas'); c.width = c.height = 128;
    var g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, inner); gr.addColorStop(0.35, outer); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return new T.CanvasTexture(c);
  }
  var glowTex = glowTexture('rgba(255,255,255,0.95)', 'rgba(168,85,247,0.35)');
  var dotTex = glowTexture('rgba(255,255,255,1)', 'rgba(217,70,239,0.45)');

  /* ================= Background scene ================= */
  var bg = (function () {
    var canvas = document.createElement('canvas');
    canvas.id = 'gl-bg'; canvas.setAttribute('aria-hidden', 'true');
    document.body.insertBefore(canvas, document.body.firstChild);
    var r = new T.WebGLRenderer({ canvas: canvas, alpha: true, antialias: !mobile });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.75));
    r.setClearColor(0x000000, 0);
    var scene = new T.Scene();
    scene.fog = new T.FogExp2(0x05030b, 0.032);
    var cam = new T.PerspectiveCamera(50, 1, 0.1, 120);
    cam.position.set(0, 0, 10);

    scene.add(new T.AmbientLight(0x6d4bd1, 0.55));
    var l1 = new T.PointLight(0xa855f7, 2.2, 40); scene.add(l1);
    var l2 = new T.PointLight(0xd946ef, 1.8, 40); scene.add(l2);
    var l3 = new T.PointLight(0x22d3ee, 0.9, 40); scene.add(l3);

    var PAR = 0.5;           // background moves slower than the page = depth
    var unitPx = 100, span = 20, items = [], pts = null, built = false;

    function geoFor(i) {
      switch (i % 5) {
        case 0: return new T.IcosahedronGeometry(1, 0);
        case 1: return new T.OctahedronGeometry(1.1, 0);
        case 2: return new T.TorusKnotGeometry(0.7, 0.22, 90, 12);
        case 3: return new T.TorusGeometry(1, 0.08, 14, 72);
        default: return new T.DodecahedronGeometry(0.95, 0);
      }
    }
    var palette = [0xa855f7, 0xd946ef, 0x8b5cf6, 0x22d3ee, 0xc084fc];

    function build() {
      items.forEach(function (o) { scene.remove(o.g); });
      items = [];
      if (pts) { scene.remove(pts); pts.geometry.dispose(); }
      var visH = 2 * 10 * Math.tan(25 * Math.PI / 180);
      unitPx = window.innerHeight / visH;
      var docH = Math.max(document.documentElement.scrollHeight, window.innerHeight);
      span = (docH - window.innerHeight) / unitPx * PAR;
      var halfW = visH * (window.innerWidth / window.innerHeight) / 2;
      var n = Math.min(mobile ? 14 : 34, Math.round((span + visH) * (mobile ? 0.9 : 1.5)));
      for (var i = 0; i < n; i++) {
        var col = palette[i % palette.length];
        var g = new T.Group();
        var geo = geoFor(i);
        var solid = new T.Mesh(geo, new T.MeshStandardMaterial({
          color: 0x180a35, metalness: 0.7, roughness: 0.28, emissive: col, emissiveIntensity: 0.18, flatShading: true
        }));
        var wire = new T.LineSegments(new T.EdgesGeometry(geo, 20), new T.LineBasicMaterial({ color: col, transparent: true, opacity: 0.95 }));
        var halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: col, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false }));
        halo.scale.set(5, 5, 1);
        g.add(solid); g.add(wire); g.add(halo);
        var z = -9 + Math.random() * 11;
        var sc = 0.45 + Math.random() * 0.75;
        // keep most shapes toward the edges so they frame the content
        var side = Math.random() < 0.5 ? -1 : 1;
        var x = side * (halfW * (0.35 + Math.random() * 0.85));
        var y = 3 - (i / n) * (span + visH) - Math.random() * 2;
        g.position.set(x, y, z); g.scale.setScalar(sc);
        g.userData = { rs: [(Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.3], ph: Math.random() * 6.28, base: y, amp: 0.25 + Math.random() * 0.4 };
        scene.add(g); items.push({ g: g });
      }
      var N = mobile ? 320 : 900, arr = new Float32Array(N * 3);
      for (var k = 0; k < N; k++) {
        arr[k * 3] = (Math.random() - 0.5) * halfW * 3.2;
        arr[k * 3 + 1] = 5 - Math.random() * (span + visH + 8);
        arr[k * 3 + 2] = -16 + Math.random() * 20;
      }
      var pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(arr, 3));
      pts = new T.Points(pg, new T.PointsMaterial({ size: 0.2, map: dotTex, color: 0xd8b4fe, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false, sizeAttenuation: true }));
      scene.add(pts);
      built = true;
    }

    function resize() {
      var w = window.innerWidth, h = window.innerHeight;
      r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
      build();
    }

    function update(t) {
      if (!built) return;
      var sy = smooth.y;
      cam.position.y = -sy / unitPx * PAR;
      cam.position.x += (mouse.x * 0.9 - cam.position.x) * 0.04;
      cam.lookAt(cam.position.x * 0.25, cam.position.y - mouse.y * 0.45, 0);
      // cinematic dolly-zoom: the lens widens and rolls slightly while you scroll fast
      var dv = window.scrollY - sy;
      cam.fov += ((50 + Math.min(16, Math.abs(dv) * 0.04)) - cam.fov) * 0.1; cam.updateProjectionMatrix();
      cam.rotation.z += Math.max(-0.05, Math.min(0.05, dv * 0.00004));
      l1.position.set(Math.sin(t * 0.5) * 7, cam.position.y + Math.cos(t * 0.4) * 4, 4);
      l2.position.set(Math.cos(t * 0.35) * -7, cam.position.y - 2 + Math.sin(t * 0.6) * 3, 3);
      l3.position.set(Math.sin(t * 0.25 + 2) * 6, cam.position.y + 3, 2);
      for (var i = 0; i < items.length; i++) {
        var g = items[i].g, u = g.userData;
        g.rotation.x += u.rs[0] * 0.01; g.rotation.y += u.rs[1] * 0.01; g.rotation.z += u.rs[2] * 0.01;
        g.position.y = u.base + Math.sin(t * 0.7 + u.ph) * u.amp;
      }
      pts.rotation.y = t * 0.02;
      r.render(scene, cam);
    }
    return { resize: resize, update: update, rebuild: build, el: canvas, renderer: r };
  })();

  /* ================= 3D photo ================= */
  function roundedShape(w, h, r) {
    var s = new T.Shape(), x = -w / 2, y = -h / 2, X = w / 2, Y = h / 2, H = Math.PI / 2;
    s.moveTo(x + r[0], Y);
    s.lineTo(X - r[1], Y); s.absarc(X - r[1], Y - r[1], r[1], H, 0, true);
    s.lineTo(X, y + r[2]); s.absarc(X - r[2], y + r[2], r[2], 0, -H, true);
    s.lineTo(x + r[3], y); s.absarc(x + r[3], y + r[3], r[3], -H, -Math.PI, true);
    s.lineTo(x, Y - r[0]); s.absarc(x + r[0], Y - r[0], r[0], Math.PI, H, true);
    return s;
  }

  var photos = [];
  function Photo3D(frame, radii, tint, idleSpeed) {
    var img = frame.querySelector('img');
    if (!img) return;
    var W = frame.clientWidth, H = frame.clientHeight;
    if (!W || !H) return;
    var w = 4, h = 4 * H / W, pad = 1.28;
    var canvas = document.createElement('canvas'); canvas.className = 'gl-photo'; canvas.setAttribute('aria-hidden', 'true');
    var r = new T.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    r.setClearColor(0x000000, 0);
    r.outputEncoding = T.sRGBEncoding;
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
    var scene = new T.Scene();
    var fov = 30, cam = new T.PerspectiveCamera(fov, 1, 0.1, 60);
    var dist = (h * pad) / (2 * Math.tan(fov * Math.PI / 360));
    cam.position.set(0, 0, dist);

    scene.add(new T.AmbientLight(0xffffff, 0.8));
    var dir = new T.DirectionalLight(0xffffff, 0.75);
    dir.position.set(3, 4, 7); dir.castShadow = true;
    dir.shadow.mapSize.set(1024, 1024);
    var sc = dir.shadow.camera; sc.left = -6; sc.right = 6; sc.top = 7; sc.bottom = -7; sc.near = 1; sc.far = 24;
    scene.add(dir);
    var pl1 = new T.PointLight(0xd946ef, 1.6, 30); pl1.position.set(-4, 2, 4); scene.add(pl1);
    var pl2 = new T.PointLight(0x8b5cf6, 1.6, 30); pl2.position.set(4, -3, 4); scene.add(pl2);
    var pl3 = new T.PointLight(0x22d3ee, 0.7, 30); pl3.position.set(0, 4, -2); scene.add(pl3);

    // soft neon halo behind the photo
    var halo = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color: 0xa855f7, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false }));
    halo.scale.set(w * 2.3, h * 1.9, 1); halo.position.z = -1.2; scene.add(halo);
    // receives the shadow of the photo
    var shadowPlane = new T.Mesh(new T.PlaneGeometry(40, 40), new T.ShadowMaterial({ opacity: 0.5 }));
    shadowPlane.position.z = -1.6; shadowPlane.receiveShadow = true; scene.add(shadowPlane);

    var group = new T.Group(); scene.add(group);
    var ready = false, sideMat = null;

    new T.TextureLoader().load(img.currentSrc || img.src, function (tex) {
      tex.encoding = T.sRGBEncoding;
      tex.anisotropy = r.capabilities.getMaxAnisotropy();
      var bevel = 0.07, depth = 0.4;
      var geo = new T.ExtrudeGeometry(roundedShape(w, h, radii), {
        depth: depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 5, curveSegments: 48
      });
      geo.translate(0, 0, -depth / 2);
      var pos = geo.attributes.position, uv = geo.attributes.uv, bw = w + bevel * 2, bh = h + bevel * 2;
      for (var i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + bw / 2) / bw, (pos.getY(i) + bh / 2) / bh);
      uv.needsUpdate = true;
      var front = new T.MeshStandardMaterial({ map: tex, color: tint, roughness: 0.55, metalness: 0.05, emissive: 0x2a0a4a, emissiveMap: tex, emissiveIntensity: 0.18 });
      sideMat = new T.MeshStandardMaterial({ color: 0x5b21b6, metalness: 0.5, roughness: 0.3, emissive: 0xa855f7, emissiveIntensity: 1.3 });
      var mesh = new T.Mesh(geo, [front, sideMat]);
      mesh.castShadow = true; group.add(mesh);
      // additive neon outline just behind the photo
      var glow = new T.Mesh(geo, new T.MeshBasicMaterial({ color: 0xc026d3, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false }));
      glow.scale.set(1.045, 1.045, 1); glow.position.z = -0.25; group.add(glow);
      frame.appendChild(canvas); frame.classList.add('gl');
      ready = true; size(); r.render(scene, cam);
    }, undefined, function () { /* texture failed: keep the normal 2D photo */ });

    function size() {
      var cw = frame.clientWidth * pad, ch = frame.clientHeight * pad;
      if (!cw || !ch) return;
      r.setSize(cw, ch, false); cam.aspect = cw / ch; cam.updateProjectionMatrix();
    }
    var visible = true;
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { rootMargin: '120px' }).observe(frame);
    if ('ResizeObserver' in window) new ResizeObserver(size).observe(frame);

    var cur = { x: 0, y: 0 };
    function update(t) {
      if (!ready || !visible) return;
      var rc = frame.getBoundingClientRect();
      var nx = Math.max(-1, Math.min(1, (mouse.px - (rc.left + rc.width / 2)) / (window.innerWidth * 0.5)));
      var ny = Math.max(-1, Math.min(1, (mouse.py - (rc.top + rc.height / 2)) / (window.innerHeight * 0.5)));
      var vp = (rc.top + rc.height / 2 - window.innerHeight / 2) / window.innerHeight; // -1..1 scroll position
      var idle = reduce ? 0 : 1;
      var ty = nx * 0.42 + Math.sin(t * 0.6 * idleSpeed) * 0.1 * idle - vp * 0.28;
      var tx = -ny * 0.28 + Math.cos(t * 0.5 * idleSpeed) * 0.05 * idle + vp * 0.12;
      cur.x += (tx - cur.x) * 0.07; cur.y += (ty - cur.y) * 0.07;
      group.rotation.x = cur.x; group.rotation.y = cur.y;
      group.position.y = Math.sin(t * 1.1 * idleSpeed) * 0.07 * idle;
      group.position.z = 0.3 + Math.sin(t * 0.8) * 0.05 * idle;
      sideMat.emissive.setHSL(0.78 + Math.sin(t * 0.8) * 0.05, 1, 0.52);
      sideMat.emissiveIntensity = 1.1 + Math.sin(t * 1.6) * 0.35;
      halo.material.opacity = 0.75 + Math.sin(t * 1.3) * 0.15;
      r.render(scene, cam);
    }
    photos.push({ update: update });
  }

  // Hero photo: same arch shape as the CSS frame. About photo: leaf-corner shape.
  var heroFrame = document.querySelector('.hero-photo .frame');
  var aboutFrame = document.querySelector('.about-photo .frame');
  function startPhotos() {
    if (heroFrame) Photo3D(heroFrame, [1.58, 1.58, 0.32, 0.32], 0xd6c2ff, 1);
    if (aboutFrame) Photo3D(aboutFrame, [0.34, 1.5, 0.34, 1.5], 0xffffff, 0.8);
  }

  /* ================= Loop ================= */
  window.__stopFx = true;           // retire the old 2D particle canvas
  document.documentElement.classList.add('gl-on');
  bg.resize(); startPhotos();
  window.addEventListener('resize', function () { mobile = window.innerWidth < 800; bg.resize(); });
  window.addEventListener('load', function () { setTimeout(bg.rebuild, 400); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setTimeout(bg.rebuild, 200); });

  var last = 0;
  function tick(ms) {
    var t = ms / 1000;
    smooth.y += (window.scrollY - smooth.y) * 0.085;   // eased scroll for buttery parallax
    if (!document.hidden) {
      bg.update(reduce ? 0 : t);
      for (var i = 0; i < photos.length; i++) photos[i].update(t);
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
