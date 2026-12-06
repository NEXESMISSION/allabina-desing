/* «أعلن معنا» — publicite.html: the showcase in the browser preview turns, the five steps follow the form,
   and the request form checks itself and thanks (no backend yet: nothing is sent). */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- the showcase turns while it is on screen ---------- */
  const show = $('[data-rotator]');
  if (show && !reduce) {
    const slides = $$('.pb-slide', show);
    const dots = $$('.pb-show-dots i', show);
    let at = 0;
    let timer = 0;
    let onScreen = false;
    const go = () => {
      slides[at].classList.remove('is-on');
      if (dots[at]) dots[at].classList.remove('is-on');
      at = (at + 1) % slides.length;
      slides[at].classList.add('is-on');
      if (dots[at]) dots[at].classList.add('is-on');
    };
    const run = () => { clearInterval(timer); if (onScreen && !document.hidden) timer = setInterval(go, 3500); };
    if ('IntersectionObserver' in window) new IntersectionObserver(([en]) => { onScreen = en.isIntersecting; run(); }).observe(show);
    else { onScreen = true; run(); }
    document.addEventListener('visibilitychange', run);
  }

  /* ---------- the form + the five steps ---------- */
  const form = $('[data-ad-form]');
  if (!form) return;
  const wrap = $('[data-form-wrap]');
  const done = $('[data-done]');
  const doneT = $('[data-done-t]');
  const doneText = doneT.textContent;
  const stepsBox = $('[data-steps]');
  const steps = $$('[data-st]');
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const phone = form.elements.phone;
  const nameIn = form.elements.name;
  const okName = () => nameIn.value.trim().length >= 3;
  const okPhone = () => /^[2-9]\d{7}$/.test(phone.value.replace(/\D/g, ''));

  /* stage 0: writing · 1: name and number are good, ready to send · 2: sent, the team calls next */
  const stage = (n) => {
    steps.forEach((s, i) => {
      s.classList.toggle('is-done', n >= 1 && i === 0);
      s.classList.toggle('is-on', n === 0 ? i === 0 : i === 1);
    });
    if (stepsBox) stepsBox.style.setProperty('--fill', n === 0 ? '0' : n === 1 ? '.13' : '.25');
  };
  const live = () => {
    $('[data-q="name"]', form).classList.toggle('is-ok', okName());
    $('[data-q="phone"]', form).classList.toggle('is-ok', okPhone());
    stage(okName() && okPhone() ? 1 : 0);
  };

  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-pick-space]');
    if (!a) return;
    const r = form.querySelector(`input[name="space"][value="${a.dataset.pickSpace}"]`);
    if (r) r.checked = true;
  });

  /* phone: digits only, shown as 98 124 111 */
  phone.addEventListener('input', () => {
    const d = phone.value.replace(/\D/g, '').slice(0, 8);
    const f = [d.slice(0, 2), d.slice(2, 5), d.slice(5)].filter(Boolean).join(' ');
    if (phone.value !== f) phone.value = f;
  });
  form.addEventListener('input', (e) => {
    const q = e.target.closest('.pb-q.has-err');
    if (q) q.classList.remove('has-err');
    live();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = nameIn.value.trim();
    const tel = phone.value.replace(/\D/g, '');
    const bad = [['name', !okName()], ['phone', !okPhone()]].filter(([, b]) => b).map(([k]) => k);
    $$('.pb-q[data-q]', form).forEach((q) => q.classList.toggle('has-err', bad.includes(q.dataset.q)));
    if (bad.length) { form.querySelector(`[data-q="${bad[0]}"] input`).focus(); return; }
    /* no backend yet: this is where the request would be POSTed. A filled "site" field means a bot: thank it and drop it. */
    const ph = `${tel.slice(0, 2)} ${tel.slice(2, 5)} ${tel.slice(5)}`;
    doneT.innerHTML = `شكراً ${esc(name.split(/\s+/)[0])}. واحد من الفريق يكلّمك على <bdi dir="ltr">${ph}</bdi> باش نتّفقو على المدّة، وبعد تبعثلنا تصويرتك.`;
    wrap.hidden = true;
    done.hidden = false;
    stage(2);
    done.focus({ preventScroll: true });
    const top = done.getBoundingClientRect().top;
    if (top < 90 || top > window.innerHeight - 200) window.scrollTo({ top: window.scrollY + top - 160, behavior: reduce ? 'auto' : 'smooth' });
  });

  $('[data-again]').addEventListener('click', () => {
    form.reset();
    $$('.pb-q', form).forEach((q) => q.classList.remove('is-ok', 'has-err'));
    doneT.textContent = doneText;
    done.hidden = true;
    wrap.hidden = false;
    stage(0);
    nameIn.focus();
  });

  stage(0);
})();
