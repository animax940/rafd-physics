/* خلفية متحركة من هوية الدرس: شحنات موجبة وسالبة تطفو وتتجاذب بخفة */
(function (R) {
  const S = R.Store;
  const B = {};
  let cv, cx, W, H, dpr, parts = [], raf = 0, cols = {}, running = false;
  function readCols() { const T = R.Theme; cols = { pos: T.cssVar('particle-pos'), neg: T.cssVar('particle-neg'), line: T.cssVar('glow') }; }
  function resize() { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); }
  function seed() {
    const n = Math.round(Math.min(46, (W * H) / 32000));
    parts = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .25, vy: (Math.random() - .5) * .25, q: Math.random() < .5 ? 1 : -1, r: 7 + Math.random() * 7, ph: Math.random() * 6.28 }));
  }
  function frame(t) {
    if (!running) return;
    cx.clearRect(0, 0, W, H);
    const m = S.settings.motion || 1;
    for (let i = 0; i < parts.length; i++) {
      const a = parts[i];
      for (let j = i + 1; j < parts.length; j++) {
        const b = parts[j], dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
        if (d2 < 22000) {
          const d = Math.sqrt(d2) || 1, f = (a.q * b.q) * 0.0009 / m * (1 - d / 150);   // متشابهة تتنافر (f>0)، مختلفة تتجاذب (f<0)
          a.vx -= f * dx / d; a.vy -= f * dy / d; b.vx += f * dx / d; b.vy += f * dy / d;
          if (a.q !== b.q) { cx.globalAlpha = .12 * (1 - d / 148); cx.strokeStyle = cols.line; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke(); }
        }
      }
    }
    for (const p of parts) {
      p.vx *= .995; p.vy *= .995;
      const sp = Math.hypot(p.vx, p.vy); if (sp > .45) { p.vx *= .45 / sp; p.vy *= .45 / sp; }
      if (sp < .05) { p.vx += (Math.random() - .5) * .04; p.vy += (Math.random() - .5) * .04; }
      p.x += p.vx / m; p.y += p.vy / m;
      if (p.x < -20) p.x = W + 20; if (p.x > W + 20) p.x = -20; if (p.y < -20) p.y = H + 20; if (p.y > H + 20) p.y = -20;
      const c = p.q > 0 ? cols.pos : cols.neg, pulse = .75 + .25 * Math.sin(t / 900 + p.ph);
      cx.globalAlpha = .1 * pulse; cx.fillStyle = c; cx.beginPath(); cx.arc(p.x, p.y, p.r * 2.2, 0, 6.29); cx.fill();
      cx.globalAlpha = .38 * pulse; cx.strokeStyle = c; cx.lineWidth = 1.6; cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.29); cx.stroke();
      cx.beginPath(); cx.moveTo(p.x - p.r * .45, p.y); cx.lineTo(p.x + p.r * .45, p.y); if (p.q > 0) { cx.moveTo(p.x, p.y - p.r * .45); cx.lineTo(p.x, p.y + p.r * .45); } cx.stroke();
    }
    cx.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  }
  B.init = function () {
    cv = document.getElementById('bg-canvas'); cx = cv.getContext('2d');
    resize(); seed(); readCols();
    addEventListener('resize', () => { resize(); seed(); });
    document.addEventListener('rafd:theme', () => { readCols(); B.sync(); });
    B.sync();
  };
  B.sync = function () {
    const on = S.settings.bgParticles && !S.settings.reduceMotion;
    cv.style.display = on ? '' : 'none';
    if (on && !running) { running = true; raf = requestAnimationFrame(frame); }
    if (!on && running) { running = false; cancelAnimationFrame(raf); }
  };
  B.pause = p => { if (p) { running = false; cancelAnimationFrame(raf); } else B.sync(); };
  R.Background = B;
})(window.RAFD);
