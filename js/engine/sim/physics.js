/* محرك الفيزياء — حسابات صرفة بلا DOM أو SVG */
(function (R) {
  var S = R.Sim; S.Physics = {};
  var P = S.Physics;

  P.K_COULOMB = 8.99e9;
  P.E_CHARGE  = 1.6e-19;

  P.Scale = {
    mPerPx: 0.01,
    displayToSI: function (uC) { return uC * 1e-6; },
    SItoDisplay: function (C)  { return C * 1e6; },
    forceScale: 1e-4
  };

  P.coulombForce = function (q1, q2, r) {
    if (r < 1e-10) return 0;
    return P.K_COULOMB * q1 * q2 / (r * r);
  };

  P.electricField = function (q, r) {
    if (r < 1e-10) return 0;
    return P.K_COULOMB * q / (r * r);
  };

  P.fieldVector = function (q, qx, qy, px, py) {
    var dx = px - qx, dy = py - qy, r = Math.hypot(dx, dy);
    if (r < 1e-10) return { ex: 0, ey: 0, mag: Infinity };
    var E = P.K_COULOMB * q / (r * r), ux = dx / r, uy = dy / r;
    return { ex: E * ux, ey: E * uy, mag: Math.abs(E) };
  };

  P.totalField = function (charges, px, py) {
    var ex = 0, ey = 0;
    for (var i = 0; i < charges.length; i++) {
      var f = P.fieldVector(charges[i].q, charges[i].x, charges[i].y, px, py);
      ex += f.ex; ey += f.ey;
    }
    return { ex: ex, ey: ey, mag: Math.hypot(ex, ey), angle: Math.atan2(ey, ex) };
  };

  P.totalPotential = function (charges, px, py) {
    var V = 0;
    for (var i = 0; i < charges.length; i++) {
      var r = Math.hypot(px - charges[i].x, py - charges[i].y);
      if (r < 1e-10) return Infinity;
      V += P.K_COULOMB * charges[i].q / r;
    }
    return V;
  };

  P.traceFieldLine = function (charges, sx, sy, opts) {
    opts = opts || {};
    var step = opts.step || 5, maxN = opts.maxSteps || 300, dir = opts.direction || 1;
    var cRadius = opts.chargeRadius || 14, b = opts.bounds;
    var pts = [{ x: sx, y: sy }];
    var x = sx, y = sy;
    for (var i = 0; i < maxN; i++) {
      var f = P.totalField(charges, x, y);
      if (f.mag < 1e-6 || f.mag > 1e15) break;
      x += (f.ex / f.mag) * step * dir;
      y += (f.ey / f.mag) * step * dir;
      pts.push({ x: x, y: y });
      for (var j = 0; j < charges.length; j++) {
        if (Math.hypot(x - charges[j].x, y - charges[j].y) < cRadius) return pts;
      }
      if (b && (x < b.x || x > b.x + b.w || y < b.y || y > b.y + b.h)) break;
    }
    return pts;
  };

  P.netForce = function (charges, idx) {
    var t = charges[idx], fx = 0, fy = 0;
    for (var i = 0; i < charges.length; i++) {
      if (i === idx) continue;
      var dx = t.x - charges[i].x, dy = t.y - charges[i].y, r = Math.hypot(dx, dy);
      if (r < 1e-10) continue;
      var F = P.K_COULOMB * t.q * charges[i].q / (r * r);
      fx += F * dx / r; fy += F * dy / r;
    }
    return { fx: fx, fy: fy, mag: Math.hypot(fx, fy), angle: Math.atan2(fy, fx) };
  };
})(window.RAFD);
