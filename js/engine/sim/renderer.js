/* طبقة الرسم — SVG بحت، تستخدم نفس هوية lab-tools.js البصرية */
(function (R) {
  var S = R.Sim;
  var NS = 'http://www.w3.org/2000/svg';
  var SR = S.Renderer = {};

  SR.el = (R.LabTools && R.LabTools.el) || function (tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs || {}) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };

  SR.defs = function (svg) {
    var d = SR.el('defs', {}, svg);
    var m = SR.el('marker', { id: 'arrowSim', viewBox: '0 0 10 10', refX: 10, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, d);
    SR.el('path', { d: 'M0 0L10 5L0 10z', fill: 'var(--field-color, var(--accent))' }, m);
    var m2 = SR.el('marker', { id: 'arrowLine', viewBox: '0 0 10 10', refX: 10, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, d);
    SR.el('path', { d: 'M0 0L10 5L0 10z', fill: 'var(--field-line, var(--accent-2, #6ab0f3))' }, m2);
    return d;
  };

  SR.charge = function (parent, x, y, q, opts) {
    opts = opts || {};
    var r = opts.radius || 20;
    var g = SR.el('g', { transform: 'translate(' + x + ' ' + y + ')', class: 'sim-charge', style: 'cursor:grab' }, parent);
    SR.el('circle', { r: r + 4, fill: q > 0 ? 'var(--particle-pos)' : 'var(--particle-neg)', opacity: .15 }, g);
    SR.el('circle', { r: r, fill: q > 0 ? 'var(--particle-pos)' : 'var(--particle-neg)', stroke: '#fff', 'stroke-width': 2.5 }, g);
    var sign = q > 0 ? 'M-7 0H7M0-7V7' : 'M-7 0H7';
    SR.el('path', { d: sign, stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
    if (opts.label) {
      SR.el('rect', { x: -40, y: r + 8, width: 80, height: 28, rx: 7, fill: '#0b1222', stroke: '#475569', 'stroke-width': 1, opacity: .92 }, g);
      var t = SR.el('text', { y: r + 28, 'text-anchor': 'middle', class: 'sim-label', fill: '#f1f5f9', 'font-size': '17', 'font-weight': '700' }, g);
      t.textContent = opts.label;
    }
    SR.el('rect', { x: -48, y: -(r + 38), width: 96, height: 28, rx: 7, fill: '#0b1222', stroke: '#475569', 'stroke-width': 1, opacity: .92 }, g);
    var valTxt = SR.el('text', { y: -(r + 18), 'text-anchor': 'middle', direction: 'ltr', class: 'sim-val-label', fill: q > 0 ? '#f87171' : '#60a5fa', 'font-size': '17', 'font-weight': '700' }, g);
    return { g: g, valTxt: valTxt };
  };

  SR.updateCharge = function (el, x, y, q) {
    el.g.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
    var circles = el.g.querySelectorAll('circle');
    if (circles[0]) { circles[0].setAttribute('fill', q > 0 ? 'var(--particle-pos)' : 'var(--particle-neg)'); }
    if (circles[1]) { circles[1].setAttribute('fill', q > 0 ? 'var(--particle-pos)' : 'var(--particle-neg)'); }
    var path = el.g.querySelector('path');
    path.setAttribute('d', q > 0 ? 'M-7 0H7M0-7V7' : 'M-7 0H7');
    el.valTxt.textContent = (q > 0 ? '+' : '') + q.toFixed(1) + ' µC';
    el.valTxt.setAttribute('fill', q > 0 ? '#f87171' : '#60a5fa');
  };

  SR.vector = function (parent, x, y, angle, magnitude, opts) {
    opts = opts || {};
    var len = Math.min(magnitude * (opts.scale || 1), opts.maxLen || 80);
    if (len < 2) return null;
    var ex = x + Math.cos(angle) * len, ey = y + Math.sin(angle) * len;
    var col = opts.color || 'var(--field-color, var(--accent))';
    return SR.el('line', { x1: x, y1: y, x2: ex.toFixed(1), y2: ey.toFixed(1), stroke: col, 'stroke-width': opts.width || 2.5, 'marker-end': 'url(#arrowSim)', opacity: opts.opacity || .9 }, parent);
  };

  SR.fieldLine = function (parent, points, opts) {
    opts = opts || {};
    if (points.length < 2) return null;
    var d = '';
    for (var i = 0; i < points.length; i++) d += (i ? 'L' : 'M') + points[i].x.toFixed(1) + ' ' + points[i].y.toFixed(1);
    return SR.el('path', {
      d: d, fill: 'none',
      stroke: opts.color || 'var(--field-line, var(--accent-2, #6ab0f3))',
      'stroke-width': opts.width || 2.5,
      opacity: opts.opacity || .8,
      'stroke-linecap': 'round',
      'marker-mid': opts.arrows ? 'url(#arrowLine)' : null
    }, parent);
  };

  /* سهم صغير يبيّن اتجاه المجال على الخط (من الموجبة نحو السالبة) */
  SR.fieldArrow = function (parent, x, y, angle) {
    return SR.el('path', {
      d: 'M-7 -6L7 0L-7 6Z',
      transform: 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + (angle * 180 / Math.PI).toFixed(1) + ')',
      fill: 'var(--field-line, var(--accent-2, #6ab0f3))'
    }, parent);
  };

  SR.fieldGrid = function (parent, charges, bounds, spacing, opts) {
    opts = opts || {};
    var g = SR.el('g', { class: 'sim-field-grid' }, parent);
    var Ph = S.Physics;
    for (var x = bounds.x + spacing / 2; x <= bounds.x + bounds.w; x += spacing) {
      for (var y = bounds.y + spacing / 2; y <= bounds.y + bounds.h; y += spacing) {
        var skip = false;
        for (var c = 0; c < charges.length; c++) {
          if (Math.hypot(x - charges[c].x, y - charges[c].y) < 30) { skip = true; break; }
        }
        if (skip) continue;
        var f = Ph.totalField(charges, x, y);
        if (f.mag < (opts.minMag || 50) || f.mag > (opts.maxMag || 1e14)) continue;
        SR.vector(g, x, y, f.angle, f.mag, { scale: opts.scale || 2e-5, maxLen: spacing * .7, color: opts.color });
      }
    }
    return g;
  };

  SR.probe = function (parent, x, y) {
    var g = SR.el('g', { transform: 'translate(' + x + ' ' + y + ')', class: 'sim-probe', style: 'cursor:grab' }, parent);
    SR.el('circle', { r: 14, fill: 'var(--accent)', opacity: .15 }, g);
    SR.el('circle', { r: 10, fill: 'var(--accent)', stroke: '#fff', 'stroke-width': 2.5, opacity: .9 }, g);
    SR.el('path', { d: 'M0 0V4M-3 2H3', stroke: '#fff', 'stroke-width': 2.5, 'stroke-linecap': 'round' }, g);
    SR.el('line', { x1: 0, y1: 10, x2: 0, y2: 32, stroke: 'var(--accent)', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: .7 }, g);
    var labelBg = SR.el('rect', { x: -80, y: -52, width: 160, height: 30, rx: 7, fill: '#0b1222', stroke: '#f59e0b', 'stroke-width': 1, opacity: .94 }, g);
    var label = SR.el('text', { x: 0, y: -31, direction: 'ltr', 'text-anchor': 'middle', class: 'sim-probe-label', fill: '#fbbf24', 'font-size': '16', 'font-weight': '700' }, g);
    return {
      g: g, label: label, labelBg: labelBg,
      setPos: function (nx, ny) { g.setAttribute('transform', 'translate(' + nx + ' ' + ny + ')'); }
    };
  };

  SR.target = function (parent, x, y, r) {
    var g = SR.el('g', { transform: 'translate(' + x + ' ' + y + ')', class: 'sim-target' }, parent);
    SR.el('circle', { r: r || 16, fill: 'none', stroke: 'var(--lab-highlight)', 'stroke-width': 2, 'stroke-dasharray': '6 4', opacity: .8 }, g);
    SR.el('circle', { r: 3, fill: 'var(--lab-highlight)', opacity: .8 }, g);
    return g;
  };
})(window.RAFD);
