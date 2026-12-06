/* «من نحن» — presentation.html: counters, the photo collage that follows the pointer, the running path, the client/supplier switch, dates, copy buttons, small tilts. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const seen = (el, fn, opts = { threshold: 0.3 }) => {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { fn(true); return; }
    new IntersectionObserver(([en]) => fn(en.isIntersecting), opts).observe(el);
  };

  /* today's date on the contract and the price card */
  const d = new Date();
  const p2 = (n) => String(n).padStart(2, '0');
  $$('[data-today]').forEach((el) => { el.textContent = `${p2(d.getDate())} · ${p2(d.getMonth() + 1)} · ${d.getFullYear()}`; });

  /* facts: count up (and the «0 زيادة» one counts down to zero) */
  const facts = $('.ap-facts');
  if (facts && !reduce) {
    const nums = $$('[data-count]', facts);
    const run = () => nums.forEach((el, i) => {
      const to = Number(el.dataset.count) || 0;
      const from = to === 0 ? 480 : 0;
      const t0 = performance.now() + 250 + i * 120;
      const step = (now) => {
        const k = Math.min(1, Math.max(0, (now - t0) / 1300));
        const e = 1 - Math.pow(1 - k, 3);
        el.textContent = Math.round(from + (to - from) * e);
        if (k < 1) requestAnimationFrame(step);
      };
      el.textContent = from;
      requestAnimationFrame(step);
    });
    let done = false;
    seen(facts, (on) => { if (on && !done) { done = true; run(); } });
  }

  /* the hero photo collage follows the pointer a little */
  const hero = $('.ap-hero');
  const orbit = $('.ap-collage');
  if (hero && orbit && fine && !reduce) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      orbit.style.setProperty('--ox', `${(x * 18).toFixed(1)}px`);
      orbit.style.setProperty('--oy', `${(y * 14).toFixed(1)}px`);
    });
    hero.addEventListener('pointerleave', () => { orbit.style.removeProperty('--ox'); orbit.style.removeProperty('--oy'); });
  }

  /* the path: one step lights up after the other, the brick runs along the rail */
  const steps = $$('[data-step]');
  const rail = $('.ap-rail');
  const runner = $('[data-runner] .ic3d');
  if (steps.length) {
    let k = 0;
    let timer = 0;
    let held = false;
    let visible = false;
    const show = (n) => {
      k = (n + steps.length) % steps.length;
      steps.forEach((s, i) => s.classList.toggle('is-on', i === k));
      if (rail) rail.style.setProperty('--fill', (k / (steps.length - 1)).toFixed(4));
      if (runner && !reduce) { runner.style.animation = 'none'; void runner.offsetWidth; runner.style.animation = ''; }
    };
    const tick = () => { clearInterval(timer); if (!reduce && visible && !held) timer = setInterval(() => show(k + 1), 2600); };
    show(0);
    steps.forEach((s, i) => {
      const hold = () => { held = true; show(i); tick(); };
      const free = () => { held = false; tick(); };
      s.addEventListener('pointerenter', hold);
      s.addEventListener('pointerleave', free);
      s.addEventListener('focusin', hold);
      s.addEventListener('focusout', free);
    });
    seen(steps[0].closest('.ap-track'), (on) => { visible = on; tick(); }, { threshold: 0.25 });
  }

  /* client or supplier: a two-tab switch; it flips on its own until someone touches it */
  const sw = $('[data-switch]');
  if (sw) {
    const tabs = $$('[role="tab"]', sw);
    const section = sw.closest('section');
    let auto = !reduce;
    let flip = 0;
    let over = false;
    const pick = (who, focus) => {
      tabs.forEach((t) => {
        const on = t.dataset.who === who;
        t.setAttribute('aria-selected', on);
        t.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(t.getAttribute('aria-controls'));
        if (!panel) return;
        if (on && panel.hidden) {
          panel.hidden = false;
          panel.classList.remove('is-swap');
          void panel.offsetWidth;
          panel.classList.add('is-swap');
        } else if (!on) panel.hidden = true;
        if (on && focus) t.focus();
      });
      sw.classList.toggle('is-pro', who === 'pro');
    };
    const stop = () => { auto = false; clearInterval(flip); };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => { stop(); pick(t.dataset.who); });
      t.addEventListener('keydown', (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
        e.preventDefault();
        stop();
        let n = i;
        if (e.key === 'Home') n = 0;
        else if (e.key === 'End') n = tabs.length - 1;
        else n = (i + (e.key === 'ArrowLeft' ? 1 : -1) + tabs.length) % tabs.length; /* RTL: left = next */
        pick(tabs[n].dataset.who, true);
      });
    });
    if (section) {
      section.addEventListener('pointerenter', () => { over = true; });
      section.addEventListener('pointerleave', () => { over = false; });
      section.addEventListener('focusin', () => { over = true; });
      section.addEventListener('focusout', () => { over = false; });
      seen(section, (on) => {
        clearInterval(flip);
        if (on && auto) flip = setInterval(() => {
          if (over || !auto) return;
          const cur = tabs.find((t) => t.getAttribute('aria-selected') === 'true');
          pick(cur && cur.dataset.who === 'client' ? 'pro' : 'client');
        }, 6500);
      });
    }
  }

  /* company card: copy buttons + a light tilt */
  const status = $('[data-copied]');
  let hideStatus = 0;
  $$('.ap-copy').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const v = btn.dataset.copy;
      let ok = false;
      try { await navigator.clipboard.writeText(v); ok = true; } catch (err) {
        const ta = document.createElement('textarea');
        ta.value = v; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0';
        document.body.appendChild(ta); ta.select();
        try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
        ta.remove();
      }
      if (!ok) return;
      btn.classList.add('is-done');
      setTimeout(() => btn.classList.remove('is-done'), 1800);
      if (status) {
        status.textContent = 'تنسخ ✓';
        status.classList.add('is-on');
        clearTimeout(hideStatus);
        hideStatus = setTimeout(() => status.classList.remove('is-on'), 1800);
      }
    });
  });
  const card = $('.ap-card');
  if (card && fine && !reduce) {
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.setProperty('--ry', `${(x * 6).toFixed(2)}deg`);
      card.style.setProperty('--rx', `${(-y * 6).toFixed(2)}deg`);
    });
    card.addEventListener('pointerleave', () => { card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); });
  }
})();
