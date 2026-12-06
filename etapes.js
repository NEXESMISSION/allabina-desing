/* «مراحل البناء» — etapes.html.
   - the planner: your budget split over the six phases (typed, slider or a ready amount; kept in this browser)
   - hovering a phase in the planner lights it in the bar and the list; a click goes to its card
   - on phones a card's details and tip open in the sheet (window.ALB_SHEET)
   - «قدّاش تاخو الخدمة؟»: the timeline, fast / usual / slow */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const W = 4.33; // weeks in a month

  /* share of the budget (%), and duration (months) + its words for fast / usual / slow */
  const PH = [
    { lo: 2, hi: 2, d: [2 / W, 3 / W, 4 / W], t: ['2 أسابيع', '3 أسابيع', '4 أسابيع'] },
    { lo: 3, hi: 4, d: [1, 2, 3], t: ['شهر', 'شهرين', '3 أشهر'] },
    { lo: 38, hi: 42, d: [3, 4, 5], t: ['3 أشهر', '4 أشهر', '5 أشهر'] },
    { lo: 18, hi: 22, d: [1.5, 2, 2.5], t: ['شهر ونص', 'شهرين', 'شهرين ونص'] },
    { lo: 28, hi: 33, d: [2, 2.75, 3.5], t: ['شهرين', 'قرابة 3 أشهر', '3 أشهر ونص'] },
    { lo: 6, hi: 8, d: [3 / W, 4 / W, 5 / W], t: ['3 أسابيع', '4 أسابيع', '5 أسابيع'] },
  ];
  const KEY = 'alb-etapes-budget';
  const MIN = 40000, MAX = 1000000;

  const group = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const round = (v) => (v >= 10000 ? Math.round(v / 100) * 100 : Math.round(v / 10) * 10);
  const says = (lo, hi, one) => (one ? group(round(lo)) : `${group(round(lo))} – ${group(round(hi))}`);

  /* ---------- the planner ---------- */
  const plan = $('[data-plan]');
  const input = $('[data-budget]');
  const range = $('[data-range]');
  const presets = $$('[data-preset]');
  const amts = $$('[data-amt]');
  let budget = 180000;

  const tween = (el, lo, hi, one) => {
    const from = el._v || [lo, hi];
    el._v = [lo, hi];
    cancelAnimationFrame(el._raf);
    if (reduce || !el.isConnected) { el.textContent = says(lo, hi, one); return; }
    const t0 = performance.now();
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 450);
      const e = 1 - Math.pow(1 - k, 3);
      el.textContent = says(from[0] + (lo - from[0]) * e, from[1] + (hi - from[1]) * e, one);
      if (k < 1) el._raf = requestAnimationFrame(step);
    };
    el._raf = requestAnimationFrame(step);
  };

  const paint = (opts = {}) => {
    amts.forEach((el) => {
      const p = PH[+el.dataset.amt];
      tween(el, budget * p.lo / 100, budget * p.hi / 100, p.lo === p.hi);
    });
    if (!opts.keepRange) range.value = Math.min(MAX, Math.max(MIN, budget));
    range.style.setProperty('--p', `${((range.value - MIN) / (MAX - MIN)) * 100}%`);
    presets.forEach((b) => b.classList.toggle('is-on', +b.dataset.preset === budget));
    try { localStorage.setItem(KEY, String(budget)); } catch (e) { /* private mode */ }
  };
  const setBudget = (v, opts = {}) => {
    budget = Math.max(0, Math.min(99999999, Math.round(v) || 0));
    if (!opts.typing) input.value = group(budget);
    paint(opts);
  };

  if (plan) {
    try { const saved = +localStorage.getItem(KEY); if (saved > 0) budget = saved; } catch (e) { /* private mode */ }
    setBudget(budget);
    input.addEventListener('input', () => setBudget(+input.value.replace(/\D/g, ''), { typing: true }));
    input.addEventListener('change', () => { if (!budget) budget = 180000; setBudget(budget); });
    input.addEventListener('focus', () => input.select());
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); input.blur(); } });
    $('.et-budget-f', plan).addEventListener('click', () => input.focus());
    range.addEventListener('input', () => setBudget(+range.value, { keepRange: true }));
    presets.forEach((b) => b.addEventListener('click', () => setBudget(+b.dataset.preset)));
  }

  /* ---------- one phase lit across the planner ---------- */
  const rows = $$('[data-row]');
  const segs = $$('[data-seg]');
  const cards = $$('[data-card]');
  const light = (i) => {
    rows.forEach((r) => r.classList.toggle('is-on', +r.dataset.row === i));
    segs.forEach((s) => s.classList.toggle('is-on', +s.dataset.seg === i));
  };
  const goCard = (i) => {
    const card = cards[i];
    if (!card) return;
    card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    card.classList.remove('is-flash'); void card.offsetWidth; card.classList.add('is-flash');
  };
  rows.forEach((r) => {
    const i = +r.dataset.row;
    r.addEventListener('mouseenter', () => light(i));
    r.addEventListener('focusin', () => light(i));
    $('a', r).addEventListener('click', (e) => { e.preventDefault(); goCard(i); });
  });
  segs.forEach((s) => {
    const i = +s.dataset.seg;
    s.addEventListener('mouseenter', () => light(i));
    s.addEventListener('click', () => goCard(i));
  });
  if (plan) {
    plan.addEventListener('mouseleave', () => light(-1));
    plan.addEventListener('focusout', (e) => { if (!plan.contains(e.relatedTarget)) light(-1); });
  }

  /* ---------- phones: a card's details in the sheet ---------- */
  $$('[data-more]').forEach((btn) => btn.addEventListener('click', () => {
    const card = btn.closest('.et-card');
    const node = document.createElement('div');
    node.className = 'et-sheet';
    ['.et-facts', '.et-amt', '.et-what', '.et-tags', '.et-tip'].forEach((s) => {
      const el = $(s, card);
      if (el) node.appendChild(el.cloneNode(true));
    });
    $$('[data-amt]', node).forEach((el) => el.removeAttribute('data-amt'));
    const title = $('h3', card).textContent.replace(/^المرحلة \d+:\s*/, '');
    const n = +card.dataset.card + 1;
    if (window.ALB_SHEET) window.ALB_SHEET.open({ kicker: `المرحلة ${n} من 6`, title, node });
    else card.classList.toggle('is-open');
  }));

  /* ---------- how long it takes ---------- */
  const gantt = $('[data-gantt]');
  const total = $('[data-total]');
  const paceBtns = $$('[data-pace]');
  const months = (m) => `قرابة ${m} ${m <= 10 ? 'أشهر' : 'شهر'}`;
  const setPace = (p, focus) => {
    let at = 0;
    $$('[data-g]', gantt).forEach((li) => {
      const ph = PH[+li.dataset.g];
      const bar = $('.et-gt i', li);
      bar.style.setProperty('--s', at.toFixed(3));
      bar.style.setProperty('--w', ph.d[p].toFixed(3));
      $('[data-gd]', li).textContent = ph.t[p];
      at += ph.d[p];
    });
    const was = total.textContent;
    total.textContent = months(Math.round(at));
    if (was !== total.textContent) { total.classList.remove('is-bump'); void total.offsetWidth; total.classList.add('is-bump'); }
    paceBtns.forEach((b) => {
      const on = +b.dataset.pace === p;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
  };
  if (gantt) {
    setPace(1);
    paceBtns.forEach((b) => {
      b.addEventListener('click', () => setPace(+b.dataset.pace));
      b.addEventListener('keydown', (e) => {
        const cur = +b.dataset.pace;
        // right-to-left: the left arrow goes to the next choice
        const next = e.key === 'ArrowLeft' ? Math.min(2, cur + 1) : e.key === 'ArrowRight' ? Math.max(0, cur - 1) : null;
        if (next === null) return;
        e.preventDefault();
        setPace(next, true);
      });
    });
    $$('[data-g]', gantt).forEach((li) => {
      li.addEventListener('mouseenter', () => { gantt.classList.add('is-hover'); li.classList.add('is-on'); });
      li.addEventListener('mouseleave', () => { gantt.classList.remove('is-hover'); li.classList.remove('is-on'); });
    });
  }
})();
