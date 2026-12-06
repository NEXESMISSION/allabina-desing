/* =========================================================
   Al Labina — price observatory (prix.html)
   Search by name, filter by group, the group bar gets a shadow once it sticks.
   ========================================================= */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  if (!$('[data-px]')) return;

  const groups = $$('[data-group]');
  const cards = $$('.px-card');
  const tabs = $$('[data-cat]');
  const q = $('[data-q]');
  const count = $('[data-count]');
  const countW = $('[data-countw]');
  const empty = $('[data-empty]');
  const list = $('[data-list]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Arabic-friendly matching: no diacritics, one shape for alef / ta marbuta / alef maqsura
  const norm = (s) => String(s || '').toLowerCase()
    .replace(/[ً-ْٰـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ');
  const plural = (n) => (n === 1 ? 'مادّة وحدة' : n === 2 ? 'مادّتين' : n >= 3 && n <= 10 ? 'موادّ' : 'مادّة');
  cards.forEach((c) => { c.dataset.t = norm(`${c.textContent} ${c.dataset.k || ''}`); });

  let cat = '';
  const groupOf = (c) => c.closest('[data-group]').dataset.group;
  const hit = (c, words) => words.every((w) => c.dataset.t.includes(w));

  function apply() {
    const words = norm(q ? q.value.trim() : '').split(' ').filter(Boolean);
    let total = 0;
    groups.forEach((g) => {
      const inCat = !cat || g.dataset.group === cat;
      let n = 0;
      $$('.px-card', g).forEach((c) => { const ok = inCat && hit(c, words); c.hidden = !ok; if (ok) n++; });
      g.hidden = n === 0;
      total += n;
      const gn = $('[data-gn]', g); const gw = $('[data-gw]', g);
      if (gn) gn.textContent = n;
      if (gw) gw.textContent = plural(n);
    });
    if (count) count.textContent = total;
    if (countW) countW.textContent = plural(total);
    if (empty) empty.hidden = total > 0;
    // each tab shows how many items it would give for the current search
    tabs.forEach((t) => {
      const c = t.dataset.cat;
      const n = cards.filter((x) => (!c || groupOf(x) === c) && hit(x, words)).length;
      const em = $('em', t);
      if (em) em.textContent = n;
    });
  }

  function pick(c, scroll) {
    cat = c;
    tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.cat === c)));
    apply();
    const on = tabs.find((t) => t.dataset.cat === c);
    if (on && on.parentElement.scrollWidth > on.parentElement.clientWidth) {
      on.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
    }
    try { history.replaceState(null, '', c ? `#${c}` : location.pathname + location.search); } catch (_) { /* file:// */ }
    if (scroll && list) {
      const top = list.getBoundingClientRect().top;
      if (top < 0 || top > innerHeight * .7) window.scrollTo({ top: Math.max(0, scrollY + top - 140), behavior: reduce ? 'auto' : 'smooth' });
    }
  }

  tabs.forEach((t) => t.addEventListener('click', () => pick(t.dataset.cat, true)));
  if (q) {
    q.addEventListener('input', apply);
    q.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); if (list) window.scrollTo({ top: Math.max(0, scrollY + list.getBoundingClientRect().top - 140), behavior: reduce ? 'auto' : 'smooth' }); }
    });
  }
  $('[data-reset]')?.addEventListener('click', () => { if (q) q.value = ''; pick('', true); q?.focus({ preventScroll: true }); });

  // the bar gets a line and a shadow once it sticks under the header
  const bar = $('[data-bar]');
  const sentinel = $('[data-sentinel]');
  if (bar && sentinel && 'IntersectionObserver' in window) {
    new IntersectionObserver(([e]) => bar.classList.toggle('is-stuck', !e.isIntersecting && e.boundingClientRect.top < 0), { rootMargin: '-80px 0px 0px 0px' }).observe(sentinel);
  }

  // the price ticker: a click shows that card (even when a group or a search hides it) and makes it glow
  document.addEventListener('click', (e) => {
    const a = e.target.closest('.px-tk');
    if (!a) return;
    const card = document.getElementById(a.getAttribute('href').slice(1));
    if (!card) return;
    e.preventDefault();
    if (card.hidden) { if (q) q.value = ''; pick('', false); }
    card.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
    card.classList.remove('is-flash'); void card.offsetWidth; card.classList.add('is-flash');
  });

  // open on a group from the address: prix.html#fin
  const h = location.hash.slice(1);
  if (h && tabs.some((t) => t.dataset.cat === h)) pick(h, false);
  else apply();
})();
