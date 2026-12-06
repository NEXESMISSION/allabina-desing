/* =========================================================
   Al Labina — building companies directory (annuaire.html)
   The cards are in the HTML; this file filters them by name search, category chip and wilaya,
   keeps the counts right and remembers the filters in the address (?cat=…&w=…&q=…).
   ========================================================= */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const grid = $('[data-grid]');
  if (!grid) return;
  const cards = $$('.an-card', grid);
  const q = $('[data-q]');
  const wil = $('[data-wil]');
  const chips = $$('.an-chip');
  const countEl = $('[data-count]');
  const empty = $('[data-empty]');
  const headClear = $('.an-head [data-clear]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* same folding as the data-s text written in the HTML: no accents or vowel marks, one alef, ه for ة, ي for ى */
  const norm = (s) => String(s || '').toLowerCase().normalize('NFD')
    .replace(/[̀-ًͯ-ٰٟ]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ـ/g, '')
    .replace(/\s+/g, ' ').trim();

  const catName = (k) => { const c = chips.find((b) => b.dataset.cat === k); return c ? $('.an-chip-t', c).textContent : ''; };
  const howMany = (n) => (n === 0 ? 'حتّى شركة' : n === 1 ? '<b>شركة وحدة</b>' : n === 2 ? '<b>شركتين</b>' : n <= 10 ? `<b>${n}</b> شركات` : `<b>${n}</b> شركة`);
  /* bring a chip into view inside its own row, without moving the page */
  const showChip = (b, smooth) => {
    if (!b) return;
    const row = b.parentElement; const br = b.getBoundingClientRect(); const rr = row.getBoundingClientRect();
    const d = br.left < rr.left + 8 ? br.left - rr.left - 16 : br.right > rr.right - 8 ? br.right - rr.right + 16 : 0;
    if (d) row.scrollBy({ left: d, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  };
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const S = { cat: '', w: '', q: '' };

  function fits(c, words, cat) {
    return (!cat || c.dataset.cat === cat) && (!S.w || c.dataset.wil === S.w) && words.every((w) => c.dataset.s.includes(w));
  }

  function apply({ animateAll = false } = {}) {
    const words = norm(S.q).split(' ').filter(Boolean);
    let n = 0; let k = 0;
    cards.forEach((c) => {
      const ok = fits(c, words, S.cat);
      const wasHidden = c.hidden;
      c.hidden = !ok;
      if (!ok) return;
      n++;
      if (!reduce && (wasHidden || animateAll)) {
        c.style.setProperty('--k', Math.min(k++, 14));
        c.classList.remove('is-show'); void c.offsetWidth; c.classList.add('is-show');
      }
    });

    /* how many each chip would show with the other filters as they are */
    chips.forEach((b) => {
      const m = cards.reduce((t, c) => t + (fits(c, words, b.dataset.cat) ? 1 : 0), 0);
      const em = $('em', b);
      if (em) em.textContent = m;
      b.classList.toggle('is-zero', m === 0);
      b.setAttribute('aria-pressed', String(b.dataset.cat === S.cat));
    });

    const parts = [howMany(n)];
    if (S.cat) parts.push(esc(catName(S.cat)));
    parts.push(S.w ? `في ${esc(S.w)}` : 'في كل الولايات');
    if (S.q.trim()) parts.push(`فيها «${esc(S.q.trim())}»`);
    countEl.innerHTML = parts.join('<i>·</i>');

    empty.hidden = n > 0;
    headClear.hidden = !(S.cat || S.w || S.q.trim());

    const u = new URL(location.href);
    ['cat', 'w', 'q'].forEach((p) => { const v = p === 'q' ? S.q.trim() : S[p]; if (v) u.searchParams.set(p, v); else u.searchParams.delete(p); });
    if (u.href !== location.href) history.replaceState(null, '', u);
  }

  /* ---------- search ---------- */
  let t = 0;
  q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { S.q = q.value; apply(); }, 90); });
  $('[data-find]').addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(t); S.q = q.value; apply(); q.blur(); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    if (/INPUT|TEXTAREA|SELECT/.test(tag) || document.activeElement?.isContentEditable) return;
    e.preventDefault(); q.focus();
  });

  /* ---------- wilaya (the custom list from picker.js sits on top of this select) ---------- */
  wil.addEventListener('change', () => { S.w = wil.value; apply(); });

  /* ---------- category chips ---------- */
  chips.forEach((b) => b.addEventListener('click', () => {
    S.cat = b.dataset.cat === S.cat ? '' : b.dataset.cat;
    apply();
    showChip(chips.find((c) => c.dataset.cat === S.cat), true);
  }));

  /* ---------- clear everything ---------- */
  $$('[data-clear]').forEach((b) => b.addEventListener('click', () => {
    S.cat = ''; S.w = ''; S.q = '';
    q.value = ''; wil.value = '';
    apply({ animateAll: true });
  }));

  /* ---------- start from the address, if it carries filters ---------- */
  const p = new URLSearchParams(location.search);
  const cat0 = p.get('cat') || '';
  const w0 = p.get('w') || '';
  if (chips.some((b) => b.dataset.cat === cat0)) S.cat = cat0;
  if ([...wil.options].some((o) => o.value === w0)) { S.w = w0; wil.value = w0; }
  S.q = (p.get('q') || '').slice(0, 80);
  q.value = S.q;
  apply({ animateAll: true });
  showChip(chips.find((c) => c.dataset.cat === S.cat), false);
})();
