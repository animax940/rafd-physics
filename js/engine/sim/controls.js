/* أدوات تحكم المحاكاة — عناصر HTML حقيقية (خط فعلي، اتجاه عربي أصلي، بلا خروج عن الحدود) */
(function (R) {
  var S = R.Sim;
  var SC = S.Controls = {};

  function el(tag, cls, parent) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }
  SC.el = el;

  /* يعزل الأرقام والرموز اللاتينية داخل النص العربي حتى لا تنقلب (+5 µC بدل µC 5+) */
  var LTR_RUN = /[+\-−]?\d[\d.,]*(?:\s*(?:µC|N\/C|V|m|cm))?|\|?[A-Za-zµ][A-Za-zµ()\/=|]*/g;
  SC.setText = function (node, str) {
    node.textContent = '';
    str = String(str == null ? '' : str);
    var last = 0, m;
    LTR_RUN.lastIndex = 0;
    while ((m = LTR_RUN.exec(str))) {
      if (m.index > last) node.appendChild(document.createTextNode(str.slice(last, m.index)));
      var b = el('bdi', '', node);
      b.dir = 'ltr';
      b.textContent = m[0];
      last = m.index + m[0].length;
    }
    if (last < str.length) node.appendChild(document.createTextNode(str.slice(last)));
  };

  /* ─── بطاقة ─── */
  SC.card = function (parent, opts) {
    opts = opts || {};
    var card = el('section', 'sim-card', parent);
    if (opts.title) SC.setText(el('h4', 'sim-card-title', card), opts.title);
    var body = el('div', 'sim-card-body', card);
    return { el: card, body: body };
  };

  /* ─── منزلق عام: عنوان يمين وقيمة يسار ثم المسار ─── */
  SC.slider = function (parent, prop, opts) {
    opts = opts || {};
    var row = el('div', 'sim-slider', parent);
    var head = el('div', 'sim-row-head', row);
    SC.setText(el('span', 'sim-row-label', head), opts.label || '');
    var val = el('bdi', 'sim-row-val', head);
    val.dir = 'ltr';
    var input = el('input', '', row);
    input.type = 'range';
    input.min = prop.min; input.max = prop.max; input.step = prop.step || 'any';
    input.dir = 'ltr';
    input.setAttribute('aria-label', opts.label || prop.name);

    input.addEventListener('input', function () { prop.value = parseFloat(input.value); });
    prop.link(function (v) {
      input.value = v;
      var t = (v - prop.min) / (prop.max - prop.min) * 100;
      input.style.setProperty('--fill', t + '%');
      var shown = opts.format ? opts.format(v) : (v % 1 === 0 ? v : v.toFixed(1));
      val.textContent = shown + (prop.unit ? ' ' + prop.unit : '');
      if (opts.colorFor) row.style.setProperty('--c', opts.colorFor(v));
    });
    return row;
  };

  /* ─── تحكم بالشحنة: لون أحمر للموجبة وأزرق للسالبة ─── */
  SC.chargeControl = function (parent, prop, opts) {
    opts = opts || {};
    return SC.slider(parent, prop, {
      label: opts.label || 'الشحنة',
      format: function (v) { return (v > 0 ? '+' : '') + v.toFixed(1); },
      colorFor: function (v) { return v >= 0 ? '#f87171' : '#60a5fa'; }
    });
  };

  /* ─── قراءة رقمية: العنوان يمين والقيمة يسار في سطر واحد داخل الإطار ─── */
  SC.readout = function (parent, label, opts) {
    opts = opts || {};
    var box = el('div', 'sim-readout', parent);
    box.style.setProperty('--c', opts.color || 'var(--accent)');
    SC.setText(el('span', 'sim-readout-label', box), label);
    var val = el('bdi', 'sim-readout-val', box);
    val.dir = 'ltr';
    val.textContent = '—';
    return { el: box, set: function (txt) { val.textContent = txt; } };
  };

  /* ─── مفتاح تبديل ─── */
  SC.toggle = function (parent, label, initial, onChange) {
    var lab = el('label', 'sim-toggle', parent);
    SC.setText(el('span', 'sim-toggle-label', lab), label);
    var input = el('input', '', lab);
    input.type = 'checkbox';
    input.checked = !!initial;
    el('span', 'sim-switch', lab);
    input.addEventListener('change', function () { if (onChange) onChange(input.checked); });
    return {
      el: lab,
      get value() { return input.checked; },
      set value(v) { input.checked = !!v; }
    };
  };

  /* ─── زر ─── */
  SC.button = function (parent, label, onClick, opts) {
    opts = opts || {};
    var b = el('button', 'btn sim-btn' + (opts.cls ? ' ' + opts.cls : ''), parent);
    b.type = 'button';
    SC.setText(b, label);
    b.addEventListener('click', function () { if (onClick) onClick(); });
    return b;
  };
})(window.RAFD);
