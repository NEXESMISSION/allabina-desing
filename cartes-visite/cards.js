/* Print kit: your details on every piece, the QR code, the desk mockup (3 directions), zoom and print. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- your details ---------- */
  const KEY = 'alb-card-me';
  const DEF = { name: 'الاسم واللقب', role: 'مستشار مشاريع', nameFr: 'Prénom Nom', tel: '98 124 111', mail: 'contact@allabina.site', qr: 'site' };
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

  /* ---------- the desk: copies of the real pieces ---------- */
  const pieceOf = (d, part) => $(`.dir [data-pc][data-dir="${d}"][data-part="${part}"]`);
  $$('[data-clone]').forEach((slot) => {
    const [d, part] = slot.dataset.clone.split('-');
    const src = pieceOf(d, part);
    if (!src) return;
    const c = src.cloneNode(true);
    c.removeAttribute('data-pc');
    const inner = document.createElement('div');
    inner.className = 'obj-in';
    inner.append(c);
    slot.append(inner);
  });
  paint(false);

  const hero = $('[data-hero]'), scene = $('[data-scene]');
  const scs = $$('[data-sc]'), tabs = $$('[data-go]');
  let cur = 'a', auto = !reduce, timer = 0, seen = true;
  const show = (d) => {
    cur = d;
    scs.forEach((s) => s.classList.toggle('is-on', s.dataset.sc === d));
    tabs.forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.go === d)));
  };
  const order = ['a', 'b', 'c'];
  const run = () => {
    clearInterval(timer);
    if (auto && seen && !document.hidden) timer = setInterval(() => show(order[(order.indexOf(cur) + 1) % order.length]), 5200);
  };
  show('a');
  tabs.forEach((t) => t.addEventListener('click', () => { auto = false; run(); show(t.dataset.go); }));
  scene?.addEventListener('click', () => document.getElementById(`dir-${cur}`)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }));
  if (hero && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(); }, { threshold: .25 }).observe(hero);
  document.addEventListener('visibilitychange', run);
  run();

  /* the objects drift a little with the pointer, each at its own depth */
  if (!reduce && matchMedia('(hover: hover)').matches && hero && scene) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      scene.style.setProperty('--px', ((e.clientX - r.left) / r.width - .5).toFixed(3));
      scene.style.setProperty('--py', ((e.clientY - r.top) / r.height - .5).toFixed(3));
    });
    hero.addEventListener('pointerleave', () => { scene.style.setProperty('--px', 0); scene.style.setProperty('--py', 0); });
  }

  /* ---------- pieces come in as you scroll ---------- */
  const dirs = $$('[data-dirsec]');
  dirs.forEach((s) => $$('.pcw', s).forEach((p, i) => p.style.setProperty('--i', i)));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
    dirs.forEach((s) => io.observe(s));
  } else dirs.forEach((s) => s.classList.add('is-in'));

  /* ---------- zoom: card and cover flip front/back, the inside opens as a spread ---------- */
  const zoom = $('[data-zoom]'), stage = $('[data-zoom-stage]'), flipBtn = $('[data-zoom-flip]');
  const PAIRS = { cf: ['cf', 'cb'], cb: ['cf', 'cb'], ff: ['ff', 'fb'], fb: ['ff', 'fb'], il: ['il', 'ir'], ir: ['il', 'ir'] };
  const openZoom = (pc) => {
    const { dir: d, part } = pc.dataset;
    const parts = PAIRS[part];
    const kind = part[0] === 'c' ? 'card' : part[0] === 'i' ? 'spread' : 'fold';
    stage.replaceChildren(...parts.map((p) => { const c = pieceOf(d, p).cloneNode(true); c.removeAttribute('data-pc'); return c; }));
    stage.dataset.kind = kind;
    stage.classList.toggle('is-flip', kind !== 'spread' && part === parts[1]);
    flipBtn.hidden = kind === 'spread';
    zoom.showModal();
  };
  $$('.dir [data-pc]').forEach((pc) => pc.addEventListener('click', () => openZoom(pc)));
  stage?.addEventListener('click', () => { if (stage.dataset.kind !== 'spread') stage.classList.toggle('is-flip'); });
  flipBtn?.addEventListener('click', () => stage.classList.toggle('is-flip'));
  $('[data-zoom-close]')?.addEventListener('click', () => zoom.close());
  zoom?.addEventListener('click', (e) => { if (e.target === zoom) zoom.close(); });

  /* ---------- print: one piece per page ----------
     A direction's button prints its 6 pieces, and the photos that fill a folder panel (data-print-big) switch to
     the 1200 px file first. Ctrl+P prints all 3 directions with the pictures as they are: the big files for all 3
     at once made Chromium's PDF print hang in tests. */
  const sharp = (id) => Promise.all($$(`#dir-${id} img`).map((im) => {
    if (im.srcset && im.hasAttribute('data-print-big')) { const big = im.srcset.split(',').pop().trim().split(/\s+/)[0]; im.removeAttribute('srcset'); im.removeAttribute('sizes'); im.src = big; }
    im.loading = 'eager';
    return im.decode().catch(() => {});
  }));
  const printIt = async (id) => {
    document.body.dataset.printing = id;
    dirs.forEach((s) => s.classList.toggle('is-print', s.dataset.dirsec === id));
    await sharp(id);
    window.print();
  };
  $$('button[data-print]').forEach((b) => b.addEventListener('click', () => printIt(b.dataset.print)));
  addEventListener('beforeprint', () => { if (!document.body.dataset.printing) document.body.dataset.printing = 'all'; });
  addEventListener('afterprint', () => { delete document.body.dataset.printing; });
})();
