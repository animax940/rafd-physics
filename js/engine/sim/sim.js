/* نقطة دخول المحاكاة — مشهد SVG للتجربة + لوحة تحكم HTML على اليسار + أسئلة التوقّع والملاحظة */
(function (R) {
  var S = R.Sim, SR = S.Renderer, SC = S.Controls, SG = S.Graph, SM = S.Modes, Ph = S.Physics, Prop = S.Prop;

  /* منطقة التجربة بإحداثيات بيانات التجارب نفسها */
  var EX = 308, EY = 56, EW = 880, EH = 612;
  var KIND = { predict: ['توقّع', 'bulb'], obs: ['الملاحظة', 'eye'], apply: ['تطبيق', 'brain'], concl: ['الاستنتاج', 'brain'] };

  S.run = function (root, expData, opts) {
    opts = opts || {};
    var U = R.U, St = R.Store, N = R.Narrator, A = R.Audio;
    var lesson = opts.lesson, stage = opts.stage;
    var destroyed = false, animId = null;

    var layout = SC.el('div', 'sim-layout', root);
    var main = SC.el('div', 'sim-main', layout);
    var panel = SC.el('aside', 'sim-panel', layout);
    var panelScroll = SC.el('div', 'sim-panel-scroll', panel);

    /* ─── شريط التعليمات فوق المشهد ─── */
    var instr = SC.el('div', 'sim-instr', main);
    var instrStep = SC.el('span', 'sim-instr-step', instr);
    var instrText = SC.el('span', 'sim-instr-text', instr);
    SC.setText(instrText, expData.subtitle || '');

    /* ─── مشهد التجربة ─── */
    var scene = SC.el('div', 'sim-scene', main);
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', EX + ' ' + EY + ' ' + EW + ' ' + EH);
    svg.setAttribute('class', 'sim-svg');
    scene.appendChild(svg);

    SR.defs(svg);
    SR.el('rect', { x: EX, y: EY, width: EW, height: EH, fill: 'var(--panel-exp, #0a1628)' }, svg);

    var fieldLayer = SR.el('g', { class: 'sim-field-layer' }, svg);
    var chargeLayer = SR.el('g', { class: 'sim-charge-layer' }, svg);
    var probeLayer = SR.el('g', { class: 'sim-probe-layer' }, svg);

    var expBounds = { x: EX + 8, y: EY + 8, w: EW - 16, h: EH - 16 };

    /* ─── بيانات الشحنات ─── */
    var charges = [];
    var chargeEls = [];
    var mode = opts.mode || SM.FREE;

    function initCharges() {
      if (!expData.charges) return;
      for (var i = 0; i < expData.charges.length; i++) {
        var cd = expData.charges[i];
        var pos = new S.Vec2(cd.x, cd.y);
        var q = new Prop(cd.q, { min: cd.minQ || -10, max: cd.maxQ || 10, step: cd.step || 0.5, unit: 'µC', name: 'q' + i });
        charges.push({ pos: pos, q: q, draggable: cd.draggable !== false, fixed: !!cd.fixed });
        chargeEls.push(SR.charge(chargeLayer, cd.x, cd.y, cd.q, { label: cd.label }));
      }
    }

    var probePos = null, probeEl = null;
    function initProbe() {
      if (!expData.probe) return;
      probePos = new S.Vec2(expData.probe.x || 700, expData.probe.y || 340);
      probeEl = SR.probe(probeLayer, probePos.x, probePos.y);
    }

    /* ─── السرد الصوتي (يعمل فقط إن فُعّل من الإعدادات) ─── */
    function narrOn() { return !!(N && St && St.settings && St.settings.narration && St.settings.narration.enabled); }
    function narrate(id, text, nodes) {
      if (!lesson || !stage || !N) return;
      N.stop();
      N.playWith(S.narrKey(lesson, stage, id), text, nodes);
    }

    /* ─── بطاقة سؤال فوق المشهد (توقّع / ملاحظة / استنتاج) ─── */
    var stState = lesson && stage && St ? St.stage(lesson.id, stage.id) : null;
    function askQuestion(q) {
      return new Promise(function (resolve) {
        var qid = expData.id + '.' + q.id;
        var prev = stState ? stState.answers[qid] : null;
        var kind = KIND[q.kind] || ['سؤال', 'brain'];

        var veil = SC.el('div', 'sim-qveil', scene);
        var card = SC.el('div', 'card sim-qcard', veil);
        card.setAttribute('role', 'dialog');
        card.setAttribute('aria-modal', 'true');

        var meta = SC.el('div', 'q-meta', card);
        var chip = SC.el('span', 'q-type', meta);
        chip.append(U.icon(kind[1]), kind[0]);
        if (q.obj) SC.el('span', 'chip', meta).textContent = 'الهدف ' + U.arNum(q.obj);
        SC.el('span', 'spacer', meta);
        var qText = SC.el('div', 'q-text');
        var listen = SC.el('button', 'narr-btn', meta);
        listen.type = 'button';
        listen.append(U.icon('vol'), 'استمع');
        listen.addEventListener('click', function () { narrate(q.id, q.q, [qText]); });
        var peek = SC.el('button', 'btn ghost sm sim-peek', meta);
        peek.type = 'button';
        peek.append(U.icon('eye'), 'أظهر التجربة');

        card.appendChild(qText);
        SC.setText(qText, q.q);

        var cont = SC.el('button', 'btn');
        cont.type = 'button';
        cont.disabled = !prev;
        cont.append('متابعة', U.icon('arrowL'));

        var body = R.Quiz.renderItem({ id: q.id, type: q.type, q: q.q, options: q.options, answer: q.answer, explain: q.explain, note: q.note }, {
          prev: prev,
          done: function (rec) {
            if (stState && !stState.answers[qid]) St.recordAnswer(lesson.id, stage.id, qid, Object.assign({}, rec, { skill: q.skill, obj: q.obj, type: q.type }));
            cont.disabled = false;
            cont.classList.add('go-pulse');
          }
        });
        card.appendChild(body);
        var actions = SC.el('div', 'q-actions', card);
        SC.el('span', 'spacer', actions);
        actions.appendChild(cont);

        /* «أظهر التجربة»: تختفي البطاقة مؤقتًا ليعود الطالب إلى المشهد ثم يرجع للسؤال */
        var back = SC.el('button', 'btn sm sim-qback', veil);
        back.type = 'button';
        back.append(U.icon('arrowR'), 'عودة إلى السؤال');
        peek.addEventListener('click', function () { veil.classList.add('peek'); });
        back.addEventListener('click', function () { veil.classList.remove('peek'); });

        layout.classList.add('asking');
        cont.addEventListener('click', function () {
          if (cont.disabled) return;
          if (A) A.play('click');
          if (N) N.stop();
          veil.remove();
          layout.classList.remove('asking');
          resolve();
        });
        if (narrOn()) narrate(q.id, q.q, [qText]);
      });
    }

    /* ─── وميض الأداة المطلوبة في الخطوة: منزلق في اللوحة أو حلقة نابضة حول عنصر في المشهد ─── */
    var sliderRows = [], hinted = [];
    function ring(g, r) {
      var c = SR.el('circle', { r: r, class: 'sim-hint-ring' }, g);   // آخر عنصر حتى لا يغيّر ترتيب دوائر الشحنة
      hinted.push(function () { c.remove(); });
    }
    function clearHint() { hinted.forEach(function (f) { f(); }); hinted = []; }
    function setHint(step) {
      clearHint();
      var firstRow = null;
      (step.hint || []).forEach(function (h) {
        if (h === 'probe' && probeEl) ring(probeEl.g, 26);
        else if (/^charge\d+$/.test(h) && chargeEls[+h.slice(6)]) ring(chargeEls[+h.slice(6)].g, 36);
        else if (/^q\d+$/.test(h) && sliderRows[+h.slice(1)]) {
          var row = sliderRows[+h.slice(1)];
          row.classList.add('sim-hint');
          firstRow = firstRow || row;
          hinted.push(function () { row.classList.remove('sim-hint'); });
        }
      });
      if (firstRow) firstRow.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }

    /* ─── الوضع الموجّه ─── */
    var guidedRunner = null;
    function showStep(step, i, n) {
      instrStep.textContent = 'الخطوة ' + U.arNum(i + 1) + ' من ' + U.arNum(n);
      SC.setText(instrText, step.instruction || '');
      if (narrOn() && !step.before) narrate('step' + (i + 1), step.instruction, [instrText]);
    }
    function initMode() {
      if (mode !== SM.GUIDED || !expData.steps) return;
      guidedRunner = new SM.GuidedRunner(expData.steps, {
        onStep: function (step, i, n) {
          showStep(step, i, n);
          if (!step.before) { setHint(step); return; }
          askQuestion(step.before).then(function () {
            if (destroyed) return;
            guidedRunner.resume();
            setHint(step);
            if (narrOn()) narrate('step' + (i + 1), step.instruction, [instrText]);
            guidedCheck();
          });
        },
        /* عند تحقّق الخطوة لا يظهر السؤال فورًا: يتأمل الطالب التغييرات ثم يضغط «التالي» */
        onPass: function (step, i, next) {
          clearHint();
          if (A) A.play('success');
          instr.classList.add('passed');
          instrStep.textContent = 'أحسنت!';
          SC.setText(instrText, 'لاحظ ما تغيّر في المشهد وفي قراءات المسبار، ثم اضغط «التالي».');
          var nextBtn = SC.el('button', 'btn go-pulse sim-next', instr);
          nextBtn.type = 'button';
          nextBtn.append('التالي', U.icon('arrowL'));
          nextBtn.addEventListener('click', function () {
            if (A) A.play('click');
            nextBtn.remove();
            instr.classList.remove('passed');
            if (step.after) {
              instrStep.textContent = 'سؤال';
              SC.setText(instrText, 'أجب عن السؤال ثم اضغط «متابعة».');
            }
            if (step.after) askQuestion(step.after).then(function () { if (!destroyed) next(); });
            else next();
          });
        },
        onComplete: function () {
          instrStep.textContent = 'اكتملت التجربة';
          SC.setText(instrText, expData.completionMsg || 'أحسنت! أكملت التجربة.');
          instr.classList.add('done');
          var fin = SC.el('button', 'btn go-pulse sim-finish', instr);
          fin.type = 'button';
          fin.append('عرض النتيجة', U.icon('arrowL'));
          fin.addEventListener('click', function () { fin.disabled = true; if (opts.onComplete) opts.onComplete(); });
          if (narrOn()) narrate('done', expData.completionMsg || '', [instrText]);
        }
      });
      guidedRunner.start();
    }

    var showFieldLines = true, showFieldGrid = false;
    var readoutE = null, readoutV = null, graph = null;
    var needsRedraw = true;

    /* ─── لوحة التحكم: بطاقة لكل أداة ─── */
    function buildControls() {
      var c1 = SC.card(panelScroll, { title: 'الشحنات' });
      charges.forEach(function (c, idx) {
        sliderRows[idx] = SC.chargeControl(c1.body, c.q, { label: expData.charges[idx].label || ('شحنة ' + (idx + 1)) });
        c.q.on(function () { needsRedraw = true; });
      });

      var c2 = SC.card(panelScroll, { title: 'خيارات العرض' });
      SC.toggle(c2.body, 'خطوط المجال', showFieldLines, function (v) { showFieldLines = v; needsRedraw = true; });
      SC.toggle(c2.body, 'شبكة المتّجهات', showFieldGrid, function (v) { showFieldGrid = v; needsRedraw = true; });

      if (expData.probe) {
        var c3 = SC.card(panelScroll, { title: 'قراءات المسبار' });
        readoutE = SC.readout(c3.body, 'شدة المجال |E|', { color: '#f59e0b' });
        readoutV = SC.readout(c3.body, 'الجهد V', { color: '#10b981' });
      }

      if (expData.graph) {
        var c4 = SC.card(panelScroll, { title: expData.graph.title || 'رسم بياني' });
        graph = SG.create(c4.body, {
          xLabel: expData.graph.xLabel || '',
          yLabel: expData.graph.yLabel || '',
          width: 280, height: 130,
          color: '#f59e0b'
        });
      }

      SC.button(panelScroll, 'إعادة ضبط', function () {
        for (var i = 0; i < charges.length; i++) {
          var cd = expData.charges[i];
          charges[i].q.reset();
          charges[i].pos.set(cd.x, cd.y);
        }
        if (probePos) probePos.set(expData.probe.x || 700, expData.probe.y || 340);
        if (graph) graph.clear();
        needsRedraw = true;
      });
    }

    function getChargeList() {
      var list = [];
      for (var i = 0; i < charges.length; i++) {
        list.push({ x: charges[i].pos.x, y: charges[i].pos.y, q: Ph.Scale.displayToSI(charges[i].q.value) });
      }
      return list;
    }

    /* عدد الخطوط يتناسب مع مقدار الشحنة. تُتتبَّع من الشحنات الموجبة باتجاه المجال، ومن السالبة بعكسه،
       ويُحذف خط الشحنة السالبة إن انتهى عند شحنة موجبة لأنه مرسوم من جهتها */
    function drawField() {
      while (fieldLayer.firstChild) fieldLayer.removeChild(fieldLayer.firstChild);
      var cl = getChargeList();
      if (!cl.length) return;

      if (showFieldLines) {
        var perUC = expData.linesPerUC || 3;
        for (var i = 0; i < charges.length; i++) {
          var qv = charges[i].q.value;
          if (qv === 0) continue;
          var n = Math.max(4, Math.round(Math.abs(qv) * perUC));
          var cx = charges[i].pos.x, cy = charges[i].pos.y;
          var dir = qv > 0 ? 1 : -1;
          for (var k = 0; k < n; k++) {
            var a = (k / n) * Math.PI * 2;
            var pts = Ph.traceFieldLine(cl, cx + Math.cos(a) * 22, cy + Math.sin(a) * 22, { direction: dir, bounds: expBounds, step: 4, maxSteps: 400, chargeRadius: 16 });
            if (dir < 0 && endsAtPositive(pts, i)) continue;
            SR.fieldLine(fieldLayer, pts);
            if (pts.length > 12) {
              var m = Math.floor(pts.length / 2), p0 = pts[m], p1 = pts[m + 1];
              var ang = Math.atan2(p1.y - p0.y, p1.x - p0.x) + (dir < 0 ? Math.PI : 0);
              SR.fieldArrow(fieldLayer, p0.x, p0.y, ang);
            }
          }
        }
      }

      if (showFieldGrid) SR.fieldGrid(fieldLayer, cl, expBounds, 50, { scale: 3e-5 });
    }
    function endsAtPositive(pts, self) {
      var last = pts[pts.length - 1];
      for (var j = 0; j < charges.length; j++) {
        if (j === self || charges[j].q.value <= 0) continue;
        if (Math.hypot(last.x - charges[j].pos.x, last.y - charges[j].pos.y) < 24) return true;
      }
      return false;
    }

    function updateCharges() {
      for (var i = 0; i < charges.length; i++) {
        SR.updateCharge(chargeEls[i], charges[i].pos.x, charges[i].pos.y, charges[i].q.value);
      }
    }

    var SUP = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻' };
    function fmt(v, unit) {
      if (!isFinite(v)) return '∞ ' + unit;
      var a = Math.abs(v);
      if (a < 1e4) return v.toFixed(a < 10 ? 2 : 0) + ' ' + unit;
      var exp = Math.floor(Math.log10(a));
      var sup = String(exp).replace(/./g, function (c) { return SUP[c]; });
      return (v / Math.pow(10, exp)).toFixed(2) + '×10' + sup + ' ' + unit;
    }

    function updateProbe() {
      if (!probeEl) return;
      probeEl.setPos(probePos.x, probePos.y);
      var cl = getChargeList();
      var field = Ph.totalField(cl, probePos.x, probePos.y);
      var pot = Ph.totalPotential(cl, probePos.x, probePos.y);
      /* الحساب بالبكسل: E ∝ 1/r² و V ∝ 1/r، فالتحويل إلى المتر بالقسمة على mPerPx² و mPerPx */
      var eMag = field.mag / (Ph.Scale.mPerPx * Ph.Scale.mPerPx);
      pot = pot / Ph.Scale.mPerPx;
      if (readoutE) readoutE.set(fmt(eMag, 'N/C'));
      if (readoutV) readoutV.set(fmt(pot, 'V'));
      probeEl.label.textContent = 'E = ' + fmt(eMag, 'N/C');
      /* بطاقة المسبار فوقه، وتنتقل أسفله قرب الحافة العليا وتُزاح أفقيًا قرب الجانبين حتى لا تخرج من المشهد */
      var below = probePos.y < EY + 70;
      var dx = Math.max(EX + 88 - probePos.x, Math.min(0, EX + EW - 88 - probePos.x));
      probeEl.labelBg.setAttribute('x', dx - 80);
      probeEl.labelBg.setAttribute('y', below ? 40 : -52);
      probeEl.label.setAttribute('x', dx);
      probeEl.label.setAttribute('y', below ? 61 : -31);
      if (graph) graph.push(eMag);
    }

    function tick() {
      if (destroyed) return;
      if (needsRedraw) {
        drawField();
        updateCharges();
        updateProbe();
        needsRedraw = false;
      }
      animId = requestAnimationFrame(tick);
    }

    /* ─── سحب الشحنات والمسبار ─── */
    var dragTarget = null, dragType = '';
    svg.addEventListener('pointerdown', function (e) {
      var pt = svgPoint(e);
      for (var i = 0; i < charges.length; i++) {
        if (!charges[i].draggable) continue;
        if (Math.hypot(pt.x - charges[i].pos.x, pt.y - charges[i].pos.y) < 26) {
          dragTarget = i; dragType = 'charge'; svg.setPointerCapture(e.pointerId); e.preventDefault(); return;
        }
      }
      if (probePos && Math.hypot(pt.x - probePos.x, pt.y - probePos.y) < 26) {
        dragTarget = -1; dragType = 'probe'; svg.setPointerCapture(e.pointerId); e.preventDefault();
      }
    });
    svg.addEventListener('pointermove', function (e) {
      if (dragTarget == null) return;
      var pt = svgPoint(e);
      var x = Math.max(expBounds.x + 20, Math.min(expBounds.x + expBounds.w - 20, pt.x));
      var y = Math.max(expBounds.y + 20, Math.min(expBounds.y + expBounds.h - 20, pt.y));
      if (dragType === 'charge') charges[dragTarget].pos.set(x, y);
      else if (dragType === 'probe') probePos.set(x, y);
      needsRedraw = true;
    });
    svg.addEventListener('pointerup', function () { dragTarget = null; dragType = ''; });

    function svgPoint(e) {
      var p = svg.createSVGPoint();
      p.x = e.clientX; p.y = e.clientY;
      return p.matrixTransform(svg.getScreenCTM().inverse());
    }

    function guidedCheck() {
      if (!guidedRunner) return;
      guidedRunner.check({
        charges: charges.map(function (c) { return { x: c.pos.x, y: c.pos.y, q: c.q.value }; }),
        probe: probePos ? { x: probePos.x, y: probePos.y } : null
      });
    }

    /* ─── تشغيل ─── */
    initCharges();
    initProbe();
    buildControls();
    for (var i = 0; i < charges.length; i++) {
      charges[i].pos.on(guidedCheck);
      charges[i].q.on(guidedCheck);
    }
    if (probePos) probePos.on(guidedCheck);
    initMode();
    tick();

    return {
      destroy: function () {
        destroyed = true;
        if (animId) cancelAnimationFrame(animId);
        if (N) N.stop();
        if (layout.parentNode) layout.parentNode.removeChild(layout);
      },
      svg: svg,
      charges: charges,
      probePos: probePos,
      setMode: function (m) { mode = m; }
    };
  };
})(window.RAFD);
