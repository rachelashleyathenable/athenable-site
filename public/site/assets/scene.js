/* Athenable — scroll-driven particle scene (Three.js r159, global THREE).
   One fixed WebGL canvas. Particles morph between six symbolic shapes as the visitor scrolls:
     0 Crystal (precision, Athenable's intelligence)
     1 Scattered particles (information dispersed across company systems)
     2 Structured lattice (information organised into usable intelligence)
     3 Capsule (the pharmaceutical sector)
     4 Network (relationships between ecosystem stakeholders)
     5 Three axes (Athenable's three activities)
     6 Sphere (intelligence at work)
   Sections declare which shape they show with data-stage="n". The scene is a metaphor for data;
   it never depicts a manufacturing process.
   Fallback: html.no-3d (reduced motion, no WebGL, or no THREE) shows still images instead. */
(function () {
  var root = document.documentElement;
  var params = new URLSearchParams(location.search);
  var stillMode = params.has('still');
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced && !stillMode) { root.classList.add('no-3d'); return; }
  if (!window.THREE) { root.classList.add('no-3d'); return; }
  var host = document.getElementById('stage');
  if (!host) return;

  var THREE = window.THREE;
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: stillMode });
  } catch (e) { root.classList.add('no-3d'); return; }
  if (!renderer || !renderer.getContext()) { root.classList.add('no-3d'); return; }

  var small = Math.min(innerWidth, innerHeight) < 700 || (navigator.hardwareConcurrency || 8) <= 4;
  var N = small ? 1800 : 6000;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 1.75));
  renderer.setClearColor(0x000000, 0);
  host.insertBefore(renderer.domElement, host.firstChild);
  renderer.domElement.setAttribute('aria-hidden', 'true');

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.set(0, 0, 10);
  var group = new THREE.Group();
  scene.add(group);

  // ---------- helpers ----------
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function gauss() { var u = rnd() || 1e-6, v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function segSampler(segs) {
    var total = 0, acc = [];
    segs.forEach(function (s) { var l = Math.hypot(s[2] - s[0], s[3] - s[1]); total += l; acc.push(total); });
    return function () {
      var r = rnd() * total, i = 0;
      while (acc[i] < r) i++;
      var s = segs[i], t = rnd();
      return [s[0] + (s[2] - s[0]) * t, s[1] + (s[3] - s[1]) * t];
    };
  }
  function rot(x, y, a) { var c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; }

  // ---------- shapes ----------
  function snowflakeSegs(R) {
    var segs = [];
    for (var k = 0; k < 6; k++) {
      var a = k * Math.PI / 3;
      var p0 = rot(R * 0.12, 0, a), p1 = rot(R, 0, a);
      segs.push([p0[0], p0[1], p1[0], p1[1]]);
      [[0.36, 0.30], [0.58, 0.24], [0.78, 0.15]].forEach(function (b) {
        var base = rot(R * b[0], 0, a);
        [-1, 1].forEach(function (sgn) {
          var tip = rot(R * b[1], 0, a + sgn * Math.PI / 3);
          segs.push([base[0], base[1], base[0] + tip[0], base[1] + tip[1]]);
        });
      });
      var h0 = rot(R * 0.2, 0, a), h1 = rot(R * 0.2, 0, a + Math.PI / 3);
      segs.push([h0[0], h0[1], h1[0], h1[1]]);
    }
    return segs;
  }
  function shapeCrystal(scale) {
    var out = new Float32Array(N * 3), sample = segSampler(snowflakeSegs(2.9 * scale));
    for (var i = 0; i < N; i++) {
      var x, y, z;
      if (rnd() < 0.9) { var p = sample(); x = p[0] + gauss() * 0.025; y = p[1] + gauss() * 0.025; z = gauss() * 0.06; }
      else { var r = 3.4 * scale * Math.sqrt(rnd()), a = rnd() * 6.283; x = Math.cos(a) * r; y = Math.sin(a) * r; z = gauss() * 0.6; }
      out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
    }
    return out;
  }
  function shapeScattered() {
    var out = new Float32Array(N * 3), c = [[-1.7, 1.25], [1.6, 1.4], [-1.5, -1.3], [1.8, -1.2]];
    for (var i = 0; i < N; i++) {
      var x, y, z;
      if (rnd() < 0.8) { var k = i % 4; x = c[k][0] + gauss() * 0.5; y = c[k][1] + gauss() * 0.42; z = gauss() * 0.5; }
      else { x = (rnd() - 0.5) * 7; y = (rnd() - 0.5) * 5.6; z = (rnd() - 0.5) * 3; }
      out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
    }
    return out;
  }
  function shapeLattice() {
    // honeycomb lattice on a tilted plane: the crystal's hexagonal order, now applied to information
    var segs = [], s = 0.42, h = s * Math.sqrt(3) / 2, R = 3.1;
    for (var q = -9; q <= 9; q++) for (var r = -9; r <= 9; r++) {
      var cx = 1.5 * s * q, cy = h * (2 * r + (q & 1));
      if (Math.hypot(cx, cy) > R) continue;
      for (var k = 0; k < 3; k++) {
        var a0 = k * Math.PI / 3, a1 = (k + 1) * Math.PI / 3;
        segs.push([cx + s * Math.cos(a0), cy + s * Math.sin(a0), cx + s * Math.cos(a1), cy + s * Math.sin(a1)]);
      }
    }
    var sample = segSampler(segs), out = new Float32Array(N * 3), tilt = -1.0, ca = Math.cos(tilt), sa = Math.sin(tilt);
    for (var i = 0; i < N; i++) {
      var p = sample(), x = p[0] + gauss() * 0.012, y = p[1] + gauss() * 0.012;
      var z = 0.12 * Math.sin(x * 1.4) * Math.cos(y * 1.1);
      var yy = y * ca - z * sa, zz = y * sa + z * ca;
      var rr = rot(x, yy, 0.25);
      out[i * 3] = rr[0] * 1.05; out[i * 3 + 1] = rr[1] * 1.05 + 0.1; out[i * 3 + 2] = zz;
    }
    return out;
  }
  function capsulePoint(scale, interior) {
    var r = 0.9 * scale, L = 1.15 * scale, x, y, z;
    if (interior) {
      var u = rnd() * 2 - 1; var rr = r * 0.82 * Math.sqrt(rnd()), th = rnd() * 6.283;
      y = u * (L + r * 0.4); x = Math.cos(th) * rr; z = Math.sin(th) * rr;
    } else if (rnd() < L / (L + r)) {
      var th2 = rnd() * 6.283; y = (rnd() * 2 - 1) * L; x = Math.cos(th2) * r; z = Math.sin(th2) * r;
    } else {
      var v = [gauss(), gauss(), gauss()], n = Math.hypot(v[0], v[1], v[2]) || 1;
      x = v[0] / n * r; z = v[2] / n * r; y = Math.abs(v[1] / n * r) * (rnd() < 0.5 ? -1 : 1);
      y += y > 0 ? L : -L;
    }
    var p = rot(x, y, -0.62);
    return [p[0], p[1], z];
  }
  function shapeCapsule() {
    var out = new Float32Array(N * 3);
    for (var i = 0; i < N; i++) { var p = capsulePoint(1.15, rnd() < 0.22); out[i * 3] = p[0]; out[i * 3 + 1] = p[1]; out[i * 3 + 2] = p[2]; }
    return out;
  }
  var NODES = [
    { key: 'research', label: 'Research laboratories' },
    { key: 'suppliers', label: 'Suppliers' },
    { key: 'manufacturers', label: 'Pharmaceutical manufacturers', core: true },
    { key: 'analytical', label: 'Analytical laboratories' },
    { key: 'distribution', label: 'Distribution networks' },
    { key: 'pharmacies', label: 'Pharmacies' },
    { key: 'patients', label: 'Patients' }
  ];
  NODES.forEach(function (n, k) {
    var a = Math.PI / 2 - k * (2 * Math.PI / NODES.length);
    n.pos = [Math.cos(a) * 2.45, Math.sin(a) * 2.05, 0];
  });
  function shapeNetwork() {
    var out = new Float32Array(N * 3), edges = [];
    NODES.forEach(function (n, k) { edges.push([[0, 0], n.pos]); edges.push([n.pos, NODES[(k + 1) % NODES.length].pos]); });
    for (var i = 0; i < N; i++) {
      var r = rnd(), x, y, z;
      if (r < 0.42) { var p = capsulePoint(0.5, rnd() < 0.2); x = p[0]; y = p[1]; z = p[2]; }
      else if (r < 0.72) { var n = NODES[i % NODES.length].pos; x = n[0] + gauss() * 0.11; y = n[1] + gauss() * 0.11; z = gauss() * 0.11; }
      else { var e = edges[i % edges.length], t = rnd(); x = e[0][0] + (e[1][0] - e[0][0]) * t; y = e[0][1] + (e[1][1] - e[0][1]) * t; z = gauss() * 0.02; }
      out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
    }
    return out;
  }
  function shapeSphere() {
    var out = new Float32Array(N * 3), core = shapeCrystal(0.32), shell = Math.floor(N * 0.72), ga = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < N; i++) {
      if (i < shell) {
        var y = 1 - (i / (shell - 1)) * 2, rr = Math.sqrt(1 - y * y), th = ga * i, R = 2.45;
        out[i * 3] = Math.cos(th) * rr * R; out[i * 3 + 1] = y * R; out[i * 3 + 2] = Math.sin(th) * rr * R;
      } else { out[i * 3] = core[i * 3]; out[i * 3 + 1] = core[i * 3 + 1]; out[i * 3 + 2] = core[i * 3 + 2]; }
    }
    return out;
  }

  function shapeAxes() {
    // the crystal's three axes = Athenable's three activities; the core axis (SPP) carries the most light
    var out = new Float32Array(N * 3), R = 2.7, angles = [Math.PI / 2, Math.PI / 2 + Math.PI / 3, Math.PI / 2 - Math.PI / 3];
    for (var i = 0; i < N; i++) {
      var r = rnd(), k = r < 0.5 ? 0 : r < 0.75 ? 1 : 2, a = angles[k], x, y, z;
      if (rnd() < 0.7) { var t = (rnd() * 2 - 1) * R; x = Math.cos(a) * t + gauss() * 0.03; y = Math.sin(a) * t + gauss() * 0.03; z = gauss() * 0.05; }
      else { var end = rnd() < 0.5 ? R : -R; x = Math.cos(a) * end + gauss() * 0.16; y = Math.sin(a) * end + gauss() * 0.16; z = gauss() * 0.16; }
      out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
    }
    return out;
  }
  var SHAPES = [shapeCrystal(1), shapeScattered(), shapeLattice(), shapeCapsule(), shapeNetwork(), shapeAxes(), shapeSphere()];
  // Where each shape sits on screen (x, y, scale) so it never fights with the text
  // wide screens: x is a fraction of the visible half-width, so shapes stay beside the text at any width
  var LAYOUT_WIDE = [[0.62, -0.2, 0.74], [0.5, 0, 0.85], [-0.5, 0, 0.88], [0.5, 0, 0.95], [0.5, 0, 0.88], [0.55, 0, 0.85], [0, 0.2, 1.15]];
  var LAYOUT_NARROW = [[0, 0.6, 0.72], [0, 0.4, 0.7], [0, 0.5, 0.75], [0, 0.6, 0.8], [0, 0.9, 0.72], [0, 0.6, 0.7], [0, 0.2, 0.9]];

  // ---------- particles ----------
  var geom = new THREE.BufferGeometry();
  var pos = new Float32Array(N * 3), col = new Float32Array(N * 3), delay = new Float32Array(N), drift = new Float32Array(N * 3), phase = new Float32Array(N);
  var palette = [new THREE.Color('#BFD3FF'), new THREE.Color('#FFFFFF'), new THREE.Color('#6389D9'), new THREE.Color('#9DB6EC')];
  for (var i = 0; i < N; i++) {
    var r = rnd(), c = r < 0.45 ? palette[0] : r < 0.65 ? palette[1] : r < 0.85 ? palette[2] : palette[3];
    var b = 0.7 + rnd() * 0.3;
    col[i * 3] = c.r * b; col[i * 3 + 1] = c.g * b; col[i * 3 + 2] = c.b * b;
    delay[i] = rnd(); phase[i] = rnd() * 6.283;
    drift[i * 3] = gauss() * 0.9; drift[i * 3 + 1] = gauss() * 0.9; drift[i * 3 + 2] = gauss() * 0.9;
  }
  pos.set(SHAPES[0]);
  geom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geom.setAttribute('color', new THREE.BufferAttribute(col, 3));

  var spr = document.createElement('canvas'); spr.width = spr.height = 64;
  var g = spr.getContext('2d'), grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)'); grd.addColorStop(0.25, 'rgba(255,255,255,.75)'); grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd; g.fillRect(0, 0, 64, 64);
  var mat = new THREE.PointsMaterial({ size: small ? 0.085 : 0.072, map: new THREE.CanvasTexture(spr), vertexColors: true, transparent: true, opacity: 0.92, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  var points = new THREE.Points(geom, mat);
  group.add(points);
  // soft halo: same particles, larger and faint, for an icy glow without post-processing
  var haloMat = new THREE.PointsMaterial({ size: small ? 0.24 : 0.22, map: mat.map, vertexColors: true, transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
  group.add(new THREE.Points(geom, haloMat));

  // network lines (fade in around stage 4)
  var lp = [];
  NODES.forEach(function (n, k) { var m = NODES[(k + 1) % NODES.length].pos; lp.push(0, 0, 0, n.pos[0], n.pos[1], 0, n.pos[0], n.pos[1], 0, m[0], m[1], 0); });
  var lgeom = new THREE.BufferGeometry(); lgeom.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
  var lmat = new THREE.LineBasicMaterial({ color: 0x6389D9, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  group.add(new THREE.LineSegments(lgeom, lmat));

  // HTML labels for the network nodes (real text, readable by screen readers via the ecosystem list)
  var labelHost = document.getElementById('stage-labels');
  NODES.forEach(function (n) {
    if (!labelHost) return;
    var el = document.createElement('span');
    el.className = 'node-label' + (n.core ? ' node-label--core' : '');
    el.textContent = n.label; el.setAttribute('aria-hidden', 'true');
    labelHost.appendChild(el); n.el = el;
  });

  // ---------- scroll → stage ----------
  var markers = Array.prototype.slice.call(document.querySelectorAll('[data-stage]'));
  function scrollStage() {
    if (stillMode) return parseFloat(params.get('still')) || 0;
    var anchor = innerHeight / 2, list = [];
    markers.forEach(function (m) { var r = m.getBoundingClientRect(); list.push([r.top + r.height / 2, parseFloat(m.getAttribute('data-stage'))]); });
    if (!list.length) return 0;
    if (anchor <= list[0][0]) return list[0][1];
    for (var k = 0; k < list.length - 1; k++) {
      if (anchor >= list[k][0] && anchor <= list[k + 1][0]) {
        var t = (anchor - list[k][0]) / (list[k + 1][0] - list[k][0]);
        return list[k][1] + (list[k + 1][1] - list[k][1]) * t;
      }
    }
    return list[list.length - 1][1];
  }

  var stage = scrollStage(), target = stage, mouseX = 0, mouseY = 0;
  function smooth(t) { return t * t * (3 - 2 * t); }
  function clamp01(t) { return t < 0 ? 0 : t > 1 ? 1 : t; }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function resize() {
    var w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  addEventListener('resize', function () { resize(); requestRender(); });
  addEventListener('scroll', requestRender, { passive: true });
  // Mouse: moving horizontally turns the crystal on itself (one screen width = one full 360° turn).
  // Works whether or not the page is scrolling; the turn eases in for a smooth, physical feel.
  // Vertical moves tip it over the same way (one screen height = one full turn). Applies to every shape.
  var spinTarget = 0, spinAngle = 0, tipTarget = 0, tipAngle = 0, lastPX = null, lastPY = null;
  addEventListener('pointermove', function (e) {
    if (lastPX !== null && e.pointerType !== 'touch') {
      spinTarget += (e.clientX - lastPX) / innerWidth * Math.PI * 2;
      tipTarget += (e.clientY - lastPY) / innerHeight * Math.PI * 2;
    }
    lastPX = e.clientX; lastPY = e.clientY;
    mouseX = e.clientX / innerWidth - 0.5; mouseY = e.clientY / innerHeight - 0.5;
    requestRender();
  }, { passive: true });
  document.addEventListener('pointerleave', function () { lastPX = lastPY = null; });
  resize();

  // Only animate while an immersive scene is on screen
  var visible = 0, running = false, last = 0;
  var scenes = document.querySelectorAll('.scene');
  var onScreen = new Set();
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) onScreen.add(e.target); else onScreen.delete(e.target); });
      visible = onScreen.size; requestRender();
    });
    scenes.forEach(function (s) { io.observe(s); });
  } else { visible = 1; }
  document.addEventListener('visibilitychange', requestRender);
  function requestRender() { if (!running) { running = true; requestAnimationFrame(frame); } }

  var v3 = new THREE.Vector3();
  function frame(now) {
    var dt = Math.min((now - last) / 1000 || 0.016, 0.05); last = now;
    target = scrollStage();
    stage = stillMode ? target : lerp(stage, target, 1 - Math.pow(0.0015, dt));
    var time = stillMode ? 0 : now / 1000;

    var i0 = Math.max(0, Math.min(SHAPES.length - 1, Math.floor(stage))), i1 = Math.min(SHAPES.length - 1, i0 + 1), f = stage - i0;
    var A = SHAPES[i0], B = SHAPES[i1];
    for (var i = 0; i < N; i++) {
      var t = smooth(clamp01(f * 1.6 - delay[i] * 0.6)), swirl = Math.sin(Math.PI * t) * 0.55, j = i * 3;
      var wob = stillMode ? 0 : 0.03;
      pos[j] = A[j] + (B[j] - A[j]) * t + drift[j] * swirl + Math.sin(time * 0.8 + phase[i]) * wob;
      pos[j + 1] = A[j + 1] + (B[j + 1] - A[j + 1]) * t + drift[j + 1] * swirl + Math.cos(time * 0.7 + phase[i]) * wob;
      pos[j + 2] = A[j + 2] + (B[j + 2] - A[j + 2]) * t + drift[j + 2] * swirl;
    }
    geom.attributes.position.needsUpdate = true;

    var narrow = camera.aspect < 0.95, L = narrow ? LAYOUT_NARROW : LAYOUT_WIDE, fs = smooth(clamp01(f));
    var halfW = Math.tan(camera.fov * Math.PI / 360) * camera.position.z * camera.aspect;
    var xk = narrow ? 1 : halfW, sk = narrow ? 1 : Math.min(1, halfW / 5.6);
    group.position.set(lerp(L[i0][0], L[i1][0], fs) * xk, lerp(L[i0][1], L[i1][1], fs), 0);
    group.scale.setScalar(lerp(L[i0][2], L[i1][2], fs) * sk);
    // full 360° turn for the crystal (and the final sphere); gentle sway for the other shapes
    var cw = smooth(clamp01(1 - stage)), sw = smooth(clamp01(stage - 5));
    var ease = 1 - Math.pow(0.004, dt);
    spinAngle += (spinTarget - spinAngle) * ease;
    tipAngle += (tipTarget - tipAngle) * ease;
    // every illustration follows the mouse on both axes; crystal and sphere also turn slowly on their own
    var auto = time * 0.15, sway = Math.sin(time * 0.12) * 0.25;
    group.rotation.order = 'YXZ';
    group.rotation.y = spinAngle + auto * (cw + 0.6 * sw) + sway * (1 - cw - sw);
    group.rotation.x = tipAngle + 0.12 * cw;
    group.rotation.z = 0;
    mat.opacity = narrow ? 0.65 : 1; haloMat.opacity = narrow ? 0.06 : 0.1;

    var net = clamp01(1 - Math.abs(stage - 4) * 1.6);
    lmat.opacity = net * 0.38;
    group.updateMatrixWorld();
    NODES.forEach(function (n) {
      if (!n.el) return;
      if (net < 0.05) { n.el.style.opacity = 0; return; }
      v3.set(n.pos[0], n.pos[1], 0); group.localToWorld(v3); v3.project(camera);
      var half = (n.el.offsetWidth || 120) / 2 + 12;
      n.el.style.left = Math.max(half, Math.min(innerWidth - half, (v3.x + 1) / 2 * innerWidth)) + 'px';
      n.el.style.top = ((1 - v3.y) / 2 * innerHeight) + 'px';
      n.el.style.opacity = narrow ? 0 : net;
    });

    renderer.render(scene, camera);
    var settling = Math.abs(target - stage) > 0.001 || Math.abs(spinTarget - spinAngle) > 0.002 || Math.abs(tipTarget - tipAngle) > 0.002;
    if (!stillMode && !document.hidden && (visible > 0 || settling)) requestAnimationFrame(frame);
    else { running = false; if (stillMode) window.__stillReady = true; }
  }
  requestRender();
})();
