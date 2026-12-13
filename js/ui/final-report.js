/* المرحلة 5: التقرير النهائي للدرس — يجمع نتائج المراحل كلها (أفضل محاولة لكل مرحلة)
   ويعرض: النتيجة النهائية والتقدير، الأهداف المحققة والتي تحتاج مراجعة (مع زر إعادة المرحلة الأضعف)،
   المهارات المكتسبة، سجل المحاولات لكل مرحلة، وتوقعات المختبر مقابل نتائجه.
   إعادة أي مرحلة لا تمحو نتائجها السابقة (تبقى في السجل)، والتقرير يُحدَّث تلقائيًا بأفضل محاولة. */
(function (R) {
  const { U, Store: S, Audio: A, Report: Rep } = R;
  const { h } = U;
  const FR = {};
  // مستوى الهدف: [لون الشارة، النص، الأيقونة]
  const LEVEL = { met: ['done', 'محقق', 'check'], part: ['prog', 'محقق جزئيًا', 'clock'], review: ['bad', 'يحتاج مراجعة', 'replay'], none: ['plan', 'لم يُقَس بعد', 'info'] };
  const pctTxt = v => v == null ? '—' : U.arNum(U.pct(v)) + '٪';
  // العدد مع المعدود: سؤال واحد، سؤالان، ٣ أسئلة، ١١ سؤالًا
  const count = (n, one, two, few, many) => n === 1 ? one : n === 2 ? two : (n >= 3 && n <= 10 ? U.arNum(n) + ' ' + few : U.arNum(n) + ' ' + many);

  FR.run = function (root, lesson, stage, { onExit }) {
    const rep = Rep.lessonReport(lesson);
    const p = S.current();
    const st = S.stage(lesson.id, stage.id);
    // عرض التقرير نقطة إكمال: تُحفظ لقطة جديدة في السجل عند أول عرض أو عندما تتغير النتيجة (بعد إعادة مرحلة لتحسين الإتقان)
    const snap = { mastery: rep.mastery, achievement: rep.achievement, met: rep.met, skillsGot: rep.skillsGot, grade: rep.grade };
    const prev = (st.history || []).slice(-1)[0];
    const firstTime = st.status !== 'done';
    if (firstTime || !prev || Math.abs(prev.result.mastery - snap.mastery) > 1e-6 || prev.result.met !== snap.met) S.completeStage(lesson.id, stage.id, snap);
    else S.checkpoint(lesson.id, stage.id);
    const reports = st.history || [];
    const date = U.arNum(new Date(st.completedAt || Date.now()).toLocaleDateString('ar', { year: 'numeric', month: 'long', day: 'numeric' }));
    const improved = rep.firstMastery != null && rep.mastery - rep.firstMastery > 0.005;
    const mastP = U.pct(rep.mastery);
    const nextMeta = stage.next && R.Content.units[0].lessons.find(l => l.id === stage.next);
    const toReview = rep.objectives.filter(o => o.level === 'part' || o.level === 'review');

    const head = h('div.player-head',
      h('button.icon-btn', { title: 'خروج', 'aria-label': 'خروج', onclick: onExit }, U.icon('arrowR')),
      h('h2', U.arNum(stage.title)));

    /* ---- الخلاصة: التقدير والنتيجة النهائية ---- */
    const ring = h('div.ring.fr-ring', { style: { '--size': '150px', '--w': '13px' }, role: 'img', 'aria-label': 'إتقان الدرس ' + mastP + ' بالمئة' },
      h('span', h('b.num', U.arNum(mastP) + '٪'), h('small', 'إتقان الدرس')));
    const hero = h('div.card.sweep.fr-hero', h('div.shine'),
      h('div.fr-hero-main',
        h('div.medal', U.icon(rep.mastery >= .6 ? 'trophy' : 'star')),
        h('div.fr-hero-txt',
          h('div.kick', 'التقرير النهائي — الدرس ' + U.arNum(lesson.no)),
          h('h1', lesson.title),
          h('p.muted', 'الطالب: ' + p.name + ' • ' + date + ' • ' + count(rep.attempts, 'محاولة واحدة', 'محاولتان', 'محاولات', 'محاولة') + ' في مراحل الدرس'),
          h('div.row',
            h('span.chip.fr-grade', U.icon('star'), 'التقدير: ' + rep.grade),
            improved ? h('span.chip.done', U.icon('up'), 'تحسّن إتقانك من ' + pctTxt(rep.firstMastery) + ' إلى ' + pctTxt(rep.mastery)) : null)),
        ring),
      h('div.metrics.fr-metrics',
        h('div.metric.m-ach', h('b.num', pctTxt(rep.achievement)), h('small', 'الإنجاز')),
        h('div.metric.m-mas', h('b.num', pctTxt(rep.mastery)), h('small', 'الإتقان')),
        h('div.metric.m-obj', h('b.num', U.arNum(rep.met) + '/' + U.arNum(rep.objectives.length)), h('small', 'الأهداف المحققة')),
        h('div.metric.m-sk', h('b.num', U.arNum(rep.skillsGot) + '/' + U.arNum(rep.skills.length)), h('small', 'المهارات المكتسبة'))),
      h('p.fr-legend.muted', 'الإنجاز: ما أكملته من مراحل الدرس • الإتقان: نسبة إجاباتك الصحيحة في أفضل محاولة لكل مرحلة • الهدف محقق من ' + U.arNum(80) + '٪ • المهارة مكتسبة من ' + U.arNum(70) + '٪'));

    /* ---- الأهداف التعليمية ---- */
    const objs = h('div.fr-objs', rep.objectives.map(o => {
      const [k, label, ic] = LEVEL[o.level];
      return h('div.card.fr-obj.lv-' + o.level,
        h('div.fr-obj-top', h('span.oid.num', 'الهدف ' + U.arNum(o.id)), h('span.spacer'), h('span.chip.' + k, U.icon(ic), label)),
        h('p.otx', o.text),
        h('div.fr-bar', h('i', { 'data-w': o.score == null ? 0 : U.pct(o.score) })),
        h('div.fr-obj-foot', h('span.muted', o.questions ? 'قيس في ' + count(o.questions, 'سؤال واحد', 'سؤالين', 'أسئلة', 'سؤالًا') : 'لم تُقَس بعد'), h('span.spacer'), h('b.num', pctTxt(o.score))),
        o.level === 'part' || o.level === 'review' ? h('div.fr-review',
          h('p', h('b', 'للمراجعة: '), U.arNum(o.review || '')),
          o.weakest ? h('button.btn.sm.ghost', { onclick: () => { A.play('click'); R.openStage(lesson.id, o.weakest.id); } }, U.icon('replay'), 'أعد ' + U.arNum(o.weakest.title)) : null) : null);
    }));

    /* ---- المهارات ---- */
    const skills = h('div.fr-skills', rep.skills.map(k => h('div.fr-skill' + (k.got ? '.got' : k.score == null ? '.none' : ''),
      h('div.row', U.icon(k.got ? 'check' : k.score == null ? 'info' : 'clock'), h('b', k.name), h('span.spacer'), h('span.num', pctTxt(k.score))),
      h('div.fr-bar.sm', h('i', { 'data-w': k.score == null ? 0 : U.pct(k.score) })))));

    /* ---- المراحل وسجل المحاولات ---- */
    const stages = h('div.card.fr-table',
      h('div.fr-tr.fr-th', h('span', 'المرحلة'), h('span', 'المحاولات'), h('span', 'أول محاولة'), h('span', 'أفضل محاولة'), h('span')),
      rep.stages.map(x => h('div.fr-tr',
        h('span.fr-st', h('span.fr-ico', { html: U.iconHTML(x.stage.icon) }), h('span', h('b', U.arNum(x.stage.title)), h('small.muted', 'المرحلة ' + U.arNum(x.stage.no) + (x.active ? ' • محاولة جديدة قيد التقدم' : '')))),
        h('span.num', { 'data-l': 'المحاولات' }, U.arNum(x.attempts)),
        h('span.num', { 'data-l': 'أول محاولة' }, pctTxt(x.first && x.first.mastery)),
        h('span.num.fr-best', { 'data-l': 'أفضل محاولة' }, pctTxt(x.best && x.best.mastery)),
        h('span', h('button.btn.sm.ghost', { onclick: () => { A.play('click'); R.openStage(lesson.id, x.stage.id); } }, U.icon('replay'), x.active ? 'تابع المحاولة' : 'إعادة')))),
      h('p.muted.fr-note', U.icon('info'), 'إعادة أي مرحلة تبدأ محاولة جديدة ولا تمحو نتائجك السابقة؛ يحتسب التقرير أفضل محاولة لكل مرحلة.'));

    /* ---- توقعات المختبر مقابل النتائج ---- */
    const preds = rep.preds.length ? h('div.card.fr-table.fr-preds',
      h('div.fr-tr.fr-th', h('span', 'التجربة'), h('span', 'توقّعك قبل المختبر'), h('span', 'النتيجة في المختبر'), h('span')),
      rep.preds.map(x => h('div.fr-tr',
        h('span', h('b', U.arNum(x.no) + '. ' + x.title)),
        h('span', { 'data-l': 'توقّعك' }, x.predicted || h('span.muted', 'لم تسجّل توقعًا')),
        h('span', { 'data-l': 'النتيجة' }, x.expected),
        h('span', x.match == null ? null : h('span.chip.' + (x.match ? 'done' : 'prog'), U.icon(x.match ? 'check' : 'eye'), x.match ? 'توقع صحيح' : 'خالف التوقع')))),
      h('p.muted.fr-note', U.icon('bulb'), 'مخالفة التوقع ليست خطأً؛ فالتجربة هي التي تحسم الفرضية، وهذا جوهر العمل العلمي.')) : null;

    /* ---- الخلاصة والخطوة التالية ---- */
    const summary = h('div.suggest.fr-summary',
      h('b', toReview.length ? 'خطة التعزيز: ' : 'الخلاصة: '),
      toReview.length
        ? 'راجع ' + toReview.map(o => 'الهدف ' + U.arNum(o.id)).join(' و') + ' باستخدام زر الإعادة بجانبه، ثم عد إلى هذا التقرير لترى تحسّن إتقانك.'
        : 'أتقنت أهداف الدرس كلها. ' + (nextMeta ? 'أنت جاهز للدرس ' + U.arNum(nextMeta.no) + ' «' + nextMeta.title + '».' : ''));
    const actions = h('div.row.fr-actions',
      h('button.btn.ghost', { onclick: () => { A.play('click'); onExit(); } }, U.icon('list'), 'خريطة الدرس'),
      h('button.btn.ghost', { onclick: () => { A.play('click'); window.print(); } }, U.icon('print'), 'طباعة التقرير'),
      h('span.spacer'),
      nextMeta ? h('button.btn', { disabled: !nextMeta.built, title: nextMeta.built ? '' : 'قيد الإنشاء', onclick: () => R.go('lesson', { id: nextMeta.id }) },
        'الدرس التالي: ' + U.arNum(nextMeta.no) + (nextMeta.built ? '' : ' (قيد الإنشاء)'), U.icon('arrowL')) : null);

    const sec = (icon, title, sub) => h('div.section-title', h('h2', U.icon(icon), title), sub ? h('span.muted.fr-sub', sub) : null);
    root.append(h('div.player.fr', head,
      h('div.stagger', hero,
        sec('target', 'الأهداف التعليمية', U.arNum(rep.met) + ' من ' + U.arNum(rep.objectives.length) + ' محققة'), objs,
        sec('brain', 'المهارات المكتسبة', U.arNum(rep.skillsGot) + ' من ' + U.arNum(rep.skills.length)), skills,
        sec('list', 'نتائج المراحل وسجل المحاولات'), stages,
        preds ? sec('flask', 'توقعاتك مقابل نتائج المختبر') : null, preds,
        summary,
        reports.length > 1 ? h('p.muted.fr-note', U.icon('clock'), 'نسخ التقرير المحفوظة: ' + U.arNum(reports.length) + ' — آخرها بإتقان ' + pctTxt(rep.mastery)) : null,
        h('div.saved-note', U.icon('check'), 'تم حفظ التقرير والتقدم تلقائيًا'),
        actions)));

    // تمتلئ الأشرطة والحلقة بعد الظهور
    requestAnimationFrame(() => setTimeout(() => {
      U.$$('.fr-bar i', root).forEach(i => { i.style.width = i.dataset.w + '%'; });
      ring.style.setProperty('--p', mastP);
    }, 250));
    if (firstTime) { A.play('success'); setTimeout(() => U.toast('أنجزت الدرس ' + U.arNum(lesson.no) + ' كاملًا! حُفظ تقريرك النهائي.', 3200), 600); }
    return { destroy() {} };
  };
  R.FinalReport = FR;
})(window.RAFD);
