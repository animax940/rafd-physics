/* ============================================================
   محرك المختبر
   دورة كل تجربة: شرح السيناريو ← خطوات متزامنة مع التعليق الصوتي ← الملاحظة والاستنتاج
   ← النتيجة ← تنظيف المساحة بالاختفاء التدريجي ← انتقال سينمائي ← تهيئة التجربة التالية
   ============================================================ */
(function (R) {
  const { U, Store: S, Audio: A, Narrator: N, LabTools: LT } = R;
  const { h } = U;
  const K = 1.2;   // تكبير الأدوات في المسرح
  const EXP_CX = LT.PANELS.exp.x + LT.PANELS.exp.w / 2;   // منتصف منطقة التجربة
  const POS = {
    bench: [EXP_CX, LT.BENCH_Y],                // منطقة الدلك
    watch: [EXP_CX, LT.TABLE_Y + 4],            // زجاجة الساعة على الطاولة، في المنتصف
    mount: [EXP_CX, LT.TABLE_Y + 4 - 51 * K]    // موضع الساق فوق زجاجة الساعة
  };
  // الامتداد الرأسي لكل أداة (أعلى، أسفل) شاملًا اسمها؛ البالون بحجمه بعد النفخ
  const EXTENT = { rod: [-16, 70], cloth: [-50, 96], balloon: [-140, 130] };
  // ترتيب أدوات لوحة الأدوات: في المنتصف وبمسافات متساوية بينها
  function shelfSlots(kinds) {
    const P = LT.PANELS.tools, top = P.y + 76, H = P.y + P.h - 8 - top;
    const hs = kinds.map(k => (EXTENT[k][1] - EXTENT[k][0]) * K);
    const gap = (H - hs.reduce((a, b) => a + b, 0)) / (kinds.length + 1);
    let y = top + gap;
    return kinds.map((k, i) => { const cy = y - EXTENT[k][0] * K; y += hs[i] + gap; return [P.x + P.w / 2, cy]; });
  }
  const ease = t => 1 - Math.pow(1 - t, 3);

  R.Lab = {};
  // قبل كل دلك، في جميع التجارب: يسحب الطالب الأداة من لوحة الأدوات إلى منطقة الدلك أولًا، ثم يسحب القطعة ويدلك
  R.Lab.expandSteps = (stage, exp) => exp.steps.flatMap(s => s.type !== 'rub' ? [s] : [{
    id: s.id + '-move', type: 'move', item: s.rod, narr: s.narr + '_move',
    say: s.moveSay || 'اسحب ' + stage.tools[s.rod].name + ' من لوحة الأدوات إلى منطقة الدلك.' }, s]);
  // مقاطع التعليق الخاصة بالتجربة نفسها (مفاتيح ملفات الصوت ونصوصها)
  R.Lab.outroClip = (lesson, exp) => ({ key: lesson.id.replace(/-/g, '') + '_lab_' + exp.id + '_outro', text: 'الاستنتاج: ' + exp.outro });
  R.Lab.fullScenarioClip = exp => ({ key: exp.narr + '_full', text: exp.scenario + ' الهدف: ' + exp.goal });
  R.Lab.run = function (root, lesson, stage, { onExit, onComplete }) {
    const st = S.stage(lesson.id, stage.id);
    st.notebook = st.notebook || {}; st.expDone = st.expDone || [];
    const L = S.lesson(lesson.id); L.records = L.records || {};
    const exps = stage.experiments;
    let expIdx = Math.min(st.exp || 0, exps.length - 1);
    if (st.status === 'done') expIdx = 0;
    let paused = false, destroyed = false, locked = true, rafs = new Set();
    let tools = {}, mountedId = null, dragH = null, ghostLoop = null;
    let runId = 0;

    /* ---------------- الواجهة ---------------- */
    const expChips = h('div.exp-chips', exps.map((e, i) => h('div.exp-chip', { 'data-i': i }, h('span.n', U.arNum(i + 1)), h('span.t', e.title))));
    const pauseBtn = h('button.icon-btn', { title: 'إيقاف مؤقت', 'aria-label': 'إيقاف مؤقت', onclick: () => setPaused(!paused) }, U.icon('pause'));
    const muteBtn = h('button.icon-btn', { title: 'المؤثرات الصوتية', onclick: () => { S.settings.sound.sfx = !S.settings.sound.sfx; S.saveSettings(); paintMute(); } });
    function paintMute() { muteBtn.innerHTML = ''; muteBtn.append(U.icon(S.settings.sound.sfx ? 'vol' : 'mute')); }
    paintMute();
    const top = h('div.lab-top',
      h('button.icon-btn', { title: 'خروج من المختبر', 'aria-label': 'خروج', onclick: exit }, U.icon('arrowR')),
      h('h2', U.arNum(stage.title), R.titleMuteBtn(R.ScreenTitles.stage(lesson, stage))), expChips, h('span.spacer'), muteBtn, pauseBtn);

    const svg = document.createElementNS(LT.NS, 'svg');
    svg.setAttribute('viewBox', '0 0 1200 640'); svg.setAttribute('class', 'scene'); svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.innerHTML = LT.scene();
    // نسبة تصغير المسرح، لتكبير أسماء الأدوات عند تصغيره فتبقى مقروءة على الشاشة
    const sceneRO = new ResizeObserver(() => { const r = svg.getBoundingClientRect(); if (r.width && r.height) svg.style.setProperty('--scene-k', Math.max(1200 / r.width, 640 / r.height)); });
    sceneRO.observe(svg);
    // اتجاه تدرج شاشات المختبر من «نظام التدرج اللوني» في الإعدادات (درجة CSS ← دوران SVG)
    const syncScreenGrad = () => svg.querySelectorAll('.screen-grad').forEach(g => g.setAttribute('gradientTransform', `rotate(${(parseFloat(R.Theme.cssVar('screen-angle')) || 160) - 90} .5 .5)`));
    syncScreenGrad(); document.addEventListener('rafd:theme', syncScreenGrad);
    const layer = n => svg.querySelector('.' + n);
    layer('hand-layer').innerHTML = LT.hand();
    const hand = svg.querySelector('.ghost-hand');
    const ov = h('div.lab-ov');
    // شريط التعليمات: خانة ثابتة فوق المسرح حتى لا تحجب التعليمات والإرشادات التجربة، ويظهر عند استدعائه فقط
    const barLine = h('div.line');
    const barInfo = h('div.info');
    const bar = h('div.instr-bar', { 'aria-live': 'polite' }, h('div.spk', U.icon('vol'), U.icon('info')), barLine, barInfo,
      h('button.narr-only', { title: 'إعادة التعليمات', onclick: () => replayNarr && replayNarr() }, U.icon('replay')),
      h('button.narr-only', { title: 'تخطّي التعليق', onclick: () => N.skip() }, U.icon('skip')),
      h('button.close-btn', { title: 'إخفاء التعليمات', 'aria-label': 'إخفاء التعليمات', onclick: () => { A.play('click'); hideBar(); } }, U.icon('x')));
    const barCall = h('button.instr-call', { title: 'عرض التعليمات', onclick: () => { A.play('click'); showBar('narr', true); } }, U.icon('list'), 'التعليمات');
    const instrSlot = h('div.instr-slot', barCall, bar);
    const stageEl = h('div.lab-stage', svg);

    const nowKick = h('div.kick', U.icon('flask'), h('span'));
    const nowInstr = h('div.instr');
    const nowState = h('div.state', h('span.dot'), h('span'));
    const meter = h('div.meter.hidden', h('div.lbl', h('span', 'مؤشر الدلك'), h('span.num')), h('div.track', h('i')));
    const now = h('div.card.now', nowKick, nowInstr, nowState, meter);
    const stepList = h('ol.steplist');
    const nbHost = h('div');
    const tabSteps = h('button.on', { onclick: () => sideTab('steps') }, U.icon('list'), 'الخطوات');
    const tabNb = h('button', { onclick: () => sideTab('nb') }, U.icon('notebook'), 'سجل الملاحظات');
    const sideBody = h('div.side-scroll', stepList);
    const side = h('aside.lab-side', now, h('div.card', { style: { flex: '1', minHeight: '0', display: 'flex', flexDirection: 'column' } }, h('div.side-tabs', tabSteps, tabNb), sideBody));
    function sideTab(t) { tabSteps.classList.toggle('on', t === 'steps'); tabNb.classList.toggle('on', t === 'nb'); sideBody.innerHTML = ''; sideBody.append(t === 'steps' ? stepList : nbHost); if (t === 'nb') paintNotebook(); A.play('click'); }
    const labEl = h('div.lab.screen-enter', top, h('div.lab-main', h('div.lab-col', instrSlot, stageEl), side));
    root.append(labEl);

    function setNow(kick, instr, state, go) { nowKick.lastChild.textContent = kick; nowInstr.textContent = instr; nowState.lastChild.textContent = state; nowState.classList.toggle('go', !!go); }
    function setMeter(v, total) { if (v == null) { meter.classList.add('hidden'); return; } meter.classList.remove('hidden'); U.$('.num', meter).textContent = U.arNum(v) + ' / ' + U.arNum(total); U.$('i', meter).style.width = (v / total * 100) + '%'; }
    function paintChips() { U.$$('.exp-chip', expChips).forEach((c, i) => { c.classList.toggle('cur', i === expIdx); c.classList.toggle('done', st.expDone.includes(exps[i].id) && i !== expIdx); }); }

    /* ---------------- سجل الملاحظات ---------------- */
    function paintNotebook() {
      const tb = h('tbody');
      exps.forEach(e => {
        const nb = st.notebook[e.id] || {}; const pred = e.predRecord ? L.records[e.predRecord] : null;
        const match = pred && e.expected ? (pred === e.expected) : null;
        tb.append(h('tr', h('td', U.arNum(e.no)),
          h('td', pred ? [pred, nb.obs && match != null ? h('div', h('span.nb-match.' + (match ? 'y' : 'n'), match ? 'توقع صحيح' : 'خالف التوقع')) : null] : h('span.empty', e.predRecord ? '—' : 'لا يوجد')),
          h('td', nb.obs || h('span.empty', '…')), h('td', nb.concl || h('span.empty', '…'))));
      });
      nbHost.innerHTML = '';
      nbHost.append(h('table.nb-table', h('thead', h('tr', h('th', '#'), h('th', 'التوقع'), h('th', 'الملاحظة'), h('th', 'الاستنتاج'))), tb),
        h('p.muted', { style: { fontSize: '1rem', marginTop: '8px' } }, stage.notes || ''));
    }

    /* ---------------- أدوات SVG ---------------- */
    const pt = svg.createSVGPoint();
    function toSvg(e) { pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); }
    function setT(t) { t.g.setAttribute('transform', `translate(${t.x.toFixed(1)} ${t.y.toFixed(1)}) rotate(${t.rot.toFixed(2)}) scale(${K})`); if (t.bal) t.bal.style.transform = `scale(${t.scale})`; }
    function tween(t, to, ms = 600) {
      return new Promise(res => {
        const from = { x: t.x, y: t.y, rot: t.rot, scale: t.scale }; const t0 = performance.now(); const dur = ms * U.motion();
        if (U.reduced()) { Object.assign(t, to); setT(t); return res(); }
        const step = now => {
          if (destroyed) return res();
          if (paused) { rafs.add(requestAnimationFrame(step)); return; }
          const k = Math.min(1, (now - t0) / dur), e = ease(k);
          for (const p in to) t[p] = U.lerp(from[p], to[p], e); setT(t);
          if (k < 1) rafs.add(requestAnimationFrame(step)); else res();
        };
        rafs.add(requestAnimationFrame(step));
      });
    }
    function buildTools(exp) {
      const g = layer('tools'); g.innerHTML = ''; tools = {}; mountedId = null;
      const order = exp.tools.slice().sort((a, b) => (stage.tools[a].kind === 'watchglass' ? -1 : 0) - (stage.tools[b].kind === 'watchglass' ? -1 : 0));
      const shelf = order.filter(id => stage.tools[id].kind !== 'watchglass' && exp.preset?.[id]?.at !== 'watch');
      const slots = shelfSlots(shelf.map(id => stage.tools[id].kind));
      order.forEach(id => {
        const def = stage.tools[id]; const tg = LT.el('g', { class: 'tool pre', 'data-id': id }, g);
        const body = LT.el('g', { class: 'body' }, tg); body.innerHTML = LT.toolSVG(id, def);
        const ch = LT.el('g', { class: 'charges' }, def.kind === 'balloon' ? body.querySelector('.bal') : body);
        const lbl = LT.el('text', { class: 'tool-label', y: LT.toolLabelY[def.kind], 'text-anchor': 'middle' }, tg); lbl.textContent = def.name;
        let x, y;
        if (def.kind === 'watchglass') [x, y] = POS.watch;
        else if (shelf.includes(id)) [x, y] = slots[shelf.indexOf(id)];
        else [x, y] = POS.mount;
        const t = { id, def, g: tg, body, ch, lbl, x, y, rot: 0, scale: def.kind === 'balloon' ? .38 : 1, restX: x, restY: y, charge: 0, level: 0, bal: body.querySelector('.bal') };
        tools[id] = t;
        const pre = exp.preset && exp.preset[id];
        if (pre) { if (pre.at === 'watch') { t.x = POS.mount[0]; t.y = POS.mount[1]; mountedId = id; lbl.setAttribute('y', LT.MOUNT_LABEL_Y); } if (pre.charge) { t.charge = pre.charge; t.level = 1; } }
        setT(t); paintCharges(t);
      });
      // ظهور متدرج
      Object.values(tools).forEach((t, i) => setTimeout(() => t.g.classList.remove('pre'), (250 + i * 180) * U.motion()));
    }
    function paintCharges(t) {
      t.ch.innerHTML = ''; if (!t.charge || !t.level) return;
      const n = Math.max(1, Math.round(t.level * (t.def.kind === 'rod' ? 9 : 6)));
      const col = t.charge < 0 ? 'var(--particle-neg)' : 'var(--particle-pos)';
      for (let i = 0; i < n; i++) {
        let x, y;
        if (t.def.kind === 'rod') { x = -130 + (260 / Math.max(1, n - 1)) * i; y = 0; if (n === 1) x = 0; }
        else if (t.def.kind === 'balloon') { const a = (i / n) * Math.PI * 2; x = Math.cos(a) * 34; y = -70 + Math.sin(a) * 42; }
        else { x = -44 + (i % 3) * 44; y = -14 + Math.floor(i / 3) * 28; }
        const g = LT.el('g', { class: 'charge-sym', transform: `translate(${x} ${y})` }, t.ch);
        // الشحنات في التجارب تحمل إشارتها دائمًا (+ أو −)
        LT.el('circle', { r: 9.5, style: `fill:${col}`, opacity: .95, stroke: '#fff', 'stroke-width': 1.5 }, g);
        LT.el('path', { d: t.charge < 0 ? 'M-4.5 0H4.5' : 'M-4.5 0H4.5M0 -4.5V4.5', stroke: '#fff', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, g);
      }
    }
    function sparkAt(x, y) {
      const g = LT.el('g', { transform: `translate(${x} ${y})` }, layer('fx'));
      for (let i = 0; i < 6; i++) { const a = Math.random() * 6.28, r = 14 + Math.random() * 22; LT.el('path', { d: `M0 0L${Math.cos(a) * r} ${Math.sin(a) * r}`, stroke: 'var(--lab-highlight)', style: 'stroke:var(--lab-highlight)', 'stroke-width': 2.5, 'stroke-linecap': 'round', filter: 'url(#glowF)' }, g); }
      g.animate([{ opacity: 1, transform: `translate(${x}px,${y}px) scale(.6)` }, { opacity: 0, transform: `translate(${x}px,${y}px) scale(1.3)` }], { duration: 420, easing: 'ease-out' }).onfinish = () => g.remove();
    }

    /* -------- إضاءة التوجيه -------- */
    // التحديد حول الأدوات: حلقة منقّطة فوقها، أو إضاءة خلفية نابضة خلفها (من الإعدادات)
    function highlight(specs) {
      const front = layer('hl-layer'), back = layer('hl-back'); front.innerHTML = ''; back.innerHTML = '';
      const glow = S.settings.lab?.hlStyle === 'glow', grow = glow ? 1.25 : 1;
      const mark = (tag, a) => glow ? LT.el(tag, { ...a, class: 'hl-glow', fill: 'url(#hlGlowG)' }, back) : LT.el(tag, { ...a, class: 'hl' }, front);
      (specs || []).forEach(sp => {
        if (sp.end) { mark('circle', { cx: sp.x, cy: sp.y, r: 46 * grow }); return; }
        const t = tools[sp.id]; if (!t) return; const k = t.def.kind;
        const [rx, ry, dy] = k === 'rod' ? [178, 36, 0] : k === 'cloth' ? [88, 62, 0] : k === 'watchglass' ? [100, 56, -20] : [74 * t.scale + 14, 84 * t.scale + 14, -70 * t.scale];
        mark('ellipse', { cx: t.x, cy: t.y + dy * K, rx: rx * K * grow, ry: ry * K * grow });
      });
    }

    /* -------- اليد الإرشادية (حركة متزامنة مع التعليمات) -------- */
    function ghost(points, dur = 2200, loop = true) {
      stopGhost(); if (!points || !points.length) return;
      hand.classList.add('on'); const t0 = performance.now(); let pausedAt = 0, shift = 0;
      const tick = now => {
        if (destroyed) return;
        if (paused) { if (!pausedAt) pausedAt = now; ghostLoop = requestAnimationFrame(tick); return; }
        if (pausedAt) { shift += now - pausedAt; pausedAt = 0; }
        let k = ((now - t0 - shift) / (dur * U.motion()));
        if (!loop && k >= 1) { stopGhost(); return; }
        k = k % 1; const seg = k * (points.length - 1), i = Math.floor(seg), f = ease(seg - i);
        const a = points[i], b = points[Math.min(points.length - 1, i + 1)];
        hand.setAttribute('transform', `translate(${U.lerp(a[0], b[0], f)} ${U.lerp(a[1], b[1], f)})`);
        ghostLoop = requestAnimationFrame(tick);
      };
      ghostLoop = requestAnimationFrame(tick);
    }
    function stopGhost() { cancelAnimationFrame(ghostLoop); hand.classList.remove('on'); }

    /* -------- السحب -------- */
    let drag = null;
    svg.addEventListener('pointerdown', e => {
      if (paused) return;
      const tg = e.target.closest('.tool'); if (!tg) return;
      const t = tools[tg.dataset.id]; const p = toSvg(e);
      if (!locked && dragH && dragH.canDrag(t.id)) {
        drag = { t, dx: p.x - t.x, dy: p.y - t.y, sx: p.x, sy: p.y, moved: false };
        svg.setPointerCapture(e.pointerId); tg.classList.add('dragging'); tg.parentNode.append(tg);
        svg.classList.add('acting');   // أسماء الأدوات تختفي ما دام الطالب يحرّك الأدوات، وتعود بعد اكتمال الخطوة
        stopGhost(); dragH.onStart && dragH.onStart(t);
      } else drag = { t, info: true, sx: p.x, sy: p.y };
    });
    svg.addEventListener('pointermove', e => {
      if (!drag || drag.info || paused) return;
      if (!dragH || !dragH.canDrag(drag.t.id)) { drag.t.g.classList.remove('dragging'); drag = null; return; }   // انتهت الخطوة أثناء السحب
      const p = toSvg(e); drag.moved = drag.moved || Math.hypot(p.x - drag.sx, p.y - drag.sy) > 4;
      drag.t.x = U.clamp(p.x - drag.dx, 30, 1170); drag.t.y = U.clamp(p.y - drag.dy, 40, 600); setT(drag.t);
      dragH && dragH.onMove && dragH.onMove(drag.t);
    });
    const endDrag = e => {
      if (!drag) return; const d = drag; drag = null;
      if (d.info || !d.moved) {
        if (!d.info) d.t.g.classList.remove('dragging');
        if (!locked && dragH && dragH.onTap) { dragH.onTap(d.t); return; }
        showTip(d.t); return;
      }
      d.t.g.classList.remove('dragging'); dragH && dragH.onDrop && dragH.onDrop(d.t);
    };
    svg.addEventListener('pointerup', endDrag); svg.addEventListener('pointercancel', endDrag);
    // وظيفة الأداة تظهر في شريط التعليمات بدل نافذة فوق المسرح
    function showTip(t) {
      barInfo.innerHTML = ''; barInfo.append(h('b', t.def.name), t.def.func);
      A.play('click'); showBar('info'); settleBar(3200);
    }
    function setDraggable(ids) { Object.values(tools).forEach(t => t.g.classList.toggle('drag', ids.includes(t.id))); setLive(ids); }
    // الأداة المفعّلة الآن تنبض بإضاءة، فيعرف الطالب أيها يستخدم (في جميع التجارب)
    function setLive(ids) { Object.values(tools).forEach(t => t.g.classList.toggle('live', ids.includes(t.id))); }
    // قاعدة عامة: الرمادي يظهر أثناء قراءة تعليمات الخطوة فقط، على الأدوات التي لا تستخدمها الخطوة،
    // عدا الأدوات المركّبة التي لا تحتاجها خطوة قادمة فتبقى ملوّنة؛ وبعد انتهاء القراءة تعود الألوان كلها
    let dimSeq = 0;
    function dimFor(exp, k) {
      const my = ++dimSeq;
      if (exp == null) { Object.values(tools).forEach(t => t.g.classList.remove('dim')); return my; }
      const steps = stepsOf(exp), uses = s => [s.item, s.rod, s.cloth, s.target];
      const cur = new Set(uses(steps[k])), later = new Set(steps.slice(k + 1).flatMap(uses));
      Object.values(tools).forEach(t => {
        const installed = t.def.kind === 'watchglass' || t.id === mountedId;
        t.g.classList.toggle('dim', !cur.has(t.id) && !(installed && !later.has(t.id)));
      });
      return my;
    }

    /* -------- التعليق الصوتي + الترجمة -------- */
    let replayNarr = null, barPinned = false, barTimer = null, barNarrating = false, narrSeq = 0, barWords = [], barI = -1;
    function setBar(on) { instrSlot.classList.toggle('show', on); }
    // كل كلمة في عنصر مستقل لتُضاء بالترتيب مع الصوت: السطر العلوي يكتمل ثم السفلي
    function setBarText(text, done) {
      barLine.innerHTML = ''; barWords = N.tokens(text).map(t => h('span.w' + (done ? '.on' : ''), t.t));
      barWords.forEach(w => barLine.append(w, ' ')); barI = done ? barWords.length : -1;
      placeReplay();   // تغيّر ارتفاع الشريط يزيح المشهد، فيتبعه زر الإعادة
    }
    function paintWords(pos) {
      if (pos.i !== barI) { barWords.forEach((w, k) => { w.classList.toggle('on', k < pos.i); w.classList.toggle('cur', k === pos.i); }); barI = pos.i; }
      barWords[pos.i]?.style.setProperty('--wp', (pos.f * 100).toFixed(1) + '%');
    }
    // pin: استدعاء من الطالب، فيبقى الشريط ظاهرًا حتى يخفيه بنفسه
    function showBar(mode, pin) {
      clearTimeout(barTimer); if (pin) barPinned = true;
      if (!barWords.length) setBarText(nowInstr.textContent, true);
      bar.classList.toggle('info', mode === 'info'); setBar(true);
    }
    function hideBar() { clearTimeout(barTimer); barPinned = false; setBar(false); }
    // بعد انتهاء التعليق أو عرض وظيفة الأداة: يعود الشريط إلى التعليمات إن كانت مطلوبة، وإلا يختفي
    function settleBar(ms) {
      clearTimeout(barTimer);
      barTimer = setTimeout(() => { if (barNarrating || barPinned) bar.classList.remove('info'); else setBar(false); }, ms * U.motion());
    }
    // showText=false عندما يكون النص معروضًا أصلًا على الشاشة (السيناريو، الأسئلة، الخاتمة)؛
    // عندها تُضاء كلماته في مكانه (targets) متزامنة مع الصوت، وإلا تُضاء في شريط التعليمات
    function narrate(key, text, cues, showText = true, targets) {
      const my = ++narrSeq; barNarrating = showText; text = N.textFor(key, text);
      if (showText) {
        setBarText(text); showBar('narr');
        replayNarr = () => narrate(key, text, []);
      } else if (!barPinned) { clearTimeout(barTimer); setBar(false); }
      const spk = U.$('.spk', bar); spk.classList.toggle('talk', showText);
      const fired = new Set(), kar = targets ? N.karaoke(targets) : null, nTok = N.tokens(text).length;
      const p = N.play(key, text, (prog, pos) => {
        if (showText && my === narrSeq && pos) paintWords(pos);
        if (kar) kar.paint(pos, nTok);
        (cues || []).forEach((c, i) => { if (!fired.has(i) && prog >= c.at) { fired.add(i); c.fn(); } });
      });
      p.then(() => {
        if (kar) kar.end();
        (cues || []).forEach((c, i) => { if (!fired.has(i)) { fired.add(i); c.fn(); } });
        if (my !== narrSeq || !showText) return;
        spk.classList.remove('talk'); paintWords({ i: barWords.length, f: 0 }); barNarrating = false; settleBar(2600);
      });
      return p;
    }

    /* -------- إعادة التجربة: للمشاهدة واكتشاف الخطأ، دون تسجيل نتيجة جديدة (تبقى نتيجة المحاولة الأولى) -------- */
    const replayBtn = h('button.lab-replay', { disabled: true, title: 'أعد التجربة لاكتشاف خطئك (لا تُسجَّل نتيجة جديدة)', 'aria-label': 'إعادة التجربة', onclick: () => replayExperiment() }, U.icon('replay'));
    labEl.append(replayBtn);
    // يتفعّل بعد تطبيق خطوة وتسجيل نتيجتها (صحيحة أو خاطئة)، ويبقى رماديًا قبل ذلك
    function updateReplay(exp) {
      const on = stepsOf(exp).some(s => (s.type === 'question' || s.type === 'predict') && st.answers[exp.id + '.' + s.id]);
      replayBtn.disabled = !on; replayBtn.classList.toggle('on', on);
    }
    // في الزاوية السفلية من «منطقة التجربة»
    function placeReplay() {
      const E = LT.PANELS.exp, p = svg.createSVGPoint(); p.x = E.x + 18; p.y = E.y + E.h - 18;
      const q = p.matrixTransform(svg.getScreenCTM()), lr = labEl.getBoundingClientRect();
      replayBtn.style.left = (q.x - lr.left) + 'px'; replayBtn.style.top = (q.y - lr.top) + 'px';
    }
    // يُعاد ضبط مكانه إذا تغيّر حجم المشهد أو تغيّر ارتفاع شريط التعليمات فوقه (فينزاح المشهد)
    const replayRO = new ResizeObserver(placeReplay); replayRO.observe(svg); replayRO.observe(instrSlot);
    addEventListener('resize', placeReplay);
    async function replayExperiment() {
      if (replayBtn.disabled) return;
      A.play('click'); N.stop(); runId++; dragH = null; setDraggable([]); dimFor(); stopGhost(); highlight([]);
      U.$$('.now-next', now).forEach(b => b.remove()); now.classList.remove('pulse');
      clearTimeout(qVeil._t); qVeil.classList.remove('show'); qVeil.innerHTML = ''; ov.innerHTML = '';
      U.toast('إعادة التجربة للمشاهدة — نتيجتك الأولى محفوظة ولا تُسجَّل نتيجة جديدة');
      await startExperiment(expIdx, false, true);
    }

    /* الأداة غير المفعّلة: علامة X حمراء داخل حلقة بيضاء عند مرور المؤشر عليها */
    const noMark = LT.el('g', { class: 'no-mark', opacity: 0 }, layer('hand-layer'));
    noMark.innerHTML = '<circle r="22" fill="rgba(0,0,0,.35)" stroke="#fff" stroke-width="3.5"/><path d="M-9 -9L9 9M9 -9L-9 9" stroke="#ff3b3b" stroke-width="5" stroke-linecap="round"/>';
    svg.addEventListener('pointermove', e => {
      const tg = drag ? null : e.target.closest?.('.tool'), t = tg && tools[tg.dataset.id];
      const off = t && !tg.classList.contains('live');
      if (off) noMark.setAttribute('transform', `translate(${t.x} ${t.y - (t.def.kind === 'balloon' ? 70 * t.scale * K : 0)})`);
      noMark.setAttribute('opacity', off ? 1 : 0); svg.style.cursor = off ? 'not-allowed' : '';
    });
    svg.addEventListener('pointerleave', () => { noMark.setAttribute('opacity', 0); svg.style.cursor = ''; });

    /* ---------------- تشغيل التجربة ---------------- */
    async function startExperiment(i, cinematic, practice) {
      expIdx = i; const exp = exps[i];
      updateReplay(exp); svg.classList.remove('acting');
      S.checkpoint(lesson.id, stage.id, { exp: i });
      paintChips(); stopGhost(); highlight([]); layer('fx').innerHTML = ''; ov.innerHTML = ''; if (!barPinned) setBar(false);
      // 1) تنظيف المساحة: اختفاء تدريجي لأدوات التجربة السابقة
      const old = Object.values(tools);
      if (old.length) {
        setNow('تنظيف المساحة', 'نُعيد الأدوات إلى مكانها ونجهّز التجربة التالية…', 'جارٍ التحضير');
        old.forEach((t, k) => setTimeout(() => { t.charge = 0; paintCharges(t); t.g.classList.add('fade-out'); }, k * 160 * U.motion()));
        await U.sleep((old.length * 160 + 650) * U.motion());
      }
      if (destroyed) return;
      // 2) انتقال سينمائي: تغطية بالنموذج المختار (إن فُعّل) ثم عنوان التجربة، وتُبنى التجربة الجديدة تحت الغطاء ثم ينكشف
      const reveal = cinematic && R.Trans.enabled() ? await R.Trans.cover({ el: stageEl }) : null;
      if (cinematic) R.speakTitle(R.ScreenTitles.exp(lesson, exp));   // نطق عنوان التجربة (بعد عنوان الشاشة إن كان يُنطق)
      const actLbl = stage.title.match(/نشاط\s*[\d٠-٩][\d٠-٩-]*/)?.[0] || '';
      if (cinematic && S.settings.cinematic) await R.cine((actLbl ? actLbl + ' • ' : '') + 'التجربة ' + U.arNum(exp.no) + ' من ' + U.arNum(exps.length), exp.title, exp.goal);
      if (destroyed) { reveal && reveal(); return; }
      // 3) تهيئة الأدوات الجديدة
      buildTools(exp);
      if (reveal) await reveal();
      stepList.innerHTML = ''; stepsOf(exp).forEach((s, k) => stepList.append(h('li', { 'data-k': k }, h('span.b', U.arNum(k + 1)), h('span', stepTitle(s)))));
      if (practice) return runSteps(exp, 0);   // الإعادة: تبدأ الخطوات مباشرة
      setNow('التجربة ' + U.arNum(exp.no) + ' • ' + exp.title, 'اقرأ السيناريو واستمع إلى التعليمات قبل البدء.', 'شرح السيناريو');
      showScenario(exp);
    }
    // قبل كل دلك، في جميع التجارب: يسحب الطالب الأداة من لوحة الأدوات إلى منطقة الدلك أولًا، ثم يسحب القطعة ويدلك
    const expanded = new WeakMap();
    function stepsOf(exp) {
      if (!expanded.has(exp)) expanded.set(exp, R.Lab.expandSteps(stage, exp));
      return expanded.get(exp);
    }
    function stepTitle(s) {
      const T = stage.tools;
      return { move: `انقل ${T[s.item]?.name} إلى منطقة الدلك`, rub: `ادلك ${T[s.rod]?.name} بـ${T[s.cloth]?.name}`, place: `ضع ${T[s.item]?.name} على ${T[s.target]?.name}`, approach: `قرّب ${T[s.item]?.name} وراقب`,
        inflate: 'انفخ البالون', question: s.notebook === 'obs' ? 'سجّل الملاحظة' : s.notebook === 'concl' ? 'استخلص الاستنتاج' : 'سؤال سريع', predict: 'سجّل توقعك' }[s.type];
    }
    function showScenario(exp) {
      const grid = h('div.tool-grid', exp.tools.map(id => { const d = stage.tools[id]; const c = h('button.tool-card', { onclick: () => { A.play('click'); U.$$('.tool-card', grid).forEach(x => x !== c && x.classList.remove('on')); c.classList.toggle('on'); } }); c.innerHTML = LT.thumb(id, d); c.append(h('b', d.name), h('small', d.func)); return c; }));
      const startBtn = h('button.btn.go-pulse', { onclick: () => { A.play('click'); N.stop(); ov.innerHTML = ''; runSteps(exp, 0); } }, U.icon('play'), 'ابدأ التجربة');
      replayBtn.classList.add('hidden');
      // نص السيناريو والهدف: تُضاء كلماتهما متزامنة مع التعليق (السيناريو أولًا ثم «الهدف:» كما يُقرآن)
      const story = h('p.story', exp.scenario), goal = h('div', h('b', 'الهدف: '), exp.goal);
      // المفاتيح في رأس النافذة (المساحة الفارغة بجانب العنوان) لتظهر دون تمرير
      const actLabel = stage.title.match(/نشاط\s*[\d٠-٩][\d٠-٩-]*/)?.[0] || '';
      const card = h('div.card.scenario',
        h('div.sc-head',
          h('div', actLabel ? h('div.act-label', actLabel) : null, h('div.kick', 'التجربة ' + U.arNum(exp.no) + ' — شرح السيناريو'), h('h2', exp.title)),
          h('div.sc-actions', startBtn, h('button.btn.ghost', { onclick: () => { const c = R.Lab.fullScenarioClip(exp); narrate(c.key, c.text, [], false, [story, goal]); } }, U.icon('vol'), 'استمع للسيناريو'))),
        // عمودان: المعلومات والأدوات، لتظهر النافذة كاملة دون تمرير
        h('div.sc-body',
          h('div.sc-info',
            h('div.goal', U.icon('target'), goal),
            story,
            h('ul.safety', exp.safety.map(s => h('li', U.icon('shield'), s)))),
          h('div.sc-tools', h('h3', 'الأدوات (اضغط الأداة لمعرفة وظيفتها)'), grid)));
      grid.addEventListener('click', () => requestAnimationFrame(fitOverlay));
      ov.append(card); fitOverlay();
      // يُقرأ السيناريو بعد انتهاء نطق عنواني الشاشة والتجربة (إن وُجدا)
      R.afterTitle().then(() => { if (S.settings.narration.enabled && card.isConnected) narrate(exp.narr, exp.scenario, [], false, [story]); });
    }

    async function runSteps(exp, from) {
      const my = ++runId; replayBtn.classList.remove('hidden'); placeReplay();
      for (let k = from; k < stepsOf(exp).length; k++) {
        if (destroyed || my !== runId) return;
        const s = stepsOf(exp)[k];
        U.$$('li', stepList).forEach((li, j) => { li.classList.toggle('cur', j === k); li.classList.toggle('done', j < k); if (j < k) { li.querySelector('.b').innerHTML = ''; li.querySelector('.b').append(U.icon('check')); } });
        U.$('li.cur', stepList)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        await doStep(exp, s, k);
        if (destroyed || my !== runId) return;
        S.checkpoint(lesson.id, stage.id, { exp: expIdx, step: k + 1 });
      }
      U.$$('li', stepList).forEach(li => { li.classList.remove('cur'); li.classList.add('done'); li.querySelector('.b').innerHTML = ''; li.querySelector('.b').append(U.icon('check')); });
      endExperiment(exp);
    }

    // بعد آخر خطوة عملية لا تظهر الأسئلة تلقائيًا: يظهر زر «التالي» في مربع التعليمات، وتظهر الأسئلة عند الضغط عليه
    function waitNext(s) {
      return new Promise(res => {
        const what = s.type === 'predict' ? 'لتسجيل توقعك' : s.notebook === 'obs' ? 'لتسجيل ملاحظتك' : s.notebook === 'concl' ? 'لاستخلاص الاستنتاج' : 'للانتقال إلى السؤال';
        nowState.lastChild.textContent = 'اضغط «التالي» ' + what; nowState.classList.add('go');
        const b = h('button.btn.now-next', { onclick: () => { A.play('click'); b.remove(); now.classList.remove('pulse'); res(); } }, 'التالي', U.icon('arrowL'));
        now.append(b); now.classList.add('pulse');
      });
    }

    async function doStep(exp, s, k) {
      const isQ = s.type === 'question' || s.type === 'predict', before = stepsOf(exp)[k - 1];
      if (isQ && before && before.type !== 'question' && before.type !== 'predict') { await waitNext(s); if (destroyed) return; }
      A.play('step'); locked = true; dragH = null; setDraggable([]); setMeter(null);
      const kick = 'التجربة ' + U.arNum(exp.no) + ' • الخطوة ' + U.arNum(k + 1) + ' من ' + U.arNum(stepsOf(exp).length);
      setNow(kick, s.say, S.settings.narration.waitForNarration ? 'استمع إلى التعليمات…' : 'نفّذ الخطوة', false);
      if (s.type === 'question' || s.type === 'predict') return doQuestion(exp, s, kick);
      // مربع التعليمات ينبض بتوهج حتى يلفت انتباه الطالب، إلى أن تتحقق نتيجة الخطوة
      now.classList.add('pulse');
      // تجهيز الحركة التوضيحية + الإضاءة كإشارات متزامنة مع الكلام
      const plan = prepare(s);
      const dimId = dimFor(exp, k);
      const narrP = narrate(s.narr, s.say, [
        { at: 0.15, fn: () => highlight(plan.hl) },
        { at: 0.3, fn: () => ghost(plan.ghost, plan.ghostDur || 2200, true) }
      ]);
      narrP.then(() => { if (dimId === dimSeq) dimFor(); });   // انتهت القراءة: تعود الألوان
      if (S.settings.narration.waitForNarration) await narrP;
      if (destroyed) return;
      locked = false; setNow(kick, s.say, 'دورك الآن — نفّذ الخطوة', true);
      await plan.run();
      svg.classList.remove('acting');   // فترة توقف بين خطوتين: تعود أسماء الأدوات
      now.classList.remove('pulse');
      stopGhost(); highlight([]);
      A.play('success');
      S.recordAnswer(lesson.id, stage.id, exp.id + '.' + s.id, { score: null, skill: 'procedure', obj: '1-4', type: 'lab-' + s.type, at: Date.now() });
      await U.sleep(450 * U.motion());
    }

    // يرفع البالون المشحون فوق الساق المثبتة مباشرة على ارتفاع ثابت، واسمه بجانبه حتى لا يتداخل مع الساق عند نزوله
    const PARK_GAP = 256;
    function parkAbove(t, m) {
      t.lbl.setAttribute('x', 100); t.lbl.setAttribute('y', -60);
      return tween(t, { x: m.x, y: m.y - PARK_GAP, rot: 0 }, 900);
    }

    /* ---- إعداد كل نوع خطوة: الإضاءة، مسار اليد، والتنفيذ ---- */
    function prepare(s) {
      if (s.type === 'move') {
        const t = tools[s.item], [bx, by] = POS.bench, isBal = t.def.kind === 'balloon';
        const ty = isBal ? by + 70 * t.scale * K : by, grab = isBal ? -70 * t.scale * K : 0;   // البالون يُمسك من جسمه
        return {
          hl: [{ id: s.item }], ghost: [[t.x, t.y + grab], [bx, by]], ghostDur: 2000,   // اليد الإرشادية من الأداة إلى منطقة الدلك
          run: () => new Promise(res => {
            layer('zone-bench').setAttribute('opacity', 1);
            if (mountedId === t.id) mountedId = null;
            t.lbl.setAttribute('x', 0); t.lbl.setAttribute('y', LT.toolLabelY[t.def.kind]);
            setDraggable([s.item]);
            dragH = {
              canDrag: id => id === s.item,
              onStart: () => highlight([]),
              onDrop: async tt => {
                if (Math.abs(tt.x - bx) < 260 && Math.abs(tt.y + grab - by) < 130) {
                  dragH = null; setDraggable([]); A.play('click');
                  await tween(tt, { x: bx, y: ty, rot: 0 }, 350); res();
                } else { A.play('error'); setNow(nowKick.lastChild.textContent, 'أفلِت ' + t.def.name + ' داخل منطقة الدلك المحددة.', 'حاول مجددًا', true); highlight([{ id: s.item }]); ghost([[tt.x, tt.y + grab], [bx, by]], 2000, true); }
              }
            };
          })
        };
      }
      if (s.type === 'rub') {
        const rod = tools[s.rod], cloth = tools[s.cloth];
        const [bx, by0] = POS.bench; const isBal = rod.def.kind === 'balloon';
        const by = by0;                       // مركز منطقة الدلك
        const rodY = isBal ? by0 + 70 * rod.scale * K : by0;   // البالون يُرفع من عقدته
        return {
          hl: [{ id: s.cloth }],
          ghost: [[cloth.x, cloth.y], [bx - 110 * K, by], [bx + 110 * K, by], [bx - 110 * K, by], [bx + 110 * K, by]], ghostDur: 3200,
          run: async () => {
            layer('zone-bench').setAttribute('opacity', 1);
            if (mountedId === rod.id) mountedId = null;
            rod.lbl.setAttribute('y', LT.toolLabelY[rod.def.kind]);
            if (Math.hypot(rod.x - bx, rod.y - rodY) > 2) await tween(rod, { x: bx, y: rodY, rot: 0 }, 700);
            highlight([{ id: s.cloth }]);
            let strokes = 0, dir = 0, lastX = null, travel = 0; setMeter(0, s.strokes);
            return new Promise(res => {
              setDraggable([s.cloth]);
              dragH = {
                canDrag: id => id === s.cloth,
                onStart: () => highlight([]),
                onMove: c => {
                  const cy = isBal ? rod.y - 70 * rod.scale * K : rod.y;
                  const onRod = Math.abs(c.y - cy) < (isBal ? 80 : 62) * K && Math.abs(c.x - rod.x) < (isBal ? 100 : 175) * K;
                  if (!onRod) { lastX = null; return; }
                  if (lastX != null) {
                    const dx = c.x - lastX, d = Math.sign(dx);
                    if (d && d !== dir && travel > 70 * K) { strokes++; travel = 0; onStroke(); }
                    if (d) dir = d; travel += Math.abs(dx);
                    if (travel > 230 * K) { strokes++; travel = 0; onStroke(); }
                  }
                  lastX = c.x;
                  function onStroke() {
                    if (strokes > s.strokes) return;
                    A.play('spark'); sparkAt(c.x, cy);
                    rod.charge = s.charge.rod; cloth.charge = s.charge.cloth; rod.level = cloth.level = strokes / s.strokes;
                    paintCharges(rod); paintCharges(cloth); setMeter(Math.min(strokes, s.strokes), s.strokes);
                    if (strokes >= s.strokes) { dragH = null; setDraggable([]); highlight([]); layer('zone-bench').setAttribute('opacity', 0);
                      setNow(nowKick.lastChild.textContent, 'ممتاز! ' + (rod.def.kind === 'rod' ? 'أصبحت ' : 'أصبح ') + rod.def.name + ' و' + cloth.def.name + (rod.def.kind === 'rod' ? ' مشحونتين.' : ' مشحونين.'), 'اكتملت الخطوة', true);
                      const m = isBal && mountedId ? tools[mountedId] : null;
                      Promise.all([tween(cloth, { x: cloth.restX, y: cloth.restY, rot: 0 }, 700), m && parkAbove(rod, m)]).then(res); }
                  }
                },
                onDrop: c => {}
              };
            });
          }
        };
      }
      if (s.type === 'place') {
        const t = tools[s.item]; const [mx, my] = POS.mount;
        return {
          hl: [{ id: s.item }, { end: true, x: mx, y: my }],
          ghost: [[t.x, t.y], [mx, my - 6]], ghostDur: 2000,
          run: () => new Promise(res => {
            setDraggable([s.item]);
            dragH = {
              canDrag: id => id === s.item,
              onStart: () => highlight([{ end: true, x: mx, y: my }]),
              onDrop: async tt => {
                if (Math.hypot(tt.x - mx, tt.y - my) < 150) {
                  dragH = null; setDraggable([]); A.play('click');
                  await tween(tt, { x: mx, y: my, rot: 0 }, 450); mountedId = tt.id; tt.lbl.setAttribute('y', LT.MOUNT_LABEL_Y);
                  tt.g.parentNode.append(tt.g); res();
                } else { A.play('error'); setNow(nowKick.lastChild.textContent, 'قرّب الساق أكثر من زجاجة الساعة ثم أفلتها فوقها.', 'حاول مجددًا', true); highlight([{ end: true, x: mx, y: my }]); }
              }
            };
          })
        };
      }
      if (s.type === 'inflate') {
        const b = tools[s.item];
        return {
          hl: [{ id: s.item }], ghost: [[b.x, b.y - 40 * K], [b.x, b.y - 30 * K], [b.x, b.y - 40 * K]], ghostDur: 900,
          run: () => new Promise(res => {
            let n = 0, busy = false; setMeter(0, s.taps); meter.querySelector('.lbl span').textContent = 'نفخ البالون'; setLive([s.item]);
            dragH = {
              canDrag: () => false,
              onTap: async t => {
                if (t.id !== s.item || busy) return; busy = true;
                n++; A.play('transition'); setMeter(n, s.taps); highlight([]); stopGhost();
                await tween(b, { scale: .38 + .62 * (n / s.taps) }, 300); busy = false;
                if (n >= s.taps) { meter.querySelector('.lbl span').textContent = 'مؤشر الدلك'; dragH = null; setLive([]); res(); }
              }
            };
          })
        };
      }
      if (s.type === 'approach') {
        const it = tools[s.item], m = tools[s.target], L = 150 * K;
        // البالون يُقرَّب من فوق الساق مباشرة واليد الإرشادية تنزل منه إليها؛ وغيره يُقرَّب من أي طرف من طرفيها
        const above = it.def.kind === 'balloon';
        const knotGoal = m.y - 40, bodyDy = 70 * it.scale * K;
        // طرفا الساق المثبتة قبل ميلانها (e = -1 الأيسر، 1 الأيمن): المسافة تُقاس منهما حتى لا يقوى التأثير وحده كلما مالت
        const ends = [-1, 1].map(e => ({ e, x: m.x + e * L, y: m.y }));
        const endMarks = except => ends.filter(p => p.e !== except).map(p => ({ end: true, x: p.x, y: p.y }));
        const startMarks = above ? [{ end: true, x: it.x, y: m.y }] : endMarks();
        return {
          hl: [{ id: s.item }, ...startMarks],
          // اليد تبدأ من طرف الساق المقرَّبة الأيمن (أو من القطعة) وتنتهي عند الدائرة المنقّطة على الطرف الأيسر للساق المثبتة
          ghost: above ? [[it.x, it.y - bodyDy], [it.x, knotGoal - bodyDy]] : [[it.def.kind === 'rod' ? it.x + L : it.x, it.y], [ends[0].x, m.y]], ghostDur: 2400,
          run: () => new Promise(async res => {
            if (above && (Math.abs(it.x - m.x) > 2 || Math.abs(it.y - (m.y - PARK_GAP)) > 2)) await parkAbove(it, m);
            if (above) m.lbl.setAttribute('x', 110);   // اسم الساق جانبًا حتى لا يغطيه البالون عند نزوله
            setDraggable([s.item]);
            let last = performance.now(), active = true, vel = 0;
            const fx = layer('fx-back'); fx.innerHTML = '';
            const myRun = runId;   // يتوقف عند إعادة التجربة
            let sparkT = 0;
            let side = -1;   // جهة الساق التي يعلوها البالون
            // لا يحدث تنافر أو تجاذب إلا بعد أن يمسك الطالب الأداة ويقرّبها بنفسه، فلا تكتمل الخطوة آليًا
            let engaged = false;
            // التأثير يُرصد لكل طرف (أو لكل نصف تحت البالون) على حدة: بعد ظهوره عند طرف يُدعى الطالب إلى تجربة الطرف الآخر
            const held = {}, seen = new Set(); let nextBtn = null;
            dragH = { canDrag: id => id === s.item && active, onStart: () => { engaged = true; highlight(seen.size ? [] : startMarks); } };
            const loop = now => {
              if (destroyed || !active || myRun !== runId) return;
              const dt = Math.min(50, now - last); last = now;
              if (!paused) {
                // target: ميل الساق المطلوب؛ sMax: أقوى تأثير؛ lead: الطرف (أو الجهة) الذي يقع عليه
                let target = 0, sMax = 0, lead = 0;
                if (above) {
                  const tx = it.x, ty = it.y - 2 * it.scale * K;   // أسفل البالون، وأقرب نقطة إليه على الساق
                  const sl = U.clamp(tx - m.x, -L, L), d = Math.hypot(tx - (m.x + sl), ty - m.y);
                  // الجهة من موضع البالون الأفقي فقط (لا من الساق المائلة) حتى لا تتأرجح الساق بين الجهتين
                  if (Math.abs(tx - m.x) > 18) side = Math.sign(tx - m.x);
                  sMax = engaged ? U.clamp((240 - d) / 190, 0, 1) : 0; lead = side;
                  // من فوق: الجهة التي تحت البالون تبتعد عنه (تنافر) أو تقترب منه (تجاذب)
                  target = (s.effect === 'repel' ? 1 : -1) * side * sMax * 32;
                } else {
                  ends.forEach(p => {
                    // أقرب نقطة على الجسم المقرَّب إلى هذا الطرف، أيًّا كان الجزء الذي قُرِّب
                    let tx, ty;
                    if (it.def.kind === 'rod') {
                      const a = it.rot * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
                      const sl = U.clamp((p.x - it.x) * ca + (p.y - it.y) * sa, -L, L); tx = it.x + sl * ca; ty = it.y + sl * sa;
                    } else { tx = U.clamp(p.x, it.x - 66 * K, it.x + 66 * K); ty = U.clamp(p.y, it.y - 44 * K, it.y + 44 * K); }
                    const f = engaged ? U.clamp((240 - Math.hypot(tx - p.x, ty - p.y)) / 190, 0, 1) : 0;
                    if (!f) return;
                    if (f > sMax) { sMax = f; lead = p.e; }
                    // القوة على الطرف: نحو أقرب نقطة من الجسم المقرَّب (تجاذب) أو بعيدًا عنها (تنافر)
                    let fy = ty - p.y; const n = Math.hypot(tx - p.x, fy) || 1; fy /= n;
                    if (s.effect === 'repel') fy = -fy;
                    // عزمها حول نقطة الارتكاز: r = (e·L، 0) فالعزم ∝ e·Fy (y للأسفل: الموجب يرفع الطرف الأيسر ويخفض الأيمن)
                    // حد أدنى واضح مع الحفاظ على الاتجاه؛ والتقريب على امتداد الساق تقريبًا (أقل من ~١٥°) يرفع الطرف دائمًا،
                    // فلا يتقلّب الاتجاه بفروق ارتفاع ضئيلة (لا اتجاه محدد لهذه الحالة في المسقط الجانبي)
                    const tq = Math.abs(fy) < .25 ? -p.e * .7 : Math.sign(p.e * fy) * Math.max(Math.abs(fy), .7);
                    target += tq * f * 32;
                  });
                  target = U.clamp(target, -40, 40);   // الطرف الأقرب هو الأقوى، وقرب الطرفين معًا يتعادل التأثيران
                }
                if (!sMax) target = m.rot * 0.985;
                vel = vel * 0.86 + (target - m.rot) * 0.012 * dt; m.rot += vel * dt / 16; m.rot = U.clamp(m.rot, -40, 40); setT(m);
                sparkT += dt; if (sMax > .5 && sparkT > 700) { sparkT = 0; A.play('spark'); }
                if (Math.abs(m.rot) > 13 && sMax > .25 && lead) held[lead] = (held[lead] || 0) + dt;
                else for (const k in held) held[k] = Math.max(0, held[k] - dt * .5);
                if (lead && held[lead] > 900 && !seen.has(lead)) { seen.add(lead); onSeen(lead); if (!active) return; }
              }
              rafs.add(requestAnimationFrame(loop));
            };
            rafs.add(requestAnimationFrame(loop));
            function onSeen(k) {
              if (seen.size >= 2) { active = false; finish(); return; }
              A.play('step');
              // رسالة محايدة لا تكشف النتيجة، ودعوة إلى تجربة الطرف الآخر؛ أو المتابعة متى شاء
              setNow(nowKick.lastChild.textContent, above
                ? 'رُصدت حركة الساق. حرّك ' + it.def.name + ' الآن فوق النصف الآخر من الساق وراقب ماذا يحدث.'
                : 'رُصدت حركة الساق. قرّب ' + it.def.name + ' الآن من الطرف الآخر للساق وراقب ماذا يحدث.', 'جرّب الطرف الآخر', true);
              highlight(above ? [{ end: true, x: m.x - k * L * .6, y: m.y }] : endMarks(k));
              nextBtn = h('button.btn.ghost.now-next', { onclick: () => { if (!active) return; A.play('click'); active = false; finish(); } }, 'متابعة', U.icon('arrowL'));
              now.append(nextBtn);
            }
            async function finish() {
              nextBtn && nextBtn.remove();
              dragH = null; setDraggable([]); highlight([]); A.play('success');
              // رسالة محايدة لا تكشف النتيجة: الطالب يستنتجها من الحركة بنفسه
              setNow(nowKick.lastChild.textContent, seen.size >= 2 ? 'رُصدت حركة الساق عند الطرفين. تذكّر اتجاه حركتها جيدًا.' : 'رُصدت حركة الساق. تذكّر اتجاه حركتها جيدًا.', 'رُصدت الحركة', true);
              await U.sleep(1300 * U.motion());
              if (above) { it.lbl.setAttribute('x', 0); it.lbl.setAttribute('y', LT.toolLabelY.balloon); m.lbl.setAttribute('x', 0); }
              await Promise.all([tween(it, { x: it.restX, y: it.restY, rot: 0 }, 800), tween(m, { rot: 0 }, 1200)]);
              res();
            }
          })
        };
      }
      return { run: async () => {} };
    }

    // أسئلة المختبر: نافذة كبيرة في وسط الشاشة فوق تجربة مموّهة.
    // الطبقة تبقى ظاهرة بين سؤالين متتاليين حتى لا يومض التمويه
    const qVeil = h('div.q-veil'); labEl.append(ov, qVeil);   // نوافذ مؤقتة فوق شاشة مموّهة بشدة
    // حركة الدخول تترك تحويلًا على حاوية المختبر يجعل العناصر الثابتة تتموضع نسبةً إليها لا إلى الشاشة
    labEl.addEventListener('animationend', e => { if (e.target === labEl) labEl.classList.remove('screen-enter'); });
    // من التجربة إلى السؤال (أو من سؤال إلى التالي): الانتقال السينمائي المختار، وإلا ظهور النافذة الأصلي
    function showQ(card) {
      clearTimeout(qVeil._t);
      const old = qVeil.firstElementChild;
      const put = () => { qVeil.innerHTML = ''; qVeil.append(card); qVeil.classList.add('show'); fitOverlay(); };
      if (!R.Trans.enabled()) return put();
      card.classList.add('trans'); R.Trans.run({ from: old, swap: put, to: () => card });
    }
    // تظهر النافذة المؤقتة كاملة دون تمرير: تكبر على الشاشات الواسعة كبطاقات الأسئلة (R.fluid)،
    // وإن تجاوز محتواها ارتفاع الشاشة تُصغَّر بقدر ما يلزم فقط (وإن بقيت أطول من الشاشة عند أدنى حد يُتاح التمرير داخلها)
    function fitOverlay() {
      requestAnimationFrame(() => [ov, qVeil].forEach(layer => {
        const card = layer.firstElementChild; if (!card) return;
        const cs = getComputedStyle(layer), avail = layer.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        R.fitToView(card, { min: .7, avail, scroll: true });
      }));
    }
    addEventListener('resize', fitOverlay);
    // إعادة الملاءمة كلما تغيّر محتوى النافذة (التغذية الراجعة بعد الإجابة مثلًا)
    const fitMo = new MutationObserver(fitOverlay); [ov, qVeil].forEach(l => fitMo.observe(l, { childList: true, subtree: true }));
    async function hideQ() {
      const c = qVeil.firstChild;
      // الانتقال السينمائي من السؤال إلى التجربة؛ وإن تبعه سؤال مباشرة يجري انتقال واحد بين السؤالين (showQ يلغي هذا المؤقت)
      if (c && R.Trans.enabled()) { qVeil._t = setTimeout(() => R.Trans.run({ from: c, swap: () => { qVeil.classList.remove('show'); qVeil.innerHTML = ''; } }), 60); return; }
      c?.classList.add('out'); await U.sleep(260 * U.motion());
      qVeil._t = setTimeout(() => { qVeil.classList.remove('show'); qVeil.innerHTML = ''; }, 40);
    }

    function doQuestion(exp, s, kick) {
      return new Promise(res => {
        const id = exp.id + '.' + s.id; const prev = st.answers[id];
        const item = { ...s, type: s.type === 'predict' ? 'predict' : 'question' };
        const cont = h('button.btn', { disabled: !prev, onclick: async () => { if (cont.disabled) return; cont.disabled = true; A.play('click'); N.stop(); await hideQ(); res(); } }, 'متابعة', U.icon('arrowL'));
        const body = R.Quiz.renderItem(item, {
          prev,
          done: rec => {
            if (!st.answers[id]) S.recordAnswer(lesson.id, stage.id, id, { ...rec, skill: s.skill, obj: s.obj, type: item.type });
            if (s.record) { L.records[s.record] = rec.predicted; S.checkpoint(lesson.id, stage.id); }
            if (s.notebook) { st.notebook[exp.id] = st.notebook[exp.id] || {}; st.notebook[exp.id][s.notebook] = s.options[s.answer]; S.checkpoint(lesson.id, stage.id); }
            cont.disabled = false; setNow(kick, s.q, 'سُجّلت إجابتك', true);
            if (rec.score > 0 || s.type === 'predict') cont.classList.add('go-pulse');   // إجابة صحيحة: «متابعة» ينبض
            updateReplay(exp);
          }
        });
        if (prev && s.notebook) { st.notebook[exp.id] = st.notebook[exp.id] || {}; st.notebook[exp.id][s.notebook] = s.options[s.answer]; }
        const qText = h('div.q-text', s.q);   // تُضاء كلماته متزامنة مع قراءة السؤال
        const card = h('div.card.lab-q', { role: 'dialog', 'aria-modal': 'true' },
          h('div.q-meta', h('span.q-type', U.icon(s.type === 'predict' ? 'bulb' : s.notebook === 'obs' ? 'eye' : 'brain'), s.type === 'predict' ? 'توقّع' : s.notebook === 'obs' ? 'الملاحظة' : s.notebook === 'concl' ? 'الاستنتاج' : 'سؤال'), s.obj ? h('span.chip', 'الهدف ' + U.arNum(s.obj)) : null, h('span.spacer'),
            h('button.narr-btn', { onclick: () => narrate(s.narr, s.q, [], false, [qText]) }, U.icon('vol'), 'استمع')),
          qText, body, h('div.q-actions', h('span.spacer'), cont));
        showQ(card); if (!barPinned) setBar(false);
        setNow(kick, s.q, 'أجب عن السؤال', true);
        if (S.settings.narration.enabled) narrate(s.narr, s.q, [], false, [qText]);
      });
    }

    function endExperiment(exp) {
      if (!st.expDone.includes(exp.id)) st.expDone.push(exp.id);
      S.checkpoint(lesson.id, stage.id, { exp: Math.min(expIdx + 1, exps.length - 1) });
      paintChips(); if (!barPinned) setBar(false); setMeter(null);
      const last = expIdx === exps.length - 1;
      setNow('التجربة ' + U.arNum(exp.no) + ' اكتملت', exp.outro, 'نقطة إكمال محفوظة', true);
      A.play('success');
      const law = h('div.law', h('b', 'الاستنتاج: '), exp.outro);   // يُقرأ كما يظهر، وتُضاء كلماته مع الصوت
      const card = h('div.card.outro',
        h('div.medal', U.icon('check')), h('div.muted', 'أنهيت التجربة ' + U.arNum(exp.no) + ' — ' + exp.title),
        law,
        h('div.row', { style: { justifyContent: 'center' } },
          h('button.btn.ghost', { onclick: () => { sideTab('nb'); } }, U.icon('notebook'), 'سجل الملاحظات'),
          h('button.btn', { onclick: () => { A.play('transition'); ov.innerHTML = ''; if (last) finishStage(); else startExperiment(expIdx + 1, true); } }, last ? 'إنهاء المختبر وعرض النتيجة' : 'التجربة التالية', U.icon('arrowL'))),
        h('div.saved-note', U.icon('check'), 'تم حفظ التقدم تلقائيًا'));
      ov.innerHTML = ''; ov.append(card); fitOverlay();
      if (S.settings.narration.enabled) { const c = R.Lab.outroClip(lesson, exp); narrate(c.key, c.text, [], false, [law]); }
    }
    async function finishStage() {
      // تنظيف أخير
      Object.values(tools).forEach((t, k) => setTimeout(() => t.g.classList.add('fade-out'), k * 140));
      await U.sleep(700);
      cleanup(); onComplete();
    }

    /* ---------------- الإيقاف المؤقت والخروج ---------------- */
    let veil = null;
    function setPaused(p) {
      paused = p; pauseBtn.innerHTML = ''; pauseBtn.append(U.icon(p ? 'play' : 'pause'));
      document.documentElement.classList.toggle('paused', p);
      A.setPaused(p); R.Background.pause(p);
      if (p) { N.pause(); veil = h('div.paused-veil', h('div.card', h('h2', 'متوقف مؤقتًا'), h('p.muted', 'توقفت الحركة والتعليق الصوتي معًا، وسيستأنفان من الموضع نفسه.'), h('button.btn', { onclick: () => setPaused(false) }, U.icon('play'), 'استئناف'))); labEl.append(veil); }
      else { N.resume(); veil && veil.remove(); veil = null; }
    }
    const onKey = e => { if (e.code === 'Space' && !/INPUT|TEXTAREA|BUTTON/.test(document.activeElement.tagName)) { e.preventDefault(); setPaused(!paused); } };
    addEventListener('keydown', onKey);
    const onVis = () => { if (document.hidden && !paused) setPaused(true); };
    document.addEventListener('visibilitychange', onVis);
    function cleanup() {
      destroyed = true; N.stop(); stopGhost(); rafs.forEach(cancelAnimationFrame); rafs.clear(); sceneRO.disconnect(); replayRO.disconnect(); removeEventListener('resize', placeReplay); document.removeEventListener('rafd:theme', syncScreenGrad); removeEventListener('resize', fitOverlay);
      if (paused) { document.documentElement.classList.remove('paused'); A.setPaused(false); R.Background.pause(false); }
      A._inLab = false; A.ambient(false);
      removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onVis);
    }
    function exit() { A.play('click'); cleanup(); onExit(); }

    /* ---------------- البدء ---------------- */
    A._inLab = true; if (S.settings.sound.ambient) A.ambient(true);
    const resumeNote = st.exp && st.status !== 'done';
    startExperiment(expIdx, true).then(() => { if (resumeNote) U.toast('تستأنف من بداية التجربة ' + U.arNum(expIdx + 1) + ' التي توقفت عندها'); });
    return { destroy: cleanup };
  };
})(window.RAFD);
