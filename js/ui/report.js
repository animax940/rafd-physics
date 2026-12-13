/* حساب النتائج: الإنجاز ≠ الإتقان ≠ المهارات المكتسبة — وتقرير المرحلة */
(function (R) {
  const { U, Store: S, Audio: A, Narrator: N } = R;
  const { h } = U;
  const Rep = {};
  const SUGGEST = {
    recall: 'راجع مربع المصطلحات العلمية في كتاب الطالب (ص16) وأعد قراءة بطاقة «نوعان من الشحنة».',
    relate: 'فكّر في مواقف يومية أخرى تشعر فيها بالكهرباء الساكنة، مثل تمشيط الشعر الجاف.',
    classify: 'انتبه للفرق بين المغناطيسية والكهرباء الساكنة: الدلك يشحن الجسم ولا يمغنطه.',
    predict: 'قارن توقعاتك بنتائج المختبر في سجل الملاحظات.',
    procedure: 'أعد ترتيب خطوات النشاط 1-1 ذهنيًا: دلك ← وضع على زجاجة الساعة ← تقريب ← ملاحظة.',
    observe: 'راقب اتجاه دوران الساق جيدًا: الابتعاد يعني تنافرًا والاقتراب يعني تجاذبًا.',
    conclude: 'تدرّب على ربط الملاحظة بالقاعدة: متشابهة ← تنافر، مختلفة ← تجاذب، ثم استنتج نوع الشحنة.'
  };
  /** يحسب نتيجة مرحلة من إجاباتها المحفوظة */
  Rep.stageResult = function (lesson, stage) {
    const st = S.stage(lesson.id, stage.id);
    // مرحلة التقرير النهائي لا أسئلة فيها: إتقانها هو إتقان الدرس المحفوظ عند عرض التقرير
    if (stage.type === 'report') return { achievement: st.status === 'done' ? 1 : 0, mastery: st.result ? st.result.mastery : null, skills: [], suggestion: '', objectives: {}, graded: 0 };
    const ans = Object.values(st.answers || {});
    const graded = ans.filter(a => a.score != null);
    const mastery = graded.length ? graded.reduce((s, a) => s + a.score, 0) / graded.length : 1;
    const bySkill = {};
    ans.forEach(a => { if (!a.skill) return; const b = bySkill[a.skill] = bySkill[a.skill] || { sum: 0, n: 0, part: 0 }; if (a.score != null) { b.sum += a.score; b.n++; } else b.part++; });
    const skills = Object.keys(bySkill).map(k => { const b = bySkill[k]; const score = b.n ? b.sum / b.n : 1; return { id: k, name: lesson.skills[k] || k, score, got: score >= 0.7 }; });
    const total = stage.type === 'lab' ? stage.experiments.reduce((n, e) => n + e.steps.length, 0) : stage.type === 'sim' ? Math.max(1, R.Sim.questionsOf(R.Sim.Experiments[stage.simId]).length) : (stage.items || []).length;
    const doneN = ans.length;
    const achievement = st.status === 'done' ? 1 : Math.min(1, doneN / total);
    const weak = skills.filter(s => !s.got).sort((a, b) => a.score - b.score)[0];
    const strong = skills.filter(s => s.got).map(s => s.name);
    let suggestion;
    if (weak) suggestion = (strong.length ? `أجدت ${strong.slice(0, 2).join(' و')}. ` : '') + `يمكنك تحسين مهارة «${weak.name}»: ${U.arNum(SUGGEST[weak.id] || '')}`;
    else suggestion = 'أداء متميز في جميع المهارات! أنت جاهز للمرحلة التالية.';
    // الأهداف
    const objs = {};
    ans.forEach(a => { if (!a.obj || a.score == null) return; const o = objs[a.obj] = objs[a.obj] || { sum: 0, n: 0 }; o.sum += a.score; o.n++; });
    return { achievement, mastery, skills, suggestion, objectives: objs, graded: graded.length };
  };
  /** تقدم الدرس الكلي (المراحل المبنية والمنجزة) */
  Rep.lessonProgress = function (lesson) {
    const L = S.current() && S.current().progress[lesson.id];
    const done = lesson.stages.filter(s => L && L.stages[s.id] && (L.stages[s.id].status === 'done' || L.stages[s.id].wasDone)).length;
    const active = lesson.stages.filter(s => L && L.stages[s.id] && L.stages[s.id].status === 'active').length;
    return { done, total: lesson.stages.length, active, pct: done / lesson.stages.length };
  };

  /** التقرير النهائي للدرس: يجمع أفضل محاولة مكتملة في كل مرحلة (المحاولات كلها محفوظة في history)
      الهدف: محقق ≥ ٨٠٪، محقق جزئيًا ≥ ٥٠٪، وما دون ذلك يحتاج مراجعة. المهارة مكتسبة ≥ ٧٠٪ كما في تقرير المرحلة. */
  Rep.OBJ_MET = 0.8; Rep.OBJ_PART = 0.5;
  Rep.lessonReport = function (lesson) {
    const L = (S.current() && S.current().progress[lesson.id]) || { stages: {} };
    const weighted = (list, key) => { const n = list.reduce((s, r) => s + (r ? r.graded || 0 : 0), 0); return n ? list.reduce((s, r) => s + (r ? r[key] * (r.graded || 0) : 0), 0) / n : null; };
    const stages = lesson.stages.filter(s => s.built && s.type !== 'report').map(s => {
      const st = L.stages[s.id] || {}; const hist = (st.history || []).filter(x => x.result);
      const best = hist.reduce((b, x) => !b || x.result.mastery > b.result.mastery ? x : b, null);
      return { stage: s, attempts: hist.length, best: best && best.result, bestAt: best && best.at, first: hist[0] && hist[0].result,
        done: st.status === 'done' || !!st.wasDone, active: st.status === 'active' };
    });
    const objAgg = {}, skillAgg = {};
    stages.forEach(x => {
      if (!x.best) return;
      Object.entries(x.best.objectives || {}).forEach(([id, o]) => { if (!o.n) return; const a = objAgg[id] = objAgg[id] || { sum: 0, n: 0, by: [] }; a.sum += o.sum; a.n += o.n; a.by.push({ stage: x.stage, score: o.sum / o.n }); });
      (x.best.skills || []).forEach(k => { const a = skillAgg[k.id] = skillAgg[k.id] || { sum: 0, n: 0 }; a.sum += k.score; a.n++; });
    });
    const objectives = lesson.objectives.map(o => {
      const a = objAgg[o.id]; const score = a ? a.sum / a.n : null;
      const level = score == null ? 'none' : score >= Rep.OBJ_MET ? 'met' : score >= Rep.OBJ_PART ? 'part' : 'review';
      const weakest = a ? a.by.slice().sort((p, q) => p.score - q.score)[0].stage : null;
      return { ...o, score, level, weakest, questions: a ? a.n : 0 };
    });
    const skills = Object.entries(lesson.skills).map(([id, name]) => { const a = skillAgg[id]; const score = a ? a.sum / a.n : null; return { id, name, score, got: score != null && score >= 0.7 }; });
    const mastery = weighted(stages.map(x => x.best), 'mastery') ?? 0;
    const firstMastery = weighted(stages.map(x => x.first), 'mastery');
    const achievement = stages.filter(x => x.done).length / (stages.length || 1);
    const grade = mastery >= .9 ? 'ممتاز' : mastery >= .8 ? 'جيد جدًا' : mastery >= .65 ? 'جيد' : mastery >= .5 ? 'مقبول' : 'يحتاج إلى دعم';
    // توقعات الطالب قبل المختبر مقابل النتائج (سجل الملاحظات)
    const records = L.records || {}, preds = [];
    lesson.stages.filter(s => s.type === 'lab').forEach(s => s.experiments.forEach(e => {
      if (!e.predRecord) return; const p = records[e.predRecord];
      preds.push({ no: e.no, title: e.title, predicted: p || null, expected: e.expected, match: p ? p === e.expected : null, obs: (((L.stages[s.id] || {}).notebook || {})[e.id] || {}).obs || null });
    }));
    return { stages, objectives, skills, mastery, firstMastery, achievement, grade, preds,
      met: objectives.filter(o => o.level === 'met').length, skillsGot: skills.filter(k => k.got).length,
      attempts: stages.reduce((n, x) => n + x.attempts, 0) };
  };

  Rep.show = function (lesson, stage, { onNext, onLesson, onRetry }) {
    const r = Rep.stageResult(lesson, stage);
    const lp = Rep.lessonProgress(lesson);
    const nextStage = lesson.stages.find(s => s.no === stage.no + 1);
    const mastPct = U.pct(r.mastery);
    const title = mastPct >= 85 ? 'أحسنت! أداء رائع' : mastPct >= 60 ? 'عمل جيد!' : 'أكملت المرحلة — لنحسّن الإتقان';
    const wrap = h('div.modal-wrap');
    const m = h('div.card.modal.sweep', h('div.shine'),
      h('div.report-head', h('div.medal', U.icon(mastPct >= 60 ? 'trophy' : 'check')),
        h('div.kick', 'تقرير المرحلة ' + U.arNum(stage.no) + ' — ' + U.arNum(stage.title)), h('h2', title)),
      h('div.metrics',
        h('div.metric.m-ach', h('b.num', U.arNum(U.pct(r.achievement)) + '٪'), h('small', 'الإنجاز')),
        h('div.metric.m-mas', h('b.num', U.arNum(mastPct) + '٪'), h('small', 'الإتقان')),
        h('div.metric.m-sk', h('b.num', U.arNum(r.skills.filter(s => s.got).length) + '/' + U.arNum(r.skills.length)), h('small', 'المهارات'))),
      h('div.skill-list', r.skills.map(s => h('span.skill' + (s.got ? '.got' : ''), U.icon(s.got ? 'check' : 'clock'), s.name))),
      h('div', { style: { marginTop: '14px' } }, h('div.row', h('b', 'تقدمك في الدرس'), h('span.spacer'), h('span.muted.num', U.arNum(lp.done) + ' من ' + U.arNum(lp.total) + ' مراحل'))),
      h('div.bar-line', h('i')),
      h('div.suggest', h('b', 'اقتراح التعزيز: '), r.suggestion),
      h('div.saved-note', U.icon('check'), 'تم حفظ التقدم تلقائيًا'),
      h('div.row', { style: { marginTop: '18px', justifyContent: 'center' } },
        h('button.btn.ghost', { onclick: () => { close(); onRetry(); } }, U.icon('replay'), 'إعادة المرحلة'),
        h('button.btn.ghost', { onclick: () => { close(); onLesson(); } }, U.icon('list'), 'خريطة الدرس'),
        nextStage && nextStage.built ? h('button.btn.go-pulse', { onclick: () => { close(); onNext(nextStage); } }, 'المرحلة التالية', U.icon('arrowL')) : null)
    );
    wrap.append(m); U.$('#modal-root').append(wrap);
    // النافذة تكبر على الشاشات الواسعة وتصغر مع النافذة لتظهر كاملة (padding الطبقة 18px من كل جهة)
    const fitM = () => R.fitToView(m, { min: .75, avail: innerHeight - 36, scroll: true });
    fitM(); addEventListener('resize', fitM);
    requestAnimationFrame(() => setTimeout(() => { U.$('.bar-line i', m).style.width = (lp.pct * 100) + '%'; }, 200));
    A.play('success');
    const resultKey = mastPct >= 85 ? 'result_great' : mastPct >= 60 ? 'result_good' : 'result_improve';
    if (S.settings.narration.enabled) setTimeout(() => N.play(resultKey, title), 800);
    function close() { removeEventListener('resize', fitM); wrap.classList.add('out'); setTimeout(() => wrap.remove(), 350); }
    return close;
  };
  R.Report = Rep;
})(window.RAFD);
