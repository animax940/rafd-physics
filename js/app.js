/* التطبيق: التوجيه بين الشاشات، الشريط العلوي، الانتقال السينمائي، ودمج تعديلات استوديو التجارب */
(function (R) {
  const { U, Store: S, Theme: T, Audio: A, Narrator: N } = R;
  const { h } = U;
  let ctl = null, route = null, paintTimer = 0;

  /* المحتوى + تعديلات الاستوديو */
  R.getLesson = function (id) {
    const base = R.Content.lessons[id]; if (!base) return null;
    const L = U.deepClone(base); const ov = (S.settings.labOverrides || {})[id] || {};
    L.stages.forEach(st => {
      const o = ov[st.id]; if (!o || st.type !== 'lab') return;
      for (const t in o.tools || {}) if (st.tools[t]) Object.entries(o.tools[t]).forEach(([k, v]) => { if (v !== '' && v != null) st.tools[t][k] = v; });
      st.experiments.forEach(e => {
        const eo = (o.experiments || {})[e.id]; if (!eo) return;
        ['title', 'goal', 'scenario', 'outro', 'safety'].forEach(k => { if (eo[k] != null && eo[k] !== '' && !(Array.isArray(eo[k]) && !eo[k].length)) e[k] = eo[k]; });
        e.steps.forEach(s => { const so = (eo.steps || {})[s.id]; if (so) Object.entries(so).forEach(([k, v]) => { if (v !== '' && v != null) s[k] = v; }); });
      });
    });
    // نصوص «الاستوديو الصوتي»: النص المعدّل ليطابق التسجيل يظهر أيضًا حيث يُعرض (التعليمات، الأسئلة، السيناريو، الخاتمة)
    const NT = S.settings.narrText || {}, nt = k => NT[k] != null && NT[k].trim() ? NT[k] : null;
    L.stages.forEach(st => {
      if (st.type === 'quiz' && st.items) st.items.forEach(it => {
        const v = nt(R.Quiz.narrKey(L, st, it)); if (v == null) return;
        if (it.type === 'tf') it.statement = v.replace(/^(صح أم خطأ؟|هل العبارة الآتية صحيحة أم خاطئة؟)\s*/, '');
        else if (it.type !== 'info' && it.type !== 'fill') it.q = v;   // البطاقة المعرفية والفراغات: يتغيّر المقروء فقط
      });
      if (st.type === 'lab' && st.experiments) st.experiments.forEach(e => {
        if (nt(e.narr) != null) e.scenario = nt(e.narr);
        const oc = nt(R.Lab.outroClip(L, e).key); if (oc != null) e.outro = oc.replace(/^الاستنتاج:\s*/, '');
        e.steps.forEach(s => {
          const v = nt(s.narr); if (v != null) { if (s.type === 'question' || s.type === 'predict') s.q = v; else s.say = v; }
          const m = nt(s.narr + '_move'); if (m != null) s.moveSay = m;
        });
      });
    });
    return L;
  };

  /* مرونة البطاقات: على الشاشات الواسعة تكبر بطاقات الأسئلة والتقارير والصفحات بالتناسب (zoom) بالشكل والتنسيق نفسيهما،
     وتصغر تدريجيًا مع تصغير النافذة حتى حجمها الأصلي، ثم يتولى التصميم المتجاوب الشاشات الأصغر فلا يختفي منها شيء.
     --fluid أقصى تكبير للبطاقات حسب عرض النافذة، و--fluid-page للصفحات (الرئيسية، خريطة الدرس، الترحيب). */
  R.fluid = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fluid')) || 1;
  function fit() {
    const w = innerWidth, rail = w > 1200 ? 290 : w > 760 ? 124 : 0, avail = w - rail;   // مساحة المسار الجانبي كما في app.css
    const root = document.documentElement;
    root.style.setProperty('--fluid', U.clamp(avail / 1180, 1, 1.5).toFixed(3));
    root.style.setProperty('--fluid-page', U.clamp(avail / 1320, 1, 1.25).toFixed(3));
    const probe = h('div', { style: { position: 'absolute', visibility: 'hidden', width: '60px', height: '60px', overflow: 'scroll' } });
    document.body.append(probe); root.style.setProperty('--sbw', (probe.offsetWidth - probe.clientWidth) + 'px'); probe.remove();   // عرض شريط التمرير
  }
  fit(); addEventListener('resize', fit);
  /** يكبّر البطاقة حتى ما يسمح به عرض الشاشة، ويصغّرها بقدر ما يلزم لتظهر كاملة في ارتفاع النافذة (حتى min).
      avail: الارتفاع المتاح للنوافذ المنبثقة؛ وإن لم يُعطَ فهو من موضع البطاقة إلى أسفل النافذة.
      scroll: للنوافذ المنبثقة؛ لا تتجاوز المتاح أبدًا، وإن بقيت أطول منه عند أدنى تكبير (أو طال محتواها لاحقًا) يُتاح التمرير داخلها. */
  R.fitToView = function (el, { min = .8, avail, scroll = false } = {}) {
    if (!el || !el.isConnected) return 1;
    const max = R.fluid();
    el.style.zoom = 1; if (scroll) el.style.maxHeight = 'none';
    const room = avail != null ? avail : innerHeight - (el.getBoundingClientRect().top + scrollY) - 20;
    let z = Math.min(max, room / el.offsetHeight);
    // إعادة القياس بعد التكبير: يتغيّر توزيع النص إذا ضاق العرض المتاح
    for (let i = 0; i < 2 && z > min; i++) { el.style.zoom = z; const tall = el.offsetHeight * z; if (tall <= room + 1) break; z *= room / tall; }
    z = U.clamp(z, min, max); el.style.zoom = z.toFixed(3);
    if (scroll) el.style.maxHeight = (room / z) + 'px';
    return z;
  };

  /* نطق عنوان كل شاشة جديدة: لكل عنوان مقطع (مفتاحه ونصه) يُضاف ملفه الصوتي من «الاستوديو الصوتي».
     يُنطق فقط إن وُجد له ملف مسجّل (لا قارئ المتصفح، حتى لا يتكرر صوت آلي مع كل شاشة)، والعناوين تتتابع ولا تتداخل،
     وتعليق محتوى الشاشة (بطاقة المعرفة، سيناريو التجربة) ينتظر انتهاء العنوان */
  const lk = id => id.replace(/-/g, '');
  R.ScreenTitles = {
    welcome: () => ({ key: 'title_welcome', text: 'منصة رفد التفاعلية، مختبر الفيزياء', part: 'شاشة الترحيب' }),
    home: () => { const u = R.Content.units[0]; return { key: 'title_home', text: 'رحلتك في ' + u.no + ': ' + u.title, part: 'الشاشة الرئيسية' }; },
    lesson: les => ({ key: 'title_' + lk(les.id), text: 'الدرس ' + les.no + ': ' + les.title, part: 'خريطة الدرس ' + les.no }),
    stage: (les, st) => ({ key: `title_${lk(les.id)}_${st.id}`, text: 'المرحلة ' + st.no + ': ' + st.title, part: `الدرس ${les.no} • المرحلة ${st.no}` }),
    exp: (les, e) => ({ key: `title_${lk(les.id)}_${e.id}`, text: 'التجربة ' + e.no + ': ' + e.title, part: `الدرس ${les.no} • عنوان التجربة ${e.no}` }),
    // جميع العناوين (للاستوديو الصوتي): الشاشات العامة، ثم لكل درس مبني خريطته ومراحله وتجاربه
    all() {
      const T = R.ScreenTitles, out = [T.welcome(), T.home()];
      R.Content.units.forEach(u => u.lessons.filter(l => l.built).forEach(lm => {
        const les = R.getLesson(lm.id); out.push(T.lesson(les));
        les.stages.filter(s => s.built).forEach(s => { out.push(T.stage(les, s)); if (s.type === 'lab') s.experiments.forEach(e => out.push(T.exp(les, e))); });
      }));
      return out;
    }
  };
  let titleGen = 0;
  R.titleP = Promise.resolve();
  R.speakTitle = function (t) {
    const gen = titleGen;
    R.titleP = R.titleP.then(async () => {
      const st = S.settings.narration;
      if (gen !== titleGen || !st.enabled || st.titles === false || !(await N.hasRecording(t.key)) || gen !== titleGen) return;
      await N.play(t.key, t.text);
    }).catch(() => {});
    return R.titleP;
  };
  R.afterTitle = () => R.titleP;
  R.muteNextTitle = () => titleGen++;

  /** مفتاح كتم/تشغيل صوت العنوان — يظهر بجانب عنوان كل شاشة لها ملف صوتي */
  R.titleMuteBtn = function (titleObj) {
    const st = S.settings.narration;
    const btn = h('button.title-mute', { 'aria-label': 'كتم عنوان الشاشة', title: 'كتم/تشغيل صوت العنوان' });
    const paint = () => {
      btn.innerHTML = '';
      const on = st.enabled && st.titles !== false;
      btn.append(U.icon(on ? 'vol' : 'mute'));
      btn.classList.toggle('off', !on);
      btn.setAttribute('aria-label', on ? 'كتم عنوان الشاشة' : 'تشغيل عنوان الشاشة');
      const sz = st.titleBtnSize || 1;
      btn.style.setProperty('--tm-scale', sz);
    };
    paint();
    btn.onclick = e => {
      e.stopPropagation();
      A.play('click');
      st.titles = st.titles === false ? true : false;
      S.saveSettings();
      paint();
      if (st.titles === false) { N.stop(); }
      else { titleGen++; R.speakTitle(titleObj); }
    };
    // أظهر المفتاح فقط إن كان للعنوان ملف صوتي
    N.hasRecording(titleObj.key).then(has => { if (!has) btn.style.display = 'none'; });
    return btn;
  };

  /* انتقال سينمائي: أشرطة سوداء + عنوان + وميض */
  R.cine = function (kicker, title, sub) {
    return new Promise(async res => {
      if (U.reduced()) return res();
      const c = U.$('#cine'); const tt = U.$('.cine-title', c);
      let skip; const skipped = new Promise(r => { skip = r; });
      tt.innerHTML = ''; tt.append(h('div', h('div.k', kicker), h('h2', title), sub ? h('p', sub) : null,
        h('button.btn.go-pulse.cine-go', { onclick: () => { A.play('click'); skip(); } }, U.icon('play'), 'ابدأ')));
      if (!U.$('.veil', c)) c.prepend(h('div.veil'));
      // يبقى العنوان حتى يضغط الطالب «ابدأ» (أو زر الإغلاق أو مفتاح Esc)
      const x = h('button.close-btn.cine-x', { 'aria-label': 'إغلاق العنوان', title: 'إغلاق', onclick: () => { A.play('click'); skip(); } }, U.icon('x'));
      const onEsc = e => { if (e.key === 'Escape') skip(); };
      U.$('.cine-x', c)?.remove(); c.append(x); addEventListener('keydown', onEsc);
      c.classList.add('on'); A.play('transition');
      await U.sleep(30); c.classList.add('close');
      await skipped;
      removeEventListener('keydown', onEsc); x.remove();
      const fl = h('div.flash'); c.append(fl); setTimeout(() => fl.remove(), 1300);
      c.classList.remove('close');
      await U.sleep(450 * U.motion()); res();
      setTimeout(() => c.classList.remove('on'), 400 * U.motion());
    });
  };

  R.confirm = function (title, text, onYes, yesLabel = 'نعم، متابعة') {
    const wrap = h('div.modal-wrap'); const close = () => { wrap.classList.add('out'); setTimeout(() => wrap.remove(), 350); };
    wrap.append(h('div.card.modal', h('h2', title), h('p.muted', text),
      h('div.row', { style: { justifyContent: 'flex-end', marginTop: '16px' } }, h('button.btn.ghost', { onclick: close }, 'إلغاء'), h('button.btn', { onclick: () => { close(); onYes(); } }, yesLabel))));
    U.$('#modal-root').append(wrap);
  };

  // إعادة تهيئة المنصة بعد التأكيد: يُمسح ملف الطالب بالكامل (تقدّمه ونتائجه) وتعود جميع الإعدادات إلى وضعها الأصلي،
  // ثم تبدأ المنصة من جديد بتسجيل الاسم (المنصة لطالب واحد على الجهاز، فالتسجيل باسم جديد يمر من هنا)
  R.resetPlatform = function (p) {
    R.confirm('إعادة تهيئة المنصة؟',
      'سيُمسح ملف «' + p.name + '» بالكامل: تقدّمه ونتائجه في جميع الدروس، وتعود جميع الإعدادات (الثيم والألوان والخطوط والأصوات والتعليق الصوتي وتعديلات الاستوديو) إلى وضعها الأصلي، ثم تبدأ المنصة من جديد بتسجيل اسم الطالب. لا يمكن التراجع عن ذلك.',
      () => { S.resetAll(); location.reload(); }, 'إعادة تهيئة');
  };

  /* الشريط العلوي */
  R.refreshTop = function () {
    const p = S.current(); const bar = U.$('#topbar');
    bar.classList.remove('hidden'); bar.classList.toggle('bare', !p || route === 'welcome');
    const chip = U.$('#user-chip'); chip.innerHTML = '';
    if (p) chip.append(h('span', p.name));
    const cr = U.$('#crumbs'); cr.innerHTML = '';
    const add = (t, fn) => { if (cr.childNodes.length) cr.append(h('span.sep', '‹')); cr.append(fn ? h('button', { onclick: fn }, t) : h('span', t)); };
    add(R.Content.grade + ' • ' + R.Content.subject, () => R.go('home'));
    if (route === 'lesson' || route === 'stage') {
      const id = R._args.id || R._args.lessonId; const les = R.getLesson(id);
      add(U.arNum(les.no) + ' ' + les.title, route === 'stage' ? () => R.go('lesson', { id }) : null);
      if (route === 'stage') add(U.arNum(les.stages.find(s => s.id === R._args.stageId).title));
    }
    R.Rail && R.Rail.update(route, R._args);   // المسار الجانبي يتبع الشاشة الحالية
    U.$('#btn-back').disabled = pos < 1;
    U.$('#btn-fwd').disabled = pos >= trail.length - 1;
  };

  /* سجل الشاشات لزرّي «الصفحة السابقة» و«الصفحة التالية» (شاشة الترحيب لا تُسجَّل) */
  const trail = []; let pos = -1, moving = false;
  const samePage = (a, b) => !!a && a.name === b.name && JSON.stringify(a.args) === JSON.stringify(b.args);
  function record(name, args) {
    const page = { name, args };
    if (moving || name === 'welcome' || samePage(trail[pos], page)) return;
    trail.splice(pos + 1); trail.push(page); pos = trail.length - 1;
  }
  R.movePage = function (step) {
    const to = pos + step, page = trail[to]; if (!page) return;
    const why = R.Screens.locked(page.name, page.args); if (why) return U.toast(why);
    const go = () => { pos = to; moving = true; R.go(page.name, page.args); moving = false; };
    // المرحلة المكتملة تبدأ محاولة جديدة عند فتحها، فلا تُفتح إلا بعد التأكيد
    page.name === 'stage' ? R.openStage(page.args.lessonId, page.args.stageId, go) : go();
  };

  R.go = function (name, args = {}, silent) {
    if (!S.current() && name !== 'welcome') name = 'welcome';
    const why = R.Screens.locked(name, args); if (why) return U.toast(why);
    if (name !== 'welcome') R.entered = true;   // دخل الطالب المنصة في هذه الزيارة (يظهر بعدها مفتاح «إعادة تهيئة» في شاشة الترحيب)
    const fresh = name !== route || JSON.stringify(args) !== JSON.stringify(R._args || {});   // إعادة رسم الشاشة نفسها لا تُعيد نطق عنوانها
    N.stop(); ctl && ctl.destroy && ctl.destroy(); ctl = null;
    U.$$('body > .trans-layer').forEach(l => l.remove());   // لا تبقى طبقة انتقال معلّقة عند تغيير الشاشة
    if (fresh) { titleGen++; R.titleP = Promise.resolve(); }
    route = name; R._args = args; record(name, args);
    const view = U.$('#view');
    const paint = () => {
      view.innerHTML = '';
      if (fresh) speakRoute(name, args);   // قبل بناء الشاشة، حتى ينتظر تعليقُ محتواها العنوانَ
      if (fresh) R.ScrollHint.open(name + '/' + Object.values(args).join('/'));   // قبل بناء الشاشة: لكل سؤال في المرحلة تنبيهه
      ctl = R.Screens[name](view, args) || null;
      R.refreshTop(); view.focus({ preventScroll: true });
    };
    if (!silent) A.play('transition');
    const old = view.firstElementChild;
    clearTimeout(paintTimer);   // ضغطتان متتاليتان: تُرسم الشاشة الأخيرة فقط
    if (old && !U.reduced()) { old.classList.add('screen-leave'); paintTimer = setTimeout(paint, 200 * U.motion()); } else paint();
  };
  function speakRoute(name, args) {
    const T = R.ScreenTitles;
    if (name === 'welcome') return R.speakTitle(T.welcome());
    if (name === 'home') return R.speakTitle(T.home());
    const les = R.getLesson(args.id || args.lessonId); if (!les) return;
    if (name === 'lesson') return R.speakTitle(T.lesson(les));
    const st = les.stages.find(s => s.id === args.stageId); if (st) R.speakTitle(T.stage(les, st));
  }
  R.openStage = function (lessonId, stageId, go = () => R.go('stage', { lessonId, stageId })) {
    const les = R.getLesson(lessonId); const stage = les.stages.find(s => s.id === stageId);
    if (!stage || !stage.built) return;
    const st = S.current().progress[lessonId]?.stages[stageId];
    if (st && st.status === 'done' && stage.type !== 'report') return R.confirm('إعادة «' + stage.title + '»؟', 'أكملت هذه المرحلة من قبل. ستبدأ محاولة جديدة لتحسين إتقانك، وتبقى نتيجتك السابقة محفوظة في السجل.', go, 'ابدأ محاولة جديدة');
    go();
  };

  /* البدء */
  document.addEventListener('DOMContentLoaded', async () => {
    T.apply(); R.Background.init();
    // زر الرئيسية في جميع المراحل: يغلق الشاشة الحالية (ومنها المختبر) ويعود إلى شاشة العنوان وتسجيل الاسم
    U.$('#btn-home').append(U.icon('home'));
    U.$('#btn-home').addEventListener('click', () => { A.play('click'); R.go('welcome'); });
    R.Music.init(U.$('#btn-music'));
    U.$('#btn-back').prepend(U.icon('arrowR')); U.$('#btn-fwd').append(U.icon('arrowL'));
    U.$('#btn-back').addEventListener('click', () => { A.play('click'); R.movePage(-1); });
    U.$('#btn-fwd').addEventListener('click', () => { A.play('click'); R.movePage(1); });
    U.$('#btn-theme').addEventListener('click', () => { A.play('click'); T.toggle(); });
    U.$('#btn-settings').append(U.icon('gear'));
    U.$('#btn-settings').addEventListener('click', () => { A.play('click'); R.Settings.open(); });
    U.$('#user-chip').addEventListener('click', () => { A.play('click'); R.Settings.open('account'); });
    document.addEventListener('rafd:settings-closed', () => { if (R.Screens.locked(route, R._args)) R.go('home'); else if (route === 'home' || route === 'lesson') R.go(route, R._args, true); });
    A.loadCustom().catch(() => {});
    // تبدأ المنصة دائمًا بشاشة الترحيب: التسجيل أول مرة، أو «أهلًا بعودتك» بالاسم والتقدّم
    R.go('welcome', {}, true);
  });
})(window.RAFD);
