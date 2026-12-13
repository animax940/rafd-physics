/* المؤثرات الصوتية — مولّدة بـ WebAudio (تعمل دون ملفات) + إمكانية رفع ملف بديل لكل نوع */
(function (R) {
  const S = R.Store;
  let ctx = null, master = null, ambientNode = null;
  const custom = {};   // type -> objectURL
  function ac() {
    if (!ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); master = ctx.createGain(); master.connect(ctx.destination); }
    if (ctx.state === 'suspended') ctx.resume();
    master.gain.value = S.settings.sound.master;
    return ctx;
  }
  function tone({ f = 440, f2 = null, type = 'sine', t = 0.15, v = 0.3, a = 0.005, delay = 0, q = null }) {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain(); const t0 = c.currentTime + delay;
    o.type = type; o.frequency.setValueAtTime(f, t0); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + t);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + a); g.gain.exponentialRampToValueAtTime(0.0008, t0 + t);
    let node = o; if (q) { const fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = q; o.connect(fl); node = fl; }
    node.connect(g); g.connect(master); o.start(t0); o.stop(t0 + t + 0.05);
  }
  function noise({ t = 0.4, v = 0.25, f = 1200, f2 = null, type = 'bandpass', delay = 0, q = 0.8 }) {
    const c = ac(); if (!c) return;
    const len = Math.floor(c.sampleRate * t), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf;
    const fl = c.createBiquadFilter(); fl.type = type; fl.Q.value = q; const t0 = c.currentTime + delay;
    fl.frequency.setValueAtTime(f, t0); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t0 + t);
    const g = c.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(v, t0 + t * 0.3); g.gain.exponentialRampToValueAtTime(0.0008, t0 + t);
    src.connect(fl); fl.connect(g); g.connect(master); src.start(t0); src.stop(t0 + t);
  }
  function crackle(n = 9, spread = 0.5, v = 0.22) { for (let i = 0; i < n; i++) noise({ t: 0.03 + Math.random() * 0.03, v: v * (0.5 + Math.random()), f: 2500 + Math.random() * 4000, type: 'highpass', delay: Math.random() * spread, q: 0.3 }); }

  /* المكتبة: لكل نوع وظيفة واضحة وعدة أصوات قابلة للتبديل */
  const LIB = {
    click: { title: 'النقر', desc: 'عند الضغط على المفاتيح والبطاقات والخيارات — تأكيد خفيف بأن الضغطة سُجّلت.', variants: {
      'tick': { name: 'تكّة', play: () => tone({ f: 1800, t: 0.05, v: 0.12, type: 'square', q: 3000 }) },
      'pop': { name: 'فقاعة', play: () => tone({ f: 500, f2: 900, t: 0.08, v: 0.2 }) },
      'soft': { name: 'ناعم', play: () => tone({ f: 660, t: 0.07, v: 0.12, type: 'triangle' }) } } },
    success: { title: 'الإجابة الصحيحة / الإنجاز', desc: 'عند الإجابة الصحيحة أو إكمال خطوة في التجربة — تعزيز إيجابي.', variants: {
      'chime': { name: 'رنين', play: () => { tone({ f: 880, t: 0.35, v: 0.18 }); tone({ f: 1320, t: 0.45, v: 0.14, delay: 0.09 }); } },
      'arp': { name: 'سُلّم صاعد', play: () => [523, 659, 784, 1047].forEach((f, i) => tone({ f, t: 0.22, v: 0.15, type: 'triangle', delay: i * 0.07 })) },
      'bell': { name: 'جرس', play: () => { tone({ f: 1046, t: 0.8, v: 0.16 }); tone({ f: 2093, t: 0.5, v: 0.06 }); } } } },
    error: { title: 'الإجابة الخاطئة', desc: 'عند إجابة غير صحيحة — تنبيه هادئ غير مزعج يدعو لإعادة المحاولة.', variants: {
      'soft-buzz': { name: 'طنين خفيف', play: () => tone({ f: 220, f2: 160, t: 0.25, v: 0.16, type: 'sawtooth', q: 900 }) },
      'low': { name: 'نغمتان هابطتان', play: () => { tone({ f: 392, t: 0.15, v: 0.15, type: 'triangle' }); tone({ f: 311, t: 0.25, v: 0.15, type: 'triangle', delay: 0.13 }); } },
      'thud': { name: 'ضربة مكتومة', play: () => tone({ f: 140, f2: 70, t: 0.2, v: 0.3 }) } } },
    transition: { title: 'الانتقال السينمائي', desc: 'عند الانتقال بين الشاشات والتجارب — يمنح إحساس الانتقال إلى مشهد جديد.', variants: {
      'whoosh': { name: 'هبّة هواء', play: () => noise({ t: 0.7, v: 0.22, f: 300, f2: 3000, q: 1.2 }) },
      'swell': { name: 'تصاعد', play: () => { tone({ f: 110, f2: 440, t: 1.1, v: 0.12, type: 'sawtooth', q: 1200 }); noise({ t: 1, v: 0.08, f: 800, f2: 4000 }); } },
      'sweep': { name: 'مسح إلكتروني', play: () => tone({ f: 2000, f2: 200, t: 0.6, v: 0.1, type: 'square', q: 2500 }) } } },
    spark: { title: 'الشحنات والشرر', desc: 'أثناء الدلك وظهور الشحنات وعند التجاذب والتنافر — يربط الصوت بالظاهرة الكهربائية.', variants: {
      'crackle': { name: 'طقطقة كهربائية', play: () => crackle(7, 0.3) },
      'zap': { name: 'شرارة', play: () => { tone({ f: 3000, f2: 300, t: 0.12, v: 0.12, type: 'sawtooth' }); crackle(3, 0.1, 0.15); } },
      'fizz': { name: 'أزيز', play: () => noise({ t: 0.25, v: 0.12, f: 6000, type: 'highpass' }) } } },
    step: { title: 'خطوة جديدة / تعليمات', desc: 'عند ظهور خطوة جديدة أو إضاءة التوجيه على أداة — يلفت الانتباه للتعليمات.', variants: {
      'blip': { name: 'نبضة', play: () => { tone({ f: 740, t: 0.1, v: 0.12 }); tone({ f: 988, t: 0.14, v: 0.1, delay: 0.08 }); } },
      'glass': { name: 'زجاجي', play: () => tone({ f: 1567, t: 0.5, v: 0.1 }) },
      'none': { name: 'بدون صوت', play: () => {} } } },
    hint: { title: 'تنبيه التمرير', desc: 'مع نبضات السهم في الشاشات الطويلة — يدل على محتوى في أسفل الشاشة.', variants: {
      'pip': { name: 'نبضة ناعمة', play: () => tone({ f: 620, f2: 880, t: 0.16, v: 0.16 }) },
      'drop': { name: 'قطرة', play: () => tone({ f: 980, f2: 420, t: 0.18, v: 0.15 }) },
      'none': { name: 'بدون صوت', play: () => {} } } },
    ambient: { title: 'الأجواء (خلفية المختبر)', desc: 'صوت خلفية هادئ ومستمر داخل المختبر — اختياري ويمكن إيقافه.', variants: {
      'lab-hum': { name: 'همهمة المختبر', loop: true },
      'pad': { name: 'وسادة هادئة', loop: true } } }
  };

  const A = { LIB };
  A.play = function (type) {
    const st = S.settings.sound; if (!st.sfx || st.master <= 0) return;
    if (custom[type]) { const a = new Audio(custom[type]); a.volume = st.master; a.play().catch(() => {}); return; }
    const choice = st.choice[type]; const lib = LIB[type]; if (!lib) return;
    const v = lib.variants[choice] || Object.values(lib.variants)[0];
    try { ac(); v.play && v.play(); } catch (e) {}
  };
  A.preview = function (type, variant) { const v = LIB[type].variants[variant]; if (type === 'ambient') { A.ambient(true, variant); setTimeout(() => A.ambient(S.settings.sound.ambient && A._inLab), 2500); return; } try { ac(); v.play(); } catch (e) {} };
  A.loadCustom = async function () {
    for (const t in LIB) { const rec = await S.audio.get('sfx:' + t); if (custom[t]) URL.revokeObjectURL(custom[t]); custom[t] = rec ? URL.createObjectURL(rec.blob) : null; }
  };
  A.hasCustom = t => !!custom[t];
  A._inLab = false;
  A.ambient = function (on, variant) {
    const st = S.settings.sound;
    if (ambientNode) { try { ambientNode.stop(); } catch (e) {} ambientNode = null; }
    if (!on) return;
    if (custom.ambient) { const a = new Audio(custom.ambient); a.loop = true; a.volume = st.ambientVol * st.master; a.play().catch(() => {}); ambientNode = { stop: () => a.pause(), el: a }; return; }
    const c = ac(); if (!c) return;
    const kind = variant || st.choice.ambient; const g = c.createGain(); g.gain.value = 0; g.connect(master);
    g.gain.linearRampToValueAtTime(st.ambientVol * 0.25, c.currentTime + 1.5);
    const oscs = [];
    const freqs = kind === 'pad' ? [220, 277, 330] : [60, 120, 180.5];
    freqs.forEach((f, i) => { const o = c.createOscillator(); o.type = kind === 'pad' ? 'sine' : (i ? 'sine' : 'triangle'); o.frequency.value = f; const og = c.createGain(); og.gain.value = 0.3 / (i + 1); o.connect(og); og.connect(g); o.start(); oscs.push(o); });
    ambientNode = { stop: () => { g.gain.linearRampToValueAtTime(0, c.currentTime + 0.4); oscs.forEach(o => o.stop(c.currentTime + 0.5)); } };
  };
  A.setPaused = function (p) { if (ambientNode && ambientNode.el) p ? ambientNode.el.pause() : ambientNode.el.play().catch(() => {}); if (ctx) p ? ctx.suspend() : ctx.resume(); };
  A.unlock = () => ac();
  document.addEventListener('pointerdown', () => ac(), { once: true });
  R.Audio = A;
})(window.RAFD);
