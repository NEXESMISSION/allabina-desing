/* Al Labina — choose your architect (architectes.html).
   Filters the office cards by type (all / interior design) and specialty; the counts follow the type.
   Links: ?type=interieur · ?sp=villa|maison|immeuble|sante|commerce|tourisme|renovation|interieur */
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const grid = $('[data-grid]');
  if (!grid) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const cards = $$('.ah-card', grid);
  const chips = $$('.ah-chip');
  const segs = $$('.ah-seg [data-type]');
  const SP = new Set(chips.map((c) => c.dataset.sp).filter(Boolean));
  const label = (sp) => chips.find((c) => c.dataset.sp === sp)?.querySelector('span:not(.ah-chip-ic)')?.textContent || '';

  const url = new URL(location.href);
  const S = {
    type: url.searchParams.get('type') === 'interieur' ? 'interieur' : '',
    sp: SP.has(url.searchParams.get('sp')) ? url.searchParams.get('sp') : '',
  };

  const inType = (c) => !S.type || c.dataset.int === '1';
  const hasSp = (c, sp) => !sp || c.dataset.sp.split(' ').includes(sp);
  const offices = (n) => (n === 1 ? 'مكتب' : n <= 10 ? 'مكاتب' : 'مكتب');

  function paint(animate) {
    let k = 0;
    let shown = 0;
    cards.forEach((c) => {
      const on = inType(c) && hasSp(c, S.sp);
      c.hidden = !on;
      c.classList.remove('is-show');
      if (!on) return;
      shown += 1;
      if (animate && !reduce) {
        void c.offsetWidth; // restart the entrance
        c.style.setProperty('--k', k++);
        c.classList.add('is-show');
      }
    });
    chips.forEach((ch) => {
      const n = cards.filter((c) => inType(c) && hasSp(c, ch.dataset.sp)).length;
      ch.querySelector('em').textContent = n;
      ch.classList.toggle('is-zero', !n);
      ch.setAttribute('aria-pressed', String(ch.dataset.sp === S.sp));
    });
    segs.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.type === S.type)));

    const bits = [];
    if (S.type) bits.push('تصميم داخلي');
    if (S.sp) bits.push(label(S.sp));
    $('[data-count]').innerHTML = `<b>${shown}</b> ${offices(shown)}${bits.map((t) => `<i>·</i>${t}`).join('')}`;
    $('[data-empty]').hidden = shown > 0;
    $$('[data-clear]').forEach((b) => { if (b.classList.contains('ah-clear')) b.hidden = !S.type && !S.sp; });

    const u = new URL(location.href);
    [['type', S.type], ['sp', S.sp]].forEach(([n, v]) => (v ? u.searchParams.set(n, v) : u.searchParams.delete(n)));
    history.replaceState(null, '', u.pathname + u.search + u.hash);
  }

  chips.forEach((ch) => ch.addEventListener('click', () => {
    S.sp = ch.dataset.sp;
    paint(true);
  }));
  segs.forEach((b) => b.addEventListener('click', () => {
    if (S.type === b.dataset.type) return;
    S.type = b.dataset.type;
    // a specialty with nobody left in the new type is dropped instead of showing an empty list
    if (S.sp && !cards.some((c) => inType(c) && hasSp(c, S.sp))) S.sp = '';
    paint(true);
  }));
  $$('[data-clear]').forEach((b) => b.addEventListener('click', () => {
    S.type = '';
    S.sp = '';
    paint(true);
  }));

  paint(false);
})();
