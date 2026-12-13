/* الشاشات: الترحيب والتسجيل • الرئيسية (الفهرس ونقاط الإكمال) • خريطة الدرس • مشغّل المرحلة */
(function (R) {
  const { U, Store: S, Audio: A, Report: Rep } = R;
  const { h } = U;
  const Sc = {};

  /* التدرج: لا يُفتح درس أو مرحلة لم يصل إليها الطالب قبل إنجاز ما قبلها (يُلغى من الإعدادات ← الطالب).
     وما سبق أن وصل إليه يبقى مفتوحًا */
  const reached = st => !!st && (st.status === 'done' || st.status === 'active' || !!st.wasDone);
  function lessonLocked(id) {
    if (!S.settings.lockOrder) return false;
    const list = R.Content.units.flatMap(u => u.lessons).filter(l => l.built), i = list.findIndex(l => l.id === id);
    if (i < 1) return false;
    const P = S.current().progress;
    if (Object.values(P[id]?.stages || {}).some(reached)) return false;
    const prev = list[i - 1].id;
    return R.Content.lessons[prev].stages.some(s => { if (!s.built) return false; const st = P[prev]?.stages[s.id]; return !st || (st.status !== 'done' && !st.wasDone); });
  }
  /** سبب منع فتح الشاشة، أو نص فارغ إن كانت متاحة */
  Sc.locked = function (name, args) {
    if (name === 'lesson') return lessonLocked(args.id) ? 'هذا الدرس مقفل: أكمل الدرس السابق أولًا' : '';
    if (name !== 'stage') return '';
    const les = R.Content.lessons[args.lessonId], s = les.stages.find(x => x.id === args.stageId);
    return stageState(les, s) === 'locked' ? 'هذه المرحلة مقفلة: أكمل ما قبلها أولًا' : '';
  };
  function lessonStatus(lessonMeta) {
    if (!lessonMeta.built) return { k: 'plan', t: 'قيد الإنشاء' };
    const lesson = R.getLesson(lessonMeta.id); const lp = Rep.lessonProgress(lesson);
    const built = lesson.stages.filter(s => s.built).length;
    const L = S.current().progress[lesson.id];
    if (lp.done >= lesson.stages.length) return { k: 'done', t: 'منجز' };
    if (L && (lp.done || lp.active)) return { k: 'prog', t: lp.done >= built ? 'أنجزت المراحل المتاحة' : 'قيد التقدم' };
    if (lessonLocked(lessonMeta.id)) return { k: 'plan', t: 'مقفل — أكمل الدرس السابق', locked: true };
    return { k: 'todo', t: 'غير منجز' };
  }
  function stageState(lesson, stage) {
    if (!stage.built) return 'planned';
    const st = S.current().progress[lesson.id]?.stages[stage.id];
    if (st && st.status === 'done') return 'done';
    if (lessonLocked(lesson.id)) return 'locked';
    const prev = lesson.stages.find(s => s.no === stage.no - 1);
    if (S.settings.lockOrder && !reached(st) && prev && prev.built) { const ps = S.current().progress[lesson.id]?.stages[prev.id]; if (!ps || (ps.status !== 'done' && !ps.wasDone)) return 'locked'; }
    return st && st.status === 'active' ? 'cur' : 'open';
  }
  Sc.stageState = stageState;

  /* ===================== الترحيب ===================== */
  // المنصة لطالب واحد على الجهاز: التسجيل أول مرة، ثم بطاقة «أهلًا بعودتك» باسمه وتقدّمه
  Sc.welcome = function (root) {
    const p = S.current();
    let card;
    if (p) {
      const pct = studentPct(p), enter = () => { A.play('click'); R.go('home'); };
      card = h('div.card.login.sweep', h('div.shine'),
        h('div.login-top', h('h2', 'أهلًا بعودتك'), h('p.muted', 'تقدّمك محفوظ؛ تابع رحلتك من حيث توقفت.')),
        h('button.profile', { onclick: enter },
          h('span.meta', h('b', p.name), h('small', lastPlaceText(p))),
          h('span.ring', { style: { '--p': pct } }, h('span.num', U.arNum(pct) + '٪'))),
        h('button.btn.go-pulse', { style: { width: '100%' }, onclick: enter }, 'ادخل إلى المختبر', U.icon('arrowL')),
        // طالب آخر: «إعادة تهيئة» تمسح الملف بالكامل وتعيد المنصة إلى بدايتها (بعد التأكيد).
        // يظهر مع سؤاله بعد أن يدخل الطالب المنصة ثم يرجع إلى هذه الشاشة، ويبقى مخفيًا عند فتح المنصة
        R.entered ? h('div.login-foot',
          h('p.muted.login-note', 'لست ' + p.name + '؟ سجّل طالبًا جديدًا'),
          h('button.btn.sm.reset', { onclick: () => { A.play('click'); R.resetPlatform(p); } }, U.icon('replay'), 'إعادة تهيئة')) : null);
    } else {
      const name = h('input.input#name', { placeholder: 'اكتب اسمك هنا', maxlength: 40, autocomplete: 'off' });
      const create = () => {
        const v = name.value.trim(); if (v.length < 2) { name.focus(); name.animate([{ transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 300 }); U.toast('اكتب اسمك (حرفان على الأقل)'); return; }
        A.play('success'); S.createProfile(v); R.go('home');
      };
      name.addEventListener('keydown', e => e.key === 'Enter' && create());
      // مفتاح الدخول رمادي معطّل حتى يُكتب الاسم (حرفان على الأقل)، ثم يتفعّل وينبض باستمرار
      const go = h('button.btn', { style: { width: '100%' }, disabled: true, onclick: create }, 'ادخل إلى المختبر', U.icon('arrowL'));
      name.addEventListener('input', () => { const ok = name.value.trim().length >= 2; go.disabled = !ok; go.classList.toggle('go-pulse', ok); });
      card = h('div.card.login.sweep', h('div.shine'),
        h('div.login-top', h('h2', 'لنبدأ رحلتك العلمية'), h('p.muted', 'سجّل اسمك ليُحفظ تقدّمك تلقائيًا بعد كل إنجاز.')),
        h('div.field', h('label', { for: 'name' }, 'اسم الطالب'), name),
        go,
        h('p.muted.login-note', 'يُحفظ التقدم على هذا الجهاز وهذا المتصفح.'));
      setTimeout(() => name.focus(), 400);
    }
    root.append(h('div.welcome', h('div.welcome-inner.stagger',
      // العنوان في سطر واحد بالمنتصف فوق العمودين
      h('div.hero-head', h('div.hero-kicker', h('i'), 'RAFD SCIENCE LAB', h('i')),
        h('h1.hero-title', 'منصة رفد التفاعلية ', h('span.grad', '(مختبر الفيزياء)'), R.titleMuteBtn(R.ScreenTitles.welcome())),
        // الصفات تحت العنوان بالمنتصف وبمسافات متساوية
        h('div.hero-feats', h('span.chip.todo', U.icon('flask'), 'مختبر مصغّر'), h('span.chip.todo', U.icon('puzzle'), 'أسئلة متنوعة'), h('span.chip.todo', U.icon('check'), 'حفظ تلقائي'), h('span.chip.todo', U.icon('vol'), 'تعليق صوتي'))),
      // العمود الأيمن: الخانات الثلاث، والذرّة تحتها بالمنتصف بحجم يناسب المساحة
      h('div.hero-side',
        // الصف والمادة والفصل: جدول من ثلاث خانات رأسية، كل عبارة في خانة
        h('ul.hero-table', [R.Content.grade, R.Content.subject, R.Content.term].map(t => h('li', t))),
        h('div.hero-art-wrap', { html: heroArt() })),
      // خانة التسجيل (أو العودة) بارتفاع محتواها، تبدأ من أعلى العمود المقابل
      card
    )));
  };
  function heroArt() {
    return `<svg class="hero-art" viewBox="0 0 400 400" aria-hidden="true">
      <defs><radialGradient id="hc"><stop offset="0" style="stop-color:var(--anim-3)"/><stop offset="1" style="stop-color:var(--anim-1)" stop-opacity="0"/></radialGradient>
        <!-- توهّج للمدارات والنواة والإلكترونات -->
        <filter id="heroGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
      <circle cx="200" cy="200" r="120" fill="url(#hc)" opacity=".35"><animate attributeName="r" values="110;130;110" dur="5s" repeatCount="indefinite"/></circle>
      ${[0, 60, 120].map((a, i) => { const dur = [5, 7.5, 10.5][i];   // سرعة مختلفة لكل إلكترون
        // الإلكترون يسير على مداره البيضاوي المرسوم نفسه ويبدأ من نقطة مختلفة؛ المدارات والنواة والإلكترونات مضيئة بلا إشارات
        return `<g transform="rotate(${a} 200 200)"><ellipse cx="200" cy="200" rx="170" ry="58" fill="none" style="stroke:var(--glow)" stroke-opacity=".9" stroke-width="2.5" filter="url(#heroGlow)"/>
        <circle r="13" style="fill:var(--particle-neg)" filter="url(#heroGlow)"><animateMotion dur="${dur}s" begin="-${(dur * i / 3).toFixed(2)}s" repeatCount="indefinite" path="M370 200A170 58 0 1 1 30 200A170 58 0 1 1 370 200"/></circle></g>`; }).join('')}
      <circle cx="200" cy="200" r="34" style="fill:var(--particle-pos)" filter="url(#heroGlow)"/>
    </svg>`;
  }
  function studentPct(p) {
    let done = 0, total = 0;
    R.Content.units.forEach(u => u.lessons.forEach(l => { if (!l.built) return; const les = R.getLesson(l.id); les.stages.forEach(s => { if (!s.built) return; total++; if (p.progress[l.id]?.stages[s.id]?.status === 'done') done++; }); }));
    return total ? Math.round(done / total * 100) : 0;
  }
  function lastPlaceText(p) {
    if (!p.lastPlace) return 'لم يبدأ بعد';
    const les = R.getLesson(p.lastPlace.lessonId); const st = les && les.stages.find(s => s.id === p.lastPlace.stageId);
    return st ? `آخر نشاط: ${U.arNum(les.no)} • ${U.arNum(st.title)}` : 'لم يبدأ بعد';
  }

  /* ===================== الرئيسية ===================== */
  Sc.home = function (root) {
    const p = S.current();
    const unit = R.Content.units[0];
    let cps = [], doneStages = 0, masterySum = 0, masteryN = 0;
    unit.lessons.forEach(lm => {
      if (!lm.built) return; const les = R.getLesson(lm.id);
      les.stages.forEach(s => {
        const state = stageState(les, s);
        cps.push({ les, s, state });
        if (state === 'done') { doneStages++; if (s.type === 'report') return; const r = Rep.stageResult(les, s); masterySum += r.mastery; masteryN++; }
      });
    });
    const lessonsDone = unit.lessons.filter(l => lessonStatus(l).k === 'done').length;
    const resume = p.lastPlace && R.getLesson(p.lastPlace.lessonId);
    // إطار الدرس في الفهرس: الحالي يومض بالأزرق، والمكتمل أخضر ثابت، وغير المكتمل برتقالي ثابت
    const nowLesson = unit.lessons.find(lm => lessonStatus(lm).k === 'prog') || unit.lessons.find(lm => lm.built && lessonStatus(lm).k === 'todo');
    const rowGlow = lm => lm === nowLesson ? '.st-now' : lessonStatus(lm).k === 'done' ? '.st-done' : '.st-todo';
    const screen = h('div.screen.screen-enter');
    screen.append(
      h('div.home-head.stagger',
        h('div', h('p.muted', { style: { margin: 0 } }, 'مرحبًا ' + p.name + ' 👋'), h('h1', 'رحلتك في ' + unit.no, R.titleMuteBtn(R.ScreenTitles.home())),
          h('div.checkpoints', cps.map(c => h('button.cp.' + (c.state === 'done' ? 'done' : c.state === 'cur' ? 'cur' : 'x'), {
            'data-tip': `${U.arNum(c.les.no)} • ${U.arNum(c.s.title)}${c.state === 'planned' ? ' (قيد الإنشاء)' : c.state === 'done' ? ' ✓' : c.state === 'locked' ? ' (مقفلة)' : ''}`,
            'aria-label': c.s.title, onclick: () => { A.play('click'); R.go('lesson', { id: c.les.id }); }
          }, U.icon(c.state === 'done' ? 'check' : c.state === 'locked' ? 'lock' : c.state === 'planned' ? 'clock' : c.s.icon)))),
          resume ? h('div.row', { style: { marginTop: '16px' } }, h('button.btn', { onclick: () => R.openStage(p.lastPlace.lessonId, p.lastPlace.stageId) }, U.icon('play'), 'تابع من حيث توقفت')) : null),
        h('div.stats',
          h('div.stat', h('b.num', U.arNum(doneStages)), h('small', 'نقاط إكمال')),
          h('div.stat', h('b.num', U.arNum(masteryN ? U.pct(masterySum / masteryN) : 0) + '٪'), h('small', 'متوسط الإتقان')),
          h('div.stat', h('b.num', U.arNum(lessonsDone) + '/' + U.arNum(unit.lessons.length)), h('small', 'دروس منجزة')))),
      h('div.section-title', h('h2', 'فهرس الوحدة')),
      h('div.card.unit-card.sweep', h('div.shine'),
        h('div.unit-badge', { html: U.iconHTML('atom') }),
        h('div', h('div.muted', unit.no + ' • ' + unit.en), h('h2', unit.title),
          h('p.muted', 'تغطي هذه الوحدة: ' + unit.covers.join('، ') + '.'),
          h('div.lesson-list.stagger', unit.lessons.map(lm => {
            const stt = lessonStatus(lm); let pct = 0;
            if (lm.built) { const les = R.getLesson(lm.id); pct = Math.round(Rep.lessonProgress(les).pct * 100); }
            return h('button.lesson-row' + rowGlow(lm), { disabled: !lm.built || !!stt.locked, onclick: () => { A.play('click'); R.go('lesson', { id: lm.id }); } },
              h('span.no', U.arNum(lm.no)),
              h('span', h('b', lm.title), h('small', (lm.periods ? U.arNum(lm.periods) + (lm.periods > 2 ? ' حصص' : ' حصة') + ' • ' : '') + 'الأهداف ' + (lm.objectives.map(U.arNum).join('، ') || '—') + (lm.note ? ' • ' + U.arNum(lm.note) : ''))),
              lm.built ? h('span.ring', { style: { '--p': pct, '--size': '44px', '--w': '5px' } }, h('span.num', U.arNum(pct))) : h('span'),
              h('span.chip.' + stt.k, stt.locked ? U.icon('lock') : h('i'), stt.t));
          }))))
    );
    root.append(screen);
  };

  /* ===================== خريطة الدرس ===================== */
  Sc.lesson = function (root, { id }) {
    const les = R.getLesson(id); const lp = Rep.lessonProgress(les);
    const objStat = {};
    les.stages.forEach(s => { if (!s.built) return; const st = S.current().progress[les.id]?.stages[s.id]; if (!st) return; Object.values(st.answers || {}).forEach(a => { if (!a.obj || a.score == null) return; const o = objStat[a.obj] = objStat[a.obj] || { s: 0, n: 0 }; o.s += a.score; o.n++; }); });
    // المرحلة الحالية غير المكتملة (قيد التقدم، وإلا أول مرحلة جاهزة للبدء): تومض حوافها بالأزرق
    const nowStage = les.stages.find(s => stageState(les, s) === 'cur') || les.stages.find(s => stageState(les, s) === 'open');
    const screen = h('div.screen.screen-enter');
    screen.append(
      h('div.lesson-hero.stagger',
        h('div.card.sweep', h('div.shine'),
          h('div.muted', R.Content.units[0].no + ' — ' + R.Content.units[0].title),
          h('h1', U.arNum(les.no) + ' ' + les.title, R.titleMuteBtn(R.ScreenTitles.lesson(les))), h('p.accent', les.identity.tagline),
          h('div.row', h('span.chip.todo', U.arNum(lp.done) + ' من ' + U.arNum(lp.total) + ' مراحل'), h('span.chip', 'المصادر: دليل المعلم • كتاب الطالب • كتاب النشاط')),
          h('div.bar-line', { style: { marginTop: '14px' } }, h('i', { style: { width: lp.pct * 100 + '%' } })),
          h('div.info-figure', { html: R.Figures.charges() })),
        h('div.card.obj-card', h('h3', U.icon('target'), ' الأهداف التعليمية'),
          // الهدف المتحقق بنسبة ١٠٠٪ يُلوَّن بالأخضر، وما دونه يبقى بلون «قيد التقدم»
          h('ul.obj-list', les.objectives.map(o => { const s = objStat[o.id]; const m = s ? s.s / s.n : null; const full = m != null && m >= .999;
            return h('li' + (full ? '.achieved' : ''), h('span.oid.num', U.arNum(o.id)), h('span.otx', o.text),
              h('span.ost', m == null ? h('span.chip.plan', 'لم يفتح') : full ? h('span.chip.done', U.icon('check'), U.arNum(100) + '٪') : h('span.chip.prog', U.arNum(U.pct(m)) + '٪'))); })))),
      h('div.section-title', h('h2', 'مراحل الدرس')),
      h('div.path.stagger', les.stages.map(s => {
        const state = stageState(les, s);
        const st = S.current().progress[les.id]?.stages[s.id];
        let mini = 0; if (st) mini = Rep.stageResult(les, s).achievement;
        const cls = { done: 'done', cur: 'cur', locked: 'locked', planned: 'planned', open: '' }[state];
        const label = { done: 'مكتملة', cur: 'قيد التقدم', locked: 'مقفلة — أكمل ما قبلها', planned: 'قيد الإنشاء', open: 'جاهزة للبدء' }[state];
        const chipK = { done: 'done', cur: 'prog', locked: 'plan', planned: 'plan', open: 'todo' }[state];
        return h('button.card.hover.stage' + (cls ? '.' + cls : '') + (s === nowStage ? '.blink' : ''), {
          disabled: state === 'locked' || state === 'planned' ? true : null,
          onclick: () => { if (state === 'locked' || state === 'planned') return; A.play('click'); R.openStage(les.id, s.id); }
        },
          h('div.ico', { html: U.iconHTML(state === 'locked' ? 'lock' : s.icon) }, state === 'done' ? h('span.badge', U.icon('check')) : null),
          h('div.snum', 'المرحلة ' + U.arNum(s.no) + ' • ' + s.position), h('h3', U.arNum(s.title)), h('p', U.arNum(s.desc)),
          h('div.foot', h('span.chip.' + chipK, h('i'), label), state === 'cur' || state === 'done' ? h('span.mini', h('i', { style: { width: mini * 100 + '%' } })) : null,
            state === 'done' ? h('span.chip.todo', 'إتقان ' + U.arNum(U.pct(Rep.stageResult(les, s).mastery)) + '٪') : null));
      }))
    );
    root.append(screen);
  };

  /* ===================== مشغّل المرحلة ===================== */
  Sc.stage = function (root, { lessonId, stageId }) {
    const les = R.getLesson(lessonId); const stage = les.stages.find(s => s.id === stageId);
    const st = S.stage(lessonId, stageId);
    const exit = () => R.go('lesson', { id: lessonId });
    const screen = h('div' + (stage.type === 'lab' ? '' : '.screen.stage-screen'));   // البطاقة نفسها (.player) هي التي تكبر
    root.append(screen);
    // التقرير النهائي لا يُعاد كمحاولة: يُعرض محدَّثًا بأفضل نتائج المراحل في كل مرة
    if (stage.type === 'report') return R.FinalReport.run(screen, les, stage, { onExit: exit });
    if (st.status === 'done') S.restartStage(lessonId, stageId);
    S.checkpoint(lessonId, stageId);
    const done = () => {
      S.completeStage(lessonId, stageId, Rep.stageResult(les, stage));
      R.muteNextTitle();
      Rep.show(les, stage, {
        onNext: ns => R.openStage(lessonId, ns.id),
        onLesson: () => R.go('lesson', { id: lessonId }),
        onRetry: () => { S.restartStage(lessonId, stageId); R.openStage(lessonId, stageId); }
      });
      R.go('lesson', { id: lessonId }, true);
    };
    let ctl;
    if (stage.type === 'sim') {
      const exp = R.Sim.Experiments[stage.simId];
      if (!exp) { exit(); return; }
      screen.classList.add('sim-stage');
      const bar = h('div.sim-bar', h('button.btn.sm', { onclick: exit }, U.icon('arrowR'), 'رجوع'), h('span.sim-bar-title', stage.title));
      screen.append(bar);
      const simRoot = h('div.sim-root');
      screen.append(simRoot);
      ctl = R.Sim.run(simRoot, exp, { mode: stage.simMode || 'guided', onComplete: done, lesson: les, stage });
    } else {
      ctl = stage.type === 'lab' ? R.Lab.run(screen, les, stage, { onExit: exit, onComplete: done }) : R.Quiz.runStage(screen, les, stage, { onExit: exit, onComplete: done });
    }
    return ctl;
  };
  R.Screens = Sc;
})(window.RAFD);
