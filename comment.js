/* «كيف تشتغل» — comment-ca-marche.html: the project file fills in as the steps go by, the step line follows,
   the site row counts up to 45 %. The hero discs are plain links to #step-n. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const steps = $$('[data-step]');
  const list = $('[data-steps]');
  const file = $('[data-file]');
  if (!steps.length || !file) return;
  const rows = $$('[data-row]', file);
  const segs = $$('.cm-file-bar i', file);
  const st = $('[data-file-st]', file);
  const say = $('[data-file-say]', file);
  const pct = $('[data-pct]', file);

  const STATUS = [
    ['draft', 'مسودّة'], ['draft', 'مسودّة'], ['draft', 'مسودّة'], ['sent', 'تبعث'],
    ['study', 'قيد الدراسة'], ['site', 'الحضيرة خدّامة'], ['done', 'مسلّمة'],
  ];
  const SAY = [
    'فكرة: دار في صفاقس.',
    'الميزانية محطوطة: نعرفو شنوّة يتعمل توّا.',
    'البلان عندك، ولا المعماري يخدم عليه.',
    'تبعث! الحساب تعمل في اللحظة هاذي.',
    'الفريق يكلّمك ويحضّرلك العرض.',
    'الحضيرة خدّامة: تصاور وتقارير كلّ مرّة.',
    'مبروك الدار! المفتاح في يدّك.',
  ];

  let cur = -1;
  let counted = false;
  const countTo = (to) => {
    if (!pct) return;
    if (reduce) { pct.textContent = to; return; }
    const t0 = performance.now() + 200;
    const tick = (now) => {
      const k = Math.min(1, Math.max(0, (now - t0) / 1200));
      pct.textContent = Math.round(to * (1 - Math.pow(1 - k, 3)));
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const show = (k) => {
    if (k === cur) return;
    const prev = cur;
    cur = k;
    steps.forEach((s, i) => { s.classList.toggle('is-on', i === k); s.classList.toggle('is-past', i < k); });
    rows.forEach((r, i) => { r.classList.toggle('is-filled', i <= k); r.classList.toggle('is-now', i === k); });
    segs.forEach((g, i) => g.classList.toggle('is-on', i <= k));
    if (list) list.style.setProperty('--p', (k / (steps.length - 1)).toFixed(4));
    const [key, label] = STATUS[k];
    if (file.dataset.st !== key) {
      file.dataset.st = key;
      st.textContent = label;
      if (!reduce && prev !== -1) { st.classList.remove('is-bump'); void st.offsetWidth; st.classList.add('is-bump'); }
    }
    if (say) {
      say.textContent = SAY[k];
      if (!reduce) { say.classList.remove('is-swap'); void say.offsetWidth; say.classList.add('is-swap'); }
    }
    if (k >= 5 && !counted) { counted = true; countTo(45); }
    if (k < 5 && counted) { counted = false; if (pct) pct.textContent = '0'; }
  };

  /* the step whose top has passed the reading line is the current one (lower on phones, under the sticky file) */
  const narrow = matchMedia('(max-width: 980px)');
  let raf = 0;
  const pick = () => {
    raf = 0;
    const line = window.innerHeight * (narrow.matches ? 0.62 : 0.5);
    let k = 0;
    steps.forEach((s, i) => { if (s.getBoundingClientRect().top < line) k = i; });
    show(k);
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(pick); };
  window.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('resize', ask);
  steps.forEach((s, i) => s.addEventListener('focusin', () => show(i)));
  show(0);
  pick();
})();

/* «نسيت كلمة السرّ؟»: the little phone plays the three moves (ask, code, new password) while the card is on screen. */
(() => {
  const demo = document.querySelector('[data-keydemo]');
  if (!demo) return;
  const ph = demo.querySelector('.cm-ph');
  const items = [...demo.querySelectorAll('.cm-key-steps li')];
  const boxes = [...demo.querySelectorAll('.cm-ph-otp i')];
  const typed = demo.querySelector('[data-type]');
  const NUM = typed.textContent;
  const DUR = [2600, 2500, 2900];
  let timers = [];
  let on = false;
  const at = (ms, f) => timers.push(setTimeout(f, ms));
  const stop = () => { on = false; timers.forEach(clearTimeout); timers = []; };

  function play(n) {
    ph.dataset.s = n;
    items.forEach((li, i) => {
      li.classList.toggle('is-on', i === n);
      li.classList.toggle('is-done', i < n);
      li.style.setProperty('--dur', `${DUR[i]}ms`);
    });
    if (n === 0) {
      typed.textContent = '';
      boxes.forEach((b) => b.classList.remove('is-on'));
      [...NUM].forEach((c, i) => at(250 + i * 115, () => { typed.textContent = NUM.slice(0, i + 1); }));
      at(1750, () => ph.classList.add('is-press'));
      at(2000, () => ph.classList.remove('is-press'));
    }
    if (n === 1) boxes.forEach((b, i) => at(350 + i * 240, () => b.classList.add('is-on')));
    at(DUR[n], () => play((n + 1) % 3));
  }

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    ph.dataset.s = 2;
    items.forEach((li) => li.classList.add('is-done'));
    return;
  }
  new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !on) { on = true; play(0); } else if (!e.isIntersecting && on) stop();
  }, { threshold: 0.3 }).observe(demo);
})();
