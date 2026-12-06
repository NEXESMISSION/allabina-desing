/* Al Labina — «اللّبنة للشركاء» (pro.html). Needs packs-data.js (window.ALB_PACKS).
   - one trade for the whole page (?metier=fournisseur|architecte|architecteinterieur|banque): both pickers, the phone,
     «وين يلقاك» and the packs follow it, and the packs links carry it to packs.html
   - the phone is «your» page: the name typed in the hero goes on it (and on step 2), and it plays a short scene:
     a client picks something, a request comes in
   - the three steps play one after the other while on screen; a click picks one. */
(() => {
  const A = window.ALB_PACKS;
  const root = document.querySelector('.po');
  if (!A || !root) return;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ICON = (n) => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  const keys = A.trades.map((t) => t.k);
  const fromUrl = new URLSearchParams(location.search).get('metier');
  let trade = keys.includes(fromUrl) ? fromUrl : 'fournisseur';

  /* ---------- the phone: what each trade's page shows ---------- */
  const MOCK = {
    fournisseur: {
      h: 'قطعهم وأسوامهم',
      line: (p) => `<bdi>${p[3]}</bdi> د.ت · ${p[4]}`,
      add: (p) => ['تزادت لـ«مشروعي»', `${p[2]}، تدخل في الديفي متاع الحريف`],
      req: (n) => ['طلب جديد', `حريف يحبّ عرض سوم على ${n > 2 ? `${n} قطع` : 'قطعك'}`],
    },
    architecte: {
      h: 'تصاميمهم',
      line: (p) => (p[3] ? `<bdi>${p[3]}</bdi>` : 'مشروع'),
      req: (n, p) => ['طلب استشارة', `حريف يسأل على «${p[2]}»`],
    },
    architecteinterieur: {
      h: 'مشاريعهم',
      line: () => 'تهيئة داخلية',
      req: (n, p) => ['طلب استشارة', `حريف يحبّ كيف «${p[2]}»`],
    },
    banque: {
      h: 'تمويلاتهم',
      line: () => 'اطلب تمويل',
      req: (n, p) => ['طلب تمويل جديد', `${p[2]}، بالمبلغ والمدّة`],
    },
  };

  const phone = $('[data-phone]');
  const grid = $('[data-ph-grid]');
  const cover = $('[data-ph-cover]');
  const tap = $('[data-ph-tap]');
  const noteReq = $('[data-note-req]');
  const noteAdd = $('[data-note-add]');

  const fillPhone = () => {
    const T = A.tradeOf(trade);
    const M = MOCK[trade];
    const pics = A.pics[trade];
    phone.dataset.k = trade;
    $('[data-ph-trade]').textContent = T.long;
    $$('[data-ph-trade-short]').forEach((el) => { el.textContent = T.n; });
    $('[data-ph-h]').textContent = M.h;
    cover.src = A.picUrl(pics[pics.length - 1], 640);
    grid.innerHTML = pics.slice(0, 4).map((p) => `<li class="po-ph-it">
        <img src="${A.picUrl(p, 320)}" alt="" width="320" height="250" loading="lazy" decoding="async">
        <span><b>${esc(p[2])}</b><small>${M.line(p)}</small></span>
        <span class="po-ph-add">${ICON('plus')}${ICON('check')}</span>
      </li>`).join('');
    restart(grid, 'is-swap');
    noteReq.classList.remove('is-on');
    noteAdd.classList.remove('is-on');
  };

  /* ---------- the scene: a tap on a piece, then a request ---------- */
  const offsetIn = (el, box) => {
    let x = 0; let y = 0; let n = el;
    while (n && n !== box) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; }
    return [x + el.offsetWidth / 2, y + el.offsetHeight / 2];
  };
  let step = 0;
  let timer = 0;
  let playing = false;
  const scene = () => {
    clearTimeout(timer);
    if (!playing) return;
    const items = $$('.po-ph-it', grid);
    if (!items.length) return;
    const i = step % items.length;
    if (i === 0) { items.forEach((it) => it.classList.remove('is-added')); }
    const it = items[i];
    const target = trade === 'fournisseur' ? $('.po-ph-add', it) : it;
    const [x, y] = offsetIn(target, phone);
    tap.classList.add('is-on');
    tap.style.transform = `translate(${x}px, ${y}px)`;
    timer = setTimeout(() => {
      if (!playing) return;
      restart(tap, 'is-press');
      it.classList.add('is-added');
      const p = A.pics[trade][i];
      const M = MOCK[trade];
      const done = items.filter((x2) => x2.classList.contains('is-added')).length;
      if (M.add) {
        const [b, t] = M.add(p);
        $('[data-note-add-b]').textContent = b;
        $('[data-note-add-t]').textContent = t;
        restart(noteAdd, 'is-on');
      }
      // a request comes in: after each pick for consultations / financing, every other pick for suppliers
      if (!M.add || i % 2 === 1) {
        setTimeout(() => {
          if (!playing) return;
          const [b, t] = M.req(done, p);
          $('b', noteReq).textContent = b;
          $('[data-note-req-t]').textContent = t;
          restart(noteReq, 'is-on');
        }, M.add ? 900 : 500);
      }
      step++;
      timer = setTimeout(() => {
        noteAdd.classList.remove('is-on');
        if (M.add && i % 2 === 0) noteReq.classList.remove('is-on');
        scene();
      }, 2300);
    }, 950);
  };
  const play = (on) => {
    if (reduce) return;
    playing = on;
    if (on) scene();
    else { clearTimeout(timer); tap.classList.remove('is-on'); }
  };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => play(en.isIntersecting && !document.hidden), { threshold: 0.35 }).observe(phone);
    document.addEventListener('visibilitychange', () => { if (document.hidden) play(false); });
  }

  /* ---------- the name typed in the hero ---------- */
  const nameIn = $('[data-name-in]');
  let lastInitial = '';
  const setName = () => {
    const v = nameIn.value.trim().replace(/\s+/g, ' ');
    const name = v || 'شركتك';
    $$('[data-ph-name]').forEach((el) => { el.textContent = name; });
    const ini = [...name][0].toLocaleUpperCase('fr');
    if (ini !== lastInitial) {
      $$('[data-ph-initial]').forEach((el) => { el.textContent = ini; restart(el, 'is-pop'); });
      lastInitial = ini;
    }
  };
  nameIn.addEventListener('input', setName);

  /* ---------- the packs, one line each ---------- */
  const pk = $('[data-pk]');
  const fillPacks = () => {
    pk.innerHTML = A.packs.map((p) => {
      const y = A.money(A.price(p, true));
      // the short version: what changes from one pack to the next (the full lists are on packs.html)
      const short = [`${p.photos} ${p.photos <= 10 ? 'تصاور' : 'تصويرة'}`];
      if (trade === 'fournisseur') short.push(p.pieces === Infinity ? 'قطع بلا حدّ' : `${p.pieces} ${p.pieces <= 10 ? 'قطع' : 'قطعة'} في الكتالوج`);
      const lines = short.map((t) => `<span>${ICON('check')}${esc(t)}</span>`).join('');
      return `<li><a class="${p.first ? 'is-top' : ''}" href="packs.html?metier=${trade}&amp;pack=${p.k}">
        ${p.first ? '<span class="po-pk-badge">في أوّل القائمة</span>' : ''}
        <span class="po-pk-n">${p.n}</span>
        <span class="po-pk-p"><b><bdi>${p.m}</bdi></b><small>د.ت في الشهر</small></span>
        <span class="po-pk-m">ولا <bdi>${y.d},${y.m}</bdi> د.ت للعام</span>
        <span class="po-pk-l">${lines}</span>
      </a></li>`;
    }).join('');
  };

  /* ---------- one trade for the page ---------- */
  const where = $('.po-where');
  const wgrid = $('[data-wgrid]');
  const setTrade = (k, fromUser) => {
    if (!keys.includes(k)) return;
    const changed = k !== trade;
    trade = k;
    $$('[data-trades] [data-trade]').forEach((b) => {
      const on = b.dataset.trade === k;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });
    where.dataset.t = k;
    $$('[data-packs-link]').forEach((a) => { a.href = `packs.html?metier=${k}`; });
    fillPacks();
    if (changed || !grid.children.length) {
      fillPhone();
      step = 0;
      if (playing) scene();
    }
    if (changed && fromUser) {
      restart(wgrid, 'is-swap');
      const u = new URL(location.href);
      u.searchParams.set('metier', k);
      history.replaceState(history.state, '', u);
    }
  };
  $$('[data-trades]').forEach((g) => {
    g.addEventListener('click', (e) => {
      const b = e.target.closest('[data-trade]');
      if (b) setTrade(b.dataset.trade, true);
    });
    g.addEventListener('keydown', (e) => { // radio group: arrows move (RTL: right = previous)
      const btns = $$('[data-trade]', g);
      const i = btns.indexOf(document.activeElement);
      if (i < 0) return;
      const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const n = btns[(i + d + btns.length) % btns.length];
      n.focus();
      setTrade(n.dataset.trade, true);
    });
  });
  setTrade(trade, false);
  fillPhone();
  setName();

  /* ---------- the three steps ---------- */
  const steps = $('[data-steps]');
  const items = $$('[data-step]', steps);
  let cur = -1;
  let auto = true;
  const show = (k) => {
    cur = k;
    items.forEach((li, i) => { if (i !== k) li.classList.remove('is-on'); });
    restart(items[k], 'is-on');
  };
  items.forEach((li, i) => li.addEventListener('click', () => { show(i); }));
  steps.addEventListener('animationend', (e) => {
    if (e.animationName !== 'poTimer' || !auto) return;
    show((cur + 1) % items.length);
  });
  steps.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') steps.classList.add('is-paused'); });
  steps.addEventListener('pointerleave', () => steps.classList.remove('is-paused'));
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting && cur < 0) { show(0); io.disconnect(); }
    }, { threshold: 0.3 });
    io.observe(steps);
  } else show(0);
  if (reduce) auto = false;
})();
