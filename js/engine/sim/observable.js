/* نظام الحالة التفاعلية — Observable State
   كل متغير فيزيائي كائن Prop يُخطر المشتركين تلقائيًا عند التغيّر */
(function (R) {
  R.Sim = R.Sim || {};

  function Prop(value, opts) {
    opts = opts || {};
    this._initial = value;
    this._v = value;
    this._subs = [];
    this.name = opts.name || '';
    this.unit = opts.unit || '';
    this.min = opts.min != null ? opts.min : -Infinity;
    this.max = opts.max != null ? opts.max : Infinity;
    this.step = opts.step || null;
  }
  Prop.prototype = {
    get value() { return this._v; },
    set value(v) {
      v = Math.max(this.min, Math.min(this.max, v));
      if (this.step) v = Math.round(v / this.step) * this.step;
      if (v === this._v) return;
      var old = this._v; this._v = v;
      for (var i = 0; i < this._subs.length; i++) this._subs[i](v, old);
    },
    on: function (fn) {
      this._subs.push(fn);
      var subs = this._subs;
      return function () { var idx = subs.indexOf(fn); if (idx >= 0) subs.splice(idx, 1); };
    },
    link: function (fn) { fn(this._v, this._v); return this.on(fn); },
    reset: function () { this.value = this._initial; }
  };

  function Vec2(x, y) { this._x = x || 0; this._y = y || 0; this._subs = []; }
  Vec2.prototype = {
    get x() { return this._x; },
    get y() { return this._y; },
    set: function (x, y) {
      if (x === this._x && y === this._y) return;
      this._x = x; this._y = y;
      for (var i = 0; i < this._subs.length; i++) this._subs[i](this);
    },
    on: function (fn) {
      this._subs.push(fn);
      var subs = this._subs;
      return function () { var idx = subs.indexOf(fn); if (idx >= 0) subs.splice(idx, 1); };
    },
    distTo: function (o) { return Math.hypot(this._x - o._x, this._y - o._y); },
    angleTo: function (o) { return Math.atan2(o._y - this._y, o._x - this._x); }
  };

  R.Sim.Prop = Prop;
  R.Sim.Vec2 = Vec2;
})(window.RAFD);
