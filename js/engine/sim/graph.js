/* رسم بياني مباشر — SVG بسيط لعرض قيم فيزيائية متغيرة */
(function (R) {
  var S = R.Sim, SR = S.Renderer;
  var SG = S.Graph = {};
  var NS = 'http://www.w3.org/2000/svg';

  SG.create = function (parent, opts) {
    opts = opts || {};
    var w = opts.width || 280, h = opts.height || 130;
    var padL = 34, padB = 26, padT = 10, padR = 10;
    var pw = w - padL - padR, ph = h - padT - padB;

    /* داخل عنصر HTML ينشئ SVG خاصًا بمقياس ثابت حتى تبقى النصوص بحجمها الحقيقي */
    var host = parent;
    if (parent.namespaceURI !== NS) {
      host = SR.el('svg', { viewBox: '0 0 ' + w + ' ' + h, class: 'sim-graph-svg', direction: 'ltr' }, null);
      parent.appendChild(host);
    }

    var g = SR.el('g', { class: 'sim-graph', transform: opts.transform || '' }, host);
    SR.el('rect', { x: 0, y: 0, width: w, height: h, rx: 8, fill: '#0b1222', stroke: '#475569', 'stroke-width': 1 }, g);

    for (var k = 1; k < 4; k++) {
      var gy = padT + (ph * k) / 4;
      SR.el('line', { x1: padL, y1: gy, x2: padL + pw, y2: gy, stroke: '#334155', 'stroke-width': 1, 'stroke-dasharray': '3 4' }, g);
    }
    SR.el('line', { x1: padL, y1: padT, x2: padL, y2: padT + ph, stroke: '#94a3b8', 'stroke-width': 1.5 }, g);
    SR.el('line', { x1: padL, y1: padT + ph, x2: padL + pw, y2: padT + ph, stroke: '#94a3b8', 'stroke-width': 1.5 }, g);

    var yc = padT + ph / 2;
    var yLabel = SR.el('text', { x: 13, y: yc, fill: '#e2e8f0', 'font-size': '13', 'font-weight': '600', 'text-anchor': 'middle', direction: 'ltr', transform: 'rotate(-90 13 ' + yc + ')' }, g);
    yLabel.textContent = opts.yLabel || '';
    var xLabel = SR.el('text', { x: padL + pw / 2, y: h - 7, fill: '#e2e8f0', 'font-size': '13', 'font-weight': '600', 'text-anchor': 'middle' }, g);
    xLabel.textContent = opts.xLabel || '';

    var line = SR.el('polyline', { fill: 'none', stroke: opts.color || 'var(--accent)', 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);

    var data = [];
    var maxPoints = opts.maxPoints || 100;
    var yMin = opts.yMin != null ? opts.yMin : 0;
    var yMax = opts.yMax != null ? opts.yMax : 100;
    var autoY = opts.autoY !== false;

    function mapX(i) { return padL + (i / Math.max(data.length - 1, 1)) * pw; }
    function mapY(v) { return padT + ph - ((v - yMin) / (yMax - yMin || 1)) * ph; }

    function redraw() {
      if (!data.length) return;
      if (autoY) {
        var lo = Infinity, hi = -Infinity;
        for (var i = 0; i < data.length; i++) { if (data[i] < lo) lo = data[i]; if (data[i] > hi) hi = data[i]; }
        var margin = (hi - lo) * .1 || 1;
        yMin = lo - margin; yMax = hi + margin;
      }
      var pts = '';
      for (var j = 0; j < data.length; j++) pts += mapX(j).toFixed(1) + ',' + mapY(data[j]).toFixed(1) + ' ';
      line.setAttribute('points', pts);
    }

    return {
      g: g,
      push: function (v) {
        data.push(v);
        if (data.length > maxPoints) data.shift();
        redraw();
      },
      setData: function (arr) { data = arr.slice(-maxPoints); redraw(); },
      clear: function () { data = []; line.setAttribute('points', ''); },
      setYRange: function (mn, mx) { yMin = mn; yMax = mx; autoY = false; redraw(); }
    };
  };
})(window.RAFD);
