/*
 * JarvisOrb – Präsenzfigur für das persönliche Jarvis-Cockpit.
 * Reines JavaScript, Canvas 2D, keine Abhängigkeiten.
 *
 * Nutzung:
 *   const orb = new JarvisOrb(document.getElementById('orb'), { size: 280 });
 *   orb.set({ zustand: 'spricht', partner: 'alex', praesenz: 'anwesend' });
 *   orb.attachAnalyser(analyserNode);   // Pegel aus echter Sprachausgabe
 *   orb.setLevel(0.6);                  // oder Pegel 0..1 von außen setzen
 *
 * Ebenen (siehe SPEC.md, Abschnitt 4):
 *   zustand:  aus | bereit | hoert | denkt | spricht | wartet | fuehrt | fehler
 *   partner:  alex | dritte          (+ partnerName, z. B. "MW")
 *   praesenz: anwesend | abwesend | fokus   (+ queued = Anzahl gesammelter Dinge)
 */
(function (global) {
  'use strict';

  var RGB = {
    P: [79, 179, 169],   // Petrol
    PL: [127, 209, 199], // Petrol hell
    A: [224, 164, 88],   // Bernstein
    W: [242, 244, 246],  // fast Weiß
    E: [229, 72, 77],    // Rot
    G: [75, 85, 99],     // Grau
    V: [183, 168, 255]   // Lavendel (Dritte)
  };
  // Grad pro Sekunde: [Bogen außen, Skala, Orbit-Punkte, Kern/Zellen-Rotation]
  var SPEED = {
    aus: [0, 0, 0, 0], bereit: [18, 3, 0, 0], hoert: [30, 6, 0, 0], denkt: [120, 20, 140, 0],
    spricht: [45, 8, 0, 0], wartet: [0, 0, 0, 0], fuehrt: [60, 12, 90, 60], fehler: [0, 0, 0, 0]
  };
  var NAMES = {
    aus: 'aus', bereit: 'bereit', hoert: 'hört zu', denkt: 'denkt', spricht: 'spricht',
    wartet: 'wartet auf dich', fuehrt: 'führt eine Aktion aus', fehler: 'Fehler'
  };

  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function rad(d) { return d * Math.PI / 180; }
  function roundRect(c, x, y, w, h, r) {
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function JarvisOrb(container, opts) {
    opts = opts || {};
    this.S = opts.size || 200;
    this.simulate = !!opts.simulate; // Demo: Pegel künstlich erzeugen
    this.st = { zustand: 'bereit', partner: 'alex', praesenz: 'anwesend', partnerName: 'MW', queued: 0 };
    this.set(opts.state || {}, true);

    var B = this.B = Math.round(this.S * 1.3);
    var dpr = global.devicePixelRatio || 1;
    var cv = this.canvas = document.createElement('canvas');
    cv.width = Math.round(B * dpr);
    cv.height = Math.round(B * dpr);
    cv.style.width = B + 'px';
    cv.style.height = B + 'px';
    cv.style.display = 'block';
    cv.setAttribute('role', 'img');
    container.appendChild(cv);
    this.ctx = cv.getContext('2d');
    this.ctx.scale(dpr, dpr);

    this.reduced = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    this.a1 = 30; this.a2 = 200; this.ad = 0; this.ao = 0; this.rot = 0; this.t = 0;
    this.level = 0.3; this.target = 0.3; this.ext = null; this.analyser = null; this.acc = 0;
    this.scale = this._targetScale();
    this._label();

    var self = this;
    this._tick = function (now) { self._loop(now); };
    this._vis = function () { if (!document.hidden) self._start(); };
    document.addEventListener('visibilitychange', this._vis);
    this._start();
  }

  JarvisOrb.prototype.set = function (patch, silent) {
    for (var k in patch) { if (Object.prototype.hasOwnProperty.call(patch, k)) this.st[k] = patch[k]; }
    if (!silent) { this._label(); if (this.reduced) { this.scale = this._targetScale(); this._draw(); } }
  };

  /** Pegel 0..1 von außen (z. B. aus eigener Audio-Pipeline). null = wieder automatisch. */
  JarvisOrb.prototype.setLevel = function (x) { this.ext = (x === null ? null : Math.max(0, Math.min(1, x))); };

  /** Web Audio AnalyserNode anhängen (Sprachausgabe oder Mikrofon). */
  JarvisOrb.prototype.attachAnalyser = function (analyser) {
    this.analyser = analyser;
    this.buf = analyser ? new Uint8Array(analyser.fftSize) : null;
  };

  /** Nur für die Demo: Mikrofon als Pegelquelle. Liefert den MediaStream zurück. */
  JarvisOrb.prototype.useMicrophone = function () {
    var self = this;
    return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (stream) {
      var ac = new (global.AudioContext || global.webkitAudioContext)();
      var an = ac.createAnalyser();
      an.fftSize = 1024;
      ac.createMediaStreamSource(stream).connect(an);
      self.attachAnalyser(an);
      return stream;
    });
  };

  JarvisOrb.prototype.destroy = function () {
    if (this.raf) cancelAnimationFrame(this.raf);
    document.removeEventListener('visibilitychange', this._vis);
    if (this.canvas.parentNode) this.canvas.parentNode.removeChild(this.canvas);
  };

  JarvisOrb.prototype._targetScale = function () {
    return this.st.praesenz === 'fokus' ? 0.35 : this.st.praesenz === 'abwesend' ? 0.72 : 1;
  };

  JarvisOrb.prototype._label = function () {
    if (!this.canvas) return;
    var st = this.st;
    this.canvas.setAttribute('aria-label', 'Jarvis ' + (NAMES[st.zustand] || st.zustand) +
      (st.partner === 'dritte' ? ', im Gespräch mit ' + st.partnerName : '') +
      (st.praesenz === 'fokus' ? ', Fokusmodus' : ''));
  };

  JarvisOrb.prototype._start = function () {
    if (this.raf) return;
    this.last = performance.now();
    if (this.reduced) { this._draw(); return; }
    this.raf = requestAnimationFrame(this._tick);
  };

  JarvisOrb.prototype._loop = function (now) {
    this.raf = null;
    if (document.hidden) return; // Tab verdeckt: Animation pausiert
    var dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.t += dt;

    var fokus = this.st.praesenz === 'fokus';
    var sp = fokus ? SPEED.aus : (SPEED[this.st.zustand] || SPEED.bereit);
    this.a1 += sp[0] * dt; this.a2 -= sp[0] * 0.7 * dt; this.ad += sp[1] * dt; this.ao += sp[2] * dt; this.rot += sp[3] * dt;

    var lv;
    if (this.analyser) {
      this.analyser.getByteTimeDomainData(this.buf);
      var sum = 0;
      for (var i = 0; i < this.buf.length; i++) { var v = (this.buf[i] - 128) / 128; sum += v * v; }
      lv = Math.min(1, Math.sqrt(sum / this.buf.length) * 4);
      this.level += (lv - this.level) * Math.min(1, dt * 12);
    } else if (this.ext !== null) {
      this.level += (this.ext - this.level) * Math.min(1, dt * 12);
    } else if (this.simulate) {
      this.acc += dt;
      if (this.acc > 0.15) { this.acc = 0; this.target = Math.random() < 0.18 ? 0.02 : 0.35 + 0.65 * Math.random(); }
      this.level += (this.target - this.level) * Math.min(1, dt * 8);
    } else {
      this.level += (0.3 - this.level) * Math.min(1, dt * 4);
    }

    this.scale += (this._targetScale() - this.scale) * Math.min(1, dt * 8);
    this._draw();
    this.raf = requestAnimationFrame(this._tick);
  };

  JarvisOrb.prototype._draw = function () {
    var c = this.ctx, S = this.S, B = this.B, st = this.st, z = st.zustand;
    var still = this.reduced || st.praesenz === 'fokus';
    var t = still ? 0 : this.t;
    var lv = still ? 0.4 : this.level;
    var b = 0.5 + 0.5 * Math.sin(2 * Math.PI * t / 4);
    var q = 0.5 + 0.5 * Math.sin(2 * Math.PI * t / 1.6);

    var ck = 'P', kk = 'P', square = false, coreD = S * 0.22, coreO = 0.95, coreS = 1, glow = 0.5, flat = false, bang = false;
    if (z === 'aus') { ck = 'G'; kk = 'G'; flat = true; glow = 0; coreD = S * 0.18; coreO = 0.6; }
    else if (z === 'bereit') { glow = 0.45 + 0.3 * b; coreS = 1 + 0.05 * b; }
    else if (z === 'hoert') { kk = 'PL'; glow = 0.5 + 0.45 * lv; coreS = 1 + 0.12 * lv; }
    else if (z === 'denkt') { glow = 0.6; coreO = 0.85; }
    else if (z === 'spricht') { kk = 'PL'; glow = 0.55 + 0.45 * lv; coreS = 1 + 0.15 * lv; }
    else if (z === 'wartet') { ck = 'A'; kk = 'A'; glow = 0.35 + 0.4 * q; coreO = 0.7 + 0.3 * q; }
    else if (z === 'fuehrt') { ck = 'W'; kk = 'W'; square = true; coreD = S * 0.24; glow = 0.9; }
    else if (z === 'fehler') { ck = 'E'; kk = 'E'; flat = true; glow = 0.3; bang = true; }
    var col = RGB[ck], kcol = RGB[kk];
    var big = S >= 100;
    var rot = this.reduced ? 0 : rad(this.rot);

    c.clearRect(0, 0, B, B);
    c.save();
    c.translate(B / 2, B / 2);
    c.scale(this.scale, this.scale);
    var baseA = st.praesenz === 'abwesend' ? 0.85 : 1;
    c.globalAlpha = baseA;

    // Lichthof
    if (glow > 0) {
      var g = c.createRadialGradient(0, 0, 0, 0, 0, S * 0.5);
      g.addColorStop(0, rgba(col, 0.34 * glow));
      g.addColorStop(0.38, rgba(col, 0.1 * glow));
      g.addColorStop(0.68, rgba(col, 0));
      c.fillStyle = g;
      c.beginPath(); c.arc(0, 0, S * 0.5, 0, 2 * Math.PI); c.fill();
    }

    // Skala (72 Striche)
    if (big) {
      c.save();
      c.rotate(rad(this.ad));
      c.strokeStyle = rgba(col, flat ? 0.25 : 0.45);
      c.lineWidth = Math.max(1, S / 260);
      c.lineCap = 'round';
      c.beginPath();
      for (var k = 0; k < 72; k++) {
        var a = rad(k * 5), ra = S * (k % 6 === 0 ? 0.455 : 0.472), rb = S * 0.49;
        c.moveTo(ra * Math.sin(a), -ra * Math.cos(a));
        c.lineTo(rb * Math.sin(a), -rb * Math.cos(a));
      }
      c.stroke();
      c.restore();
    }

    // Bogenringe
    var lw = Math.max(1, S / 120), dim = ck === 'G' ? 0.35 : 1;
    function arc(r, start, len, color, blur) {
      c.save();
      if (blur) { c.shadowBlur = blur; c.shadowColor = color; }
      c.strokeStyle = color; c.lineWidth = lw; c.lineCap = 'round';
      c.beginPath(); c.arc(0, 0, r, start, start + len); c.stroke();
      c.restore();
    }
    arc(S * 0.465, rad(this.a1) - Math.PI / 2, rad(100), rgba(col, 0.9 * dim), flat ? 0 : S * 0.03);
    arc(S * 0.465, rad(this.a1) + rad(150), rad(50), rgba(col, 0.25 * dim), 0);
    if (big) {
      arc(S * 0.28, rad(this.a2) + Math.PI / 2, rad(90), rgba(col, 0.75 * dim), 0);
      arc(S * 0.28, rad(this.a2) - rad(40), rad(40), rgba(col, 0.2 * dim), 0);
    }

    // Ebene B: Dritte im Gespräch
    if (st.partner === 'dritte') {
      c.save();
      c.rotate(rad(t * 20));
      c.setLineDash([S * 0.035, S * 0.025]);
      c.strokeStyle = rgba(RGB.V, 1);
      c.lineWidth = Math.max(1, S / 100);
      c.beginPath(); c.arc(0, 0, S * 0.54, 0, 2 * Math.PI); c.stroke();
      c.restore();
    }

    // 16 Zellen – tragen Ebene A
    var N = 16, R = S * 0.36, w = Math.max(2, S * 0.032), L0 = S * 0.085;
    c.save();
    c.lineCap = 'round';
    c.lineWidth = w;
    c.strokeStyle = rgba(col, 1);
    if (!flat) { c.shadowBlur = S * 0.035; c.shadowColor = rgba(col, 0.75); }
    for (var i = 0; i < N; i++) {
      var o = 0.8, L = L0;
      if (z === 'aus') { o = 0.45; L = L0 * 0.7; }
      else if (z === 'bereit') { o = 0.4 + 0.35 * b; L = L0 * (0.9 + 0.15 * b); }
      else if (z === 'hoert') { o = 0.9; L = L0 * (0.8 + 1.2 * lv * (0.55 + 0.45 * Math.sin(i * 2.3 + t * 7))); }
      else if (z === 'denkt') { o = 0.18 + 0.82 * Math.pow(Math.max(0, Math.cos(2 * Math.PI * (i / N - t / 1.2))), 4); }
      else if (z === 'spricht') { o = 0.95; L = L0 * (0.7 + 2 * lv * (0.5 + 0.5 * Math.sin(i * 1.7 + t * 9))); }
      else if (z === 'wartet') { o = i === 0 ? 0.4 + 0.6 * q : 0.3; L = i === 0 ? L0 * 1.5 : L0; }
      else if (z === 'fuehrt') { o = 1; L = L0 * 1.2; }
      else if (z === 'fehler') { o = i % 2 ? 0.12 : 0.9; }
      var an = rad(i * 360 / N) + rot, sx = Math.sin(an), sy = -Math.cos(an);
      var r1 = R - L / 2 + w / 2, r2 = R + L / 2 - w / 2;
      c.globalAlpha = baseA * o;
      c.beginPath(); c.moveTo(sx * r1, sy * r1); c.lineTo(sx * r2, sy * r2); c.stroke();
    }
    c.restore();

    // Orbit-Punkte (nur Denkt / Führt aus)
    if (big && !this.reduced && (z === 'denkt' || z === 'fuehrt')) {
      var rd = S * 0.43, ds = Math.max(2, S * 0.022);
      c.save();
      c.fillStyle = rgba(col, 1); c.shadowBlur = ds * 3; c.shadowColor = rgba(col, 0.9);
      for (var d = 0; d < 3; d++) {
        var ad = rad(this.ao + d * 120);
        c.beginPath(); c.arc(rd * Math.sin(ad), -rd * Math.cos(ad), ds / 2, 0, 2 * Math.PI); c.fill();
      }
      c.restore();
    }

    // Kern-Ring
    var cr = coreD * 0.8;
    c.save();
    c.rotate(rot);
    c.strokeStyle = rgba(kcol, 0.5); c.lineWidth = 1;
    c.beginPath();
    if (square) roundRect(c, -cr, -cr, 2 * cr, 2 * cr, cr * 0.48); else c.arc(0, 0, cr, 0, 2 * Math.PI);
    c.stroke();
    c.restore();

    // Kern
    var h = coreD / 2;
    c.save();
    c.rotate(rot);
    c.scale(coreS, coreS);
    c.globalAlpha = baseA * coreO;
    if (flat) {
      c.fillStyle = rgba(kcol, 1);
    } else {
      var cg = c.createRadialGradient(-h * 0.24, -h * 0.36, 0, 0, 0, h * 1.1);
      cg.addColorStop(0, '#ffffff');
      cg.addColorStop(0.42, rgba(kcol, 1));
      cg.addColorStop(1, rgba(kcol, 0.45));
      c.fillStyle = cg;
      c.shadowBlur = S * 0.1; c.shadowColor = rgba(kcol, 0.7);
    }
    c.beginPath();
    if (square) roundRect(c, -h, -h, coreD, coreD, coreD * 0.18); else c.arc(0, 0, h, 0, 2 * Math.PI);
    c.fill();
    if (bang) {
      c.shadowBlur = 0; c.fillStyle = '#0f1115';
      c.font = '700 ' + Math.round(coreD * 0.55) + 'px Inter, system-ui, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('!', 0, h * 0.05);
    }
    c.restore();

    // Initialen bei Dritten
    if (st.partner === 'dritte') {
      var bd = S * 0.24, bx = S * 0.42, by = S * 0.42;
      c.save();
      c.shadowBlur = S * 0.05; c.shadowColor = rgba(RGB.V, 0.6);
      c.fillStyle = rgba(RGB.V, 1);
      c.beginPath(); c.arc(bx, by, bd / 2, 0, 2 * Math.PI); c.fill();
      c.shadowBlur = 0;
      c.lineWidth = Math.max(1, S / 70); c.strokeStyle = '#0f1115'; c.stroke();
      c.fillStyle = '#14121f';
      c.font = '700 ' + Math.round(bd * 0.36) + 'px Inter, system-ui, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(String(st.partnerName).slice(0, 3), bx, by + 1);
      c.restore();
    }
    c.restore();

    // Zähler (Ebene C: abwesend / Fokus)
    if (st.queued > 0 && st.praesenz !== 'anwesend') {
      var qs = Math.max(18, Math.round(S * 0.13)), qx = B - B * 0.08 - qs / 2, qy = B * 0.08 + qs / 2;
      c.fillStyle = '#e0a458';
      c.beginPath(); c.arc(qx, qy, qs / 2, 0, 2 * Math.PI); c.fill();
      c.fillStyle = '#0f1115';
      c.font = '700 ' + Math.max(11, Math.round(S * 0.07)) + 'px Inter, system-ui, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(String(st.queued), qx, qy + 1);
    }
  };

  global.JarvisOrb = JarvisOrb;
})(window);
