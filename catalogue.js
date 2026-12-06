/* Al Labina — the partners' catalogue «اختر ما يدخل دارك» (catalogue.html).
   Pieces: partners-catalog.js (ALB_CATALOG, word for word from the live partner pages), firms: partners-data.js.
   Filters live in the URL, as on the live /ar/choix: ?partenaire=frn-0008 &categorie=peinture &q= &wilaya= &tri=prix-asc|prix-desc|recent
   A piece's address is #art-00026 (opens its quick view). What you pick is kept in this browser:
   localStorage 'alb-basket' = { 'art-00026': { p: 'frn-0008', t: <time> } }, the same basket the partner pages use. */
(() => {
  const list = document.querySelector('[data-list]');
  if (!list) return;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const P = window.ALB_PARTNERS || [];
  const C = window.ALB_CATALOG || {};
  const WIL = window.ALB_WILAYAS || [];
  const LIVE = 'https://www.allabina.site';
  const PAGE = 12;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic3d = (n) => `<img class="ic3d" src="icons/ai/${n}.webp" srcset="icons/ai/${n}-64.webp 64w, icons/ai/${n}-128.webp 128w, icons/ai/${n}-192.webp 192w, icons/ai/${n}.webp 256w" sizes="auto, 48px" alt="" width="256" height="256" loading="lazy" decoding="async">`;
  const svg = (id, cls = 'i') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const src = (id, w) => `${LIVE}/api/files/partner/${id}?w=${w}`;
  const pic = (id, sizes, alt = '') => `<img src="${src(id, 640)}" srcset="${src(id, 320)} 320w, ${src(id, 640)} 640w" sizes="${sizes}" width="640" height="480" alt="${esc(alt)}" loading="lazy" decoding="async">`;
  const toNum = (s) => parseFloat(String(s).replace(/\s/g, '').replace(',', '.')) || 0;
  /* "3 200,000" keeps its digits together in RTL (narrow no-break space) */
  const nb = (s) => esc(String(s).replace(/ /g, ' '));
  /* Arabic-friendly search: no tashkeel, one alef, ة = ه, ى = ي */
  const norm = (s) => String(s || '').toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').trim();

  /* the live site's categories: slug (?categorie=), name as in the catalogue, 3D icon */
  const CATS = [
    { s: 'peinture', n: 'الدهن', ic: 'paint' },
    { s: 'revetement-sol', n: 'الأرضيات', ic: 'floor' },
    { s: 'faience', n: 'الفايونس', ic: 'wall' },
    { s: 'portes', n: 'الأبواب', ic: 'door' },
    { s: 'fenetres', n: 'الشبابيك', ic: 'shop' },
    { s: 'eclairage', n: 'الإنارة', ic: 'bulb' },
    { s: 'cuisine', n: 'المطبخ', ic: 'faucet' },
    { s: 'sanitaire', n: 'الصحّي', ic: 'bathtub' },
    { s: 'mobilier', n: 'الأثاث', ic: 'sofa' },
    { s: 'jardin', n: 'الحديقة', ic: 'olive' },
  ];
  const catOf = (name) => CATS.find((c) => c.n === name) || { s: '', n: name, ic: 'house' };

  /* ---------- every piece, with its firm ---------- */
  const perFirm = [];
  Object.keys(C).forEach((pid) => {
    const firm = P.find((x) => x.id === pid);
    if (!firm || !C[pid].items || !C[pid].items.length) return;
    perFirm.push(C[pid].items.map((it) => ({
      ...it, pid, firm: firm.name, city: firm.city, logo: C[pid].logo, cat: catOf(it.c),
      price: toNum(it.p), num: parseInt(String(it.a).replace(/\D/g, ''), 10) || 0,
      hay: norm(`${it.n} ${it.d} ${it.c} ${firm.name} ${firm.city}`),
    })));
  });
  /* «المقترح»: one piece from each firm in turn, so the first screen shows every kind of thing */
  const ALL = [];
  for (let r = 0; perFirm.some((f) => f[r]); r += 1) perFirm.forEach((f) => { if (f[r]) ALL.push(f[r]); });
  ALL.forEach((it, i) => { it.rank = i; });
  const BY = Object.fromEntries(ALL.map((it) => [it.a, it]));

  /* ---------- filters (in the URL) ---------- */
  const url = new URLSearchParams(location.search);
  const TRI = ['', 'prix-asc', 'prix-desc', 'recent'];
  const F = {
    partenaire: P.some((x) => x.id === url.get('partenaire')) ? url.get('partenaire') : '',
    categorie: CATS.some((c) => c.s === url.get('categorie')) ? url.get('categorie') : '',
    q: url.get('q') || '',
    wilaya: WIL.some((w) => w[0] === url.get('wilaya')) ? url.get('wilaya') : '',
    tri: TRI.includes(url.get('tri')) ? url.get('tri') : '',
  };
  const query = () => {
    const u = new URLSearchParams();
    Object.entries(F).forEach(([k, v]) => { if (v) u.set(k, v); });
    const s = u.toString();
    return s ? `?${s}` : '';
  };
  const syncUrl = () => {
    history.replaceState(null, '', `${location.pathname}${query()}${location.hash}`);
    const acc = $('[data-account]');
    if (acc) acc.href = `${LIVE}/ar/connexion?next=${encodeURIComponent(`/ar/choix${query()}`)}`;
  };

  const words = () => norm(F.q).split(/\s+/).filter(Boolean);
  const okText = (it) => words().every((w) => it.hay.includes(w));
  const okWil = (it) => !F.wilaya || it.city === F.wilaya;
  const results = () => {
    const r = ALL.filter((it) => (!F.partenaire || it.pid === F.partenaire) && (!F.categorie || it.cat.s === F.categorie) && okWil(it) && okText(it));
    if (F.tri === 'prix-asc') r.sort((a, b) => a.price - b.price || a.rank - b.rank);
    else if (F.tri === 'prix-desc') r.sort((a, b) => b.price - a.price || a.rank - b.rank);
    else if (F.tri === 'recent') r.sort((a, b) => b.num - a.num);
    return r;
  };

  /* ---------- basket «مشروعي» ---------- */
  const KEY = 'alb-basket';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } };
  let basket = load();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(basket)); } catch (e) { /* private mode: still works for this visit */ } };
  const inB = (a) => !!basket[a];
  const picks = () => Object.entries(basket).map(([a, v]) => ({ it: BY[a], t: (v && v.t) || 0 })).filter((x) => x.it).sort((x, y) => y.t - x.t).map((x) => x.it);

  /* ---------- one card ---------- */
  const priceHTML = (it) => `<p class="ch-price-v"><b><bdi>${nb(it.p)}</bdi></b><small>د.ت</small><span class="ch-unit">${esc(it.u)}</span></p>
    <p class="ch-price-w">${esc(it.w)}</p><span class="ch-price-t">دون احتساب الأداءات</span>`;
  const addHTML = (it, big) => `<button class="ch-add${big ? ' ch-add--big' : ''}${inB(it.a) ? ' is-in' : ''}" type="button" data-add="${it.a}" aria-pressed="${inB(it.a)}">
      <span class="ch-add-ic" aria-hidden="true">${svg('plus')}${svg('check')}</span><span class="ch-add-t">${inB(it.a) ? 'في مشروعي' : 'زيد لمشروعي'}</span><span class="sr-only">: ${esc(it.n)}</span></button>`;
  const card = (it, k) => `<li class="is-new" style="--i:${k}">
    <article class="ch-card${inB(it.a) ? ' is-in' : ''}" id="${it.a}" data-art="${it.a}">
      <a class="ch-ph" href="${LIVE}/ar/choix/${it.a}" data-view="${it.a}" tabindex="-1" aria-hidden="true">${pic(it.img, '(max-width: 640px) 46vw, (max-width: 1200px) 34vw, 300px')}
        <span class="ch-tag"><span class="ch-tag-ic">${ic3d(it.cat.ic)}</span>${esc(it.c)}</span><span class="ch-zoom">${svg('search')}</span><span class="ch-in">${svg('check')}</span></a>
      <div class="ch-txt">
        <h3 class="ch-name"><a href="${LIVE}/ar/choix/${it.a}" data-view="${it.a}">${esc(it.n)}</a></h3>
        <p class="ch-desc">${esc(it.d)}</p>
        <p class="ch-firm"><span class="ch-pin">${ic3d('pin')}</span><span>${esc(it.city)}</span><span class="ch-firm-dot" aria-hidden="true"></span><a href="catalogue.html?partenaire=${it.pid}" data-firm="${it.pid}">${esc(it.firm)}</a></p>
      </div>
      <div class="ch-price">${priceHTML(it)}</div>
      <div class="ch-acts">${addHTML(it)}<a class="ch-view" href="${LIVE}/ar/choix/${it.a}" data-view="${it.a}">شوف القطعة</a></div>
    </article></li>`;

  /* ---------- render ---------- */
  let res = [];
  let shown = PAGE;
  const countEl = $('[data-count]');
  const firmsEl = $('[data-firms]');

  const renderCats = () => {
    const pool = ALL.filter((it) => okWil(it) && okText(it));
    const row = (c, n, cur, all) => `<li><button class="ch-cat${n ? '' : ' is-zero'}" type="button" data-cat="${c.s}" aria-current="${cur}">
      <span class="ch-cat-ic">${ic3d(c.ic)}</span><span class="ch-cat-n">${all ? 'الكلّ' : c.n}</span><em>${n}</em></button></li>`;
    $('[data-cats]').innerHTML = row({ s: '', ic: 'house' }, pool.length, !F.categorie, true)
      + CATS.map((c) => row(c, pool.filter((it) => it.cat.s === c.s).length, F.categorie === c.s)).join('');
    const on = $('.ch-cat[aria-current="true"]');
    const ul = $('[data-cats]');
    if (on && ul.scrollWidth > ul.clientWidth) on.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
  };

  const renderShop = () => {
    const box = $('[data-shop]');
    const firm = F.partenaire && P.find((x) => x.id === F.partenaire);
    box.hidden = !firm;
    if (!firm) return;
    const lg = C[firm.id] && C[firm.id].logo;
    $('[data-shop-logo]').innerHTML = lg ? `<img src="${src(lg, 160)}" alt="" width="160" height="160" loading="eager" decoding="async">` : ic3d('shop');
    $('[data-shop-name]').textContent = firm.name;
    $('[data-shop-city]').textContent = firm.city;
    $('[data-shop-ask]').href = `partenaire.html?id=${firm.id}#contact`;
    $('[data-shop-page]').href = `partenaire.html?id=${firm.id}`;
  };

  const renderActive = () => {
    const chip = (k, label) => `<button class="ch-chip" type="button" data-off="${k}" aria-label="نحّي: ${esc(label)}">${esc(label)}<i>${svg('close')}</i></button>`;
    const firm = F.partenaire && P.find((x) => x.id === F.partenaire);
    const chips = [];
    if (firm) chips.push(chip('partenaire', firm.name));
    if (F.categorie) chips.push(chip('categorie', CATS.find((c) => c.s === F.categorie).n));
    if (F.wilaya) chips.push(chip('wilaya', F.wilaya));
    if (F.q) chips.push(chip('q', `«${F.q}»`));
    if (chips.length > 1) chips.push('<button class="ch-chip ch-chip--clear" type="button" data-off="all">نحّي الكلّ</button>');
    $('[data-active]').innerHTML = chips.join('');
  };

  const sortBox = $('[data-sort]');
  const sortPill = $('.ch-sort-pill', sortBox);
  const placeSort = (instant) => {
    const b = $(`button[data-tri="${F.tri}"]`, sortBox);
    if (!b) return;
    if (instant) sortPill.style.transition = 'none';
    sortBox.style.setProperty('--px', `${b.offsetLeft}px`);
    sortBox.style.setProperty('--pw', `${b.offsetWidth}px`);
    if (instant) { void sortPill.offsetWidth; sortPill.style.transition = ''; }
  };
  const renderSort = (instant) => {
    $$('button', sortBox).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tri === F.tri)));
    placeSort(instant);
  };

  const pager = () => {
    const n = Math.min(shown, res.length);
    $('[data-shown]').textContent = n;
    $('[data-total]').textContent = res.length;
    $('[data-pbar]').style.setProperty('--p', `${res.length ? (n / res.length) * 100 : 0}%`);
    $('[data-pager]').hidden = res.length <= PAGE;
    $('[data-more]').hidden = n >= res.length;
  };

  const render = (instant) => {
    res = results();
    shown = Math.max(PAGE, shown);
    list.innerHTML = res.slice(0, shown).map(card).join('');
    countEl.textContent = res.length;
    firmsEl.textContent = new Set(res.map((it) => it.pid)).size;
    $('[data-empty]').hidden = res.length > 0;
    renderCats();
    renderShop();
    renderActive();
    renderSort(instant);
    pager();
    syncUrl();
  };
  /* a filter changed: back to the first page, keep the list in view */
  const refilter = (scroll) => {
    shown = PAGE;
    render();
    if (scroll) {
      const top = $('.ch-body').getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h') || 86) - 6;
      /* a jump, not a glide: the list was just rebuilt and a smooth scroll over it gets cut short; the cards' entrance is the motion */
      if (scrollY > top + 40 || scroll === 'force') window.scrollTo({ top, behavior: 'instant' });
    }
  };

  $('[data-more]').addEventListener('click', () => {
    const from = shown;
    shown += PAGE;
    list.insertAdjacentHTML('beforeend', res.slice(from, shown).map((it, k) => card(it, k)).join(''));
    pager();
  });

  /* ---------- search + wilaya ---------- */
  const form = $('[data-search]');
  const qIn = $('input[name="q"]', form);
  const wSel = $('[data-wilaya]');
  wSel.insertAdjacentHTML('beforeend', WIL.map((w) => `<option>${esc(w[0])}</option>`).join(''));
  qIn.value = F.q;
  wSel.value = F.wilaya;
  let qTimer;
  qIn.addEventListener('input', () => {
    clearTimeout(qTimer);
    qTimer = setTimeout(() => { F.q = qIn.value.trim(); refilter(); }, 220);
  });
  wSel.addEventListener('change', () => { F.wilaya = wSel.value; refilter(); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(qTimer);
    F.q = qIn.value.trim();
    F.wilaya = wSel.value;
    refilter('force');
  });

  /* ---------- categories, chips, sort, firm links ---------- */
  $('[data-cats]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]');
    if (!b) return;
    F.categorie = b.dataset.cat;
    F.partenaire = ''; // as on the live site: a category shows every firm's pieces
    refilter(true);
  });
  const clearAll = () => { F.partenaire = ''; F.categorie = ''; F.q = ''; F.wilaya = ''; qIn.value = ''; wSel.value = ''; };
  $('[data-active]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-off]');
    if (!b) return;
    const k = b.dataset.off;
    if (k === 'all') clearAll(); else F[k] = '';
    if (k === 'q') qIn.value = '';
    if (k === 'wilaya') wSel.value = '';
    refilter(true);
  });
  $('[data-clear]').addEventListener('click', () => { clearAll(); refilter(true); });
  $('[data-shop-all]').addEventListener('click', (e) => { e.preventDefault(); F.partenaire = ''; refilter(true); });
  sortBox.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tri]');
    if (!b || b.dataset.tri === F.tri) return;
    F.tri = b.dataset.tri;
    refilter();
  });
  window.addEventListener('resize', () => placeSort(true));
  if (document.fonts) document.fonts.ready.then(() => placeSort(true));

  /* ---------- the tray, the drawer, the flight to the tray ---------- */
  const tray = $('[data-tray]');
  const drawer = $('[data-drawer]');
  const qv = $('[data-qv]');
  const bump = () => {
    tray.classList.remove('is-bump');
    void tray.offsetWidth;
    tray.classList.add('is-bump');
  };
  const paintTray = () => {
    const mine = picks();
    tray.hidden = mine.length === 0;
    $('[data-tray-n]').textContent = mine.length;
    $('[data-tray-thumbs]').innerHTML = mine.slice(0, 3).reverse().map((it) => `<img src="${src(it.img, 160)}" alt="" width="34" height="34" loading="lazy" decoding="async">`).join('');
    $('.ch-tray-btn').setAttribute('aria-label', `مشروعي: ${mine.length} قطعة`);
  };
  const paintDrawer = () => {
    const mine = picks();
    const firms = new Set(mine.map((it) => it.pid)).size;
    $('[data-picks-sum]').innerHTML = `<bdi>${mine.length}</bdi> قطعة عند <bdi>${firms}</bdi> شركة`;
    $('[data-picks-empty]').hidden = mine.length > 0;
    $('[data-picks]').innerHTML = mine.map((it, i) => `<li class="ch-pick" style="--i:${i}" data-pick="${it.a}">
      <img src="${src(it.img, 320)}" alt="" width="64" height="52" loading="lazy" decoding="async">
      <div><b>${esc(it.n)}</b><small>${esc(it.firm)} · ${esc(it.city)}</small><span class="ch-pick-p"><bdi>${nb(it.p)}</bdi> د.ت <small style="display:inline">${esc(it.u)}</small></span></div>
      <button type="button" data-unpick="${it.a}" aria-label="نحّي: ${esc(it.n)}">${svg('close')}</button></li>`).join('');
  };
  const paintAdds = () => {
    $$('[data-add]').forEach((b) => {
      const on = inB(b.dataset.add);
      b.classList.toggle('is-in', on);
      b.setAttribute('aria-pressed', String(on));
      $('.ch-add-t', b).textContent = on ? 'في مشروعي' : 'زيد لمشروعي';
    });
    $$('[data-art]').forEach((c) => c.classList.toggle('is-in', inB(c.dataset.art)));
  };
  const paintAll = () => { paintAdds(); paintTray(); if (drawer.open) paintDrawer(); };

  const fly = (from) => {
    const img = from && $('img', from);
    const target = $('.ch-tray-n');
    if (reduce || !img || !target || !img.complete) { bump(); return; }
    const a = img.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    if (!a.width || a.bottom < 0 || a.top > innerHeight) { bump(); return; }
    const f = document.createElement('img');
    f.className = 'ch-fly';
    f.src = img.currentSrc || img.src;
    f.alt = '';
    Object.assign(f.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
    document.body.append(f);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const anim = f.animate([
      { transform: 'translate(0, 0) scale(1)', borderRadius: '16px', opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.35 - 70}px) scale(.55) rotate(-8deg)`, borderRadius: '24px', opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(.08) rotate(-16deg)`, borderRadius: '50%', opacity: 0.5 },
    ], { duration: 780, easing: 'cubic-bezier(.45, 0, .2, 1)' });
    anim.onfinish = () => { f.remove(); bump(); };
  };

  const toggle = (a, fromCard) => {
    const it = BY[a];
    if (!it) return;
    const adding = !inB(a);
    if (adding) basket[a] = { p: it.pid, t: Date.now() }; else delete basket[a];
    save();
    paintAll();
    $$(`[data-add="${a}"]`).forEach((b) => { b.classList.remove('is-pop'); void b.offsetWidth; b.classList.add('is-pop'); });
    if (adding && fromCard) requestAnimationFrame(() => fly(fromCard)); else if (!tray.hidden) bump();
  };

  list.addEventListener('click', (e) => {
    const add = e.target.closest('[data-add]');
    if (add) { toggle(add.dataset.add, $('.ch-ph', add.closest('.ch-card'))); return; }
    const firm = e.target.closest('[data-firm]');
    if (firm) {
      e.preventDefault();
      F.partenaire = firm.dataset.firm;
      F.categorie = '';
      refilter('force');
      return;
    }
    const view = e.target.closest('[data-view]');
    if (view && !e.ctrlKey && !e.metaKey && !e.shiftKey) { e.preventDefault(); openQv(view.dataset.view); }
  });

  /* dialogs: a click on the dim backdrop closes them, the page behind stops scrolling */
  const onDialog = (d) => {
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
    d.addEventListener('close', () => { if (!$('dialog[open]')) document.documentElement.classList.remove('ch-lock'); });
  };
  const openDialog = (d) => {
    if (typeof d.showModal !== 'function') return false;
    document.documentElement.classList.add('ch-lock');
    d.showModal();
    return true;
  };
  [drawer, qv].forEach(onDialog);

  $('[data-tray-open]').addEventListener('click', () => { paintDrawer(); openDialog(drawer); });
  $('[data-picks]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-unpick]');
    if (!b) return;
    const li = b.closest('.ch-pick');
    li.classList.add('is-out');
    setTimeout(() => {
      delete basket[b.dataset.unpick];
      save();
      paintAll();
      paintDrawer();
    }, reduce ? 0 : 300);
  });
  $('[data-picks-clear]').addEventListener('click', () => {
    basket = {};
    save();
    paintAll();
    paintDrawer();
  });

  /* ---------- quick view «شوف القطعة» ---------- */
  let qvArt = '';
  function openQv(a) {
    const it = BY[a];
    if (!it) return;
    qvArt = a;
    $('[data-qv-ph]').innerHTML = pic(it.img, '(max-width: 860px) 92vw, 460px', it.n);
    $('[data-qv-cat]').innerHTML = `<span class="ch-tag-ic">${ic3d(it.cat.ic)}</span>${esc(it.c)}`;
    $('[data-qv-name]').textContent = it.n;
    $('[data-qv-desc]').textContent = it.d;
    const firmA = $('[data-qv-firm]');
    firmA.href = `partenaire.html?id=${it.pid}`;
    firmA.innerHTML = `<span class="ch-qv-lg">${it.logo ? `<img src="${src(it.logo, 160)}" alt="" width="160" height="160" loading="lazy" decoding="async">` : ic3d('shop')}</span>
      <span><b>${esc(it.firm)}</b><small>${esc(it.city)}</small></span>${svg('arrow')}`;
    $('[data-qv-price]').innerHTML = priceHTML(it);
    const add = $('[data-qv-add]');
    add.dataset.add = a;
    $('[data-qv-ask]').href = `partenaire.html?id=${it.pid}#contact`;
    paintAdds();
    if (!qv.open && !openDialog(qv)) { location.href = `${LIVE}/ar/choix/${a}`; return; }
    history.replaceState(null, '', `${location.pathname}${query()}#${a}`);
  }
  qv.addEventListener('click', (e) => {
    const add = e.target.closest('[data-qv-add]');
    if (add) toggle(add.dataset.add);
  });
  qv.addEventListener('close', () => {
    history.replaceState(null, '', `${location.pathname}${query()}`);
    const c = document.getElementById(qvArt);
    if (c) $('.ch-name a', c).focus({ preventScroll: true });
  });

  /* another tab (or a partner page) changed the basket */
  window.addEventListener('storage', (e) => { if (e.key === KEY) { basket = load(); paintAll(); } });

  /* ---------- go ---------- */
  const hashArt = decodeURIComponent(location.hash.slice(1));
  if (BY[hashArt]) {
    const i = results().findIndex((it) => it.a === hashArt);
    if (i >= PAGE) shown = Math.ceil((i + 1) / PAGE) * PAGE;
  }
  render(true);
  paintTray();
  if (BY[hashArt]) {
    const c = document.getElementById(hashArt);
    if (c) c.scrollIntoView({ block: 'center' });
    openQv(hashArt);
  }
})();
