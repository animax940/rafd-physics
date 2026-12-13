/* موسيقى الخلفية: تعمل في جميع الشاشات، وزر النوتة في الشريط العلوي يكتمها أو يشغّلها */
(function (R) {
  const { U, Store: S, Narrator: N } = R;
  const SRC = 'audio/music/physics-lap.mp3', DUCK = .25;   // نسبة صوت الموسيقى أثناء التعليق
  const M = {};
  let el = null, btn = null, muted = false, timer = 0;

  const target = () => { const st = S.settings.sound; return U.clamp(st.musicVol * st.master * (N.sounding() ? DUCK : 1), 0, 1); };
  // الصوت يتدرج إلى مستواه، فلا يقفز عند البدء أو عند دخول التعليق وخروجه
  function step() { const d = target() - el.volume; el.volume = U.clamp(Math.abs(d) < .005 ? target() : el.volume + d * .2, 0, 1); }

  function paint() {
    if (!btn) return;
    const on = !muted && !el.paused;
    btn.innerHTML = ''; btn.append(U.icon(on ? 'music' : 'musicOff'));
    btn.classList.toggle('off', !on);
    btn.title = on ? 'كتم الموسيقى' : 'تشغيل الموسيقى';
    btn.setAttribute('aria-label', btn.title); btn.setAttribute('aria-pressed', String(on));
  }
  function play(byUser) {
    if (muted || document.hidden) return;
    el.play().catch(e => { paint(); if (byUser && e.name !== 'AbortError') U.toast('تعذّر تشغيل ملف الموسيقى'); });
  }
  function toggle() {
    if (!muted && !el.paused) { muted = true; el.pause(); } else { muted = false; play(true); }
    paint();
  }

  M.init = function (button) {
    btn = button; muted = !!S.settings.sound.musicMuteOnStart;
    el = new Audio(); el.preload = muted ? 'none' : 'auto'; el.src = SRC; el.volume = 0;
    el.addEventListener('play', () => { clearInterval(timer); timer = setInterval(step, 100); paint(); });
    el.addEventListener('pause', () => { clearInterval(timer); paint(); });
    // إعادة التحميل بدل loop: خادم المعاينة لا يدعم القفز داخل الملف
    el.addEventListener('ended', () => { el.load(); play(); });
    btn.addEventListener('click', toggle);
    // المتصفح يمنع الصوت قبل أول تفاعل، فتبدأ الموسيقى معه
    const wake = e => { if (!btn.contains(e.target) && el.paused) play(); };
    ['pointerup', 'keydown'].forEach(t => document.addEventListener(t, wake, true));
    document.addEventListener('visibilitychange', () => { document.hidden ? el.pause() : play(); });
    play(); paint();
  };
  R.Music = M;
})(window.RAFD);
