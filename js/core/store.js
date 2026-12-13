/* الحفظ التلقائي: الطلاب والتقدم والإعدادات (localStorage) + ملفات الصوت (IndexedDB) */
(function (R) {
  const KEY = 'rafd.sciencelab.v1';
  const U = R.U;
  const DEFAULT_SETTINGS = {
    theme: 'dark',                 // dark | light | auto
    colors: { dark: {}, light: {} },// تخصيصات المستخدم فوق الألوان الافتراضية
    gradients: { dark: {}, light: {} },// إعدادات نظام التدرج لكل ثيم
    fontBody: 'IBM Plex Sans Arabic',
    fontHead: 'Readex Pro',
    fsScale: 1, fhScale: 1, instrScale: 1,
    motion: 1, reduceMotion: false, cinematic: true, bgParticles: true, sheen: 'light',
    railPulse: { on: true, speed: 1, opacity: .85 },   // النبضة الكهربائية على خط شريط المراحل (rail.js)
    // الانتقالات السينمائية بين التجارب والأسئلة (transitions.js)؛ عند الإيقاف يعمل النظام الأصلي. pool: مجموعة «عشوائي»
    trans: { on: true, style: 'fade', pool: ['fade', 'iris', 'bars', 'flash', 'charge', 'slide', 'zoom', 'flip'] },
    sound: { master: 0.8, sfx: true, ambient: false, ambientVol: 0.25,
      musicVol: 0.3, musicMuteOnStart: false,   // موسيقى الخلفية (music.js)
      choice: { click: 'tick', success: 'chime', error: 'soft-buzz', transition: 'whoosh', spark: 'crackle', step: 'blip', hint: 'pip', ambient: 'lab-hum' } },
    narration: { enabled: true, tts: true, rate: 1, waitForNarration: true, volume: 1, titles: true },   // titles: نطق عنوان كل شاشة جديدة (بملفه المسجّل)   // النص المقروء يظهر دائمًا متزامنًا مع الصوت
    lab: { hlStyle: 'ring', hlShape: 'dash', hlAlpha: .75 },   // التحديد حول الأدوات: حلقة أو إضاءة نابضة
    lockOrder: true,               // لا تُفتح مرحلة أو درس قبل إنجاز ما قبله
    hintOnce: false,               // تنبيه التمرير: منع تكراره في الصفحة التي نزل فيها الطالب
    labOverrides: {},              // تعديلات استوديو التجارب
    narrText: {}                   // نصوص المقاطع المعدّلة في «الاستوديو الصوتي» لتطابق التسجيل: { مفتاح المقطع: النص }
  };
  let db = { profiles: {}, currentId: null, settings: U.deepClone(DEFAULT_SETTINGS) };
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) { const p = JSON.parse(raw); db = { ...db, ...p, settings: U.deepMerge(DEFAULT_SETTINGS, p.settings || {}) }; }
  } catch (e) { console.warn('storage unavailable', e); }
  // طالب واحد على الجهاز: يُفتح دائمًا آخر طالب عمل على المنصة (بيانات الطلاب الآخرين من الإصدار السابق تبقى محفوظة دون عرض)
  if (!db.profiles[db.currentId]) db.currentId = Object.values(db.profiles).sort((a, b) => (b.last || 0) - (a.last || 0))[0]?.id || null;
  delete db.settings.narration.ai;          // بقايا إعدادات التوليد بالذكاء الاصطناعي (أُلغيت الفكرة)
  delete db.settings.narration.subtitles;   // أُلغي خيار إخفاء النص: الإضاءة المتزامنة تظهر دائمًا

  let saveTimer = null;
  function persist(flash = true) {
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { console.warn(e); }
    if (flash) {
      const pill = document.getElementById('save-pill');
      if (pill) { pill.classList.add('show'); clearTimeout(saveTimer); saveTimer = setTimeout(() => pill.classList.remove('show'), 1800); }
    }
  }

  const S = {
    DEFAULT_SETTINGS,
    get settings() { return db.settings; },
    saveSettings() { persist(false); },
    resetSettings(part) {
      if (part) db.settings[part] = U.deepClone(DEFAULT_SETTINGS[part]); else db.settings = U.deepClone(DEFAULT_SETTINGS);
      persist(false);
    },
    profiles() { return Object.values(db.profiles).sort((a, b) => (b.last || 0) - (a.last || 0)); },
    current() { return db.currentId ? db.profiles[db.currentId] : null; },
    createProfile(name) {
      const id = U.uid();
      db.profiles[id] = { id, name: name.trim(), created: Date.now(), last: Date.now(), progress: {} };
      db.currentId = id; persist(); return db.profiles[id];
    },
    renameProfile(name) { const p = S.current(); if (p) { p.name = name.trim(); persist(); } },
    /** إعادة التهيئة: تُمحى بيانات الطلاب كلها (ومنها بقايا الإصدار متعدد الطلاب) وتعود الإعدادات إلى وضعها الأصلي */
    resetAll() { db = { profiles: {}, currentId: null, settings: U.deepClone(DEFAULT_SETTINGS) }; persist(false); },

    /* تقدم الدرس */
    lesson(lessonId) {
      const p = S.current(); if (!p) return null;
      p.progress[lessonId] = p.progress[lessonId] || { stages: {}, started: Date.now() };
      return p.progress[lessonId];
    },
    stage(lessonId, stageId) {
      const L = S.lesson(lessonId); if (!L) return null;
      L.stages[stageId] = L.stages[stageId] || { status: 'new', idx: 0, answers: {}, startedAt: Date.now() };
      return L.stages[stageId];
    },
    /** نقطة إكمال: تُحفظ فورًا */
    checkpoint(lessonId, stageId, patch) {
      const st = S.stage(lessonId, stageId); if (!st) return;
      Object.assign(st, patch || {});
      if (st.status === 'new') st.status = 'active';
      const p = S.current(); p.last = Date.now(); p.lastPlace = { lessonId, stageId };
      persist(true);
    },
    recordAnswer(lessonId, stageId, itemId, rec) {
      const st = S.stage(lessonId, stageId); if (!st) return;
      st.answers[itemId] = rec; S.checkpoint(lessonId, stageId);
    },
    completeStage(lessonId, stageId, result) {
      const st = S.stage(lessonId, stageId);
      st.status = 'done'; st.completedAt = Date.now(); st.result = result;
      st.history = st.history || []; st.history.push({ at: Date.now(), result });
      S.checkpoint(lessonId, stageId);
    },
    /** إعادة المرحلة دون محو المحاولات السابقة (تبقى في history) */
    restartStage(lessonId, stageId) {
      const st = S.stage(lessonId, stageId);
      const history = st.history || [];
      const L = S.lesson(lessonId);
      L.stages[stageId] = { status: 'active', idx: 0, answers: {}, startedAt: Date.now(), history, wasDone: st.status === 'done' || st.wasDone };
      persist(true);
    },
    exportAll() { return JSON.stringify(db, null, 2); },
    importAll(json) { const p = JSON.parse(json); db = { ...db, ...p, settings: U.deepMerge(DEFAULT_SETTINGS, p.settings || {}) }; persist(false); }
  };

  /* ---------- IndexedDB لمقاطع الصوت المرفوعة ---------- */
  let idbP = null;
  function idb() {
    if (idbP) return idbP;
    idbP = new Promise((res, rej) => {
      if (!('indexedDB' in window)) return rej(new Error('no idb'));
      const rq = indexedDB.open('rafd-sciencelab-audio', 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore('clips');
      rq.onsuccess = () => res(rq.result);
      rq.onerror = () => rej(rq.error);
    });
    return idbP;
  }
  const tx = (mode, fn) => idb().then(d => new Promise((res, rej) => {
    const t = d.transaction('clips', mode); const st = t.objectStore('clips');
    const r = fn(st); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error);
  }));
  S.audio = {
    put: (key, file) => tx('readwrite', st => st.put({ blob: file, name: file.name, type: file.type, at: Date.now() }, key)),
    get: (key) => idb().then(d => new Promise(res => { const r = d.transaction('clips').objectStore('clips').get(key); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); })).catch(() => null),
    del: (key) => tx('readwrite', st => st.delete(key)),
    keys: () => idb().then(d => new Promise(res => { const r = d.transaction('clips').objectStore('clips').getAllKeys(); r.onsuccess = () => res(r.result || []); r.onerror = () => res([]); })).catch(() => []),
    // قيم خام (مثل إذن الوصول إلى مجلد البرنامج) تُحفظ في المخزن نفسه
    setRaw: (key, val) => tx('readwrite', st => st.put(val, key)),
    getRaw: (key) => idb().then(d => new Promise(res => { const r = d.transaction('clips').objectStore('clips').get(key); r.onsuccess = () => res(r.result || null); r.onerror = () => res(null); })).catch(() => null)
  };
  R.Store = S;
})(window.RAFD);
