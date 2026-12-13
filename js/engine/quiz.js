/* محرك الأسئلة التفاعلية: بطاقة قراءة • اختيار من متعدد • صح وخطأ مع التعليل • تصنيف بالسحب
   • إكمال الفراغ • ترتيب • تنبؤ. الحفظ التلقائي بعد كل إجابة (نقطة إكمال). */
(function (R) {
  const { U, Store: S, Audio: A, Narrator: N } = R;
  const { h } = U;
  const TYPE_META = {
    info: { t: 'بطاقة معرفية', i: 'book' }, mcq: { t: 'اختر الإجابة الصحيحة', i: 'choose' }, tf: { t: 'صح أم خطأ', i: 'tf' },
    classify: { t: 'صنّف بالسحب', i: 'sort' }, fill: { t: 'أكمل الفراغ', i: 'blank' }, order: { t: 'رتّب الخطوات', i: 'order' },
    predict: { t: 'توقّع قبل التجربة', i: 'bulb' }, question: { t: 'سؤال', i: 'choose' }
  };
  const LET = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];
  R.Quiz = { TYPE_META, LET };

  /* أداة سحب عامة بمؤشر اللمس/الفأرة */
  function dragToken(tok, { onDrop, onTap, dropTargets }) {
    let sx, sy, ghost = null, moved = false, over = null;
    tok.addEventListener('pointerdown', e => {
      if (tok.classList.contains('locked')) return;
      sx = e.clientX; sy = e.clientY; moved = false; tok.setPointerCapture(e.pointerId);
    });
    tok.addEventListener('pointermove', e => {
      if (sx == null) return;
      if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) > 6) {
        moved = true; ghost = tok.cloneNode(true); ghost.classList.add('ghost'); document.body.append(ghost); tok.style.opacity = .35;
        ghost.style.zoom = tok.currentCSSZoom || 1;   // بحجم البطاقة المكبّرة نفسه
      }
      if (moved) {
        // داخل عنصر مكبّر تتضاعف الإزاحات بمعامل التكبير، فتُقسم عليه لتبقى تحت المؤشر
        const z = parseFloat(ghost.style.zoom) || 1;
        ghost.style.left = (e.clientX / z - ghost.offsetWidth / 2) + 'px'; ghost.style.top = (e.clientY / z - ghost.offsetHeight / 2) + 'px';
        const t = dropTargets().find(b => { const r = b.getBoundingClientRect(); return e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom; });
        if (over !== t) { over && over.classList.remove('over'); over = t; over && over.classList.add('over'); }
      }
    });
    const end = () => {
      if (sx == null) return; sx = null;
      if (moved) { ghost.remove(); tok.style.opacity = ''; over && over.classList.remove('over'); if (over) onDrop(over); over = null; }
      else onTap && onTap();
    };
    tok.addEventListener('pointerup', end); tok.addEventListener('pointercancel', end);
  }

  // أماكن الخيارات عشوائية في كل عرض للسؤال، ومكان الإجابة الصحيحة يتغيّر عن المحاولة السابقة،
  // حتى لا يعتاد الطالب موضع الإجابة (في جميع أنواع الأسئلة، داخل المختبر وخارجه)
  const lastPos = {};
  function shuffled(n, key, answer) {
    let o = U.shuffle([...Array(n).keys()]);
    if (n > 1) for (let k = 0; k < 10 && o.indexOf(answer) === lastPos[key]; k++) o = U.shuffle([...Array(n).keys()]);
    lastPos[key] = o.indexOf(answer);
    return o;
  }

  /** يرسم سؤالًا (يُستخدم أيضًا داخل المختبر). يعيد عنصرًا؛ يستدعي done(rec) عند انتهاء الإجابة */
  R.Quiz.renderItem = function (item, ctx) {
    const qKey = item.id || item.q || item.statement || '';
    const done = ctx.done, prev = ctx.prev;
    const wrap = h('div.q-body');
    // رسم توضيحي للسؤال (معطيات السؤال فقط) أو لبطاقة المعرفة
    if (item.figure && R.Figures[item.figure]) wrap.append(h('div.info-figure', { html: R.Figures[item.figure]() }));
    let tries = 0;
    const fbBox = h('div');
    function feedback(kind, title, text) {
      fbBox.innerHTML = '';
      fbBox.append(h('div.feedback.' + kind, h('div.fi', U.icon(kind === 'ok' ? 'check' : kind === 'bad' ? 'x' : 'info')), h('div', h('b', title), h('div', { html: text || '' }))));
    }
    const finish = (score, value, extra) => { done({ score, tries, value, at: Date.now(), ...(extra || {}) }); };

    /* ---- بطاقة قراءة ---- */
    if (item.type === 'info') {
      wrap.append(h('div.info-body', { html: item.body }));
      if (item.term) wrap.append(h('div.term', h('b', item.term.t + ': '), item.term.d));
      if (item.remember) wrap.append(h('div.remember', h('b', 'تذكّر: '), item.remember));
      setTimeout(() => finish(null, 'read'), 0);
      return wrap;
    }

    /* ---- اختيار من متعدد / سؤال / تنبؤ ---- */
    if (item.type === 'mcq' || item.type === 'question' || item.type === 'predict') {
      const isPred = item.type === 'predict';
      const opts = h('div.opts' + (item.options.length <= 3 && item.options.every(o => o.length < 22) ? '.two' : ''));
      // btns مفهرسة برقم الخيار الأصلي (للتصحيح والحفظ)، وتُعرض بترتيب عشوائي وأحرفها حسب موضعها
      const btns = [];
      shuffled(item.options.length, qKey, isPred ? -1 : item.answer).forEach((i, pos) => {
        btns[i] = h('button.opt', { 'data-i': i, onclick: () => pick(i) }, h('span.key', LET[pos]), h('span', item.options[i])); opts.append(btns[i]);
      });
      wrap.append(opts, fbBox);
      function pick(i) {
        A.play('click');
        if (isPred) {
          btns.forEach(b => { b.disabled = true; }); btns[i].classList.add('sel');
          feedback('info', 'سُجّل توقعك: ' + item.options[i], item.note || 'سنتحقق منه بالتجربة.');
          A.play('step');
          return finish(null, i, { predicted: item.options[i] });
        }
        tries++;
        if (i === item.answer) {
          btns.forEach(b => b.disabled = true); btns[i].classList.add('right'); A.play('success');
          feedback('ok', tries === 1 ? 'إجابة صحيحة!' : 'صحيح هذه المرة', item.explain);
          finish(tries === 1 ? 1 : 0.5, i);
        } else {
          btns[i].classList.add('wrong'); btns[i].disabled = true; A.play('error');
          if (tries >= 2) {
            btns.forEach(b => b.disabled = true); btns[item.answer].classList.add('right');
            feedback('bad', 'الإجابة الصحيحة موضّحة', item.explain); finish(0, i);
          } else feedback('bad', 'ليست الإجابة الصحيحة — حاول مرة أخرى', item.hint ? 'تلميح: ' + item.hint : 'راجع الفكرة وأعد المحاولة.');
        }
      }
      if (prev) { // عرض الإجابة المحفوظة
        btns.forEach(b => b.disabled = true);
        if (isPred) btns[prev.value]?.classList.add('sel'); else btns[item.answer].classList.add('right');
        feedback('info', isPred ? 'توقعك المسجّل: ' + item.options[prev.value] : 'أجبت عن هذا السؤال سابقًا', item.explain || item.note || '');
      }
      return wrap;
    }

    /* ---- صح أو خطأ (مع تعليل اختياري) ---- */
    if (item.type === 'tf') {
      wrap.append(h('div.statement', item.statement));
      const opts = h('div.opts.two');
      const bT = h('button.opt.big', { onclick: () => pick(true) }, U.icon('check'), 'صح');
      const bF = h('button.opt.big', { onclick: () => pick(false) }, U.icon('x'), 'خطأ');
      shuffled(2, qKey, item.answer ? 0 : 1).forEach(i => opts.append(i === 0 ? bT : bF)); wrap.append(opts);
      const just = h('div'); wrap.append(just, fbBox);
      let tfScore = 0;
      function pick(v) {
        A.play('click'); tries++;
        const b = v ? bT : bF;
        if (v === item.answer) {
          bT.disabled = bF.disabled = true; b.classList.add('right'); A.play('success');
          tfScore = tries === 1 ? 1 : 0.5;
          if (item.justify) { feedback('ok', 'صحيح! والآن علّل إجابتك', ''); return askJustify(); }
          feedback('ok', 'إجابة صحيحة!', item.explain); finish(tfScore, v);
        } else {
          b.classList.add('wrong'); b.disabled = true; A.play('error');
          if (tries >= 2) { bT.disabled = bF.disabled = true; (item.answer ? bT : bF).classList.add('right'); tfScore = 0;
            if (item.justify) { feedback('bad', 'العبارة ' + (item.answer ? 'صحيحة' : 'خاطئة') + ' — علّل', ''); return askJustify(); }
            feedback('bad', 'العبارة ' + (item.answer ? 'صحيحة' : 'خاطئة'), item.explain); finish(0, v);
          } else feedback('bad', 'فكّر مرة أخرى', 'اقرأ العبارة بتمعّن، وانتبه لكل كلمة فيها.');
        }
      }
      function askJustify() {
        const J = item.justify; let jt = 0;
        const box = h('div.sub-q', h('h4', J.q)); const o = h('div.opts');
        const bs = [], jOrder = shuffled(J.options.length, qKey + '#j', J.answer);
        const mk = (t, i) => h('button.opt', { onclick: () => {
          A.play('click'); jt++;
          if (i === J.answer) { bs.forEach(x => x.disabled = true); bs[i].classList.add('right'); A.play('success');
            const s = tfScore * (jt === 1 ? 1 : 0.6); feedback(s >= .9 ? 'ok' : 'info', 'تعليل صحيح', item.explain); finish(Math.round(s * 100) / 100, true);
          } else { bs[i].classList.add('wrong'); bs[i].disabled = true; A.play('error');
            if (jt >= 2) { bs.forEach(x => x.disabled = true); bs[J.answer].classList.add('right'); feedback('bad', 'التعليل الصحيح موضّح', item.explain); finish(Math.round(tfScore * 0.5 * 100) / 100, true); }
            else feedback('bad', 'تعليل غير دقيق — حاول مجددًا', ''); }
        } }, h('span.key', LET[jOrder.indexOf(i)]), h('span', t));
        jOrder.forEach(i => { bs[i] = mk(J.options[i], i); o.append(bs[i]); }); box.append(o); just.append(box);
        if (S.settings.narration.enabled) setTimeout(() => N.play('qtype_justify', J.q), 300);
      }
      if (prev) { bT.disabled = bF.disabled = true; (item.answer ? bT : bF).classList.add('right'); feedback('info', 'أجبت عن هذا السؤال سابقًا', item.explain); }
      return wrap;
    }

    /* ---- تصنيف بالسحب ---- */
    if (item.type === 'classify') {
      const pool = h('div.pool'); const bins = h('div.bins'); const binEls = {};
      U.shuffle(item.bins).forEach(b => { const el = h('div.bin', { 'data-bin': b.id }, h('h4', U.icon(b.icon || 'sort'), b.t), h('div.items')); binEls[b.id] = el; bins.append(el); });
      let selected = null;
      const toks = U.shuffle(item.cards.map((c, i) => ({ ...c, i }))).map(c => {
        const t = h('div.tok', { 'data-i': c.i, tabindex: 0 }, c.t);
        dragToken(t, { dropTargets: () => Object.values(binEls).concat(pool), onDrop: target => place(t, target),
          onTap: () => { U.$$('.tok.sel', wrap).forEach(x => x.classList.remove('sel')); selected = selected === t ? null : t; selected && t.classList.add('sel'); A.play('click'); } });
        pool.append(t); return t;
      });
      Object.values(binEls).concat(pool).forEach(b => b.addEventListener('click', e => { if (selected && !e.target.closest('.tok')) { place(selected, b); selected.classList.remove('sel'); selected = null; } }));
      function place(t, target) { (target === pool ? pool : U.$('.items', target)).append(t); t.classList.remove('wrong', 'right'); A.play('click'); checkBtn.disabled = pool.querySelectorAll('.tok').length > 0; }
      const checkBtn = h('button.btn', { disabled: true, onclick: check }, U.icon('check'), 'تحقق');
      wrap.append(h('p.instr-text', 'اسحب كل بطاقة إلى المجموعة المناسبة (أو اضغط البطاقة ثم المجموعة).'), pool, bins, h('div.q-actions', checkBtn), fbBox);
      function check() {
        tries++; let ok = 0;
        toks.forEach(t => { const c = item.cards[t.dataset.i]; const bin = t.closest('.bin')?.dataset.bin; const r = bin === c.bin; t.classList.toggle('right', r); t.classList.toggle('wrong', !r); if (r) ok++; });
        const ratio = ok / toks.length;
        if (ratio === 1) { A.play('success'); lock(); feedback('ok', tries === 1 ? 'تصنيف صحيح بالكامل!' : 'أحسنت، أصبح التصنيف صحيحًا', item.explain); finish(tries === 1 ? 1 : 0.5, 'all'); }
        else if (tries >= 2) { A.play('error'); toks.forEach(t => { const c = item.cards[t.dataset.i]; U.$('.items', binEls[c.bin]).append(t); t.classList.remove('wrong'); t.classList.add('right'); }); lock(); feedback('bad', 'هذا هو التصنيف الصحيح', item.explain); finish(Math.round(ratio * 0.5 * 100) / 100, ratio); }
        else { A.play('error'); feedback('bad', `${U.arNum(ok)} من ${U.arNum(toks.length)} صحيحة`, 'انقل البطاقات المحددة باللون الأحمر ثم تحقق مرة أخرى.'); }
      }
      function lock() { toks.forEach(t => t.classList.add('locked')); checkBtn.remove(); }
      if (prev) { toks.forEach(t => { const c = item.cards[t.dataset.i]; U.$('.items', binEls[c.bin]).append(t); t.classList.add('right'); }); lock(); feedback('info', 'أجبت عن هذا السؤال سابقًا', item.explain); }
      return wrap;
    }

    /* ---- إكمال الفراغ ---- */
    if (item.type === 'fill') {
      const p = h('div.fill-text'); const blanks = [];
      item.text.split(/(\{\d+\})/).forEach(part => {
        const m = part.match(/\{(\d+)\}/);
        if (m) { const b = h('button.blank', { 'data-k': m[1], onclick: () => { activate(b); if (b.dataset.v) clear(b); } }, '……'); blanks.push(b); p.append(b); }
        else p.append(part);
      });
      let active = null;
      const bank = h('div.bank'); const bankToks = U.shuffle(item.bank).map(w => { const t = h('button.tok', { onclick: () => fillWith(t) }, w); bank.append(t); return t; });
      function activate(b) { blanks.forEach(x => x.classList.remove('active')); active = b; b.classList.add('active'); }
      function clear(b) { const t = bankToks.find(x => x.textContent === b.dataset.v && x.classList.contains('used')); t && t.classList.remove('used'); b.dataset.v = ''; b.textContent = '……'; b.classList.remove('filled', 'right', 'wrong'); upd(); }
      function fillWith(t) {
        A.play('click');
        if (!active || active.dataset.v) active = blanks.find(b => !b.dataset.v) || null;
        if (!active) return;
        active.dataset.v = t.textContent; active.textContent = t.textContent; active.classList.add('filled'); t.classList.add('used');
        active.classList.remove('active'); active = blanks.find(b => !b.dataset.v) || null; active && active.classList.add('active'); upd();
      }
      activate(blanks[0]);
      const checkBtn = h('button.btn', { disabled: true, onclick: check }, U.icon('check'), 'تحقق');
      function upd() { checkBtn.disabled = blanks.some(b => !b.dataset.v); }
      wrap.append(p, h('p.instr-text', 'اضغط الكلمة المناسبة لتوضع في الفراغ المحدد. اضغط الفراغ لإفراغه.'), bank, h('div.q-actions', checkBtn), fbBox);
      function check() {
        tries++; let ok = 0;
        blanks.forEach(b => { const r = b.dataset.v === item.blanks[+b.dataset.k]; b.classList.toggle('right', r); b.classList.toggle('wrong', !r); if (r) ok++; });
        const ratio = ok / blanks.length;
        if (ratio === 1) { A.play('success'); lockF(); feedback('ok', tries === 1 ? 'ممتاز! جميع الفراغات صحيحة' : 'صحيح هذه المرة', item.explain); finish(tries === 1 ? 1 : 0.5, 'all'); }
        else if (tries >= 2) { A.play('error'); blanks.forEach(b => { b.textContent = item.blanks[+b.dataset.k]; b.classList.remove('wrong'); b.classList.add('right'); }); lockF(); feedback('bad', 'الإجابات الصحيحة موضّحة', item.explain); finish(Math.round(ratio * 0.5 * 100) / 100, ratio); }
        else { A.play('error'); blanks.filter(b => b.classList.contains('wrong')).forEach(clear); feedback('bad', `${U.arNum(ok)} من ${U.arNum(blanks.length)} صحيحة`, 'أفرغنا الفراغات الخاطئة؛ اختر كلمات أخرى ثم تحقق.'); }
      }
      function lockF() { blanks.forEach(b => b.disabled = true); bank.remove(); checkBtn.remove(); }
      if (prev) { blanks.forEach(b => { b.textContent = item.blanks[+b.dataset.k]; b.classList.add('filled', 'right'); }); lockF(); feedback('info', 'أجبت عن هذا السؤال سابقًا', item.explain); }
      return wrap;
    }

    /* ---- ترتيب: بطاقات عريضة تُسحب وتُفلت فوق بطاقة أخرى فتتبادلان المكان ---- */
    if (item.type === 'order') {
      const list = h('ol.order-list');
      let order = U.shuffle(item.steps.map((t, i) => i));
      if (order.every((v, i) => v === i)) order = order.reverse();
      const els = {};
      item.steps.forEach((t, i) => { els[i] = h('li.order-card', { 'data-i': i, tabindex: 0 }, h('span.n'), h('span.t', t)); attach(els[i]); });
      function render() { order.forEach((i, k) => { list.append(els[i]); U.$('.n', els[i]).textContent = U.arNum(k + 1); }); }
      function clearMarks() { Object.values(els).forEach(e => e.classList.remove('right', 'wrong')); }
      // تبادل مكانَي بطاقتين بحركة انتقال ناعمة من موضعيهما الحاليين
      function swapCards(a, b) {
        const first = new Map(Object.values(els).map(e => [e, e.getBoundingClientRect()]));
        a.style.transform = ''; a.classList.remove('dragging');
        const ka = order.indexOf(+a.dataset.i), kb = order.indexOf(+b.dataset.i);
        [order[ka], order[kb]] = [order[kb], order[ka]];
        A.play('click'); clearMarks(); render();
        first.forEach((r, e) => {
          const n = e.getBoundingClientRect(), z = e.currentCSSZoom || 1, dx = (r.left - n.left) / z, dy = (r.top - n.top) / z;
          if (dx || dy) e.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 320 * U.motion(), easing: 'cubic-bezier(.2,.8,.2,1)' });
        });
      }
      // بديل اللمس ولوحة المفاتيح: اضغط بطاقة ثم أخرى لتبديلهما
      let picked = null;
      function tapSelect(el) {
        if (el.classList.contains('locked')) return;
        if (!picked) { picked = el; el.classList.add('picked'); A.play('click'); return; }
        const a = picked; a.classList.remove('picked'); picked = null;
        if (a !== el) swapCards(a, el);
      }
      function attach(el) {
        let drag = null;
        el.addEventListener('pointerdown', e => {
          if (el.classList.contains('locked') || e.button > 0) return;
          drag = { x0: e.clientX, y0: e.clientY, moved: false, over: null };
          el.setPointerCapture(e.pointerId); el.classList.add('grab');
        });
        el.addEventListener('pointermove', e => {
          if (!drag) return;
          const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
          if (!drag.moved && Math.hypot(dx, dy) < 6) return;
          if (!drag.moved) { drag.moved = true; picked?.classList.remove('picked'); picked = null; el.classList.add('dragging'); }
          const z = el.currentCSSZoom || 1;   // البطاقة تتبع المؤشر تمامًا داخل البطاقة المكبّرة
          el.style.transform = `translate(${dx / z}px,${dy / z}px) scale(1.04)`;
          // البطاقة التي تحت المؤشر تكبر استعدادًا للتبادل، وتعود لحجمها إذا تجاوزها
          const over = Object.values(els).find(o => { if (o === el) return false; const r = o.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }) || null;
          if (over !== drag.over) { drag.over?.classList.remove('target'); over?.classList.add('target'); drag.over = over; }
        });
        const end = () => {
          if (!drag) return; const d = drag; drag = null;
          el.classList.remove('grab'); d.over?.classList.remove('target');
          if (!d.moved) return tapSelect(el);
          if (d.over) return swapCards(el, d.over);
          // أُفلتت خارج البطاقات: تعود إلى مكانها
          const from = el.style.transform; el.style.transform = ''; el.classList.remove('dragging');
          el.animate([{ transform: from }, { transform: 'none' }], { duration: 240 * U.motion(), easing: 'cubic-bezier(.2,.8,.2,1)' });
        };
        el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
        el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tapSelect(el); } });
      }
      render();
      const checkBtn = h('button.btn', { onclick: check }, U.icon('check'), 'تحقق من الترتيب');
      wrap.append(h('p.instr-text', 'اسحب البطاقة وأفلتها فوق بطاقة أخرى لتتبادلا مكانيهما، أو اضغط بطاقتين لتبديلهما.'), list, h('div.q-actions', checkBtn), fbBox);
      function check() {
        tries++; let ok = 0;
        order.forEach((i, k) => { const r = i === k; els[i].classList.toggle('right', r); els[i].classList.toggle('wrong', !r); if (r) ok++; });
        const ratio = ok / order.length;
        if (ratio === 1) { A.play('success'); lockO(); feedback('ok', tries === 1 ? 'ترتيب صحيح!' : 'أحسنت، الترتيب صحيح الآن', item.explain); finish(tries === 1 ? 1 : 0.5, 'all'); }
        else if (tries >= 2) { A.play('error'); order = item.steps.map((t, i) => i); render(); clearMarks(); Object.values(els).forEach(e => e.classList.add('right')); lockO(); feedback('bad', 'هذا هو الترتيب الصحيح', item.explain); finish(Math.round(ratio * 0.5 * 100) / 100, ratio); }
        else { A.play('error'); feedback('bad', `${U.arNum(ok)} خطوات في مكانها الصحيح`, 'البطاقات ذات الإطار الأحمر ليست في مكانها. بدّل أماكنها ثم تحقق.'); }
      }
      function lockO() { Object.values(els).forEach(e => { e.classList.add('locked'); e.classList.remove('picked'); e.removeAttribute('tabindex'); }); checkBtn.remove(); }
      if (prev) { order = item.steps.map((t, i) => i); render(); Object.values(els).forEach(e => e.classList.add('right')); lockO(); feedback('info', 'أجبت عن هذا السؤال سابقًا', item.explain); }
      return wrap;
    }
    return h('p', 'نوع سؤال غير معروف: ' + item.type);
  };

  R.Quiz.narrKey = (lesson, stage, item) => item.narr || `${lesson.id.replace(/-/g, '')}_${stage.id}_${item.id}`;
  /** نص يُقرأ صوتيًا لكل سؤال */
  R.Quiz.speechText = function (item) {
    if (item.type === 'info') return item.title + (/[.؟?!:]$/.test(item.title) ? ' ' : '. ') + item.body.replace(/<[^>]+>/g, '');
    if (item.type === 'tf') return 'هل العبارة الآتية صحيحة أم خاطئة؟ ' + item.statement;   // كما يظهر على البطاقة
    if (item.type === 'fill') return item.q + ' ' + item.text.replace(/\{\d+\}/g, 'فراغ');   // كل فراغ كلمة واحدة كما يظهر
    return item.q || '';
  };

  /* ================= مشغّل مرحلة أسئلة ================= */
  R.Quiz.runStage = function (root, lesson, stage, { onExit, onComplete }) {
    const st = S.stage(lesson.id, stage.id);
    if (st.status === 'done') { /* مراجعة */ }
    let idx = Math.min(st.idx || 0, stage.items.length - 1);
    const bar = h('div.steps-bar'); stage.items.forEach(() => bar.append(h('i')));
    const head = h('div.player-head',
      h('button.icon-btn', { title: 'خروج', 'aria-label': 'خروج', onclick: () => { N.stop(); onExit(); } }, U.icon('arrowR')),
      h('h2', U.arNum(stage.title), R.titleMuteBtn(R.ScreenTitles.stage(lesson, stage))), bar);
    const cardHost = h('div');
    const player = h('div.player', head, cardHost);
    root.append(player);
    // البطاقة تكبر على الشاشات الواسعة وتصغر مع النافذة لتظهر كاملة، ويُعاد الحساب كلما تغيّر محتواها (تغذية راجعة، تلميح) أو حجم النافذة
    let fitRaf = 0;
    const refit = () => { cancelAnimationFrame(fitRaf); fitRaf = requestAnimationFrame(() => R.fitToView(player)); };
    const mo = new MutationObserver(refit); mo.observe(cardHost, { childList: true, subtree: true });
    addEventListener('resize', refit); document.fonts && document.fonts.ready.then(refit);

    function paintBar() { U.$$('i', bar).forEach((b, k) => { const a = st.answers[stage.items[k].id]; b.className = a ? (a.score != null && a.score < 1 ? 'done wrong' : 'done') : (k === idx ? 'cur' : ''); }); }

    function show(k, dir = 1) {
      N.stop(); idx = k; S.checkpoint(lesson.id, stage.id, { idx }); paintBar();
      const item = stage.items[k], meta = TYPE_META[item.type];
      const narrKey = R.Quiz.narrKey(lesson, stage, item);
      let answered = !!st.answers[item.id];
      const nextBtn = h('button.btn', { disabled: !answered, onclick: next }, k === stage.items.length - 1 ? 'إنهاء المرحلة' : 'التالي', U.icon('arrowL'));
      const narrBtn = h('button.narr-btn', { onclick: toggleNarr }, U.icon('vol'), 'استمع');
      function toggleNarr() {
        if (narrBtn.classList.contains('playing')) { N.stop(); return; }
        narrBtn.classList.add('playing');
        // الكلمات تُضاء على البطاقة نفسها متزامنة مع الصوت: العنوان أو السؤال، ثم نص البطاقة أو العبارة أو الفراغات
        N.playWith(narrKey, R.Quiz.speechText(item), [U.$('.q-text', card), ...U.$$('.info-body, .statement, .fill-text', body)])
          .then(() => narrBtn.classList.remove('playing'));
      }
      const body = R.Quiz.renderItem(item, {
        prev: st.answers[item.id],
        done: rec => {
          if (!st.answers[item.id]) S.recordAnswer(lesson.id, stage.id, item.id, { ...rec, skill: item.skill, obj: item.obj, type: item.type, record: item.record });
          if (item.record) { const L = S.lesson(lesson.id); L.records = L.records || {}; L.records[item.record] = rec.predicted; S.checkpoint(lesson.id, stage.id); }
          answered = true; nextBtn.disabled = false; nextBtn.classList.add('go-pulse'); paintBar();
          if (item.type !== 'info') setTimeout(() => nextBtn.focus({ preventScroll: true }), 50);
        }
      });
      const card = h('div.card.q-card.sweep.screen-enter',
        h('div.shine'),
        h('div.q-meta', h('span.q-type', U.icon(meta.i), meta.t), item.obj ? h('span.chip', 'الهدف ' + U.arNum(item.obj)) : null, item.skill ? h('span.chip.todo', lesson.skills[item.skill]) : null, h('span.spacer'), h('span.muted.num', U.arNum(k + 1) + ' / ' + U.arNum(stage.items.length))),
        h('div.q-text', U.arNum(item.title || item.q || (item.type === 'tf' ? 'هل العبارة الآتية صحيحة أم خاطئة؟' : ''))),
        body,
        h('div.q-actions', k > 0 ? h('button.btn.ghost', { onclick: () => { A.play('click'); show(k - 1, -1); } }, U.icon('arrowR'), 'السابق') : null, narrBtn, h('span.spacer'), item.src ? h('span.q-src', U.icon('book'), U.arNum(item.src)) : null, nextBtn)
      );
      // بين سؤالين: الانتقال السينمائي المختار من الإعدادات، وإلا حركة الظهور الأصلية للبطاقة
      const put = () => { cardHost.innerHTML = ''; cardHost.append(card); R.ScrollHint.open(lesson.id + '/' + stage.id + '/' + item.id); };
      const old = cardHost.firstElementChild;
      if (old && R.Trans.enabled()) { card.classList.remove('screen-enter'); R.Trans.run({ from: old, swap: put, to: () => card, dir }); }
      else put();
      // بطاقة المعرفة تُقرأ تلقائيًا بعد انتهاء نطق عنوان الشاشة (إن وُجد)
      if (item.type === 'info' && S.settings.narration.enabled) R.afterTitle().then(() => setTimeout(() => { if (card.isConnected && !narrBtn.classList.contains('playing')) toggleNarr(); }, 500));
      if (item.type !== 'info' && S.settings.narration.enabled) R.afterTitle().then(() => setTimeout(() => { if (card.isConnected) N.play('qtype_' + item.type, meta.t); }, 300));
    }
    function next() {
      A.play('click'); N.stop();
      if (idx < stage.items.length - 1) { A.play('transition'); show(idx + 1); }
      else onComplete();
    }
    // استئناف من أول سؤال لم تتم الإجابة عنه
    const firstOpen = stage.items.findIndex(it => !st.answers[it.id]);
    show(firstOpen === -1 ? idx : firstOpen);
    return { destroy: () => { N.stop(); mo.disconnect(); removeEventListener('resize', refit); cancelAnimationFrame(fitRaf); } };
  };
})(window.RAFD);
