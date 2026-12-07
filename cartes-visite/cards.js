/* Business-card board: your details on every card, the QR code, the hero fan, tilt, flip, zoom and print. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = matchMedia('(max-width: 640px)');

  /* ---------- your details ---------- */
  const KEY = 'alb-card-me';
  const DEF = { name: 'الاسم واللقب', role: 'مستشار مشاريع', nameFr: 'Prénom Nom', roleFr: 'Conseiller projets', tel: '98 124 111', mail: 'contact@allabina.site', qr: 'site' };
  let me = {};
  try { me = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { me = {}; }
  const val = (k) => String(me[k] || '').trim() || DEF[k];
  const digits = () => val('tel').replace(/\D/g, '').replace(/^216(?=\d{8}$)/, '');
  const tel = () => { const d = digits(); return `+216 ${d.length === 8 ? d.replace(/(\d{2})(\d{3})(\d{3})/, '$1 $2 $3') : val('tel')}`; };
  const qrText = () => (val('qr') === 'wa' && digits().length === 8 ? `https://wa.me/216${digits()}` : 'https://www.allabina.site');

  let lastQr = '';
  const paint = (live) => {
    $$('[data-f]').forEach((el) => {
      const t = el.dataset.f === 'tel' ? tel() : val(el.dataset.f);
      if (el.textContent === t) return;
      el.textContent = t;
      if (live && !reduce) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
    });
    const q = qrText();
    if (q !== lastQr && window.ALB_QR) {
      lastQr = q;
      const svg = window.ALB_QR.svg(q);
      $$('[data-qr]').forEach((b) => { b.innerHTML = svg; });
    }
  };

  const form = $('[data-me]');
  if (form) {
    Object.keys(DEF).forEach((k) => {
      if (k === 'qr') { const r = form.querySelector(`input[name="qr"][value="${val('qr')}"]`); if (r) r.checked = true; return; }
      if (form.elements[k] && me[k]) form.elements[k].value = me[k];
    });
    form.addEventListener('input', (e) => {
      const { name, value } = e.target;
      if (!name) return;
      me[name] = value;
      try { localStorage.setItem(KEY, JSON.stringify(me)); } catch { /* private mode */ }
      paint(true);
    });
    form.addEventListener('submit', (e) => e.preventDefault());
    form.addEventListener('reset', () => {
      me = {};
      try { localStorage.removeItem(KEY); } catch { /* private mode */ }
      setTimeout(() => paint(true));
    });
  }

  /* ---------- hero fan: the six fronts take turns at the front ---------- */
  const fan = $('[data-fan]');
  const fronts = $$('.side--f [data-cv]');
  const cards = fronts.map((cv, i) => {
    const c = cv.cloneNode(true);
    c.removeAttribute('data-cv');
    c.dataset.pos = i;
    c.addEventListener('click', () => document.getElementById(cv.dataset.go)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' }));
    fan?.append(c);
    return c;
  });
  paint(false);

  if (fan && !reduce && cards.length) {
    let timer = 0, seen = true, hover = false;
    const turn = () => cards.forEach((c) => { c.dataset.pos = (Number(c.dataset.pos) + cards.length - 1) % cards.length; });
    const run = () => { clearInterval(timer); if (seen && !hover && !document.hidden) timer = setInterval(turn, 2600); };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }).observe(fan);
    fan.addEventListener('pointerenter', () => { hover = true; run(); });
    fan.addEventListener('pointerleave', () => { hover = false; run(); });
    document.addEventListener('visibilitychange', run);
  }

  /* ---------- cards come in as you scroll ---------- */
  const ccs = $$('[data-cc]');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    ccs.forEach((cc) => io.observe(cc));
  } else ccs.forEach((cc) => cc.classList.add('is-in'));
  ccs.forEach((cc, i) => $$('[data-cv]', cc).forEach((cv) => cv.style.setProperty('--sd', `${i * .7 + (cv.closest('.side--b') ? .35 : 0)}s`)));

  /* ---------- tilt with a light that follows the pointer ---------- */
  if (!reduce && matchMedia('(hover: hover)').matches) {
    $$('[data-cv], .fan .cv').forEach((cv) => {
      cv.addEventListener('pointermove', (e) => {
        if (cv.closest('.fan') && cv.dataset.pos !== '0') return;
        const r = cv.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        cv.classList.add('is-tilt');
        cv.style.setProperty('--ry', `${(x - .5) * 16}deg`);
        cv.style.setProperty('--rx', `${(.5 - y) * 12}deg`);
        cv.style.setProperty('--gx', `${x * 100}%`);
        cv.style.setProperty('--gy', `${y * 100}%`);
        cv.style.setProperty('--go', 1);
      });
      cv.addEventListener('pointerleave', () => {
        cv.classList.remove('is-tilt');
        cv.style.setProperty('--rx', '0deg'); cv.style.setProperty('--ry', '0deg'); cv.style.setProperty('--go', 0);
      });
    });
  }

  /* ---------- flip (phones) and zoom (bigger screens) ---------- */
  const zoom = $('[data-zoom]'), stage = $('[data-zoom-stage]');
  const openZoom = (cc, back) => {
    stage.replaceChildren(...$$('[data-cv]', cc).map((cv) => {
      const c = cv.cloneNode(true);
      c.removeAttribute('data-cv'); c.removeAttribute('style');
      return c;
    }));
    stage.classList.toggle('is-v', cc.classList.contains('cc--v'));
    stage.classList.toggle('is-flip', !!back);
    zoom.showModal();
  };
  ccs.forEach((cc) => {
    const pair = $('[data-pair]', cc);
    $$('[data-cv]', cc).forEach((cv) => cv.addEventListener('click', () => {
      if (phone.matches) pair.classList.toggle('is-flip');
      else openZoom(cc, cv.closest('.side--b'));
    }));
    $('[data-flip]', cc)?.addEventListener('click', () => pair.classList.toggle('is-flip'));
  });
  stage?.addEventListener('click', () => stage.classList.toggle('is-flip'));
  $('[data-zoom-flip]')?.addEventListener('click', () => stage.classList.toggle('is-flip'));
  $('[data-zoom-close]')?.addEventListener('click', () => zoom.close());
  zoom?.addEventListener('click', (e) => { if (e.target === zoom) zoom.close(); });

  /* ---------- print: the biggest copy of every picture, then one face per page ---------- */
  const sharp = () => Promise.all($$('.board img').map((im) => {
    if (im.srcset) { const big = im.srcset.split(',').pop().trim().split(/\s+/)[0]; im.removeAttribute('srcset'); im.removeAttribute('sizes'); im.src = big; }
    im.loading = 'eager';
    return im.decode().catch(() => {});
  }));
  const printOne = async (id) => {
    document.body.dataset.printing = id;
    ccs.forEach((cc) => cc.classList.toggle('is-print', id === 'all' || cc.id === id));
    await sharp();
    window.print();
  };
  $$('button[data-print]').forEach((b) => b.addEventListener('click', () => printOne(b.dataset.print)));
  addEventListener('beforeprint', () => { if (!document.body.dataset.printing) { document.body.dataset.printing = 'all'; sharp(); } });
  addEventListener('afterprint', () => { delete document.body.dataset.printing; });
})();
