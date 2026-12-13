/* أنماط المحاكاة — استكشاف حر / موجّه / تحدّي */
(function (R) {
  var S = R.Sim;
  var SM = S.Modes = {};

  SM.FREE = 'free';
  SM.GUIDED = 'guided';
  SM.CHALLENGE = 'challenge';

  /* أسئلة التجربة: توقّع قبل الخطوة (before) وملاحظة أو استنتاج بعدها (after) */
  S.questionsOf = function (exp) {
    var out = [];
    ((exp && exp.steps) || []).forEach(function (st) {
      if (st.before) out.push(st.before);
      if (st.after) out.push(st.after);
    });
    return out;
  };
  /* مفتاح السرد الصوتي بنمط الأسئلة نفسه: L13_s4_<id> */
  S.narrKey = function (lesson, stage, id) {
    return lesson.id.replace(/-/g, '') + '_' + stage.id + '_' + id;
  };

  /* يتوقف المشغّل (paused) أثناء عرض سؤال، فلا تُحتسب الخطوة ولا ينتقل قبل الإجابة */
  SM.GuidedRunner = function (steps, callbacks) {
    this.steps = steps || [];
    this.current = 0;
    this.cb = callbacks || {};
    this.completed = false;
    this.paused = false;
  };

  SM.GuidedRunner.prototype = {
    start: function () {
      this.current = 0;
      this.completed = false;
      this._show();
    },

    _show: function () {
      if (this.current >= this.steps.length) {
        this.completed = true;
        if (this.cb.onComplete) this.cb.onComplete();
        return;
      }
      var step = this.steps[this.current];
      this.paused = !!step.before;
      if (this.cb.onStep) this.cb.onStep(step, this.current, this.steps.length);
    },

    resume: function () { this.paused = false; },

    check: function (state) {
      if (this.completed || this.paused || this.current >= this.steps.length) return false;
      var step = this.steps[this.current];
      if (!step.check || !step.check(state)) return false;
      var self = this;
      this.paused = true;
      var next = function () { self.paused = false; self.current++; self._show(); };
      if (this.cb.onPass) this.cb.onPass(step, this.current, next);
      else next();
      return true;
    },

    skip: function () {
      if (this.completed) return;
      this.current++;
      this._show();
    },

    get progress() {
      return this.steps.length ? this.current / this.steps.length : 0;
    }
  };

  SM.ChallengeRunner = function (challenge, callbacks) {
    this.ch = challenge;
    this.cb = callbacks || {};
    this.attempts = 0;
    this.solved = false;
    this.startTime = 0;
  };

  SM.ChallengeRunner.prototype = {
    start: function () {
      this.attempts = 0;
      this.solved = false;
      this.startTime = Date.now();
      if (this.cb.onStart) this.cb.onStart(this.ch);
    },

    submit: function (state) {
      this.attempts++;
      if (this.ch.check(state)) {
        this.solved = true;
        var elapsed = (Date.now() - this.startTime) / 1000;
        var score = Math.max(0, 100 - (this.attempts - 1) * 10 - Math.floor(elapsed / 30) * 5);
        if (this.cb.onSolve) this.cb.onSolve(score, this.attempts, elapsed);
        return true;
      }
      if (this.ch.hint && this.cb.onHint) this.cb.onHint(this.ch.hint(this.attempts, state));
      return false;
    }
  };
})(window.RAFD);
