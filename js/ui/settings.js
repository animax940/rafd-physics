/* الإعدادات: المظهر • الألوان • الخطوط • الأصوات • التعليق الصوتي • استوديو التجارب • الطالب */
(function (R) {
  const { U, Store: S, Theme: T, Audio: A, Narrator: N } = R;
  const { h } = U;
  const Set = {};
  let current = 'look', goTab = () => {}, dropGuard = false;
  const isFileDrag = e => [...(e.dataTransfer?.types || [])].includes('Files');
  const TABS = [['look', 'المظهر', 'sun'], ['colors', 'الألوان', 'palette'], ['fonts', 'الخطوط', 'type'], ['sounds', 'الأصوات', 'music'], ['narr', 'التعليق الصوتي', 'vol'], ['voice', 'الاستوديو الصوتي', 'mic'], ['studio', 'استوديو التجارب', 'edit'], ['account', 'الطالب', 'user']];

  const sw = (checked, on) => { const i = h('input', { type: 'checkbox' }); i.checked = !!checked; i.addEventListener('change', () => on(i.checked)); return h('label.switch', i, h('span')); };
  const seg = (opts, val, on) => { const s = h('div.seg'); opts.forEach(([v, t]) => s.append(h('button' + (v === val ? '.on' : ''), { onclick: ev => { U.$$('button', s).forEach(b => b.classList.remove('on')); ev.currentTarget.classList.add('on'); on(v); } }, t))); return s; };
  const range = (min, max, step, val, on, fmt) => { const out = h('span.num.muted', fmt(val)); const r = h('input', { type: 'range', min, max, step }); r.value = val; r.addEventListener('input', () => { out.textContent = fmt(+r.value); on(+r.value); }); return h('div.row', r, out); };
  const row = (label, sub, ctrl) => h('div.set-row', h('div.lbl', label, sub ? h('small', sub) : null), ctrl);

  Set.open = function (tab) {
    if (tab) current = tab;
    const wrap = h('div.drawer-wrap', { onclick: e => { if (e.target === wrap) close(); } });
    const body = h('div.drawer-body');
    const tabs = h('div.tabs', TABS.map(([id, t, i]) => h('button.tab' + (id === current ? '.on' : ''), { onclick: () => { goTab(id); A.play('click'); }, 'data-id': id }, U.icon(i), t)));
    const d = h('div.drawer', { role: 'dialog', 'aria-label': 'الإعدادات' }, h('div.drawer-head', U.icon('gear'), h('h2', 'الإعدادات'), h('button.close-btn', { onclick: close, 'aria-label': 'إغلاق', title: 'إغلاق' }, U.icon('x'))), tabs, body);
    wrap.append(d); U.$('#drawer-root').append(wrap);
    function close() { wrap.classList.add('out'); setTimeout(() => wrap.remove(), 380); document.dispatchEvent(new CustomEvent('rafd:settings-closed')); }
    const onEsc = e => { if (e.key === 'Escape') { close(); removeEventListener('keydown', onEsc); } }; addEventListener('keydown', onEsc);
    // الاستوديو الصوتي يحتاج درجًا أعرض (النص بجانب ملفه الصوتي)
    function paint() { body.innerHTML = ''; body.scrollTop = 0; d.classList.toggle('wide', current === 'voice'); P[current](body); }
    goTab = id => { current = id; U.$$('.tab', tabs).forEach(b => b.classList.toggle('on', b.dataset.id === id)); paint(); };
    paint();
  };

  const P = {};
  /* ---------- المظهر ---------- */
  P.look = b => {
    const st = S.settings;
    b.append(
      h('div.set-group', h('h3', U.icon('sun'), 'الثيم'),
        row('وضع العرض', 'نهاري، مظلم، أو تلقائي حسب إعداد الجهاز', seg([['light', 'نهاري'], ['dark', 'مظلم'], ['auto', 'تلقائي']], st.theme, v => { st.theme = v; S.saveSettings(); T.apply(); }))),
      h('div.set-group', h('h3', U.icon('film'), 'الحركة والانتقالات'),
        row('الخلفية المتحركة (الشحنات)', 'جسيمات موجبة وسالبة تطفو وتتجاذب', sw(st.bgParticles, v => { st.bgParticles = v; S.saveSettings(); R.Background.sync(); })),
        row('عناوين التجارب', 'أشرطة سينمائية وعنوان قبل كل تجربة', sw(st.cinematic, v => { st.cinematic = v; S.saveSettings(); })),
        row('اللمعة المتحركة على البطاقات', 'ضوء ناعم يمرّ على البطاقات من حين لآخر', seg([['off', 'إيقاف'], ['light', 'خفيفة'], ['medium', 'متوسطة'], ['strong', 'قوية']], st.sheen, v => { st.sheen = v; S.saveSettings(); T.apply(); })),
        h('div.card.sweep.sheen-preview', h('div.shine'), h('b', 'معاينة حية'), h('p', { style: { margin: '4px 0 0', color: 'var(--text-2)' } }, 'هكذا تمرّ اللمعة على البطاقات بالشدة المختارة.')),
        row('سرعة الحركة', 'أصغر = أسرع', range(.5, 1.8, .1, st.motion, v => { st.motion = v; S.saveSettings(); T.apply(); }, v => '×' + U.arNum(v.toFixed(1)))),
        row('تقليل الحركة', 'يوقف المؤثرات غير الضرورية دون فقدان أي معلومة تعليمية', sw(st.reduceMotion, v => { st.reduceMotion = v; S.saveSettings(); T.apply(); R.Background.sync(); R.Rail.syncPulse(); }))),
      h('div.set-group', h('h3', U.icon('scrollDown'), 'تنبيه التمرير'),
        row('منع تكرار التنبيه في الصفحة نفسها', 'الصفحة التي نزل فيها الطالب مرة لا يعود فيها السهم وحركة الشاشة', sw(st.hintOnce, v => { st.hintOnce = v; S.saveSettings(); }))),
      railGroup(st),
      transGroup(st),
      labHighlightGroup(st)
    );
  };
  /* شريط المراحل: النبضة الكهربائية على خطه (تفعيل، سرعة، شفافية) وتظهر التعديلات فورًا على الشريط */
  function railGroup(st) {
    const rp = st.railPulse = st.railPulse || { on: true, speed: 1, opacity: .85 };
    const save = () => { S.saveSettings(); R.Rail.syncPulse(); };
    return h('div.set-group', h('h3', U.icon('spark'), 'شريط المراحل'),
      row('النبضة الكهربائية', 'نبضة تنساب على خط المسار من الأسفل إلى الأعلى كل ثانيتين', sw(rp.on, v => { rp.on = v; save(); })),
      row('سرعة النبضة', 'أكبر = أسرع', range(.5, 2.5, .1, rp.speed, v => { rp.speed = v; save(); }, v => '×' + U.arNum(v.toFixed(1)))),
      row('شفافية النبضة', 'أكبر = أوضح', range(.1, 1, .05, rp.opacity, v => { rp.opacity = v; save(); }, v => U.arNum(Math.round(v * 100)) + '٪')));
  }
  /* الانتقالات السينمائية بين الأسئلة، وبين التجربة والأسئلة، وبين التجارب: تفعيل + نموذج من قائمة منسدلة + معاينة حية.
     عند الإيقاف يعود النظام الأصلي (حركة ظهور البطاقة ونافذة الأسئلة كما هما) */
  function transGroup(st) {
    const tr = st.trans = st.trans || { on: true, style: 'fade' };
    const desc = h('small'), sel = h('select.select', { 'aria-label': 'نموذج الانتقال' });
    R.Trans.STYLES.forEach(s => sel.append(h('option', { value: s.id, selected: s.id === tr.style ? true : null }, s.name)));
    // معاينة: بطاقتان تتبادلان داخل الإطار بالنموذج المختار
    const box = h('div.trans-preview'), mk = (n, t) => h('div.card.tp-card', h('span.chip.todo', 'سؤال ' + U.arNum(n)), h('b', t));
    let flip = 0;
    box.append(mk(1, 'ما نوع الشحنة على ساق الأبونايت؟'));
    const preview = () => {
      if (box._busy) return; box._busy = true;   // معاينة واحدة في كل مرة
      const from = box.querySelector('.tp-card'), to = flip++ % 2 ? mk(1, 'ما نوع الشحنة على ساق الأبونايت؟') : mk(2, 'ماذا يحدث عند تقريب شحنتين متشابهتين؟');
      R.Trans.run({ host: box, style: sel.value, from, swap: () => { from.remove(); box.append(to); }, to: () => to }).then(() => { box._busy = false; });
    };
    // مجموعة «عشوائي»: يختار المستخدم النماذج التي يُسحب منها الانتقال في كل مرة (نموذج واحد على الأقل)
    tr.pool = tr.pool || R.Trans.REAL.map(s => s.id);
    const poolCount = h('small');
    const poolChips = h('div.pool-chips', R.Trans.REAL.map(s => h('button.pool-chip', { type: 'button', 'data-id': s.id, 'aria-pressed': 'false', onclick: ev => {
      const id = s.id, on = tr.pool.includes(id);
      if (on && tr.pool.length === 1) { A.play('error'); U.toast('اختر نموذجًا واحدًا على الأقل'); return; }
      tr.pool = on ? tr.pool.filter(x => x !== id) : [...tr.pool, id]; S.saveSettings(); A.play('click'); paint();
    } }, U.icon('check'), s.name)));
    const allBtn = h('button.btn.ghost.sm', { onclick: () => { tr.pool = R.Trans.REAL.map(s => s.id); S.saveSettings(); paint(); } }, 'تحديد الكل');
    const poolRow = h('div.pool-row', h('div.lbl', 'مجموعة «عشوائي»', poolCount), poolChips, h('div.row', { style: { justifyContent: 'flex-end' } }, allBtn));
    const paint = () => {
      sel.disabled = !tr.on; previewBtn.disabled = !tr.on;
      desc.textContent = tr.on ? R.Trans.STYLES.find(s => s.id === sel.value).desc : 'متوقفة: يعمل النظام الأصلي (ظهور البطاقة ونافذة الأسئلة كما هما).';
      box.classList.toggle('off', !tr.on);
      poolRow.classList.toggle('hidden', !(tr.on && sel.value === 'random'));
      U.$$('.pool-chip', poolChips).forEach(c => { const on = tr.pool.includes(c.dataset.id); c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); });
      const n = tr.pool.length;
      poolCount.textContent = n === 1 ? 'نموذج واحد محدد: يُستخدم في كل انتقال.'
        : 'يُختار في كل انتقال نموذج من ' + (n === 2 ? 'النموذجين المحددين' : 'النماذج المحددة (' + U.arNum(n) + ')') + '، ولا يتكرر مرتين متتاليتين.';
    };
    const previewBtn = h('button.btn.ghost.sm', { onclick: () => { A.play('transition'); preview(); } }, U.icon('play'), 'معاينة');
    sel.addEventListener('change', () => { tr.style = sel.value; S.saveSettings(); paint(); U.toast('طُبّق انتقال «' + R.Trans.current().name + '»'); preview(); });
    const g = h('div.set-group', h('h3', U.icon('film'), 'الانتقالات السينمائية'),
      h('p', 'بين الأسئلة، وبين التجربة ونافذة الأسئلة، وبين التجارب.'),
      row('تفعيل الانتقالات', 'عند الإيقاف يعود النظام الأصلي', sw(tr.on, v => { tr.on = v; S.saveSettings(); paint(); U.toast(v ? 'فُعّلت الانتقالات السينمائية' : 'أُوقفت الانتقالات وعاد النظام الأصلي'); })),
      h('div.set-row', h('div.lbl', 'نموذج الانتقال', desc), sel),
      poolRow,
      box, h('div.row', { style: { justifyContent: 'flex-end', marginTop: '8px' } }, previewBtn));
    paint();
    if (U.reduced()) g.append(h('p', { style: { color: 'var(--warn)' } }, 'ملاحظة: «تقليل الحركة» مفعّل، فلا تظهر الانتقالات حتى يُوقف.'));
    return g;
  }
  /* التحديد حول الأدوات في المختبر: حلقة (شكلها وشدّتها ولونها) أو إضاءة خلفية نابضة، مع معاينة حية */
  function labHighlightGroup(st) {
    const L = st.lab = st.lab || {}, LT = R.LabTools;
    const preview = h('div.hl-preview');
    const paint = () => {
      const glow = L.hlStyle === 'glow';
      preview.innerHTML = `<svg class="scene" viewBox="-140 -95 280 205" aria-hidden="true">${LT.defs()}
        <defs><radialGradient id="hlGlowP"><stop offset="0" style="stop-color:var(--lab-highlight)" stop-opacity=".75"/><stop offset=".55" style="stop-color:var(--lab-highlight)" stop-opacity=".28"/><stop offset="1" style="stop-color:var(--lab-highlight)" stop-opacity="0"/></radialGradient></defs>
        ${glow ? '<ellipse class="hl-glow" rx="110" ry="78" fill="url(#hlGlowP)"/>' : ''}
        <g class="tool live"><g class="body">${LT.toolSVG('hlp', { kind: 'cloth', color: '#d9b98a', material: 'wool' })}</g>
          <text class="tool-label" y="${LT.toolLabelY.cloth}" text-anchor="middle">قطعة صوف</text></g>
        ${glow ? '' : '<ellipse class="hl" rx="88" ry="62"/>'}</svg>`;
    };
    const save = () => { S.saveSettings(); T.apply(); paint(); };
    const color = h('input', { type: 'color', value: T.colors()['lab-highlight'], 'aria-label': 'لون التحديد' });
    color.addEventListener('input', () => T.setColor('lab-highlight', color.value));
    paint();
    return h('div.set-group', h('h3', U.icon('flask'), 'التحديد حول الأدوات في المختبر'),
      row('النمط', 'حلقة حول الأداة، أو إضاءة نابضة خلفها', seg([['ring', 'حلقة'], ['glow', 'إضاءة خلفية نابضة']], L.hlStyle || 'ring', v => { L.hlStyle = v; save(); })),
      row('شكل الحلقة', null, seg([['dash', 'شرطات'], ['dot', 'نقاط'], ['solid', 'خط متصل']], L.hlShape || 'dash', v => { L.hlShape = v; save(); })),
      row('شدة اللون', 'أقل = أخف', range(.3, 1, .05, L.hlAlpha ?? .75, v => { L.hlAlpha = v; save(); }, v => U.arNum(Math.round(v * 100)) + '٪')),
      row('اللون', null, h('div.color-in', color)),
      preview);
  }
  /* ---------- الألوان ---------- */
  P.colors = b => {
    const mode = T.mode(); const cols = T.colors(mode);
    const preview = h('div.preview-box', h('div.card', h('h3', 'معاينة مباشرة'), h('p', { style: { margin: '0 0 10px' } }, 'نص الشرح يظهر هكذا، ', h('span.accent', 'والنص المميز هكذا'), '، ', h('span.muted', 'والثانوي هكذا.')),
      h('div.row', h('button.btn.sm', 'مفتاح رئيسي'), h('button.btn.ghost.sm', 'مفتاح ثانوي'), h('span.chip.done', h('i'), 'صحيح'), h('span.chip', { style: { color: 'var(--bad)', background: 'color-mix(in srgb,var(--bad) 15%,transparent)' } }, 'خطأ'), h('span.chip.prog', h('i'), 'تنبيه')),
      h('div.bar-line', h('i', { style: { width: '62%' } }))));
    b.append(h('p.muted', `تعدّل الآن ألوان الثيم ${mode === 'dark' ? 'المظلم' : 'النهاري'}. بدّل الثيم من تبويب «المظهر» لتعديل الآخر.`), preview);
    // نظام التدرج اللوني: لكل مجموعة تشغيل/إيقاف، لوناها، واتجاه التدرج، مع معاينة فورية
    const gradRow = gd => {
      const swatch = h('span.grad-swatch');
      const paint = () => { const G = T.grad(gd.id), c = T.colors(); const [a, z] = gd.c.map(k => c[k]);
        swatch.style.background = !G.on ? a : G.type === 'radial' || G.type === 'glow' ? `radial-gradient(circle at 70% 20%, ${z}, ${a} 75%)` : `linear-gradient(${G.angle}deg, ${a}, ${z})`; };
      const G = T.grad(gd.id);
      const colorIn = k => { const i = h('input', { type: 'color', value: cols[k], 'aria-label': gd.title }); i.addEventListener('input', () => { T.setColor(k, i.value); paint(); }); return h('div.color-in', i); };
      const ctrl = h('div.grad-ctrls', swatch, colorIn(gd.c[0]), colorIn(gd.c[1]),
        gd.id === 'bg' ? seg([['glow', 'توهج'], ['linear', 'خطي'], ['radial', 'دائري']], G.type, v => { T.setGrad(gd.id, { type: v }); paint(); }) : null,
        range(0, 360, 5, G.angle, v => { T.setGrad(gd.id, { angle: v }); paint(); }, v => U.arNum(v) + '°'),
        sw(G.on, v => { T.setGrad(gd.id, { on: v }); paint(); }));
      paint();
      return row(gd.title, gd.id === 'bg' ? 'الاتجاه يعمل مع النوع «خطي»' : null, ctrl);
    };
    b.append(h('div.set-group', h('h3', U.icon('palette'), 'نظام التدرج اللوني'),
      h('p', { style: { color: 'var(--text-2)', margin: '0 0 10px' } }, 'فعّل التدرج لكل مجموعة واختر لونيه واتجاهه؛ عند إيقافه تصبح المجموعة بلونها الأول فقط.'),
      ...T.GRADS.map(gradRow)));
    T.GROUPS.forEach(g => {
      const grp = h('div.set-group', h('div.row', h('h3', { style: { margin: 0 } }, U.icon(g.icon), g.title), h('span.spacer'), h('button.btn.ghost.sm', { onclick: () => { T.resetGroup(g.id); P.colorsRepaint(b); } }, U.icon('replay'), 'استعادة')));
      g.keys.forEach(([k, label]) => {
        const code = h('code', cols[k]);
        const inp = h('input', { type: 'color', value: cols[k], 'aria-label': label });
        inp.addEventListener('input', () => { code.textContent = inp.value; T.setColor(k, inp.value); });
        grp.append(row(label, null, h('div.color-in', code, inp)));
      });
      b.append(grp);
    });
    b.append(h('div.set-group', h('h3', U.icon('palette'), 'حفظ واستعادة الثيم'),
      h('div.row',
        h('button.btn.ghost.sm', { onclick: () => U.download('rafd-theme.json', JSON.stringify({ colors: S.settings.colors, gradients: S.settings.gradients }, null, 2), 'application/json') }, U.icon('downloadI'), 'تصدير الألوان'),
        fileBtn('استيراد ألوان', '.json', async f => { try { const d = JSON.parse(await f.text()); if (d.colors) { S.settings.colors = d.colors; S.settings.gradients = d.gradients || { dark: {}, light: {} }; } else S.settings.colors = d; S.saveSettings(); T.apply(); P.colorsRepaint(b); U.toast('تم استيراد الألوان'); } catch (e) { U.toast('ملف غير صالح'); } }),
        h('button.btn.ghost.sm', { onclick: () => { T.resetAll(); P.colorsRepaint(b); } }, U.icon('replay'), 'استعادة الكل'))));
  };
  P.colorsRepaint = b => { b.innerHTML = ''; P.colors(b); };
  /* ---------- الخطوط ---------- */
  P.fonts = b => {
    const st = S.settings;
    const sel = (val, on) => { const s = h('select.select'); T.FONTS.forEach(f => s.append(h('option', { value: f, selected: f === val ? true : null, style: { fontFamily: f } }, f))); s.addEventListener('change', () => on(s.value)); return s; };
    b.append(
      h('div.preview-box', h('div.card', h('h2', { style: { margin: '0 0 6px' } }, 'الكهرباء الساكنة'), h('p', { style: { margin: 0 } }, 'هي الكهرباء الناتجة عن تراكم الشحنات الكهربائية على أسطح المواد.'), h('p.instr-text', { style: { margin: '10px 0 0' } }, 'اسحب كل بطاقة إلى المجموعة المناسبة.'))),
      h('div.set-group', h('h3', U.icon('type'), 'نوع الخط'),
        row('خط الشروحات', null, sel(st.fontBody, v => { st.fontBody = v; S.saveSettings(); T.apply(); })),
        row('خط العناوين', null, sel(st.fontHead, v => { st.fontHead = v; S.saveSettings(); T.apply(); }))),
      h('div.set-group', h('h3', U.icon('type'), 'حجم الخط'),
        row('حجم نص الشروحات والأسئلة', null, range(.85, 1.5, .05, st.fsScale, v => { st.fsScale = v; S.saveSettings(); T.apply(); }, v => U.arNum(Math.round(v * 100)) + '٪')),
        row('حجم العناوين', null, range(.85, 1.5, .05, st.fhScale, v => { st.fhScale = v; S.saveSettings(); T.apply(); }, v => U.arNum(Math.round(v * 100)) + '٪')),
        row('حجم التعليمات', 'سطور التعليمات في الأسئلة وشريط تعليمات المختبر (لونها من تبويب «الألوان»)', range(.9, 1.6, .05, st.instrScale, v => { st.instrScale = v; S.saveSettings(); T.apply(); }, v => U.arNum(Math.round(v * 100)) + '٪')),
        h('button.btn.ghost.sm', { onclick: () => { Object.assign(st, { fsScale: 1, fhScale: 1, instrScale: 1, fontBody: S.DEFAULT_SETTINGS.fontBody, fontHead: S.DEFAULT_SETTINGS.fontHead }); S.saveSettings(); T.apply(); b.innerHTML = ''; P.fonts(b); } }, U.icon('replay'), 'استعادة الافتراضي'))
    );
  };
  /* ---------- الأصوات ---------- */
  function fileBtn(label, accept, on) { const i = h('input', { type: 'file', accept }); i.addEventListener('change', () => { if (i.files[0]) on(i.files[0]); i.value = ''; }); return h('label.btn.ghost.sm.file-btn', U.icon('upload'), label, i); }
  P.sounds = b => {
    const st = S.settings.sound;
    b.append(h('div.set-group', h('h3', U.icon('vol'), 'عام'),
      row('مستوى الصوت العام', null, range(0, 1, .05, st.master, v => { st.master = v; S.saveSettings(); }, v => U.arNum(Math.round(v * 100)) + '٪')),
      row('المؤثرات الصوتية', 'أصوات النقر والإجابة والانتقال', sw(st.sfx, v => { st.sfx = v; S.saveSettings(); })),
      row('أجواء المختبر', 'صوت خلفية هادئ داخل المختبر فقط', sw(st.ambient, v => { st.ambient = v; S.saveSettings(); A.ambient(v && A._inLab); })),
      row('مستوى صوت الأجواء', null, range(0, 1, .05, st.ambientVol, v => { st.ambientVol = v; S.saveSettings(); }, v => U.arNum(Math.round(v * 100)) + '٪'))));
    b.append(h('div.set-group', h('h3', U.icon('music'), 'موسيقى الخلفية'),
      row('كتم الموسيقى عند بدء المنصة', 'تبدأ المنصة بلا موسيقى، وتُشغَّل بزر النوتة في أعلى الشاشة', sw(st.musicMuteOnStart, v => { st.musicMuteOnStart = v; S.saveSettings(); })),
      row('مستوى صوت الموسيقى', 'ينخفض تلقائيًا أثناء التعليق الصوتي', range(0, 1, .05, st.musicVol, v => { st.musicVol = v; S.saveSettings(); }, v => U.arNum(Math.round(v * 100)) + '٪'))));
    const grp = h('div.set-group', h('h3', U.icon('music'), 'الأصوات ووظائفها'), h('p', 'اختر صوتًا لكل وظيفة، أو ارفع ملفًا صوتيًا من جهازك ليحلّ محلّه.'));
    Object.entries(A.LIB).forEach(([type, lib]) => {
      const s = h('select.select'); Object.entries(lib.variants).forEach(([k, v]) => s.append(h('option', { value: k, selected: st.choice[type] === k ? true : null }, v.name)));
      s.addEventListener('change', () => { st.choice[type] = s.value; S.saveSettings(); A.preview(type, s.value); });
      const badge = h('span.has-audio' + (A.hasCustom(type) ? '' : '.hidden'), U.icon('check'), 'ملف مرفوع');
      const rm = h('button.btn.ghost.sm' + (A.hasCustom(type) ? '' : '.hidden'), { onclick: async () => { await S.audio.del('sfx:' + type); await A.loadCustom(); badge.classList.add('hidden'); rm.classList.add('hidden'); U.toast('أُزيل الملف — عاد الصوت المدمج'); } }, U.icon('trash'));
      grp.append(h('div.set-row.snd-row',
        h('div.top', h('b', { style: { flex: 1, color: 'var(--heading)' } }, lib.title), badge, s,
          h('button.btn.ghost.sm', { title: 'تجربة', onclick: () => A.hasCustom(type) ? A.play(type) : A.preview(type, s.value) }, U.icon('play')),
          fileBtn('رفع', 'audio/*', async f => { await S.audio.put('sfx:' + type, f); await A.loadCustom(); badge.classList.remove('hidden'); rm.classList.remove('hidden'); U.toast('تم رفع الصوت: ' + f.name); }), rm),
        h('div.desc', 'الوظيفة: ' + lib.desc)));
    });
    b.append(grp);
  };
  /* ---------- التعليق الصوتي ---------- */
  // كل نص يُقرأ في المنصة: مفتاحه (اسم ملفه في المجلد)، نصه الحالي، ومكانه (الدرس، المرحلة، التجربة، الجزء)
  const PART = { move: 'نقل الأداة إلى منطقة الدلك', rub: 'الدلك', place: 'الوضع على زجاجة الساعة', approach: 'التقريب والملاحظة', inflate: 'نفخ البالون', predict: 'سجّل توقعك' };
  Set.narrationClips = function () {
    // عناوين الشاشات أولًا: تُنطق عند فتح كل شاشة إن أُضيف لها ملف صوتي
    const out = R.ScreenTitles.all().map(t => ({ key: t.key, text: N.textFor(t.key, t.text), part: t.part, lesson: '★', screen: true,
      stage: { id: 'titles', no: 0, title: 'عناوين الشاشات' }, exp: null, where: 'عنوان الشاشة — ' + t.part }));
    Object.values(R.Content.lessons).forEach(l0 => {
      const les = R.getLesson(l0.id);
      les.stages.filter(s => s.built).forEach(stage => {
        const add = (key, text, part, exp) => out.push({ key, text: N.textFor(key, text), part, lesson: les.no,
          stage: { id: stage.id, no: stage.no, title: stage.title }, exp: exp ? { no: exp.no, title: exp.title } : null,
          where: `${les.no} • المرحلة ${stage.no}` + (exp ? ` • التجربة ${exp.no}` : '') + ` — ${part}` });
        if (stage.type === 'quiz') stage.items.forEach((it, k) => add(R.Quiz.narrKey(les, stage, it), R.Quiz.speechText(it),
          it.type === 'info' ? 'بطاقة معرفية: ' + it.title : `السؤال ${k + 1} — ${R.Quiz.TYPE_META[it.type].t}`));
        if (stage.type === 'sim') {
          const exp = R.Sim.Experiments[stage.simId], KIND = { predict: 'توقّع', obs: 'الملاحظة', apply: 'تطبيق', concl: 'الاستنتاج' };
          if (exp) {
            (exp.steps || []).forEach((st, k) => {
              if (st.before) add(R.Sim.narrKey(les, stage, st.before.id), st.before.q, `الخطوة ${k + 1}: ${KIND[st.before.kind] || 'سؤال'}`);
              add(R.Sim.narrKey(les, stage, 'step' + (k + 1)), st.instruction, `الخطوة ${k + 1}: التعليمات`);
              if (st.after) add(R.Sim.narrKey(les, stage, st.after.id), st.after.q, `الخطوة ${k + 1}: ${KIND[st.after.kind] || 'سؤال'}`);
            });
            if (exp.completionMsg) add(R.Sim.narrKey(les, stage, 'done'), exp.completionMsg, 'الختام');
          }
        }
        if (stage.type === 'lab') stage.experiments.forEach(e => {
          add(e.narr, e.scenario, 'السيناريو (يُقرأ عند عرضه)', e);
          const f = R.Lab.fullScenarioClip(e); add(f.key, f.text, 'زر «استمع للسيناريو» (السيناريو مع الهدف)', e);
          R.Lab.expandSteps(stage, e).forEach((s, k) => add(s.narr, s.type === 'question' || s.type === 'predict' ? s.q : s.say,
            `الخطوة ${k + 1}: ` + (s.type === 'question' ? (s.notebook === 'obs' ? 'سجّل الملاحظة' : s.notebook === 'concl' ? 'استخلص الاستنتاج' : 'سؤال سريع') : PART[s.type]), e));
          const o = R.Lab.outroClip(les, e); add(o.key, o.text, 'الختام (الاستنتاج)', e);
        });
      });
    });
    return out;
  };

  P.narr = b => {
    const st = S.settings.narration;
    b.append(h('div.set-group', h('h3', U.icon('vol'), 'إعدادات التعليق'),
      row('تشغيل التعليق الصوتي', 'يُشغَّل تلقائيًا مع السيناريو وخطوات التجارب', sw(st.enabled, v => { st.enabled = v; S.saveSettings(); })),
      row('انتظار انتهاء التعليمات قبل التفاعل', 'تتحرك الخطوات بعد انتهاء الشرح الصوتي (مع زر تخطٍّ)', sw(st.waitForNarration, v => { st.waitForNarration = v; S.saveSettings(); })),
      row('نطق عنوان كل شاشة جديدة', 'بملفه الصوتي المسجّل من «الاستوديو الصوتي» ← «عناوين الشاشات» (لا يُقرأ العنوان بقارئ المتصفح)', sw(st.titles !== false, v => { st.titles = v; S.saveSettings(); })),
      row('قارئ المتصفح العربي', 'يُستخدم للنص الذي لم يُربط بملف صوتي (إن توفّر صوت عربي في الجهاز)', sw(st.tts, v => { st.tts = v; S.saveSettings(); })),
      row('سرعة التعليق', null, range(.7, 1.5, .05, st.rate, v => { st.rate = v; S.saveSettings(); }, v => '×' + U.arNum(v.toFixed(2)))),
      row('مستوى صوت التعليق', null, range(0, 1, .05, st.volume, v => { st.volume = v; S.saveSettings(); }, v => U.arNum(Math.round(v * 100)) + '٪')),
      (() => {
        const preview = h('button.title-mute', { style: 'pointer-events:none;margin-inline-start:12px', 'aria-hidden': 'true' });
        preview.append(U.icon('vol'));
        preview.style.setProperty('--tm-scale', st.titleBtnSize || 1);
        return row('حجم أيقونة كتم العنوان', null, h('div', { style: 'display:flex;align-items:center;gap:8px' },
          range(.5, 2, .1, st.titleBtnSize || 1, v => {
            st.titleBtnSize = v; S.saveSettings();
            preview.style.setProperty('--tm-scale', v);
            document.querySelectorAll('.title-mute').forEach(b => b.style.setProperty('--tm-scale', v));
          }, v => '×' + U.arNum(v.toFixed(1))),
          preview));
      })()),
      h('div.set-group', h('h3', U.icon('mic'), 'ملفات التعليق الصوتي'),
        h('p', 'اربط كل نص في المنصة بملف صوتي مسجّل (mp3 أو wav) من «الاستوديو الصوتي»، فتُضاء الكلمات متزامنة مع صوتك.'),
        h('button.btn.sm', { onclick: () => { A.play('click'); goTab('voice'); } }, U.icon('mic'), 'افتح الاستوديو الصوتي')));
  };

  /* ---------- مجلد البرنامج دون خادم: إذن المتصفح بالكتابة في المجلد (Chrome / Edge) ----------
     يُطلب مرة واحدة اختيار مجلد البرنامج (الذي فيه index.html)، ويُحفظ الإذن، ثم تُكتب الملفات في audio/narration
     مع names.json وmanifest.js بالصيغة نفسها التي يكتبها خادم المعاينة. */
  const NARR_RE = /^([A-Za-z0-9_-]{1,80})\.(mp3|wav)$/i;
  async function fsNarr() {
    let root = await S.audio.getRaw('dir:program');
    if (root && root.queryPermission && await root.queryPermission({ mode: 'readwrite' }) !== 'granted'
      && await root.requestPermission({ mode: 'readwrite' }) !== 'granted') root = null;
    if (!root) {
      try { root = await window.showDirectoryPicker({ id: 'rafd-program', mode: 'readwrite' }); }
      catch (e) { throw new Error(e.name === 'AbortError' ? 'لم يُختر مجلد البرنامج' : 'اضغط «ربط مجلد البرنامج» أعلى الاستوديو أولًا لاختيار المجلد'); }
      try { await root.getFileHandle('index.html'); } catch (e) { throw new Error('هذا ليس مجلد البرنامج — اختر المجلد الذي فيه الملف index.html'); }
      await S.audio.setRaw('dir:program', root);
    }
    return (await root.getDirectoryHandle('audio', { create: true })).getDirectoryHandle('narration', { create: true });
  }
  async function fsWrite(dir, name, data) { const w = await (await dir.getFileHandle(name, { create: true })).createWritable(); await w.write(data); await w.close(); }
  async function fsNames(dir) { try { return JSON.parse(await (await (await dir.getFileHandle('names.json')).getFile()).text()) || {}; } catch (e) { return {}; } }
  async function fsRemoveKey(dir, key) { for (const ext of ['mp3', 'wav']) await dir.removeEntry(`${key}.${ext}`).catch(() => {}); }
  async function fsSync(dir, names) {
    const files = []; for await (const [n, hd] of dir.entries()) if (hd.kind === 'file') files.push(n);
    const found = {}; files.sort().forEach(n => { const m = n.match(NARR_RE); if (m && !found[m[1]]) found[m[1]] = { ext: m[2].toLowerCase(), name: names[m[1]] || n }; });
    await fsWrite(dir, 'names.json', JSON.stringify(names, null, 1));
    await fsWrite(dir, 'manifest.js', '/* قائمة مقاطع التعليق المحفوظة في هذا المجلد — يكتبها البرنامج تلقائيًا عند إضافة ملف أو حذفه.\n'
      + '   تنتقل مع مجلد البرنامج، فتعمل الأصوات على أي جهاز دون خادم أو إنترنت. */\nwindow.RAFD_NARR = ' + JSON.stringify(found) + ';\n');
    return found;
  }

  /* ---------- الاستوديو الصوتي: كل نص يُقرأ (قابل للتحرير) وبجانبه ملفه الصوتي المسجّل (mp3 / wav) ----------
     الملف المضاف يُحفظ دائمًا داخل مجلد البرنامج (audio/narration) فيعمل على أي جهاز يُنسخ إليه البرنامج:
     عبر خادم المعاينة يكتبه الخادم، ودونه يكتبه المتصفح بإذن المجلد. المتصفحات التي لا تدعم ذلك تحفظه فيها مع تنبيه.
     القراءة المتزامنة تحلّل الملف الصوتي وتتبع كلمات النص المعروض هنا. */
  P.voice = async b => {
    const api = (path, opts = {}) => fetch('/__audio/' + path, { cache: 'no-store', ...opts, headers: { 'X-RAFD': '1', ...(opts.headers || {}) } });
    let server = false;
    try { const r = await api('status'); if (r.ok) { window.RAFD_NARR = (await r.json()).files; server = true; } } catch (e) { /* لا خادم: الكتابة بإذن المجلد */ }
    const canFS = !server && 'showDirectoryPicker' in window;
    const Folder = {
      async save(key, ext, f) {
        if (server) {
          const r = await api(`upload?key=${encodeURIComponent(key)}&ext=${ext}`, { method: 'POST', body: f, headers: { 'X-Name': encodeURIComponent(f.name) } });
          const j = await r.json(); if (!r.ok) throw new Error(j.error || 'تعذّر حفظ الملف'); return j.files;
        }
        const d = await fsNarr(); await fsRemoveKey(d, key); await fsWrite(d, `${key}.${ext}`, f);
        const names = await fsNames(d); names[key] = f.name.slice(0, 120); return fsSync(d, names);
      },
      async remove(key) {
        if (server) { const r = await api(`delete?key=${encodeURIComponent(key)}`, { method: 'POST' }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'تعذّر الحذف'); return j.files; }
        const d = await fsNarr(); await fsRemoveKey(d, key); const names = await fsNames(d); delete names[key]; return fsSync(d, names);
      }
    };
    const browser = new window.Set(await S.audio.keys());
    if (current !== 'voice') return;   // انتقل المستخدم إلى تبويب آخر أثناء التحميل
    // ملف أُفلت خارج خانات الملفات: لا يفتحه المتصفح مكان المنصة (فيضيع العمل)، بل يُنبَّه المستخدم إلى مكان الإفلات
    if (!dropGuard) {
      dropGuard = true;
      addEventListener('dragover', e => { if (isFileDrag(e)) e.preventDefault(); });
      addEventListener('drop', e => {
        if (!isFileDrag(e) || e.defaultPrevented) return; e.preventDefault();
        if (current === 'voice' && document.querySelector('.vs-file')) U.toast('أفلت الملف الصوتي داخل خانة الملف بجانب النص');
      });
    }
    const clips = Set.narrationClips(), NT = S.settings.narrText = S.settings.narrText || {};
    const folderOf = key => (window.RAFD_NARR || {})[key];
    const linked = c => browser.has('narr:' + c.key) || !!folderOf(c.key);
    const counters = [], count = h('span.vs-count');
    const paintCount = () => { count.textContent = `مرتبط بملف صوتي: ${U.arNum(clips.filter(linked).length)} من ${U.arNum(clips.length)}`; counters.forEach(f => f()); };
    // دون خادم: زر لربط مجلد البرنامج مرة واحدة (اختيار المجلد يحتاج ضغطة من المستخدم، فلا يكفي إفلات الملف)
    const linkBtn = canFS ? h('button.btn.sm', { onclick: async () => {
      try { await fsNarr(); linkBtn.classList.add('ghost'); linkBtn.lastChild.textContent = 'مجلد البرنامج مربوط'; U.toast('رُبط مجلد البرنامج — تُحفظ الملفات فيه مباشرة'); } catch (e) { U.toast(e.message); }
    } }, U.icon('upload'), h('span', 'ربط مجلد البرنامج')) : null;
    if (linkBtn && await S.audio.getRaw('dir:program')) { linkBtn.classList.add('ghost'); linkBtn.lastChild.textContent = 'مجلد البرنامج مربوط'; }
    b.append(h('div.vs-top', count,
      h('p', server || canFS
        ? 'أضف لكل نص ملفه الصوتي المسجّل (mp3 أو wav) بزر «إضافة» أو بإفلاته داخل خانته. يُحفظ الملف فورًا داخل مجلد البرنامج (audio/narration)، فيعمل على أي جهاز يُنسخ إليه البرنامج. عدّل النص ليطابق تسجيلك تمامًا؛ فالإضاءة المتزامنة تتبع كلماته.'
          + (canFS ? ' عند أول إضافة اختر مجلد البرنامج (الذي فيه index.html) واسمح بالحفظ فيه.' : '')
        : 'هذا المتصفح لا يسمح بالحفظ في مجلد البرنامج، فتُحفظ الملفات فيه فقط. استخدم Chrome أو Edge لحفظها داخل مجلد البرنامج.'),
      linkBtn,
      h('button.btn.ghost.sm', { onclick: () => U.download('نصوص_التعليق_الصوتي.txt', clips.map(c => `[${c.key}]  (${c.where})\n${c.text}\n`).join('\n')) }, U.icon('downloadI'), 'تصدير النصوص للتسجيل')));

    // مجموعة لكل مرحلة، وعنوان فرعي لكل تجربة
    const groups = [];
    clips.forEach(c => { const id = c.lesson + '/' + c.stage.id; let g = groups.find(x => x.id === id); if (!g) groups.push(g = { id, c0: c, list: [] }); g.list.push(c); });
    let playing = null;
    groups.forEach((g, gi) => {
      const cnt = h('span.cnt');
      counters.push(() => { const n = g.list.filter(linked).length; cnt.textContent = `${U.arNum(n)} من ${U.arNum(g.list.length)}`; cnt.classList.toggle('full', n === g.list.length); });
      const det = h('details.vs-stage', { open: gi === 0 ? true : null }, h('summary', h('span', g.c0.screen ? 'عناوين الشاشات — تُنطق عند فتح كل شاشة' : U.arNum(`الدرس ${g.c0.lesson} • المرحلة ${g.c0.stage.no}: ${g.c0.stage.title}`)), cnt));
      let lastExp = null;
      g.list.forEach(c => {
        if (c.exp && c.exp.no !== lastExp) { lastExp = c.exp.no; det.append(h('div.vs-sub', U.arNum(`التجربة ${c.exp.no}: ${c.exp.title}`))); }
        det.append(item(c));
      });
      b.append(det);
    });
    paintCount();

    function item(c) {
      const el = h('div.vs-item'), file = h('div.vs-file');
      const ta = h('textarea.vs-text', { rows: 4, 'aria-label': 'النص المقروء — ' + c.where }); ta.value = c.text;
      const orig = h('button.btn.ghost.sm.edited' + (NT[c.key] != null ? '' : '.hidden'), { title: 'استعادة النص الأصلي', onclick: () => {
        delete NT[c.key]; S.saveSettings();
        ta.value = c.text = (Set.narrationClips().find(x => x.key === c.key) || c).text; orig.classList.add('hidden'); U.toast('أُعيد النص الأصلي');
      } }, U.icon('replay'), 'النص الأصلي');
      let t; ta.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { NT[c.key] = ta.value; c.text = ta.value; S.saveSettings(); orig.classList.remove('hidden'); }, 350); });
      el.append(c.screen
        ? h('div.vs-head', h('span.no', 'عنوان'), h('span.t', U.arNum(c.part)), h('span.info', '• يُنطق عند فتح الشاشة'), orig)
        : h('div.vs-head', h('span.no', 'المرحلة ' + U.arNum(c.stage.no)),
          h('span.t', U.arNum(c.exp ? `التجربة ${c.exp.no}: ${c.exp.title}` : c.stage.title)), h('span.info', '• ' + U.arNum(c.part)), orig),
        h('div.vs-body', ta, file));
      // إسقاط ملف صوتي (mp3 / wav) داخل الخانة: تُضاء الخانة أثناء السحب فوقها، والإفلات يضيف الملف أو يستبدله
      let depth = 0;
      const unlit = () => { depth = 0; file.classList.remove('drop'); };
      file.addEventListener('dragenter', e => { if (!isFileDrag(e)) return; e.preventDefault(); depth++; file.classList.add('drop'); });
      file.addEventListener('dragover', e => { if (!isFileDrag(e)) return; e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; });
      file.addEventListener('dragleave', () => { if (--depth <= 0) unlit(); });
      file.addEventListener('drop', e => {
        if (!isFileDrag(e)) return; e.preventDefault(); unlit();
        const fs = [...e.dataTransfer.files];
        if (fs.length > 1) U.toast('أُخذ الملف الأول فقط — لكل نص ملف صوتي واحد');
        if (fs[0]) addFile(fs[0]);
      });
      paintFile();
      return el;

      // خانة الملف بارتفاع خانة النص: أيقونة + الامتداد + اسم الملف + إضافة/استبدال وحذف واستماع
      async function paintFile() {
        const rec = browser.has('narr:' + c.key) ? await S.audio.get('narr:' + c.key) : null, fo = folderOf(c.key);
        const src = rec ? { name: rec.name || c.key, where: 'browser' } : fo ? { name: typeof fo === 'string' ? `${c.key}.${fo}` : fo.name, where: 'folder' } : null;
        el.classList.toggle('linked', !!src); file.classList.toggle('has', !!src); file.innerHTML = '';
        const add = fileBtn(src ? 'استبدال' : 'إضافة', '.mp3,.wav,audio/mpeg,audio/wav,audio/x-wav', addFile);
        if (!src) { file.append(h('div.vs-ico', U.icon('music')), h('div.where', 'لا يوجد ملف صوتي'), h('div.acts', add), h('div.drop-hint', 'أو اسحب ملف mp3 أو wav وأفلته هنا')); return; }
        const play = h('button.btn.ghost.sm', { title: 'استماع', 'aria-label': 'استماع', onclick: () => togglePlay(play) }, U.icon('play'));
        const del = h('button.btn.ghost.sm', { title: 'حذف الملف', onclick: () => R.confirm('حذف الملف الصوتي؟', src.name + ' — سيُقرأ هذا النص بقارئ المتصفح حتى تضيف ملفًا آخر.', () => removeFile(src), 'حذف') }, U.icon('trash'), 'حذف');
        if (src.where === 'folder' && !server && !canFS) { del.disabled = true; del.title = 'هذا المتصفح لا يسمح بالحذف من مجلد البرنامج'; }
        file.append(h('div.vs-ico', U.icon('music'), h('span.ext', (src.name.split('.').pop() || '').toUpperCase())), h('div.nm', src.name),
          h('div.where', src.where === 'folder' ? 'في مجلد البرنامج' : 'في هذا المتصفح فقط'), h('div.acts', play, add, del));
      }
      async function addFile(f) {
        const ext = (f.name.split('.').pop() || '').toLowerCase();
        if (ext !== 'mp3' && ext !== 'wav') return U.toast('الصيغ المقبولة: mp3 أو wav');
        try {
          if (server || canFS) {
            window.RAFD_NARR = await Folder.save(c.key, ext, f);
            if (browser.delete('narr:' + c.key)) await S.audio.del('narr:' + c.key);   // نسخة مجلد البرنامج هي المعتمدة
            U.toast('حُفظ الملف في مجلد البرنامج: ' + f.name);
          } else { await S.audio.put('narr:' + c.key, f); browser.add('narr:' + c.key); U.toast('حُفظ الملف في هذا المتصفح فقط — استخدم Chrome أو Edge للحفظ في مجلد البرنامج'); }
          N.clearCache(); A.play('success'); paintFile(); paintCount();
        } catch (e) { U.toast(e.message); }
      }
      async function removeFile(src) {
        try {
          if (src.where === 'browser') { await S.audio.del('narr:' + c.key); browser.delete('narr:' + c.key); }
          else window.RAFD_NARR = await Folder.remove(c.key);
          N.stop(); N.clearCache(); U.toast('حُذف الملف الصوتي'); paintFile(); paintCount();
        } catch (e) { U.toast(e.message); }
      }
      // الاستماع: يُعرض النص مكان خانة التحرير وتُضاء كلماته متزامنة مع الملف، للتأكد من مطابقة التسجيل للنص
      function togglePlay(btn) {
        if (playing === btn) return N.stop();
        N.stop(); playing = btn; btn.innerHTML = ''; btn.append(U.icon('pause'));
        U.$$('.vs-text.reading', el).forEach(x => x.remove());
        const view = h('div.vs-text.reading', ta.value); view.style.minHeight = (ta.offsetHeight || 140) + 'px';
        ta.after(view); ta.hidden = true;
        N.playWith(c.key, ta.value, [view]).then(() => {
          if (playing === btn) playing = null; btn.innerHTML = ''; btn.append(U.icon('play'));
          setTimeout(() => { view.remove(); ta.hidden = false; }, 1200 * U.motion());
        });
      }
    }
  };
  /* ---------- استوديو التجارب ---------- */
  P.studio = b => {
    const ov = S.settings.labOverrides;
    b.append(h('p.muted', 'عدّل أسماء الأدوات ووظائفها وألوانها، ونصوص السيناريو والتعليمات وعدد مرات الدلك. تُحفظ التعديلات فورًا وتظهر عند فتح المختبر التالي، ولا تؤثر في نتائج الطلاب السابقة.'));
    Object.values(R.Content.lessons).forEach(base => {
      const les = R.getLesson(base.id);
      les.stages.filter(s => s.type === 'lab' && s.built).forEach(stage => {
        const o = ov[les.id] = ov[les.id] || {}; o[stage.id] = o[stage.id] || { tools: {}, experiments: {} };
        const O = o[stage.id];
        const save = () => S.saveSettings();
        const field = (label, val, on, multi, type) => { const i = multi ? h('textarea', { rows: 3 }) : h('input', { type: type || 'text' }); i.value = val; i.addEventListener('input', () => { on(type === 'number' ? +i.value : i.value); save(); }); return h('div.ed-field', h('label', label), i); };
        const tg = h('details.ed', h('summary', U.icon('flask'), 'الأدوات والمواد — ' + stage.title), h('div', Object.entries(stage.tools).map(([id, t]) => {
          const to = O.tools[id] = O.tools[id] || {};
          const c = h('input', { type: 'color', value: t.color }); c.addEventListener('input', () => { to.color = c.value; save(); });
          return h('div', { style: { padding: '10px 0', borderBottom: '1px dashed var(--card-line)' } },
            field('اسم الأداة', t.name, v => to.name = v), field('وظيفتها', t.func, v => to.func = v, true), h('div.row', h('span.muted', 'اللون'), c));
        })));
        b.append(tg);
        stage.experiments.forEach(e => {
          const eo = O.experiments[e.id] = O.experiments[e.id] || { steps: {} }; eo.steps = eo.steps || {};
          b.append(h('details.ed', h('summary', U.icon('film'), 'التجربة ' + U.arNum(e.no) + ': ' + e.title), h('div',
            field('العنوان', e.title, v => eo.title = v), field('الهدف', e.goal, v => eo.goal = v, true), field('السيناريو', e.scenario, v => eo.scenario = v, true),
            field('تعليمات السلامة (سطر لكل تعليمة)', e.safety.join('\n'), v => eo.safety = v.split('\n').filter(Boolean), true),
            field('الاستنتاج الختامي', e.outro, v => eo.outro = v, true),
            h('h4', { style: { marginTop: '12px' } }, 'الخطوات'),
            e.steps.map(s => { const so = eo.steps[s.id] = eo.steps[s.id] || {};
              return h('div', { style: { padding: '8px 0', borderBottom: '1px dashed var(--card-line)' } }, h('b.accent', s.id + ' • ' + s.type),
                s.say != null ? field('نص التعليمة', s.say, v => so.say = v, true) : null,
                s.q ? field('نص السؤال', s.q, v => so.q = v, true) : null,
                s.strokes ? field('عدد مرات الدلك المطلوبة', s.strokes, v => so.strokes = Math.max(1, v | 0), false, 'number') : null,
                s.taps ? field('عدد نقرات النفخ', s.taps, v => so.taps = Math.max(1, v | 0), false, 'number') : null);
            }))));
        });
      });
    });
    b.append(h('div.row', { style: { marginTop: '14px' } },
      h('button.btn.ghost.sm', { onclick: () => U.download('rafd-lab-studio.json', JSON.stringify(S.settings.labOverrides, null, 2), 'application/json') }, U.icon('downloadI'), 'تصدير التعديلات'),
      fileBtn('استيراد تعديلات', '.json', async f => { try { S.settings.labOverrides = JSON.parse(await f.text()); S.saveSettings(); b.innerHTML = ''; P.studio(b); U.toast('تم الاستيراد'); } catch (e) { U.toast('ملف غير صالح'); } }),
      h('button.btn.ghost.sm', { onclick: () => R.confirm('استعادة المحتوى الأصلي للتجارب؟', 'ستُحذف جميع تعديلات استوديو التجارب.', () => { S.settings.labOverrides = {}; S.saveSettings(); b.innerHTML = ''; P.studio(b); U.toast('تمت الاستعادة'); }) }, U.icon('replay'), 'استعادة الأصل')));
  };
  /* ---------- الطالب ---------- */
  P.account = b => {
    const p = S.current();
    if (!p) { b.append(h('p', 'لم يُسجَّل طالب بعد.')); return; }
    const nm = h('input.input', { value: p.name });
    b.append(
      h('div.set-group', h('h3', U.icon('user'), 'بيانات الطالب'), h('div.field', h('label', 'الاسم'), nm),
        h('div.row', h('button.btn.sm', { onclick: () => { if (nm.value.trim().length < 2) return; S.renameProfile(nm.value); R.refreshTop(); U.toast('حُفظ الاسم'); } }, 'حفظ الاسم'))),
      h('div.set-group', h('h3', U.icon('lock'), 'التدرج في الدروس'),
        row('قفل ما لم يصل إليه الطالب', 'لا تُفتح مرحلة أو درس قبل إنجاز ما قبله، وما سبق الوصول إليه يبقى مفتوحًا', sw(S.settings.lockOrder, v => { S.settings.lockOrder = v; S.saveSettings(); }))),
      h('div.set-group', h('h3', U.icon('downloadI'), 'نسخة احتياطية'), h('p', 'صدّر بيانات الطالب وتقدّمه والإعدادات إلى ملف، واستوردها على جهاز آخر.'),
        h('div.row', h('button.btn.ghost.sm', { onclick: () => U.download('rafd-backup.json', S.exportAll(), 'application/json') }, U.icon('downloadI'), 'تصدير'),
          fileBtn('استيراد', '.json', async f => { try { S.importAll(await f.text()); location.reload(); } catch (e) { U.toast('ملف غير صالح'); } }))),
      h('div.set-group', h('h3', U.icon('trash'), 'منطقة الحذر'),
        // إعادة التهيئة نفسها في شاشة الترحيب: تمسح ملف الطالب وتعيد الإعدادات إلى وضعها الأصلي (تُغلق اللوحة أولًا ليظهر التأكيد)
        h('p', 'المنصة لطالب واحد على هذا الجهاز؛ لتسجيل طالب جديد أعد تهيئة المنصة: يُمسح ملف الطالب وتقدّمه وتعود الإعدادات إلى وضعها الأصلي.'),
        h('button.btn.sm.reset', { onclick: () => { U.$('.drawer-wrap')?.remove(); R.resetPlatform(p); } }, U.icon('replay'), 'إعادة تهيئة'))
    );
  };
  R.Settings = Set;
})(window.RAFD);
