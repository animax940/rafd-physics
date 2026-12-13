/* رسومات أدوات المختبر (SVG) + الرسوم التوضيحية لبطاقات المعرفة */
(function (R) {
  const NS = 'http://www.w3.org/2000/svg';
  function shade(hex, amt) {
    let c = hex.replace('#', ''); if (c.length === 3) c = c.split('').map(x => x + x).join('');
    const n = parseInt(c, 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = v => Math.max(0, Math.min(255, Math.round(amt > 0 ? v + (255 - v) * amt : v * (1 + amt))));
    return '#' + [f(r), f(g), f(b)].map(v => v.toString(16).padStart(2, '0')).join('');
  }
  const U = R.U;
  const LT = { shade, NS };
  LT.el = function (tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs || {}) e.setAttribute(k, attrs[k]); parent && parent.append(e); return e; };

  /* تعريفات عامة للمشهد */
  LT.defs = function () {
    return `<defs>
      <filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
      <filter id="glowF" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="shadowF" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="8" flood-color="#000" flood-opacity=".35"/></filter>
      <linearGradient id="tableG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--lab-table)"/><stop offset="1" style="stop-color:var(--lab-bg)"/></linearGradient>
      <radialGradient id="spot" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <pattern id="woolP" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M2 7c2-4 5-4 7 0s5 4 7 0" fill="none" stroke="#000" stroke-opacity=".14" stroke-width="2"/></pattern>
      <pattern id="knitP" width="12" height="10" patternUnits="userSpaceOnUse"><path d="M0 0l6 8 6-8" fill="none" stroke="#fff" stroke-opacity=".22" stroke-width="2"/></pattern>
      <marker id="arrowM" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker>
    </defs>`;
  };
  // لوحتا المسرح منفصلتان: الأدوات ومنطقة التجربة (بوحدات viewBox ‏1200×640)
  LT.PANELS = { tools: { x: 16, y: 16, w: 400, h: 608 }, exp: { x: 432, y: 16, w: 752, h: 608 } };
  LT.TABLE_Y = 534;   // مستوى قاعدة زجاجة الساعة (بلا أرضية مرسومة)، ومكان كافٍ لاسمها تحتها
  // مركز منطقة الدلك: مرتفعة حتى يبلغ أعلى البالون فيها ما تحت عنوان «منطقة التجربة» بمسافة آمنة
  LT.BENCH_Y = 183;
  LT.scene = function () {
    const { tools: T, exp: E } = LT.PANELS;
    const frame = (P, title, key) => `<rect x="${P.x}" y="${P.y}" width="${P.w}" height="${P.h}" rx="24" fill="none" stroke="url(#panelEdge)" stroke-width="2"/>
      <text x="${P.x + P.w - 26}" y="${P.y + 46}" direction="rtl" text-anchor="start" class="panel-title pt-${key}">${title}</text>
      <path d="M${P.x + 22} ${P.y + 66} H${P.x + P.w - 22}" style="stroke:var(--card-border)" stroke-opacity=".5" stroke-width="1.5"/>`;
    return `${LT.defs()}
      <defs>
        <clipPath id="expClip"><rect x="${E.x}" y="${E.y}" width="${E.w}" height="${E.h}" rx="24"/></clipPath>
        <!-- خلفية كل لوحة من الإعدادات (الألوان ← شاشات المختبر)، وتدرّجها من «نظام التدرج اللوني» -->
        <linearGradient id="toolsG" class="screen-grad"><stop offset="0" style="stop-color:var(--panel-tools)"/><stop offset="1" style="stop-color:var(--panel-tools-2)"/></linearGradient>
        <linearGradient id="expG" class="screen-grad"><stop offset="0" style="stop-color:var(--panel-exp)"/><stop offset="1" style="stop-color:var(--panel-exp-2)"/></linearGradient>
        <radialGradient id="hlGlowG"><stop offset="0" style="stop-color:var(--lab-highlight)" stop-opacity=".95"/><stop offset=".55" style="stop-color:var(--lab-highlight)" stop-opacity=".45"/><stop offset="1" style="stop-color:var(--lab-highlight)" stop-opacity="0"/></radialGradient>
        <!-- رمادي حجري موحّد للأدوات غير المفعّلة: الداكن والفاتح يصبحان درجات رمادي متقاربة -->
        <filter id="stoneF" color-interpolation-filters="sRGB"><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncR type="linear" slope=".34" intercept=".42"/><feFuncG type="linear" slope=".34" intercept=".43"/><feFuncB type="linear" slope=".34" intercept=".46"/></feComponentTransfer></filter>
        <linearGradient id="panelEdge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--glow)" stop-opacity=".75"/><stop offset=".5" style="stop-color:var(--card-border)" stop-opacity=".35"/><stop offset="1" style="stop-color:var(--glow-2)" stop-opacity=".75"/></linearGradient>
      </defs>
      <rect x="${T.x}" y="${T.y}" width="${T.w}" height="${T.h}" rx="24" fill="url(#toolsG)"/>
      <rect x="${E.x}" y="${E.y}" width="${E.w}" height="${E.h}" rx="24" fill="url(#expG)"/>
      <g clip-path="url(#expClip)">
        <ellipse cx="${E.x + E.w * .55}" cy="${E.y + 260}" rx="430" ry="280" fill="url(#spot)"/>
        <!-- بلا أرضية: منطقة التجربة كاملة من الأعلى إلى الأسفل -->
        <g class="grid" opacity=".06" stroke="currentColor" style="color:var(--text)">${Array.from({ length: 16 }, (_, i) => `<line x1="${E.x + i * 50}" y1="${E.y}" x2="${E.x + i * 50}" y2="${E.y + E.h}"/>`).join('')}${Array.from({ length: 13 }, (_, i) => `<line x1="${E.x}" y1="${E.y + i * 50}" x2="${E.x + E.w}" y2="${E.y + i * 50}"/>`).join('')}</g>
      </g>
      ${frame(T, 'الأدوات', 'tools')}${frame(E, 'منطقة التجربة', 'exp')}
      <g class="zone-bench" opacity="0"><rect x="${E.x + E.w / 2 - 250}" y="${LT.BENCH_Y - 95}" width="500" height="190" rx="28" fill="none" style="stroke:var(--lab-highlight)" stroke-opacity=".4" stroke-dasharray="4 8"/><text x="${E.x + E.w / 2 + 234}" y="${LT.BENCH_Y - 65}" direction="rtl" text-anchor="start" class="tool-label">منطقة الدلك</text></g>
      <g class="fx-back"></g><g class="hl-back"></g><g class="tools"></g><g class="fx"></g><g class="hl-layer"></g><g class="hand-layer"></g>`;
  };

  /* -------- الأدوات -------- */
  LT.toolSVG = function (id, t) {
    const c = t.color || '#888', d1 = shade(c, .35), d2 = shade(c, -.35), gid = 'gr-' + id;
    switch (t.kind) {
      case 'rod': {
        const glass = t.material === 'glass';
        return `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${d1}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${d2}"/></linearGradient></defs>
          <g filter="url(#shadowF)"><rect x="-150" y="-12" width="300" height="24" rx="12" fill="url(#${gid})" ${glass ? `fill-opacity=".55" stroke="${d1}" stroke-width="1.5"` : ''}/></g>
          <rect x="-140" y="-8" width="280" height="5" rx="2.5" fill="#fff" opacity="${glass ? .7 : .22}"/>
          ${glass ? `<rect x="-146" y="4" width="292" height="3" rx="1.5" fill="#fff" opacity=".35"/>` : ''}
          <rect x="-150" y="-12" width="300" height="24" rx="12" fill="transparent" class="hit"/>`;
      }
      case 'cloth': {
        const pat = t.material === 'wool' ? 'woolP' : t.material === 'cotton' ? 'knitP' : null;
        return `<defs><linearGradient id="${gid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${d1}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${d2}"/></linearGradient></defs>
          <g filter="url(#shadowF)"><path d="M-66 -38 C-40 -50 30 -30 66 -42 C72 -10 62 20 68 40 C30 50 -20 34 -66 44 C-72 10 -60 -12 -66 -38Z" fill="url(#${gid})"/></g>
          ${pat ? `<path d="M-66 -38 C-40 -50 30 -30 66 -42 C72 -10 62 20 68 40 C30 50 -20 34 -66 44 C-72 10 -60 -12 -66 -38Z" fill="url(#${pat})"/>` : `<path d="M-50 -20 C-10 -34 20 10 56 -8" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="5" stroke-linecap="round"/>`}
          <path d="M-60 30 C-20 22 20 38 60 28" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="3"/>`;
      }
      case 'watchglass':
        return `<ellipse cx="0" cy="2" rx="80" ry="9" fill="#000" opacity=".3"/>
          <path d="M-74 0 C-62 -52 62 -52 74 0 Z" fill="${c}" fill-opacity=".28" stroke="${d1}" stroke-width="2"/>
          <path d="M-52 -14 C-40 -36 -10 -40 6 -38" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="4" stroke-linecap="round"/>
          <circle cx="0" cy="-39" r="4" fill="#fff" opacity=".8"/>`;
      case 'balloon':
        return `<defs><radialGradient id="${gid}" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="${d1}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${d2}"/></radialGradient></defs>
          <path class="string" d="M0 0 C 10 30 -12 60 4 96" fill="none" stroke="${d1}" stroke-opacity=".8" stroke-width="2"/>
          <g class="bal" style="transform-origin:0px 0px">
            <g filter="url(#shadowF)"><ellipse cx="0" cy="-70" rx="56" ry="68" fill="url(#${gid})"/></g>
            <ellipse cx="-20" cy="-98" rx="13" ry="22" fill="#fff" opacity=".4" transform="rotate(-25 -20 -98)"/>
            <path d="M-8 0 L8 0 L0 -6Z" fill="${d2}"/>
          </g>`;
    }
    return '';
  };
  // أسماء الأدوات تحت دائرة التحديد حولها حتى لا تتقاطع معها
  LT.toolLabelY = { rod: 60, cloth: 86, watchglass: 60, balloon: 116 };
  LT.MOUNT_LABEL_Y = -52;   // اسم الساق الموضوعة على زجاجة الساعة: فوق دائرة التحديد

  /* أيقونة صغيرة للأداة في بطاقة السيناريو */
  LT.thumb = function (id, t) {
    const vb = { rod: '-160 -30 320 60', cloth: '-80 -60 160 120', watchglass: '-90 -60 180 80', balloon: '-70 -150 140 260' }[t.kind];
    return `<svg viewBox="${vb}">${LT.defs()}${LT.toolSVG('th-' + id, t)}</svg>`;
  };

  /* المؤشر التوضيحي (يد إرشادية) */
  LT.hand = function () {
    return `<g class="ghost-hand"><circle r="26" fill="#fff" fill-opacity=".14" stroke="#fff" stroke-opacity=".8" stroke-width="2.5"/><circle r="8" fill="#fff"/>
      <path d="M8 10 l14 22 l6 -9 l10 -2 z" fill="#fff" stroke="#000" stroke-opacity=".3" stroke-width="1.5"/></g>`;
  };

  /* -------- رسوم بطاقات المعرفة -------- */
  /* مشهد التمهيد: صورة واقعية لسيارة مسرعة ليلًا (مولّدة بنموذج Gemini «Nano Banana Pro») في طبقة واحدة دون فصل،
     وفوقها بإحداثيات الصورة نفسها (1584×672): إضاءة المصابيح، ولمعة تعبر جسم السيارة، وإلكترونات تنساب على سطحها
     مع اتجاه الهواء، وشرارة عند مقبض الباب. العمق: يميل المشهد مع المؤشر وتتحرك الطبقة الأمامية (خطوط السرعة) أكثر منه. */
  const CAR_BODY = '632,318 688,278 755,244 825,236 905,240 1000,268 1090,305 1225,330 1300,358 1320,385 1322,440 1300,478 1080,505 1010,518 950,478 720,455 675,462 640,435 622,385';
  const CAR_FLOW = [   // خطوط السطح من المقدمة إلى المؤخرة: [المسار، عدد الإلكترونات، مدة الدورة]
    ['M1088 309C1010 277 955 254 905 248C860 243 800 244 756 252C722 259 702 271 690 284C674 298 654 310 636 323', 4, 4.6],
    ['M1298 358C1250 340 1195 326 1140 317C1110 312 1095 309 1080 308', 2, 2.4],
    ['M1082 364C1000 352 900 336 800 326C740 321 680 318 636 323', 4, 4.2],
    ['M950 395C880 388 800 382 740 378C705 376 685 375 668 374', 3, 3.4],
    ['M958 455C880 442 800 430 742 421C716 417 702 414 690 413', 3, 3.1]
  ];
  function carScene() {
    const still = U.reduced();   // تقليل الحركة: الإلكترونات ثابتة على السطح دون انسياب
    const anim = (s) => still ? '' : s;
    const electron = `<circle r="10" style="fill:var(--particle-neg)"/><path d="M-5 0h10" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`;
    const flow = CAR_FLOW.map(([d, n, dur], k) => `<path d="${d}" class="cs-wire" style="animation-duration:${(dur * .55).toFixed(2)}s"/>` +
      Array.from({ length: n }, (_, i) => {
        if (still) {   // نقاط نهايات المنحنيات موزعة على الخط
          const nums = d.match(/\d+/g).map(Number), ends = [];
          for (let j = 0; j < nums.length; j += j ? 6 : 2) ends.push(j ? [nums[j + 4], nums[j + 5]] : [nums[0], nums[1]]);
          const [x, y] = ends[Math.min(ends.length - 1, Math.round((i + .5) / n * (ends.length - 1)))];
          return `<g transform="translate(${x} ${y})" filter="url(#csGlow)">${electron}</g>`;
        }
        const b = `-${(dur * i / n).toFixed(2)}s`;
        return `<g filter="url(#csGlow)">${electron}<animateMotion dur="${dur}s" begin="${b}" repeatCount="indefinite" path="${d}"/>
          <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;.12;.85;1" dur="${dur}s" begin="${b}" repeatCount="indefinite"/></g>`;
      }).join('')).join('');
    return `<div class="car-scene" role="img" aria-label="سيارة مسرعة ليلًا بمصابيح مضاءة، تنساب على سطحها شحنات كهربائية سالبة بسبب احتكاكها بالهواء">
      <div class="cs-stage">
        <img class="cs-photo" src="img/figures/car-speed.webp" alt="" draggable="false">
        <svg class="cs-fx" viewBox="0 0 1584 672" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs>
            <filter id="csGlow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
            <filter id="csSoft" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="14"/></filter>
            <radialGradient id="csFlare"><stop offset="0" stop-color="#fff"/><stop offset=".25" stop-color="#e4f6ff" stop-opacity=".95"/><stop offset=".55" stop-color="#6fd3ff" stop-opacity=".35"/><stop offset="1" stop-color="#3aa8ff" stop-opacity="0"/></radialGradient>
            <radialGradient id="csTail"><stop offset="0" stop-color="#ffd0d0"/><stop offset=".4" stop-color="#ff3048" stop-opacity=".7"/><stop offset="1" stop-color="#ff1030" stop-opacity="0"/></radialGradient>
            <linearGradient id="csBeam" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#eaf8ff" stop-opacity=".75"/><stop offset=".35" stop-color="#8fdcff" stop-opacity=".3"/><stop offset="1" stop-color="#4ab4ff" stop-opacity="0"/></linearGradient>
            <linearGradient id="csStreak" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5cc8ff" stop-opacity="0"/><stop offset=".5" stop-color="#e8f8ff"/><stop offset="1" stop-color="#5cc8ff" stop-opacity="0"/></linearGradient>
            <linearGradient id="csSweep" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
            <clipPath id="csBody"><polygon points="${CAR_BODY}"/></clipPath>
          </defs>
          <g class="cs-light">
            <polygon points="1188,370 1584,236 1584,600 1196,400" fill="url(#csBeam)" filter="url(#csSoft)">${anim('<animate attributeName="opacity" values=".8;1;.85;.95;.8" dur="3.2s" repeatCount="indefinite"/>')}</polygon>
            <polygon points="1160,450 1584,452 1584,610 1166,466" fill="url(#csBeam)" filter="url(#csSoft)" opacity=".7"/>
            <circle cx="1152" cy="383" r="120" fill="url(#csFlare)" opacity=".32">${anim('<animate attributeName="opacity" values=".26;.4;.3;.26" dur="2.8s" repeatCount="indefinite"/>')}</circle>
            <ellipse cx="1170" cy="383" rx="170" ry="3.5" fill="url(#csStreak)" opacity=".85">${anim('<animate attributeName="rx" values="140;200;160;140" dur="2.6s" repeatCount="indefinite"/>')}</ellipse>
            <circle cx="1152" cy="383" r="44" fill="url(#csFlare)">${anim('<animate attributeName="r" values="38;52;42;48;38" dur="2.2s" repeatCount="indefinite"/>')}</circle>
            <circle cx="1145" cy="456" r="26" fill="url(#csFlare)" opacity=".9">${anim('<animate attributeName="r" values="22;30;24;22" dur="1.9s" repeatCount="indefinite"/>')}</circle>
            <circle cx="630" cy="324" r="18" fill="url(#csTail)">${anim('<animate attributeName="opacity" values=".6;1;.7;.6" dur="2.4s" repeatCount="indefinite"/>')}</circle>
            <g clip-path="url(#csBody)" class="cs-sweep"><rect x="0" y="200" width="150" height="340" fill="url(#csSweep)" transform="skewX(-18)">${anim('<animate attributeName="x" values="560;1500" dur="4.8s" repeatCount="indefinite"/>')}</rect></g>
          </g>
          <g class="cs-charges">${flow}</g>
          <g class="cs-spark" transform="translate(786 334)">
            <circle r="26" fill="url(#csFlare)" opacity="0">${anim('<animate attributeName="opacity" values="0;0;1;.2;.9;0" keyTimes="0;.8;.83;.87;.9;1" dur="3.6s" repeatCount="indefinite"/>')}</circle>
            <path d="M-14 -16l10 10-7 3 12 13" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" opacity="0" filter="url(#csGlow)">${anim('<animate attributeName="opacity" values="0;0;1;0;1;0" keyTimes="0;.8;.83;.86;.89;1" dur="3.6s" repeatCount="indefinite"/>')}</path>
          </g>
        </svg>
      </div>
      <div class="cs-front" aria-hidden="true">${still ? '' : Array.from({ length: 7 }, (_, i) => `<i style="top:${[14, 22, 71, 78, 86, 31, 92][i]}%;animation-duration:${[1.1, 1.6, .9, 1.3, .8, 2, 1.05][i]}s;animation-delay:-${(i * .37).toFixed(2)}s;width:${[18, 12, 26, 16, 30, 10, 22][i]}%"></i>`).join('')}</div>
    </div>`;
  }
  // يتبع المؤشرَ داخل المشهد ليميل قليلًا (منظور ثلاثي الأبعاد)، ويعود إلى وضعه عند خروج المؤشر
  let tilted = null;
  document.addEventListener('pointermove', e => {
    const sc = e.target.closest && e.target.closest('.car-scene');
    if (tilted && tilted !== sc) { tilted.style.removeProperty('--px'); tilted.style.removeProperty('--py'); tilted = null; }
    if (!sc || U.reduced()) return;
    const r = sc.getBoundingClientRect();
    sc.style.setProperty('--px', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3));
    sc.style.setProperty('--py', ((e.clientY - r.top) / r.height * 2 - 1).toFixed(3));
    tilted = sc;
  }, { passive: true });

  R.Figures = {
    car: carScene,
    charges: () => {
      // الكرة وعلامتها داخل مجموعة واحدة متحركة حتى تبقى العلامة في مركز الكرة
      const ball = (x, fill, sign, dx) => `<g transform="translate(${x} 0)"><g>
            <animateTransform attributeName="transform" type="translate" values="0 0;${dx} 0;0 0" dur="2.4s" repeatCount="indefinite"/>
            <circle r="42" style="fill:var(${fill})" opacity=".85"/><text y="${sign === '+' ? 14 : 12}" font-size="44" fill="#fff">${sign}</text></g></g>`;
      return `<svg viewBox="0 0 800 300" role="img" aria-label="الشحنات المتشابهة تتنافر والمختلفة تتجاذب">
      <g font-family="Readex Pro, sans-serif" text-anchor="middle">
        <g transform="translate(200 130)">
          ${ball(-70, '--particle-pos', '+', -14)}${ball(70, '--particle-pos', '+', 14)}
          <path d="M-84 -62 h-34" style="stroke:var(--warn)" stroke-width="5" marker-end="url(#ah)"/><path d="M84 -62 h34" style="stroke:var(--warn)" stroke-width="5" marker-end="url(#ah)"/>
          <text y="105" font-size="26" style="fill:var(--heading)">متشابهة ← تتنافر</text>
        </g>
        <g transform="translate(600 130)">
          ${ball(-70, '--particle-pos', '+', 14)}${ball(70, '--particle-neg', '−', -14)}
          <path d="M-118 -62 h34" style="stroke:var(--ok)" stroke-width="5" marker-end="url(#ah)"/><path d="M118 -62 h-34" style="stroke:var(--ok)" stroke-width="5" marker-end="url(#ah)"/>
          <text y="105" font-size="26" style="fill:var(--heading)">مختلفة ← تتجاذب</text>
        </g>
      </g>
      <defs><marker id="ah" viewBox="0 0 10 10" refX="6" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>
    </svg>`;
    },
    /* رسوم أسئلة «التفسير والاستنتاج»: تعرض معطيات السؤال فقط ولا تُظهر النتيجة (لا أسهم ولا كلمات تجاذب/تنافر) */
    // سؤال 1-1: كرتا بوليسترين موجبتان معلّقتان متجاورتين
    polyBalls: () => {
      const sym = (x, y) => `<g transform="translate(${x} ${y})"><circle r="10" style="fill:var(--particle-pos)"/><path d="M-5 0H5M0 -5V5" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></g>`;
      const ball = cx => `<line x1="${cx}" y1="52" x2="${cx}" y2="182" style="stroke:var(--text-2)" stroke-width="2.5"/>
        <circle cx="${cx}" cy="216" r="36" fill="url(#polyG)"/>${sym(cx - 13, 205)}${sym(cx + 13, 205)}${sym(cx, 228)}`;
      return `<svg viewBox="0 0 800 300" role="img" aria-label="كرتان من البوليسترين مشحونتان بشحنة موجبة معلّقتان إحداهما قرب الأخرى">
      <defs><radialGradient id="polyG" cx=".38" cy=".32"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#e3e8f2"/><stop offset="1" stop-color="#b9c2d4"/></radialGradient></defs>
      <rect x="250" y="38" width="300" height="14" rx="7" style="fill:var(--text-2)" opacity=".7"/>
      ${ball(358)}${ball(442)}
      <text x="400" y="132" text-anchor="middle" font-family="Readex Pro, sans-serif" font-size="58" font-weight="700" style="fill:var(--lab-highlight)">؟<animate attributeName="opacity" values=".35;1;.35" dur="1.8s" repeatCount="indefinite"/></text>
      <text x="400" y="290" text-anchor="middle" font-family="Readex Pro, sans-serif" font-size="24" style="fill:var(--heading)">كرتان من البوليسترين مشحونتان بشحنة موجبة</text>
    </svg>`;
    },
    // سؤال 1-2: ساق أبونايت سالبة بعد دلكها، وقطعة الصوف مجهولة الشحنة
    woolRod: () => {
      const neg = (x, y) => `<g transform="translate(${x} ${y})"><circle r="11" style="fill:var(--particle-neg)"/><path d="M-5.5 0H5.5" stroke="#fff" stroke-width="2.8" stroke-linecap="round"/></g>`;
      const unk = (x, y) => `<g transform="translate(${x} ${y})"><circle r="15" fill="none" stroke="#fff" stroke-width="2" stroke-dasharray="4 4" opacity=".9"/><text y="8" text-anchor="middle" font-size="22" font-weight="700" fill="#fff">؟</text></g>`;
      return `<svg viewBox="0 0 800 300" role="img" aria-label="ساق أبونايت سالبة الشحنة بعد دلكها بقطعة صوف مجهولة الشحنة">
      <g font-family="Readex Pro, sans-serif">
        <rect x="90" y="118" width="360" height="40" rx="20" fill="#2b2f3a"/><rect x="104" y="124" width="332" height="8" rx="4" fill="#fff" opacity=".14"/>
        ${[0, 1, 2, 3, 4, 5].map(i => neg(128 + i * 57, 138)).join('')}
        <text x="270" y="210" text-anchor="middle" font-size="24" style="fill:var(--heading)">ساق أبونايت (شحنتها سالبة)</text>
        <path d="M528 82 C580 70 660 74 712 88 C724 130 722 176 708 206 C650 220 580 218 530 204 C516 166 516 120 528 82 Z" fill="#d9b98a"/>
        <path d="M540 110 C590 100 650 104 700 116 M538 150 C590 140 650 146 704 156 M540 186 C590 178 650 182 700 190" fill="none" stroke="#a8875a" stroke-width="2" opacity=".55"/>
        ${[[572, 120], [622, 116], [672, 124], [578, 170], [628, 168], [676, 174]].map(([x, y]) => unk(x, y)).join('')}
        <text x="620" y="252" text-anchor="middle" font-size="24" style="fill:var(--heading)">قطعة الصوف</text>
      </g>
    </svg>`;
    },
    // سؤال 1-3: مشط بلاستيكي فوق شعر جاف تتباعد شعراته بعد التمشيط
    combHair: () => {
      const strands = [-4, -3, -2, -1, 0, 1, 2, 3, 4].map(k => {
        const bx = 400 + k * 16, tx = 400 + k * 44, ty = 128 + Math.abs(k) * 10;
        return `<path d="M${bx} 262 C${bx + k * 4} 220 ${tx - k * 6} 170 ${tx} ${ty}" fill="none" stroke="#c4935f" stroke-width="4" stroke-linecap="round"/>`;
      }).join('');
      return `<svg viewBox="0 0 800 300" role="img" aria-label="مشط بلاستيكي فوق شعر جاف تتباعد شعراته بعد التمشيط">
      <g font-family="Readex Pro, sans-serif">
        <rect x="250" y="40" width="300" height="26" rx="8" style="fill:var(--anim-1)" opacity=".95"/>
        ${Array.from({ length: 24 }, (_, i) => `<rect x="${258 + i * 12}" y="62" width="6" height="34" rx="3" style="fill:var(--anim-1)" opacity=".95"/>`).join('')}
        <text x="672" y="64" text-anchor="middle" font-size="24" style="fill:var(--heading)">مشط بلاستيكي</text>
        <path d="M300 300 C300 262 340 244 400 244 C460 244 500 262 500 300 Z" fill="#6b4a2f" opacity=".85"/>
        ${strands}
        <text x="220" y="250" text-anchor="middle" font-size="24" style="fill:var(--heading)">شعر جاف</text>
      </g>
    </svg>`;
    },
    /* رسوم «التطبيق: تمرين 1-1» (كتاب النشاط ص15) */
    // الجزئية (أ): سالم يدلك ساقًا بلاستيكية بقطعة صوف (حركة الدلك فقط، دون شحنات تكشف الإجابة)
    salemRub: () => `<svg viewBox="0 0 800 300" role="img" aria-label="ساق بلاستيكية تُدلك بقطعة من الصوف">
      <defs><linearGradient id="plasG1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9eefb"/><stop offset=".5" stop-color="#5fb7d9"/><stop offset="1" stop-color="#2f86ad"/></linearGradient></defs>
      <g font-family="Readex Pro, sans-serif" text-anchor="middle">
        <rect x="110" y="126" width="580" height="38" rx="19" fill="url(#plasG1)"/><rect x="126" y="132" width="548" height="7" rx="3.5" fill="#fff" opacity=".35"/>
        <g><animateTransform attributeName="transform" type="translate" values="0 0;46 0;0 0;-46 0;0 0" dur="1.8s" repeatCount="indefinite"/>
          <path d="M352 92 C394 80 466 82 504 96 C518 128 516 166 502 198 C458 210 396 208 354 196 C340 160 340 124 352 92 Z" fill="#d9b98a"/>
          <path d="M362 118 C400 110 460 112 494 120 M360 150 C400 142 460 146 498 152 M362 180 C400 174 458 176 494 182" fill="none" stroke="#a8875a" stroke-width="2" opacity=".6"/>
          <path d="M326 108 q-16 37 0 74 M534 108 q16 37 0 74" fill="none" style="stroke:var(--text-2)" stroke-width="3" stroke-linecap="round" opacity=".7"/></g>
        <text x="190" y="214" font-size="24" style="fill:var(--heading)">ساق بلاستيكية</text>
        <text x="428" y="250" font-size="24" style="fill:var(--heading)">قطعة صوف</text>
      </g>
    </svg>`,
    // الجزئية (ب): ساق بلاستيكية معلّقة من منتصفها بخيط، وقطعة القماش قرب طرفها المدلوك
    hangRod: () => `<svg viewBox="0 0 800 300" role="img" aria-label="ساق بلاستيكية معلّقة من منتصفها بخيط وقطعة قماش قرب طرفها">
      <defs><linearGradient id="plasG2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9eefb"/><stop offset=".5" stop-color="#5fb7d9"/><stop offset="1" stop-color="#2f86ad"/></linearGradient></defs>
      <g font-family="Readex Pro, sans-serif" text-anchor="middle">
        <rect x="290" y="18" width="220" height="12" rx="6" style="fill:var(--text-2)" opacity=".7"/>
        <line x1="400" y1="30" x2="400" y2="132" style="stroke:var(--text-2)" stroke-width="2.5"/>
        <rect x="190" y="142" width="420" height="30" rx="15" fill="url(#plasG2)"/><rect x="204" y="147" width="392" height="6" rx="3" fill="#fff" opacity=".35"/>
        <path d="M382 132 H418 V180 H382 Z" fill="none" stroke="#eee6d2" stroke-width="3.5" stroke-linejoin="round"/>
        <path d="M652 104 C690 94 740 98 768 110 C778 140 776 178 764 204 C726 214 684 212 654 200 C642 168 642 132 652 104 Z" fill="#d9b98a"/>
        <path d="M660 130 C696 122 738 126 764 134 M658 162 C696 156 738 158 766 166" fill="none" stroke="#a8875a" stroke-width="2" opacity=".6"/>
        <text x="448" y="88" font-size="22" style="fill:var(--text-2)">خيط</text>
        <text x="400" y="222" font-size="24" style="fill:var(--heading)">ساق بلاستيكية معلّقة من منتصفها</text>
        <text x="710" y="246" font-size="24" style="fill:var(--heading)">قطعة القماش</text>
      </g>
    </svg>`
  };
  R.LabTools = LT;
})(window.RAFD);
