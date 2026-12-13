/* الثيمات ومحرك الألوان والخطوط */
(function (R) {
  const S = R.Store;
  const PALETTES = {
    dark: {
      bg: '#070b1a', 'bg-2': '#121b45',
      'anim-1': '#3b5bff', 'anim-2': '#9b4dff', 'anim-3': '#00d4ff', 'particle-pos': '#ff6b8a', 'particle-neg': '#4fc3ff',
      card: '#121a3a', 'card-2': '#0c1230', 'card-border': '#2d3d80',
      glow: '#6c8cff', 'glow-2': '#c08bff', sheen: '#ffffff',
      heading: '#f3f6ff', text: '#d6defa', 'text-2': '#8f9cc8', 'accent-text': '#8fd8ff', instr: '#ff9a3c',
      btn: '#4a6bff', 'btn-2': '#8a4dff', 'btn-text': '#ffffff', 'btn-ghost': '#1b2552', 'btn-ghost-text': '#cfd8ff',
      prog: '#35e0b0', 'prog-track': '#1d2750',
      ok: '#2fd39b', bad: '#ff5f7a', warn: '#ffb547', close: '#e5383b', focus: '#ffd23f', blink: '#3b8cff',
      'lab-bg': '#0a1029', 'lab-bg-2': '#1d1650', 'lab-table': '#1b2550', 'lab-highlight': '#ffe066',
      'win-1': '#a8326e', 'win-2': '#5a2fc2',
      'panel-exp': '#0a1029', 'panel-exp-title': '#f3f6ff', 'panel-tools': '#0a1029', 'panel-tools-title': '#f3f6ff'
    },
    light: {
      bg: '#eef2ff', 'bg-2': '#dfe7ff',
      'anim-1': '#7b95ff', 'anim-2': '#c79bff', 'anim-3': '#5fe0ff', 'particle-pos': '#e8456b', 'particle-neg': '#1f8fe0',
      card: '#ffffff', 'card-2': '#f4f6ff', 'card-border': '#c3cdf5',
      glow: '#5b78ff', 'glow-2': '#a160ff', sheen: '#ffffff',
      heading: '#121a3d', text: '#2c3766', 'text-2': '#64709c', 'accent-text': '#2f57e8', instr: '#c85a00',
      btn: '#3f62ff', 'btn-2': '#7c45f5', 'btn-text': '#ffffff', 'btn-ghost': '#e6ebff', 'btn-ghost-text': '#2c3a80',
      prog: '#14b88a', 'prog-track': '#dde3fb',
      ok: '#13a874', bad: '#e2445f', warn: '#d98a10', close: '#d62828', focus: '#e0a800', blink: '#1d6fe0',
      'lab-bg': '#f3f6ff', 'lab-bg-2': '#ece4ff', 'lab-table': '#d9e1fb', 'lab-highlight': '#ff9f1a',
      'win-1': '#ffd0e6', 'win-2': '#dccbff',
      'panel-exp': '#f3f6ff', 'panel-exp-title': '#121a3d', 'panel-tools': '#f3f6ff', 'panel-tools-title': '#121a3d'
    }
  };
  /* مجموعات العناصر في محرر الألوان */
  const GROUPS = [
    { id: 'bg', title: 'الخلفيات', icon: 'palette', keys: [['bg', 'الخلفية الأساسية'], ['bg-2', 'توهج الخلفية']] },
    { id: 'anim', title: 'العناصر المتحركة', icon: 'atom', keys: [['anim-1', 'الهالة الأولى'], ['anim-2', 'الهالة الثانية'], ['anim-3', 'الهالة الثالثة'], ['particle-pos', 'جسيمات الشحنة الموجبة'], ['particle-neg', 'جسيمات الشحنة السالبة']] },
    { id: 'card', title: 'البطاقات والنوافذ', icon: 'book', keys: [['card', 'لون البطاقة'], ['card-2', 'تدرج البطاقة'], ['card-border', 'إطار البطاقة']] },
    { id: 'glow', title: 'الحواف اللامعة', icon: 'star', keys: [['glow', 'اللمعان الأول'], ['glow-2', 'اللمعان الثاني'], ['sheen', 'بريق السطح']] },
    { id: 'text', title: 'النصوص', icon: 'type', keys: [['heading', 'العناوين'], ['text', 'نص الشرح'], ['text-2', 'النص الثانوي'], ['accent-text', 'النص المميز'], ['instr', 'التعليمات']] },
    { id: 'btn', title: 'المفاتيح ونصوصها', icon: 'hand', keys: [['btn', 'المفتاح الرئيسي'], ['btn-2', 'تدرج المفتاح'], ['btn-text', 'نص المفتاح الرئيسي'], ['btn-ghost', 'المفتاح الثانوي'], ['btn-ghost-text', 'نص المفتاح الثانوي']] },
    { id: 'prog', title: 'مؤشرات التقدم', icon: 'target', keys: [['prog', 'لون التقدم'], ['prog-track', 'مسار التقدم']] },
    { id: 'state', title: 'حالات الإجابة', icon: 'check', keys: [['ok', 'صحيح / نجاح'], ['bad', 'خطأ'], ['warn', 'تنبيه / قيد التقدم'], ['close', 'مفاتيح إغلاق النوافذ'], ['focus', 'إطار التحديد (الفراغ النشط)'], ['blink', 'وميض المرحلة الحالية']] },
    { id: 'lab', title: 'المختبر', icon: 'flask', keys: [['lab-bg', 'خلفية شاشات المختبر'], ['lab-bg-2', 'تدرج شاشات المختبر'], ['lab-table', 'سطح الطاولة'], ['lab-highlight', 'إضاءة التوجيه']] },
    { id: 'panels', title: 'شاشات المختبر', icon: 'flask', keys: [['panel-exp', 'خلفية «منطقة التجربة»'], ['panel-exp-title', 'نص عنوان «منطقة التجربة»'], ['panel-tools', 'خلفية «الأدوات»'], ['panel-tools-title', 'نص عنوان «الأدوات»']] },
    { id: 'win', title: 'نافذة التجربة', icon: 'flask', keys: [['win-1', 'بداية التدرج (زهري)'], ['win-2', 'نهاية التدرج (بنفسجي)']] }
  ];
  /* نظام التدرج اللوني: كل مجموعة تتدرج بين لونيها، ويمكن إيقافه لتصبح لونًا واحدًا. يُحفظ لكل ثيم على حدة */
  const GRADS = [
    { id: 'bg', title: 'الخلفيات', c: ['bg', 'bg-2'], def: { on: true, type: 'glow', angle: 160 } },
    { id: 'card', title: 'البطاقات', c: ['card', 'card-2'], def: { on: true, angle: 160 } },
    { id: 'screen', title: 'شاشات المختبر', c: ['panel-exp', 'lab-bg-2'], def: { on: false, angle: 160 } },
    { id: 'win', title: 'نافذة التجربة', c: ['win-1', 'win-2'], def: { on: true, angle: 135 } },
    { id: 'btn', title: 'المفاتيح', c: ['btn', 'btn-2'], def: { on: true, angle: 135 } }
  ];
  const FONTS = ['IBM Plex Sans Arabic', 'Readex Pro', 'Tajawal', 'Cairo', 'Almarai'];

  const T = { PALETTES, GROUPS, GRADS, FONTS };
  T.mode = function () {
    const t = S.settings.theme;
    if (t === 'auto') return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
    return t;
  };
  T.colors = function (mode = T.mode()) { return { ...PALETTES[mode], ...(S.settings.colors[mode] || {}) }; };
  T.apply = function () {
    const st = S.settings, root = document.documentElement, mode = T.mode();
    root.dataset.theme = mode;
    const c = T.colors(mode);
    for (const k in c) root.style.setProperty('--' + k, c[k]);
    root.style.setProperty('--font-body', `"${st.fontBody}", "IBM Plex Sans Arabic", Tahoma, sans-serif`);
    root.style.setProperty('--font-head', `"${st.fontHead}", "${st.fontBody}", sans-serif`);
    root.style.setProperty('--fs-scale', st.fsScale);
    root.style.setProperty('--fh-scale', st.fhScale);
    root.style.setProperty('--instr-scale', st.instrScale);
    root.style.setProperty('--motion', st.motion);
    // اللمعة المتحركة على البطاقات
    root.style.setProperty('--sweep-alpha', { off: '0%', light: '6%', medium: '10%', strong: '15%' }[st.sheen] || '6%');
    root.classList.toggle('no-sweep', st.sheen === 'off');
    // التدرجات
    const g = id => T.grad(id, mode), lin = (G, a, b) => G.on ? `linear-gradient(${G.angle}deg, ${a}, ${b})` : a;
    const B = g('bg');
    root.style.setProperty('--bg-grad', !B.on ? c.bg : B.type === 'linear' ? `linear-gradient(${B.angle}deg, ${c.bg}, ${c['bg-2']})`
      : B.type === 'radial' ? `radial-gradient(circle at 50% 30%, ${c['bg-2']}, ${c.bg} 75%)`
      : `radial-gradient(1200px 700px at 85% -10%, ${c['bg-2']}, transparent 70%), radial-gradient(900px 600px at 0% 110%, color-mix(in srgb, ${c['bg-2']} 80%, transparent), transparent 70%), ${c.bg}`);
    root.style.setProperty('--card-grad', lin(g('card'), `color-mix(in srgb, ${c.card} 92%, transparent)`, `color-mix(in srgb, ${c['card-2']} 88%, transparent)`));
    root.style.setProperty('--btn-grad', lin(g('btn'), c.btn, c['btn-2']));
    root.style.setProperty('--win-grad', lin(g('win'), c['win-1'], c['win-2']));
    // كل لوحة تتدرج من لونها إلى «تدرج شاشات المختبر» عند تفعيل التدرج، وإلا فهي بلونها فقط
    const Sc = g('screen'); root.style.setProperty('--screen-angle', Sc.angle);
    root.style.setProperty('--panel-exp-2', Sc.on ? c['lab-bg-2'] : c['panel-exp']); root.style.setProperty('--panel-tools-2', Sc.on ? c['lab-bg-2'] : c['panel-tools']);
    // التحديد حول الأدوات: شدة اللون وشكل الحلقة
    const L = st.lab || {};
    root.style.setProperty('--hl-alpha', L.hlAlpha ?? .75);
    root.style.setProperty('--hl-dash', { dash: '10 8', dot: '.1 11', solid: 'none' }[L.hlShape] || '10 8');
    root.style.setProperty('--hl-cap', L.hlShape === 'dot' ? 'round' : 'butt');
    root.classList.toggle('reduce', !!st.reduceMotion);
    const btn = document.getElementById('btn-theme');
    if (btn) { btn.innerHTML = ''; btn.append(R.U.icon(mode === 'dark' ? 'sun' : 'moon')); }
    document.dispatchEvent(new CustomEvent('rafd:theme'));
  };
  T.grad = function (id, mode = T.mode()) { const d = GRADS.find(x => x.id === id); return { ...d.def, ...((S.settings.gradients || {})[mode] || {})[id] }; };
  T.setGrad = function (id, patch, mode = T.mode()) { const G = S.settings.gradients = S.settings.gradients || {}; G[mode] = G[mode] || {}; G[mode][id] = { ...G[mode][id], ...patch }; S.saveSettings(); T.apply(); };
  T.setColor = function (key, val, mode = T.mode()) { S.settings.colors[mode] = S.settings.colors[mode] || {}; S.settings.colors[mode][key] = val; S.saveSettings(); T.apply(); };
  T.resetGroup = function (gid, mode = T.mode()) { const g = GROUPS.find(x => x.id === gid); const o = S.settings.colors[mode] || {}; g.keys.forEach(([k]) => delete o[k]); S.saveSettings(); T.apply(); };
  T.resetAll = function (mode = T.mode()) { S.settings.colors[mode] = {}; if (S.settings.gradients) S.settings.gradients[mode] = {}; S.saveSettings(); T.apply(); };
  T.toggle = function () { S.settings.theme = T.mode() === 'dark' ? 'light' : 'dark'; S.saveSettings(); T.apply(); };
  T.cssVar = k => getComputedStyle(document.documentElement).getPropertyValue('--' + k).trim();
  matchMedia('(prefers-color-scheme: light)').addEventListener?.('change', () => { if (S.settings.theme === 'auto') T.apply(); });
  R.Theme = T;
})(window.RAFD);
