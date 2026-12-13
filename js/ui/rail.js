/* المسار الجانبي الثابت (يسار الشاشة): مراحل الدرس تصاعديًا من الأسفل («الشاشة الرئيسية وتسجيل الاسم») إلى الأعلى («التقرير النهائي»)
   حلقات على خط متقطع، يمين كل حلقة اسم المرحلة ويسارها رقمها، وذرّة متحركة تشير إلى المرحلة الحالية.
   الحلقة تمتلئ بالأخضر عند إكمال المرحلة، وبالأحمر إذا تجاوزها الطالب دون إكمالها. */
(function (R) {
  const { U, Store: S } = R;
  const { h } = U;
  const Rail = {};
  let el, list, atom, title, curIdx = -1;

  // مؤشر المراحل: نواة ومدارات وإلكترونات تدور عليها بسرعات مختلفة
  function atomSVG() {
    const orbit = 'M94 50A44 16 0 1 1 6 50A44 16 0 1 1 94 50';
    return `<svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="26" style="fill:var(--anim-3)" opacity=".18"/>
      ${[0, 60, 120].map((a, i) => `<g transform="rotate(${a} 50 50)"><ellipse cx="50" cy="50" rx="44" ry="16" fill="none" style="stroke:var(--glow)" stroke-width="2.5" opacity=".9"/>
        <circle r="6" style="fill:var(--particle-neg)"><animateMotion dur="${[2.2, 3.1, 4.3][i]}s" begin="-${i * .7}s" repeatCount="indefinite" path="${orbit}"/></circle></g>`).join('')}
      <circle cx="50" cy="50" r="12" style="fill:var(--particle-pos)"/><path d="M44 50h12M50 44v12" stroke="#fff" stroke-width="3" stroke-linecap="round"/>
    </svg>`;
  }

  function build() {
    title = h('span');
    list = h('ol.rail-list');
    atom = h('div.rail-atom', { html: atomSVG() });
    line = h('div.rail-line'); pulses = h('div.rail-pulses', { 'aria-hidden': 'true' });
    el = h('aside.rail.hidden', { 'aria-label': 'مسار الدرس' }, h('div.rail-head', U.icon('target'), title), h('div.rail-track', line, pulses, list, atom));
    document.body.append(el);
    addEventListener('resize', place);
    Rail.syncPulse();
  }

  /* نبضة كهربائية تنساب على خط المسار من الأسفل إلى الأعلى: واحدة كل ثانيتين، برأس مضيء وذيل طويل يتلاشى،
     وتمر خلف الحلقات. السرعة والشفافية من الإعدادات (المظهر ← شريط المراحل)، وتتوقف مع «تقليل الحركة» */
  let line, pulses, pulseTimer = 0;
  function spawnPulse() {
    const cfg = S.settings.railPulse || {};
    if (!pulses || el.classList.contains('hidden') || cfg.on === false || U.reduced() || document.hidden) return;
    pulses.style.left = (line.offsetLeft + 1 - pulses.offsetWidth / 2) + 'px';   // على منتصف الخط المتقطع
    const H = pulses.clientHeight; if (!H) return;
    const len = Math.min(150, H * .32), p = h('i.rail-pulse'); p.style.height = len + 'px';
    pulses.append(p);
    const a = p.animate([{ transform: `translateY(${H}px)` }, { transform: `translateY(${-len}px)` }], { duration: 2400 / (cfg.speed || 1), easing: 'cubic-bezier(.4,.1,.6,.9)' });
    a.onfinish = a.oncancel = () => p.remove();
  }
  Rail.syncPulse = function () {
    clearInterval(pulseTimer); pulseTimer = 0; if (!pulses) return;
    const cfg = S.settings.railPulse || {};
    pulses.style.opacity = cfg.opacity ?? .85;
    if (cfg.on !== false && !U.reduced()) { pulseTimer = setInterval(spawnPulse, 2000); spawnPulse(); }
    else pulses.innerHTML = '';
  };

  // الدرس المعروض: الدرس المفتوح، وإلا آخر درس عمل عليه الطالب، وإلا أول درس جاهز
  function lessonFor(route, args, p) {
    const id = args.lessonId || args.id || p.lastPlace?.lessonId;
    return (id && R.getLesson(id)) || R.getLesson(Object.keys(R.Content.lessons)[0]);
  }

  Rail.update = function (route, args = {}) {
    if (!el) build();
    const p = S.current(), show = !!p && route !== 'welcome';
    document.body.classList.toggle('has-rail', show); el.classList.toggle('hidden', !show);
    if (!show) return;
    const les = lessonFor(route, args, p);
    const prog = p.progress[les.id]?.stages || {};
    const done = s => !!prog[s.id] && (prog[s.id].status === 'done' || prog[s.id].wasDone);
    const nodes = [{ title: 'الشاشة الرئيسية وتسجيل الاسم', done: true }, ...les.stages.map(s => ({ title: s.title, done: done(s), planned: !s.built }))];
    // المؤشر: المرحلة المفتوحة الآن، وإلا أول مرحلة لم تكتمل
    let cur = route === 'stage' && args.lessonId === les.id ? 1 + les.stages.findIndex(s => s.id === args.stageId) : nodes.findIndex(n => !n.done);
    if (cur < 0) cur = nodes.length - 1;
    title.textContent = 'مسار الدرس ' + U.arNum(les.no);
    list.innerHTML = '';
    nodes.forEach((n, i) => {
      const state = n.done ? 'done' : i < cur ? 'missed' : 'todo';
      list.append(h('li.rail-item.' + state + (i === cur ? '.cur' : '') + (n.planned ? '.planned' : ''), { title: n.title },
        h('span.nm', U.arNum(n.title)), h('span.ring'), h('span.no', U.arNum(i + 1))));
    });
    const moved = curIdx !== cur; curIdx = cur;
    requestAnimationFrame(() => place(moved));
  };

  // تضع الذرّة فوق حلقة المرحلة الحالية، وتنتقل إليها بحركة ناعمة على الخط
  function place() {
    const item = list && list.children[curIdx]; if (!item) return;
    const ring = U.$('.ring', item), tr = list.parentElement.getBoundingClientRect(), rr = ring.getBoundingClientRect();
    atom.style.top = (rr.top + rr.height / 2 - tr.top) + 'px';
    atom.style.left = (rr.left + rr.width / 2 - tr.left) + 'px';
    requestAnimationFrame(() => atom.classList.add('ready'));
  }

  R.Rail = Rail;
})(window.RAFD);
