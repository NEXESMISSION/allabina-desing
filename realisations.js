/* Al Labina — success stories (realisations.html).
   The story card is browsed day by day: a day card (photo, date, count) or the arrows on the photos pick a day, and the
   three photos show that day (the third one says how many more). Any [data-photo="n"] opens photo n of the story in the
   shared viewer (gallery.js → window.ALB_GALLERY), which has one tab per day; while you browse there, the card follows,
   so closing flies back into the right photo. Photo list in #rl-photos: [id, day]. */
(() => {
  const data = document.getElementById('rl-photos');
  if (!data) return;
  const P = JSON.parse(data.textContent);
  const url = (id, w) => `https://www.allabina.site/api/files/site/${id}?w=${w}`;
  const plural = (k) => (k === 1 || k > 10 ? 'صورة' : 'صور');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const items = P.map(([id, d], i) => ({ src: url(id, 1280), thumb: url(id, 320), cap: `${d}/2026`, group: d, alt: `صورة ${i + 1} من ${P.length}، ${d}` }));

  /* ---------- the card: one day at a time ---------- */
  const card = document.querySelector('[data-story]');
  const dayBtns = card ? [...card.querySelectorAll('.rs-day')] : [];
  const DAYS = dayBtns.map((b) => ({
    btn: b, first: Number(b.dataset.first), count: Number(b.dataset.count),
    order: b.dataset.order.split(' ').map(Number), name: b.querySelector('b').textContent,
  }));
  const dayOf = (i) => DAYS.findIndex((D) => i >= D.first && i < D.first + D.count);
  let cur = 0;

  const media = card && card.querySelector('[data-media]');
  const tiles = media ? [...media.querySelectorAll('.rs-tile')] : [];
  const flagN = card && card.querySelector('[data-dn]');
  const flagD = card && card.querySelector('[data-dd]');
  const flagC = card && card.querySelector('[data-dc]');
  const steps = card ? [...card.querySelectorAll('[data-dstep]')] : [];
  const all = card && card.querySelector('[data-allphotos]');

  const fill = (D) => {
    const n = D.order.length;
    tiles.forEach((t, k) => {
      const i = D.order[k];
      t.hidden = i === undefined;
      if (i === undefined) return;
      t.dataset.photo = String(i);
      const img = t.querySelector('img');
      const id = P[i][0];
      if (k === 0) {
        img.srcset = `${url(id, 640)} 640w, ${url(id, 960)} 960w, ${url(id, 1280)} 1280w`;
        img.src = url(id, 960);
        img.alt = `صورة من نهار ${D.name}`;
      } else img.src = url(id, 640);
      let more = t.querySelector('.rs-more');
      const rest = k === 2 ? n - 3 : 0;
      if (rest > 0) {
        if (!more) { more = document.createElement('span'); more.className = 'rs-more'; t.appendChild(more); }
        more.innerHTML = `<b>+${rest}</b><small>${plural(rest)} أخرى</small>`;
        t.setAttribute('aria-label', `شوف ${n} ${plural(n)} متاع نهار ${D.name}`);
      } else {
        if (more) more.remove();
        t.setAttribute('aria-label', 'كبّر الصورة');
      }
    });
  };

  const pick = (k, opts = {}) => {
    if (!DAYS.length) return;
    k = Math.max(0, Math.min(DAYS.length - 1, k));
    if (k === cur && !opts.force) return;
    const back = k < cur;
    cur = k;
    const D = DAYS[k];
    DAYS.forEach((x, j) => x.btn.setAttribute('aria-pressed', String(j === k)));
    if (flagN) flagN.textContent = String(k + 1);
    if (flagD) flagD.textContent = D.name;
    if (flagC) flagC.textContent = `${D.count} ${plural(D.count)}`;
    steps.forEach((s) => { s.disabled = Number(s.dataset.dstep) < 0 ? k === 0 : k === DAYS.length - 1; });
    if (all) all.dataset.photo = String(D.first);
    if (opts.quiet || reduce.matches || !media) { fill(D); return; }
    /* the photos slide out and the new day slides in (RTL: a later day comes from the left) */
    media.classList.remove('is-swap', 'is-back');
    void media.offsetWidth;
    media.classList.add('is-swap');
    media.classList.toggle('is-back', back);
    fill(D);
  };

  if (card) {
    card.addEventListener('click', (e) => {
      const b = e.target.closest('.rs-day');
      if (b) { pick(Number(b.dataset.day)); return; }
      const s = e.target.closest('[data-dstep]');
      if (s) pick(cur + Number(s.dataset.dstep));
    });
    /* arrow keys move between the day cards (RTL: left = the next day) */
    card.addEventListener('keydown', (e) => {
      const b = e.target.closest('.rs-day');
      if (!b) return;
      const d = { ArrowLeft: 1, ArrowRight: -1, Home: -99, End: 99 }[e.key];
      if (!d) return;
      e.preventDefault();
      pick(cur + d);
      DAYS[cur].btn.focus();
    });
    /* swipe the photos on a phone to change the day */
    let sx = null;
    let sy = 0;
    media && media.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { sx = e.clientX; sy = e.clientY; } });
    media && media.addEventListener('pointerup', (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx;
      const dy = e.clientY - sy;
      sx = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        pick(cur + (dx > 0 ? 1 : -1));
        media.dataset.swiped = '1';
        setTimeout(() => { delete media.dataset.swiped; }, 350);
      }
    });
    media && media.addEventListener('click', (e) => { if (media.dataset.swiped) { e.stopPropagation(); e.preventDefault(); } }, true);
  }

  /* ---------- the viewer ---------- */
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-photo]');
    if (!b || !window.ALB_GALLERY) return;
    e.preventDefault();
    window.ALB_GALLERY.open({
      items,
      index: Number(b.dataset.photo) || 0,
      title: 'صور الحالة الموجودة للمقهى',
      opener: b,
      // the card follows the day you are looking at, quietly, behind the viewer
      onshow: (i) => { const k = dayOf(i); if (k >= 0 && k !== cur) pick(k, { quiet: true }); },
      // closing flies back into the photo tile that shows it, if there is one
      tile: (i) => (card ? card.querySelector(`.rs-tile[data-photo="${i}"]:not([hidden])`) : null),
    });
  });
})();
