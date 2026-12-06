/* Al Labina — terms, privacy and contact (conditions.html, confidentialite.html, contact.html).
   The contents list follows the article you are reading, the print button prints the text,
   and the copy buttons copy a phone number, an email, an address or the company ID. */
(() => {
  'use strict';
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- contents: mark the article in view ---------- */
  const links = $$('.lg-toc a[href^="#"]');
  const arts = links.map((a) => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
  if (arts.length) {
    let raf = 0;
    const mark = () => {
      raf = 0;
      // the last article whose top has passed the upper third of the screen; at the very bottom, the last article
      let cur = arts[0];
      for (const el of arts) if (el.getBoundingClientRect().top < window.innerHeight * 0.35) cur = el;
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) cur = arts[arts.length - 1];
      links.forEach((a) => a.setAttribute('aria-current', String(a.getAttribute('href') === `#${cur.id}`)));
    };
    window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(mark); }, { passive: true });
    mark();
  }

  /* ---------- print ---------- */
  $$('[data-print]').forEach((b) => b.addEventListener('click', () => window.print()));

  /* ---------- copy ---------- */
  $$('.ct-copy[data-copy]').forEach((btn) => {
    const label = btn.getAttribute('aria-label');
    let back = 0;
    btn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(btn.dataset.copy); } catch (err) { return; }
      btn.classList.add('is-done');
      btn.setAttribute('aria-label', 'تنسخ');
      clearTimeout(back);
      back = setTimeout(() => { btn.classList.remove('is-done'); btn.setAttribute('aria-label', label); }, 1800);
    });
  });
})();
