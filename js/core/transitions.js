/* الانتقالات السينمائية: بين الأسئلة، وبين التجربة ونافذة الأسئلة، وبين التجارب.
   تُفعَّل من الإعدادات ويُختار نموذجها من قائمة؛ وعند إيقافها (أو مع «تقليل الحركة») يعمل النظام الأصلي كما هو:
   حركة ظهور بطاقة السؤال، وظهور نافذة أسئلة المختبر، وعناوين التجارب.
   نوعان من النماذج: تغطية (طبقة تغطي الشاشة ثم تنكشف عن المشهد الجديد) وحركة (البطاقة نفسها تخرج والتالية تدخل). */
(function (R) {
  const { U, Store: S } = R;
  const { h } = U;
  const Tr = {};
  Tr.STYLES = [
    { id: 'fade', name: 'تلاشٍ عبر الظلام', desc: 'تُظلم الشاشة لحظةً ثم يظهر المشهد الجديد' },
    { id: 'iris', name: 'عدسة دائرية', desc: 'دائرة مضيئة تنغلق على المشهد ثم تنفتح على التالي' },
    { id: 'bars', name: 'شرائط سينمائية', desc: 'شريطان أسودان ينغلقان من الأعلى والأسفل ثم ينفتحان' },
    { id: 'flash', name: 'وميض ضوئي', desc: 'ضوء ساطع يغمر الشاشة ثم يكشف المشهد التالي' },
    { id: 'charge', name: 'شرارة كهربائية', desc: 'وميض أزرق وشرارات كالكهرباء الساكنة' },
    { id: 'slide', name: 'انزلاق جانبي', desc: 'تنزلق البطاقة خارجةً وتدخل التالية من الجهة الأخرى' },
    { id: 'zoom', name: 'تقريب وضبابية', desc: 'تقترب البطاقة وتتلاشى، وتتضح التالية من بعيد' },
    { id: 'flip', name: 'قلب ثلاثي الأبعاد', desc: 'تنقلب البطاقة حول محورها فتظهر التالية' },
    { id: 'random', name: 'عشوائي', desc: 'نموذج مختلف في كل انتقال، لا يتكرر مرتين متتاليتين' }
  ];
  Tr.enabled = () => !!S.settings.trans?.on && !U.reduced();
  Tr.current = () => Tr.STYLES.find(s => s.id === S.settings.trans?.style) || Tr.STYLES[0];
  // «عشوائي»: يُختار عند كل انتقال نموذج من المجموعة التي حددها المستخدم (وإلا كل النماذج)، غير الذي سبقه
  Tr.REAL = Tr.STYLES.filter(s => s.id !== 'random');
  Tr.pool = () => { const ids = S.settings.trans?.pool || []; const p = Tr.REAL.filter(s => ids.includes(s.id)); return p.length ? p : Tr.REAL; };
  let lastRandom = null;
  const pickRandom = () => {
    const all = Tr.pool(), pool = all.length > 1 ? all.filter(s => s.id !== lastRandom) : all;
    const s = pool[Math.floor(Math.random() * pool.length)]; lastRandom = s.id; return s;
  };
  const D = () => 380 * U.motion();
  const EASE = 'cubic-bezier(.6,0,.35,1)';
  const done = a => a.finished.catch(() => {});

  /* ---- نماذج التغطية: build يجهّز الطبقة، cover يغطي، reveal يكشف ---- */
  const OVERLAY = {
    fade: { cover: l => l.animate([{ opacity: 0 }, { opacity: 1 }], { duration: D() * .8, easing: EASE, fill: 'forwards' }),
            reveal: l => l.animate([{ opacity: 1 }, { opacity: 0 }], { duration: D(), easing: EASE, fill: 'forwards' }) },
    iris: { cover: l => l.animate([{ '--iris': '105%' }, { '--iris': '0%' }], { duration: D() * 1.1, easing: EASE, fill: 'forwards' }),
            reveal: l => l.animate([{ '--iris': '0%' }, { '--iris': '105%' }], { duration: D() * 1.2, easing: EASE, fill: 'forwards' }) },
    bars: { build: l => l.append(h('i.tb'), h('i.bb')),
            cover: l => Promise.all([...l.children].map(b => b.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: D(), easing: EASE, fill: 'forwards' }))).then(a => a[0]),
            reveal: l => Promise.all([...l.children].map(b => b.animate([{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], { duration: D() * 1.1, easing: EASE, fill: 'forwards' }))).then(a => a[0]) },
    flash: { cover: l => l.animate([{ opacity: 0, filter: 'brightness(.6)' }, { opacity: 1, filter: 'brightness(1.4)' }], { duration: D() * .6, easing: 'ease-in', fill: 'forwards' }),
             reveal: l => l.animate([{ opacity: 1 }, { opacity: 0 }], { duration: D() * 1.5, easing: 'ease-out', fill: 'forwards' }) },
    charge: {
      // شرارات متعرّجة عشوائية فوق وهج أزرق
      build: l => {
        const bolt = () => { let x = 10 + Math.random() * 80, y = 0, d = `M${x} ${y}`; while (y < 100) { y += 6 + Math.random() * 10; x += (Math.random() - .5) * 16; d += `L${x.toFixed(1)} ${Math.min(100, y).toFixed(1)}`; } return `<path d="${d}"/>`; };
        l.innerHTML = `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${bolt()}${bolt()}${bolt()}</svg>`;
      },
      cover: l => l.animate([{ opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'scale(1)' }], { duration: D() * .8, easing: EASE, fill: 'forwards' }),
      reveal: l => l.animate([{ opacity: 1 }, { opacity: 0 }], { duration: D() * 1.2, easing: EASE, fill: 'forwards' })
    }
  };
  /* ---- نماذج الحركة: out تُخرج البطاقة الحالية، in تُدخل التالية (dir: 1 للأمام، -1 للخلف) ---- */
  const ELEMENT = {
    // الاتجاه العربي: التقدّم من اليمين إلى اليسار، فتخرج البطاقة يمينًا وتدخل التالية من اليسار
    slide: { out: (el, dir) => el.animate([{ transform: 'none', opacity: 1, filter: 'blur(0)' }, { transform: `translateX(${dir * 45}%)`, opacity: 0, filter: 'blur(6px)' }], { duration: D() * .8, easing: EASE, fill: 'forwards' }),
             in: (el, dir) => el.animate([{ transform: `translateX(${-dir * 45}%)`, opacity: 0, filter: 'blur(6px)' }, { transform: 'none', opacity: 1, filter: 'blur(0)' }], { duration: D(), easing: 'cubic-bezier(.2,.8,.2,1)' }) },
    zoom: { out: el => el.animate([{ transform: 'none', opacity: 1, filter: 'blur(0)' }, { transform: 'scale(1.1)', opacity: 0, filter: 'blur(10px)' }], { duration: D() * .8, easing: EASE, fill: 'forwards' }),
            in: el => el.animate([{ transform: 'scale(.9)', opacity: 0, filter: 'blur(10px)' }, { transform: 'none', opacity: 1, filter: 'blur(0)' }], { duration: D(), easing: 'cubic-bezier(.2,.8,.2,1)' }) },
    flip: { out: (el, dir) => el.animate([{ transform: 'perspective(1400px) rotateY(0)', opacity: 1 }, { transform: `perspective(1400px) rotateY(${dir * 88}deg)`, opacity: .2 }], { duration: D() * .7, easing: 'ease-in', fill: 'forwards' }),
            in: (el, dir) => el.animate([{ transform: `perspective(1400px) rotateY(${-dir * 88}deg)`, opacity: .2 }, { transform: 'perspective(1400px) rotateY(0)', opacity: 1 }], { duration: D() * .9, easing: 'ease-out' }) }
  };
  const styleOf = id => { const s = Tr.STYLES.find(x => x.id === id) || Tr.current(); return s.id === 'random' ? pickRandom() : s; };

  // طبقة التغطية: فوق الشاشة كلها، أو داخل عنصر محدد (معاينة الإعدادات)
  function layer(st, host) {
    const l = h('div.trans-layer.' + st.id + (host ? '.local' : '')); (host || document.body).append(l);
    OVERLAY[st.id].build && OVERLAY[st.id].build(l); return l;
  }

  /** انتقال بين مشهدين: from العنصر الخارج (اختياري)، swap تغيير المحتوى، to() العنصر الداخل (اختياري)،
      host لحصر الانتقال داخل عنصر، style لتجربة نموذج غير المختار (المعاينة) */
  Tr.run = async function ({ from, swap, to, dir = 1, host, style } = {}) {
    const st = styleOf(style);
    if (OVERLAY[st.id]) {
      const l = layer(st, host);
      await done(await OVERLAY[st.id].cover(l));
      swap && swap();
      await done(await OVERLAY[st.id].reveal(l)); l.remove();
      return;
    }
    const fx = ELEMENT[st.id];
    if (from && from.isConnected) { from.style.pointerEvents = 'none'; await done(fx.out(from, dir)); }
    swap && swap();
    const el = to && to(); if (el) await done(fx.in(el, dir));
  };

  /** تغطية الشاشة ثم كشفها لاحقًا (بين التجارب: يُبنى المشهد الجديد تحت الغطاء). يعيد دالة الكشف.
      el: العنصر الذي يتحرك في نماذج الحركة بدل الطبقة */
  Tr.cover = async function ({ el } = {}) {
    const st = styleOf();   // الكشف لاحقًا بالنموذج نفسه (حتى مع «عشوائي»)
    if (OVERLAY[st.id]) { const l = layer(st); await done(await OVERLAY[st.id].cover(l)); return async () => { await done(await OVERLAY[st.id].reveal(l)); l.remove(); }; }
    if (!el) return async () => {};
    await done(ELEMENT[st.id].out(el, 1));
    return async () => { await done(ELEMENT[st.id].in(el, 1)); el.getAnimations().forEach(a => a.cancel()); };
  };
  R.Trans = Tr;
})(window.RAFD);
