/* One success story — realisation.html. Registers the 43 photos with the shared viewer (gallery.js), shuffles the
   hero deck, counts the numbers up, keeps the day rail on the day being read, copies the link. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const data = $('#rz-photos');
  const metaEl = $('#rz-meta');
  if (!data || !metaEl) return;
  const P = JSON.parse(data.textContent);
  const M = JSON.parse(metaEl.textContent);
  const url = (id, w) => `https://www.allabina.site/api/files/site/${id}?w=${w}`;

  /* ---------- the viewer ---------- */
  if (window.ALB_GALLERY) {
    window.ALB_GALLERY.set('story', {
      title: M.title,
      items: P.map(([id, d], i) => ({
        src: url(id, 1280), thumb: url(id, 320), group: d,
        cap: `${M.wd[d] || ''} ${d}/2026 · المرحلة 1: الدراسات`, alt: `صورة ${i + 1} من ${P.length}، ${d}`,
      })),
    });
  }
  /* tiles stop shimmering once their photo is in */
  $$('.rz-ph img, .rz-card img').forEach((im) => {
    const done = () => im.parentElement.classList.add('is-loaded');
    if (im.complete && im.naturalWidth) done(); else im.addEventListener('load', done, { once: true });
  });

  /* ---------- hero deck: the top photo flies to the back every few seconds ---------- */
  const deck = $('[data-deck]');
  if (deck && !reduce) {
    const cards = $$('.rz-card', deck);
    let hold = false;
    let seen = true;
    deck.addEventListener('pointerenter', () => { hold = true; });
    deck.addEventListener('pointerleave', () => { hold = false; });
    deck.addEventListener('focusin', () => { hold = true; });
    deck.addEventListener('focusout', () => { hold = false; });
    new IntersectionObserver(([en]) => { seen = en.isIntersecting; }).observe(deck);
    const turn = () => {
      if (hold || !seen || document.hidden || window.ALB_GALLERY?.isOpen) return;
      const top = cards.find((c) => c.dataset.pos === '0');
      if (!top || top.classList.contains('is-flick')) return;
      top.classList.add('is-flick');
      cards.forEach((c) => { if (c !== top) c.dataset.pos = String(Number(c.dataset.pos) - 1); });
      top.addEventListener('animationend', () => { top.dataset.pos = String(cards.length - 1); top.classList.remove('is-flick'); }, { once: true });
    };
    setTimeout(() => { deck.classList.add('is-live'); setInterval(turn, 3800); }, 2200);
  }

  /* ---------- numbers count up once the hero is in ---------- */
  const nums = $$('[data-count]');
  if (nums.length && !reduce) {
    nums.forEach((b) => { b.textContent = '0'; });
    const run = () => nums.forEach((b) => {
      const to = Number(b.dataset.count);
      const t0 = performance.now() + 450;
      const tick = (now) => {
        const k = Math.min(1, Math.max(0, (now - t0) / 1100));
        b.textContent = String(Math.round(to * (1 - Math.pow(1 - k, 3))));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    const io = new IntersectionObserver(([en]) => { if (en.isIntersecting) { io.disconnect(); run(); } });
    io.observe(nums[0]);
  }

  /* ---------- the day rail follows the day being read ---------- */
  const rail = $('[data-rail]');
  const links = $$('[data-day]', rail || document);
  const blocks = $$('[data-day-block]');
  const daysBox = $('.rz-days');
  if (rail && blocks.length) {
    let raf = 0;
    let cur = -1;
    const pick = () => {
      raf = 0;
      const line = rail.getBoundingClientRect().bottom + window.innerHeight * 0.18;
      let k = 0;
      blocks.forEach((b, i) => { if (b.getBoundingClientRect().top < line) k = i; });
      if (k !== cur) {
        cur = k;
        links.forEach((a, i) => { a.classList.toggle('is-on', i === k); if (i === k) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
      }
      const r = daysBox.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (line - r.top) / r.height));
      rail.style.setProperty('--p', p.toFixed(4));
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(pick); };
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    pick();
  }

  /* ---------- share ---------- */
  const share = M.share;
  const text = `${M.title} · اللّبنة`;
  $$('[data-share="fb"]').forEach((a) => { a.href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(share)}`; });
  $$('[data-share="wa"]').forEach((a) => { a.href = `https://wa.me/?text=${encodeURIComponent(`${text}\n${share}`)}`; });
  const copy = async () => {
    try { await navigator.clipboard.writeText(share); return true; } catch (_) {
      const t = document.createElement('textarea');
      t.value = share; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(t); t.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (__) { ok = false; }
      t.remove();
      return ok;
    }
  };
  $$('[data-copy]').forEach((b) => b.addEventListener('click', async () => {
    const ok = await copy();
    const label = $('[data-copy-t]', b);
    const was = label ? label.textContent : '';
    b.classList.add('is-done');
    if (label) label.textContent = ok ? 'تنسخ ✓' : 'ما تنسخش';
    b.setAttribute('aria-label', ok ? 'الرابط تنسخ' : 'ما تنسخش الرابط');
    setTimeout(() => { b.classList.remove('is-done'); if (label) label.textContent = was; b.setAttribute('aria-label', 'انسخ الرابط'); }, 1800);
  }));
})();
