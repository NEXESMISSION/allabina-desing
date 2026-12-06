/* Al Labina — «باكات الشركاء» (packs.html). Needs packs-data.js (window.ALB_PACKS).
   Three choices, kept in the address (?metier=… &pack=… &bill=year): the trade, the pack, month or whole year.
   - the cards: prices count to the new value, the photo fills in cell by cell as far as the pack allows (6 / 20 / 60
     photos out of 60), suppliers get the catalogue gauge, and the list is that trade's
   - on phones the three prices are one row of tiles and the picked pack opens under them (CSS)
   - the invoice in «كيفاش تشترك» prints again whenever a choice changes. */
(() => {
  const A = window.ALB_PACKS;
  const root = document.querySelector('.pa');
  if (!A || !root) return;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ICON = (n) => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const IC3D = (n) => `<img class="ic3d" src="icons/ai/${n}.webp" srcset="icons/ai/${n}-64.webp 64w, icons/ai/${n}-128.webp 128w, icons/ai/${n}-192.webp 192w, icons/ai/${n}.webp 256w" sizes="auto, 48px" alt="" width="256" height="256" loading="lazy" decoding="async">`;
  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };
  const fmt = (v) => { const m = A.money(v); return `${m.d},${m.m}`; };

  const q = new URLSearchParams(location.search);
  const TK = A.trades.map((t) => t.k);
  const PK = A.packs.map((p) => p.k);
  const S = {
    trade: TK.includes(q.get('metier')) ? q.get('metier') : 'fournisseur',
    pack: PK.includes(q.get('pack')) ? q.get('pack') : 'pro',
    year: q.get('bill') === 'year',
  };

  /* the order the 60 cells of the photo open in: scattered, but the same every time */
  const RANK = (() => {
    const a = [...Array(60).keys()];
    let s = 11;
    for (let i = a.length - 1; i > 0; i--) {
      s = (s * 9301 + 49297) % 233280;
      const j = Math.floor((s / 233280) * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    const r = [];
    a.forEach((cell, k) => { r[cell] = k; });
    return r;
  })();

  /* ---------- the three cards (built once, then updated in place so things can move) ---------- */
  const grid = $('[data-grid]');
  grid.innerHTML = A.packs.map((p, k) => `
    <article class="pa-card${p.first ? ' is-top' : ''}" data-pack="${p.k}" role="listitem" style="--k:${k}">
      <button class="pa-head" type="button" aria-pressed="false">
        <span class="pa-name">${p.n}${p.first ? '<span class="pa-badge">في أوّل القائمة</span>' : ''}</span>
        <span class="pa-price"><bdi class="pa-num" dir="ltr"><b data-d>${p.m}</b><i data-m>,000</i></bdi><span>د.ت</span></span>
        <span class="pa-per" data-per>في الشهر</span>
        <span class="pa-alt" data-alt></span>
      </button>
      <div class="pa-body">
        <div class="pa-mosaic" data-mosaic>${RANK.map((r) => `<i style="--r:${r}"></i>`).join('')}<span class="pa-mosaic-t"><b data-ph-n>${p.photos}</b><span data-ph-t></span></span></div>
        <div class="pa-gauge" data-gauge><span class="pa-gauge-t"><span>القطع في كتالوج الاختيارات</span><b data-g-t></b></span><span class="pa-gauge-bar"><i data-g></i></span></div>
        <ul class="pa-perks" data-perks></ul>
        <a class="pa-cta" href="${A.SIGNUP}">سجّل شركتك بالباك ${p.n} ${ICON('arrow')}</a>
      </div>
    </article>`).join('');
  const cards = $$('.pa-card', grid);

  const countTo = (el, to) => {
    const from = Number(el.dataset.v || to);
    el.dataset.v = to;
    const show = (v) => { el.textContent = A.money(v).d; };
    if (reduce || from === to) { show(to); return; }
    const t0 = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - t0) / 650);
      const e = 1 - Math.pow(1 - t, 3);
      show(Math.round(from + (to - from) * e));
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    restart(el.closest('.pa-price'), 'is-count');
  };

  let lastTrade = '';
  const drawCards = () => {
    const pics = A.pics[S.trade];
    const tradeChanged = lastTrade !== S.trade;
    grid.classList.toggle('is-year', S.year); // longer numbers: smaller on phones
    cards.forEach((card, k) => {
      const p = A.packs[k];
      const v = A.price(p, S.year);
      const m = A.money(v);
      countTo($('[data-d]', card), Math.floor(v));
      $('[data-m]', card).textContent = `,${m.m}`;
      $('[data-per]', card).textContent = S.year ? 'للعام الكامل' : 'في الشهر';
      $('[data-alt]', card).innerHTML = S.year
        ? `<s>عوض <bdi>${fmt(p.m * 12)}</bdi></s><em>يعني <bdi>${fmt(v / 12)}</bdi> في الشهر</em>`
        : `<span>ولا <bdi>${fmt(A.price(p, true))}</bdi> للعام</span>`;
      // the photo, opened as far as the pack allows
      const mo = $('[data-mosaic]', card);
      mo.style.backgroundImage = `url("${A.picUrl(pics[k % pics.length], 640)}")`;
      $$('i', mo).forEach((cell, c) => cell.classList.toggle('on', RANK[c] < p.photos));
      $('[data-ph-t]', card).textContent = `${p.photos <= 10 ? 'تصاور' : 'تصويرة'} في صفحتك`;
      // the catalogue gauge (suppliers only): 10 → a quarter, 60 → most, no limit → full
      const g = $('[data-gauge]', card);
      g.hidden = S.trade !== 'fournisseur';
      const inf = p.pieces === Infinity;
      $('[data-g-t]', card).textContent = inf ? 'بلا حدّ' : `حتّى ${p.pieces}`;
      const bar = $('[data-g]', card);
      bar.style.setProperty('--w', inf ? '100%' : `${Math.round(Math.log(p.pieces) / Math.log(240) * 100)}%`);
      bar.classList.toggle('is-inf', inf);
      // the list
      $('[data-perks]', card).innerHTML = A.rowsFor(S.trade, p).map((r, i) => {
        const t = r.href ? `<a href="${r.href}">${esc(r.t)}</a>` : esc(r.t);
        return `<li class="${r.top ? 'is-top' : ''}${tradeChanged && lastTrade ? ' is-new' : ''}" style="--k:${i}"><span class="pa-perk-ic">${IC3D(r.ic)}</span><span>${t}</span></li>`;
      }).join('');
      const sel = p.k === S.pack;
      card.classList.toggle('is-sel', sel);
      $('.pa-head', card).setAttribute('aria-pressed', String(sel));
    });
    lastTrade = S.trade;
  };

  /* ---------- the photo fan in the hero ---------- */
  const fan = $$('[data-fan] .pa-fan-c');
  const drawFan = () => {
    const pics = A.pics[S.trade];
    fan.forEach((fig, i) => {
      const img = $('img', fig);
      const p = pics[(i + 3) % pics.length];
      const src = A.picUrl(p, 640);
      if (img.getAttribute('src') !== src) { img.src = src; restart(fig, 'is-swap'); }
      if (i === 2) $('[data-fan-cap]').textContent = p[2];
    });
    const from = A.price(A.packs[0], S.year) / (S.year ? 12 : 1);
    $('[data-fan-from]').textContent = fmt(from).replace(/,000$/, '');
  };

  /* ---------- the invoice ---------- */
  const inv = $('[data-inv]');
  const drawInvoice = () => {
    const p = A.packs.find((x) => x.k === S.pack);
    $('[data-inv-pack]').textContent = p.n;
    $('[data-inv-trade]').textContent = A.tradeOf(S.trade).n;
    $('[data-inv-bill]').textContent = S.year ? 'عام كامل (12 شهر)' : 'شهر';
    $('[data-inv-off]').hidden = !S.year;
    $('[data-inv-off-v]').textContent = fmt(p.m * 12 * A.YEAR_OFF);
    $('[data-inv-tot]').textContent = fmt(A.price(p, S.year));
    if (!reduce) restart(inv, 'is-print');
  };

  /* ---------- pickers ---------- */
  const radios = (group, attr, val) => {
    $$(`[${attr}]`, group).forEach((b) => {
      const on = b.getAttribute(attr) === val;
      b.setAttribute('aria-checked', String(on));
      b.tabIndex = on ? 0 : -1;
    });
  };
  const trades = $('[data-trades]');
  const bill = $('[data-bill]');
  const keepUrl = () => {
    const u = new URL(location.href);
    u.searchParams.set('metier', S.trade);
    u.searchParams.set('pack', S.pack);
    if (S.year) u.searchParams.set('bill', 'year'); else u.searchParams.delete('bill');
    history.replaceState(history.state, '', u);
  };
  const draw = (user) => {
    radios(trades, 'data-trade', S.trade);
    radios(bill, 'data-bill-v', S.year ? 'year' : 'month');
    bill.dataset.v = S.year ? 'year' : 'month';
    drawCards();
    drawFan();
    drawInvoice();
    if (user) keepUrl();
  };
  const arrows = (group, attr, set) => group.addEventListener('keydown', (e) => {
    const btns = $$(`[${attr}]`, group);
    const i = btns.indexOf(document.activeElement);
    const d = { ArrowLeft: 1, ArrowDown: 1, ArrowRight: -1, ArrowUp: -1 }[e.key]; // RTL: right = previous
    if (i < 0 || !d) return;
    e.preventDefault();
    const n = btns[(i + d + btns.length) % btns.length];
    n.focus();
    set(n.getAttribute(attr));
  });
  const setTrade = (k) => { if (k !== S.trade) { S.trade = k; draw(true); } };
  const setBill = (v) => { const y = v === 'year'; if (y !== S.year) { S.year = y; draw(true); } };
  trades.addEventListener('click', (e) => { const b = e.target.closest('[data-trade]'); if (b) setTrade(b.dataset.trade); });
  bill.addEventListener('click', (e) => { const b = e.target.closest('[data-bill-v]'); if (b) setBill(b.dataset.billV); });
  arrows(trades, 'data-trade', setTrade);
  arrows(bill, 'data-bill-v', setBill);
  grid.addEventListener('click', (e) => {
    const h = e.target.closest('.pa-head');
    if (!h) return;
    const k = h.closest('.pa-card').dataset.pack;
    if (k === S.pack) return;
    S.pack = k;
    draw(true);
  });

  draw(false);
})();
