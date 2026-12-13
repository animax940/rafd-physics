/* التعليق الصوتي المتزامن
   ترتيب المصادر لكل مقطع: ملف مرفوع من الإعدادات (IndexedDB) ← ملف في مجلد البرنامج audio/narration/<key>.mp3
   (ينتقل مع البرنامج إلى أي جهاز ولا يحتاج مفتاحًا)
   ← قارئ المتصفح العربي (اختياري) ← توقيت قراءة تقديري (نص مقروء فقط).
   يبلّغ عن نسبة التقدم (0..1) لتتزامن الحركة والإضاءة مع الكلام. */
(function (R) {
  const S = R.Store, U = R.U;
  let cur = null;   // الجلسة الحالية
  const fileCache = {};

  /* ---- تزامن الكلمات مع الصوت ----
     تُقسَّم الجملة إلى كلمات، وزن كل كلمة بعدد حروفها، وبعد علامات الترقيم وقفة.
     مع الملف الصوتي يُحلَّل الصوت نفسه لمعرفة مقاطع الكلام وفترات الصمت، فتتوقف الإضاءة حين يتوقف الصوت
     وتُربط وقفات الصوت بعلامات الترقيم القريبة منها. ومع قارئ المتصفح تُستخدم حدود الكلمات التي يعلنها. */
  N_tokens.cache = {};
  function N_tokens(text) {
    if (N_tokens.cache[text]) return N_tokens.cache[text];
    let pos = 0;
    return N_tokens.cache[text] = text.split(/\s+/).filter(Boolean).map(t => {
      const start = text.indexOf(t, pos); pos = start + t.length;
      const letters = t.replace(/[ً-ٰٟـ]/g, '').replace(/[^\p{L}\p{N}]/gu, '').length;
      const p = /[.!?؟:؛…]$/.test(t) ? 6 : /[،,]$/.test(t) ? 3.5 : /^[—–-]$/.test(t) ? 2.5 : 0;
      return { t, start, end: pos, w: letters + 1.5, p };
    });
  }
  // x: الموضع على محور الأوزان ← { i: الكلمة الحالية، f: نسبة ما قُرئ منها }
  function locate(T, x, withPauses) {
    let acc = 0;
    for (let i = 0; i < T.length; i++) {
      if (x < acc) return { i, f: 0 };
      if (x < acc + T[i].w) return { i, f: (x - acc) / T[i].w };
      acc += T[i].w + (withPauses ? T[i].p : 0);
    }
    return { i: T.length, f: 0 };
  }
  const total = (T, withPauses) => T.reduce((a, t) => a + t.w + (withPauses ? t.p : 0), 0);

  // تحليل الملف الصوتي: مقاطع الكلام بين فترات الصمت (بالثواني)
  const segCache = {};
  function analyse(src) {
    if (segCache[src]) return segCache[src];
    const AC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!AC || location.protocol === 'file:') return Promise.resolve(null);
    return segCache[src] = fetch(src).then(r => r.arrayBuffer()).then(buf => new AC(1, 1, 44100).decodeAudioData(buf)).then(ab => {
      const d = ab.getChannelData(0), hop = Math.round(ab.sampleRate * .02), rms = [];
      for (let i = 0; i + hop <= d.length; i += hop) { let s = 0; for (let j = i; j < i + hop; j++) s += d[j] * d[j]; rms.push(Math.sqrt(s / hop)); }
      const sorted = rms.slice().sort((a, b) => a - b), thr = Math.max(.006, (sorted[Math.floor(sorted.length * .95)] || 0) * .12);
      const segs = []; let st = -1, gap = 0;   // فجوات أقصر من 160ms لا تُعدّ وقفة
      rms.forEach((v, k) => { if (v > thr) { if (st < 0) st = k; gap = 0; } else if (st >= 0 && ++gap * 20 >= 160) { segs.push([st * .02, (k - gap + 1) * .02]); st = -1; gap = 0; } });
      if (st >= 0) segs.push([st * .02, (rms.length - gap) * .02]);
      return segs.filter(s => s[1] - s[0] > .06);
    }).catch(() => null);
  }
  // يربط محور «زمن الكلام» بمحور النص، ويثبّت وقفات الصوت على علامات الترقيم القريبة منها
  function buildMap(T, segs) {
    const tot = segs.reduce((a, [x, y]) => a + y - x, 0), W = total(T, false); if (!tot || !W) return null;
    const P = []; let acc = 0; segs.forEach(([a, b], k) => { acc += b - a; if (k < segs.length - 1) P.push(acc / tot); });
    const pts = [[0, 0]]; let from = 0; acc = 0;
    T.forEach((t, k) => {
      acc += t.w; if (!t.p || k === T.length - 1) return;
      const q = acc / W; let best = -1, bd = .15;
      for (let j = from; j < P.length; j++) { const dd = Math.abs(P[j] - q); if (dd < bd) { bd = dd; best = j; } }
      if (best >= 0) { pts.push([P[best], q]); from = best + 1; }
    });
    pts.push([1, 1]);
    return { segs, tot, pts, W };
  }
  function mapTime(m, t) {
    let done = 0; for (const [a, b] of m.segs) { if (t >= b) done += b - a; else if (t > a) done += t - a; }
    const v = done / m.tot;
    for (let k = 1; k < m.pts.length; k++) { const [v0, f0] = m.pts[k - 1], [v1, f1] = m.pts[k]; if (v <= v1) return f0 + (f1 - f0) * (v1 > v0 ? (v - v0) / (v1 - v0) : 1); }
    return 1;
  }
  function wordPos(s, prog, now) {
    const T = s.tok;
    if (prog >= 1) return { i: T.length, f: 0 };
    if (s.mode === 'tts' && s.bChar != null) {   // حدود الكلمات من قارئ المتصفح
      let i = T.findIndex(t => t.end > s.bChar); if (i < 0) i = T.length - 1;
      return { i, f: Math.min(1, (now - s.bAt) / (T[i].w * 72 / (S.settings.narration.rate || 1))) };
    }
    if (s.mode === 'audio' && s.map && s.audio) return locate(T, mapTime(s.map, s.audio.currentTime) * s.map.W, false);
    return locate(T, prog * total(T, true), true);
  }

  function estimateMs(text) { const rate = S.settings.narration.rate || 1; return Math.max(1600, (total(N_tokens(text), true) - N_tokens(text).length * 1.5) * 72 / rate + 600 / rate); }

  function tryFolderFile(key) {
    if (key in fileCache) return Promise.resolve(fileCache[key]);
    // الأصوات المسجّلة في قائمة المجلد (manifest.js) تُستخدم مباشرة؛ وغيرها (ملفات وُضعت يدويًا) يُبحث عنها بالامتدادات
    const m = window.RAFD_NARR && window.RAFD_NARR[key];
    if (m) return Promise.resolve(fileCache[key] = `audio/narration/${key}.${typeof m === 'string' ? m : m.ext}`);
    return new Promise(res => {
      const exts = ['mp3', 'm4a', 'ogg', 'wav']; let i = 0;
      const next = () => {
        if (i >= exts.length) { fileCache[key] = null; return res(null); }
        const src = `audio/narration/${key}.${exts[i++]}`; const a = new Audio();
        let done = false; const t = setTimeout(() => { if (!done) { done = true; next(); } }, 900);
        a.oncanplaythrough = () => { if (done) return; done = true; clearTimeout(t); fileCache[key] = src; res(src); };
        a.onerror = () => { if (done) return; done = true; clearTimeout(t); next(); };
        a.preload = 'auto'; a.src = src; a.load();
      };
      if (location.protocol === 'about:') return res(null);
      next();
    });
  }
  function arabicVoice() {
    const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    return vs.find(v => /^ar(-|_)?(OM|SA|AE)/i.test(v.lang)) || vs.find(v => /^ar/i.test(v.lang)) || null;
  }

  const N = {};
  /** @returns Promise<'ended'|'stopped'|'skipped'> */
  N.play = function (key, text, onProgress) {
    N.stop(); text = N.textFor(key, text);
    const st = S.settings.narration;
    const sess = { key, text, onProgress, paused: false, elapsed: 0, dur: estimateMs(text), mode: 'timer', raf: 0, last: 0, audio: null, tok: N_tokens(text) };
    cur = sess;
    const p = new Promise(async (resolve) => {
      sess.resolve = (r) => { if (sess.done) return; sess.done = true; cancelAnimationFrame(sess.raf); onProgress && onProgress(1, wordPos(sess, 1)); if (cur === sess) cur = null; resolve(r); };
      if (!st.enabled) { sess.mode = 'timer'; }
      else {
        let src = null;
        const rec = await S.audio.get('narr:' + key);
        if (sess.done) return;
        if (rec) src = URL.createObjectURL(rec.blob);
        else src = await tryFolderFile(key);
        if (sess.done) return;
        if (src) {
          sess.mode = 'audio'; const a = new Audio(src); a.volume = st.volume; a.playbackRate = st.rate || 1; sess.audio = a;
          analyse(src).then(segs => { if (segs && segs.length) sess.map = buildMap(sess.tok, segs); });
          a.onended = () => sess.resolve('ended');
          a.onerror = () => { sess.mode = 'timer'; };
          try { await a.play(); } catch (e) { sess.mode = 'timer'; sess.audio = null; }
        } else if (st.tts && window.speechSynthesis && arabicVoice()) {
          sess.mode = 'tts'; const u = new SpeechSynthesisUtterance(text); u.lang = 'ar-SA'; u.voice = arabicVoice(); u.rate = 0.95 * (st.rate || 1); u.volume = st.volume;
          u.onend = () => sess.resolve('ended'); u.onerror = () => { sess.mode = 'timer'; };
          u.onboundary = e => { if (e.name === 'word' || e.name == null) { sess.bChar = e.charIndex; sess.bAt = performance.now(); } };
          speechSynthesis.cancel(); speechSynthesis.speak(u); sess.utter = u;
        }
      }
      sess.last = performance.now();
      const tick = (now) => {
        if (sess.done) return;
        const dt = now - sess.last; sess.last = now;
        if (!sess.paused) sess.elapsed += dt;
        let prog;
        if (sess.mode === 'audio' && sess.audio && sess.audio.duration) prog = sess.audio.currentTime / sess.audio.duration;
        else prog = Math.min(sess.mode === 'tts' ? 0.97 : 1, sess.elapsed / sess.dur);
        onProgress && onProgress(prog, wordPos(sess, Math.min(prog, .9999), now));
        if (sess.mode === 'timer' && sess.elapsed >= sess.dur) return sess.resolve('ended');
        sess.raf = requestAnimationFrame(tick);
      };
      sess.raf = requestAnimationFrame(tick);
    });
    sess.promise = p; return p;
  };
  N.pause = function () { if (!cur) return; cur.paused = true; if (cur.audio) cur.audio.pause(); if (cur.mode === 'tts') speechSynthesis.pause(); };
  N.resume = function () { if (!cur) return; cur.paused = false; cur.last = performance.now(); if (cur.audio) cur.audio.play().catch(() => {}); if (cur.mode === 'tts') speechSynthesis.resume(); };
  N.stop = function (reason = 'stopped') { if (!cur) return; const s = cur; if (s.audio) { s.audio.pause(); s.audio.src = ''; } if (s.mode === 'tts') speechSynthesis.cancel(); s.resolve(reason); };
  N.skip = () => N.stop('skipped');
  N.active = () => !!cur;
  // هل يُسمع تعليق الآن؟ (لا يشمل العرض الصامت ولا الإيقاف المؤقت)
  N.sounding = () => !!cur && !cur.paused && cur.mode !== 'timer';
  N.tokens = N_tokens;
  // نص المقطع كما عدّله المعلم في «الاستوديو الصوتي» ليطابق تسجيله (الإضاءة المتزامنة تتبع هذا النص)
  N.textFor = (key, text) => { const o = (S.settings.narrText || {})[key]; return o != null && o.trim() ? o : text; };
  /* الإضاءة المتزامنة على النص المعروض نفسه (بطاقات المعرفة، الأسئلة، السيناريو، الخاتمة، الاستوديو الصوتي):
     تُقسَّم نصوص العناصر إلى كلمات مرة واحدة، ثم تُضاء بالترتيب مع التعليق (الفراغ في «أكمل الفراغ» كلمة واحدة).
     إن اختلف عدد الكلمات عن النص المقروء تُوزَّع الإضاءة بالتناسب. */
  N.karaoke = function (roots) {
    roots = roots.filter(Boolean); const units = [];
    roots.forEach(root => {
      if (!root._kw) {
        // الكلمة الواحدة قد تتوزع على عنصرين دون مسافة بينهما (و<strong>الشحنة</strong> أو <strong>الساكنة</strong>،)،
        // فتُضمّ أجزاؤها إلى وحدة واحدة (_also) كما تُعدّ في النص المقروء
        const kw = root._kw = []; let glue = false;
        const unit = el => { el._also = []; kw.push(el); };
        const walk = node => {
          if (node.nodeType === 3) {
            if (!node.textContent.trim()) { if (node.textContent) glue = false; return; }
            const frag = document.createDocumentFragment();
            node.textContent.split(/(\s+)/).forEach((p, i) => {
              if (!p) return;
              if (!p.trim()) { frag.append(p); glue = false; return; }
              const s = document.createElement('span'); s.className = 'kw'; s.textContent = p; frag.append(s);
              if (i === 0 && glue && kw.length) kw[kw.length - 1]._also.push(s); else unit(s);
              glue = true;
            });
            node.replaceWith(frag);
          } else if (node.nodeType === 1) {
            if (node.classList.contains('blank')) { unit(node); glue = true; }
            else if (!/^(svg|button|input|textarea|select)$/i.test(node.tagName)) [...node.childNodes].forEach(walk);
          }
        };
        [...root.childNodes].forEach(walk);
      }
      root.classList.add('kara'); units.push(...root._kw);
    });
    let last = -2, timer = 0;
    const set = (k, f) => {
      if (k !== last) { units.forEach((u, j) => [u, ...u._also].forEach(x => { x.classList.toggle('on', j < k); x.classList.toggle('cur', j === k); })); last = k; }
      if (units[k]) units[k].style.setProperty('--wp', (f * 100).toFixed(1) + '%');
    };
    const K = {
      paint(pos, n) {
        clearTimeout(timer); if (!pos || !units.length) return;
        const same = n === units.length;
        set(same ? pos.i : Math.min(units.length, Math.floor(pos.i * units.length / Math.max(1, n))), same ? pos.f : 0);
      },
      // انتهت القراءة: تبقى الكلمات مضاءة قليلًا ثم يعود النص إلى لونه
      end(keep = 2600) { set(units.length, 0); clearTimeout(timer); timer = setTimeout(K.clear, keep * U.motion()); },
      clear() { clearTimeout(timer); units.forEach(u => [u, ...u._also].forEach(x => x.classList.remove('on', 'cur'))); last = -2; }
    };
    return K;
  };
  // يشغّل المقطع ويضيء كلماته على العناصر المعروضة
  N.playWith = function (key, text, roots, onProgress) {
    const n = N_tokens(N.textFor(key, text)).length, K = N.karaoke(roots);
    return N.play(key, text, (prog, pos) => { K.paint(pos, n); onProgress && onProgress(prog, pos); }).then(r => { K.end(); return r; });
  };
  // هل للمقطع ملف صوتي مسجّل (في هذا المتصفح أو في مجلد البرنامج)؟
  N.hasRecording = async key => !!(window.RAFD_NARR && window.RAFD_NARR[key]) || !!(await S.audio.get('narr:' + key));
  N.analyse = analyse;
  N.clearCache = () => { for (const k in fileCache) delete fileCache[k]; };
  if (window.speechSynthesis) speechSynthesis.onvoiceschanged = () => {};
  R.Narrator = N;
})(window.RAFD);
