/* تنبيه التمرير: إن لم ينزل الطالب خلال ٣ ثوانٍ في شاشة لها محتوى غير ظاهر أسفلها، ترتفع قليلًا وتعود سريعًا، ومعها سهم شفاف
   ينبض ثلاث مرات بصوت خفيف لكل نبضة ويختفي مع عودة الشاشة. وإن لم ينزل خلال ٥ ثوانٍ أخرى تتكرر الحركة بنعومة مرة واحدة.
   ويعود كلما فُتحت الشاشة، إلا مع خيار «منع تكرار التنبيه» (hintOnce): لا يعود في شاشة سبق أن نزل فيها الطالب (p.scrolled في ملفه) */
(function (R) {
  const { U, Audio: A, Store: S } = R;
  const MIN = 24, RISE = 120, WAIT = 3000, AGAIN = 5000;   // أقل محتوى مخفي يستحق التنبيه، ومقدار الارتفاع، ومهلة البدء ثم التكرار
  const inOut = x => (1 - Math.cos(Math.PI * x)) / 2;
  const FAST = { pulse: 420, rise: 240, ret: 260, ease: x => 1 - (1 - x) * (1 - x) };
  const SOFT = { pulse: 700, rise: 800, ret: 900, ease: inOut };
  const box = document.body;                  // body هو حاوية التمرير في المنصة
  const hidden = () => box.scrollHeight - box.clientHeight;
  // هل تحت حافة الشاشة محتوى فعلي (نص أو زر أو رسم)؟ الهوامش والحواف الفارغة لا تُحسب، ولا ما يُمرَّر داخل لوحته
  function contentBelow() {
    if (hidden() < MIN) return false;
    const view = U.$('#view'), edge = box.getBoundingClientRect().top + box.clientHeight + MIN;
    return [...view.querySelectorAll('*')].some(e => {
      if (e.getBoundingClientRect().bottom <= edge || e.closest('[aria-hidden="true"]')) return false;
      const text = [...e.childNodes].filter(n => n.nodeType === 3 && n.textContent.trim());
      if (!text.length && !/^(button|input|select|textarea|img|svg|canvas)$/i.test(e.tagName)) return false;
      const cs = getComputedStyle(e); if (cs.visibility !== 'visible' || +cs.opacity === 0) return false;
      let bottom = e.getBoundingClientRect().bottom;
      if (text.length) { const r = document.createRange(); r.setStartBefore(text[0]); r.setEndAfter(text[text.length - 1]); bottom = r.getBoundingClientRect().bottom; }
      for (let a = e; a && a !== view; a = a.parentElement) {
        const s = getComputedStyle(a);
        if (s.position === 'fixed' || s.display === 'none') return false;
        if (a !== e && s.overflowY !== 'visible') bottom = Math.min(bottom, a.getBoundingClientRect().bottom);
      }
      return bottom > edge;
    });
  }
  const busy = () => document.hidden || !!U.$('.modal-wrap,.drawer-wrap,.trans-layer,#cine.on,.lab-ov:not(:empty),.q-veil.show,.sim-qveil,.paused-veil');
  let gen = 0, timer = 0, raf = 0, el = null, moved = false, page = '', base = 0, held = false, touched = 0, opened = 0;
  const guest = {};                           // قبل تسجيل الاسم
  const seen = () => { const p = S.current(); return p ? (p.scrolled = p.scrolled || {}) : guest; };
  function markSeen() { moved = true; cancel(); if (page && !seen()[page]) { seen()[page] = 1; S.saveSettings(); } }

  function cancel() { clearTimeout(timer); cancelAnimationFrame(raf); raf = 0; el && el.remove(); el = null; }
  function beep() { const ua = navigator.userActivation; if (!ua || ua.hasBeenActive) A.play('hint'); }   // قبل أول تفاعل يمنع المتصفح الصوت

  function run(o, done) {
    const rise = U.reduced() ? 0 : Math.min(RISE, hidden()), beat = o.pulse * 3, t0 = performance.now(); let beeps = 0;
    el = U.h('div.scroll-hint', { 'aria-hidden': 'true', html: U.iconHTML('scrollDown') }); box.append(el);
    const svg = el.firstElementChild;
    const tick = () => {
      const t = performance.now() - t0, back = U.clamp((t - beat) / o.ret, 0, 1);
      if (t < beat && beeps <= Math.floor(t / o.pulse)) { beeps++; beep(); }
      box.scrollTop = rise * (back ? 1 - o.ease(back) : o.ease(Math.min(1, t / o.rise)));
      const p = t < beat ? Math.sin(Math.PI * (t % o.pulse) / o.pulse) : 0;
      svg.style.opacity = (.22 + .45 * p) * (1 - back);
      svg.style.transform = `scale(${1 + .22 * p})`;
      if (back >= 1) { cancel(); box.scrollTop = 0; return done && done(); }
      raf = requestAnimationFrame(tick);
    };
    tick();
  }
  function plan(g, delay, style, then) {
    clearTimeout(timer); let waited = false;
    timer = setTimeout(function go() {
      if (g !== gen || moved) return;
      if (busy()) { waited = true; timer = setTimeout(go, 300); return; }
      if (waited) { waited = false; timer = setTimeout(go, delay); return; }   // المهلة تُحسب بعد زوال ما يغطي الشاشة
      if (box.scrollTop <= 4 && contentBelow()) run(style, then);
    }, delay);
  }
  // تدخّل الطالب يوقف الحركة في مكانها فلا تزاحمه، والنزول وحده يُنهي التنبيه في هذه الشاشة
  function interrupt() { touched = performance.now(); if (raf) { moved = true; base = box.scrollTop; cancel(); } }
  const overlaid = e => !!(e.target.closest && e.target.closest('.modal-wrap,.drawer-wrap,.sim-panel-scroll,input,textarea,select'));
  addEventListener('wheel', e => { const run = !!raf; interrupt(); if (run && e.deltaY > 0) markSeen(); }, { passive: true });
  addEventListener('touchstart', interrupt, { passive: true });
  addEventListener('touchmove', () => { touched = performance.now(); }, { passive: true });
  addEventListener('pointerdown', () => { held = true; interrupt(); });
  ['pointerup', 'pointercancel'].forEach(t => addEventListener(t, () => { held = false; touched = performance.now(); }));
  addEventListener('keydown', e => { if (!/^(Arrow(Up|Down)|Page(Up|Down)|Home|End| )$/.test(e.key) || overlaid(e)) return; const run = !!raf; interrupt(); if (run && /^(ArrowDown|PageDown|End| )$/.test(e.key)) markSeen(); });
  document.addEventListener('scroll', e => {
    if (e.target !== box || raf || box.scrollTop <= base + 4) return;
    const now = performance.now();
    if (touched < opened && now - opened < 900) { box.scrollTop = 0; return; }   // بقية حركة نزول بدأت في الشاشة السابقة
    if (held || now - touched < 2000) markSeen();
  }, true);

  R.ScrollHint = {
    /** تُستدعى مع كل شاشة أو سؤال (key يميّزها): تبدأ من أعلى الشاشة */
    open(key) { const g = ++gen; cancel(); box.scrollTop = 0; base = 0; held = false; opened = performance.now(); page = key; moved = S.settings.hintOnce && !!seen()[key]; if (!moved) plan(g, WAIT, FAST, () => plan(g, AGAIN, SOFT)); }
  };
})(window.RAFD);
