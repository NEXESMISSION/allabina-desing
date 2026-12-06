/* Al Labina — partners directory (partenaires.html): group tabs, search, wilaya, categories, "شوف أكثر".
   Filters live in the URL (?groupe= &metier= &q= &wilaya=) so the simulator can link straight to a category.
   Data: partners-data.js (+ partners-catalog.js for the covers and logos). */
(() => {
  const list = document.querySelector('[data-list]');
  if (!list) return;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const P = window.ALB_PARTNERS || [];
  const M = window.ALB_METIERS || [];
  const WIL = window.ALB_WILAYAS || [];
  const PAGE = 12;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const icon = (id, cls = 'ico') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  const ic3d = (name) => `<img class="ic3d" src="icons/ai/${name}.webp" srcset="icons/ai/${name}-64.webp 64w, icons/ai/${name}-128.webp 128w, icons/ai/${name}-192.webp 192w, icons/ai/${name}.webp 256w" sizes="auto, 48px" width="256" height="256" alt="" loading="lazy" decoding="async">`;
  const met = (s) => M.find((m) => m.s === s) || { s, n: s, g: 'autres', ic: 'handshake' };
  /* Arabic-friendly search: no tashkeel, one alef, ة = ه, ى = ي */
  const norm = (s) => String(s || '').toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').trim();
  P.forEach((p) => { p.hay = norm(`${p.name} ${met(p.m).n} ${p.city}`); });

  const url = new URLSearchParams(location.search);
  const F = {
    groupe: ['fournisseurs', 'architectes'].includes(url.get('groupe')) ? url.get('groupe') : '',
    metier: M.some((m) => m.s === url.get('metier')) ? url.get('metier') : '',
    q: url.get('q') || '',
    wilaya: WIL.some((w) => w[0] === url.get('wilaya')) ? url.get('wilaya') : '',
  };
  if (F.metier && F.groupe && met(F.metier).g !== F.groupe) F.groupe = '';
  let shown = PAGE;

  const form = $('[data-search]');
  const qIn = $('input[name="q"]', form);
  const wSel = $('[data-wilaya]');
  wSel.insertAdjacentHTML('beforeend', WIL.map((w) => `<option>${w[0]}</option>`).join(''));
  qIn.value = F.q;
  wSel.value = F.wilaya;

  const match = (p, skipMetier) => (!F.groupe || met(p.m).g === F.groupe)
    && (skipMetier || !F.metier || p.m === F.metier)
    && (!F.wilaya || p.city === F.wilaya)
    && (!F.q || norm(F.q).split(/\s+/).every((w) => p.hay.includes(w)));

  /* ---------- tabs: the dark pill slides to the picked group ---------- */
  const tabs = $('.pp-tabs');
  const pill = $('.pp-tabs-pill', tabs);
  const placePill = (instant) => {
    const a = $(`a[data-groupe="${F.groupe}"]`, tabs);
    if (!a) return;
    if (instant) pill.style.transition = 'none';
    tabs.style.setProperty('--px', `${a.offsetLeft}px`);
    tabs.style.setProperty('--pw', `${a.offsetWidth}px`);
    tabs.style.setProperty('--ph', `${a.offsetHeight}px`);
    if (instant) { void pill.offsetWidth; pill.style.transition = ''; }
  };
  $$('a', tabs).forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    F.groupe = a.dataset.groupe;
    if (F.metier && F.groupe && met(F.metier).g !== F.groupe) F.metier = '';
    render(true);
  }));

  /* ---------- categories ---------- */
  const cats = $('[data-cats]');
  const catsZero = $('[data-cats-zero]');
  const renderCats = () => {
    const pool = P.filter((p) => match(p, true));
    const inGroup = M.filter((m) => !F.groupe || m.g === F.groupe);
    const withN = inGroup.map((m, i) => ({ m, i, n: pool.filter((p) => p.m === m.s).length }));
    const full = withN.filter((x) => x.n || x.m.s === F.metier).sort((a, b) => b.n - a.n || a.i - b.i);
    const zero = withN.filter((x) => !x.n && x.m.s !== F.metier);
    const item = (x) => `<li><button class="pp-cat" type="button" data-metier="${x.m.s}" aria-current="${F.metier === x.m.s}">${x.n ? `<span class="pp-cat-ic">${ic3d(x.m.ic)}</span>` : ''}<span>${x.m.n}</span><em>${x.n}</em></button></li>`;
    cats.innerHTML = `<li><button class="pp-cat pp-cat-all" type="button" data-metier="" aria-current="${!F.metier}"><span class="pp-cat-ic">${icon('handshake')}</span><span>الكلّ</span><em>${pool.length}</em></button></li>${full.map(item).join('')}`;
    catsZero.innerHTML = zero.map(item).join('');
    $('[data-zero-n]').textContent = zero.length;
    $('[data-zero-box]').hidden = !zero.length;
    // keep the picked chip in view on phones
    const on = $('.pp-cat[aria-current="true"]', cats);
    if (on && cats.scrollWidth > cats.clientWidth) on.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-metier]');
    if (!b) return;
    F.metier = b.dataset.metier;
    if (F.metier && F.groupe && met(F.metier).g !== F.groupe) F.groupe = '';
    render(true);
    if (window.innerWidth > 1000) {
      const top = $('.pp-main').getBoundingClientRect().top;
      if (top < 0) window.scrollTo({ top: window.scrollY + top - 100, behavior: reduce ? 'auto' : 'smooth' });
    }
  });

  /* ---------- cards: the partner's cover photo, its logo on the cover's edge, then name, line, city ---------- */
  const PIC = window.ALB_PIC;
  const pin = '<img class="ic3d" src="icons/ai/pin.webp" srcset="icons/ai/pin-64.webp 64w, icons/ai/pin-128.webp 128w, icons/ai/pin-192.webp 192w, icons/ai/pin.webp 256w" sizes="auto, 48px" width="256" height="256" alt="" loading="lazy" decoding="async">';
  const card = (p) => {
    const m = met(p.m);
    const example = /\s*\(مثال\)$/.test(p.name);
    const name = esc(p.name.replace(/\s*\(مثال\)$/, ''));
    const href = `partenaire.html?id=${p.id}`;
    const cov = PIC && PIC.cover(p.id);
    const logo = PIC ? PIC.logo(p.id) : '';
    const count = p.items ? `<span class="pc-n"><b>${p.items}</b> قطعة<span class="pc-n-x"> في الكتالوج</span></span>`
      : p.designs ? `<span class="pc-n"><b>${p.designs}</b> تصميم</span>` : '';
    const title = p.real
      ? `<span class="pc-word" lang="en" dir="ltr">${esc(p.name.split(' ')[0])}<small>${esc(p.name.split(' ').slice(1).join(' '))}</small></span>`
      : `<span class="pc-name">${name}${example ? '<span class="pc-ex">مثال</span>' : ''}</span>`;
    const cover = cov
      ? `<img src="${PIC.url(cov[0], cov[1], 640)}" srcset="${PIC.url(cov[0], cov[1], 320)} 320w, ${PIC.url(cov[0], cov[1], 640)} 640w" sizes="(max-width: 700px) 48vw, (max-width: 1200px) 36vw, 300px" width="640" height="400" alt="" loading="lazy" decoding="async">`
      : `<span class="pc-cover-ic">${ic3d(m.ic)}</span>`;
    return `<a class="pc${p.real ? ' pc--real' : ''}" href="${href}"${p.real ? ` aria-label="${esc(p.name)}"` : ''}>
      <span class="pc-cover">${cover}<span class="pc-cat">${m.n}</span><span class="pc-star" title="مميَّز">${icon('star', 'i')}<span>مميَّز</span></span></span>
      <span class="pc-head"><span class="pc-logo">${logo ? `<img src="${logo}" srcset="${PIC.logo(p.id, 320)} 2x" width="160" height="160" alt="" loading="lazy" decoding="async">` : ic3d(m.ic)}</span>${count}</span>
      <span class="pc-body">${title}<span class="pc-desc">${esc(PIC ? PIC.line(p.id) : p.d)}</span></span>
      <span class="pc-foot"><span class="pc-city">${pin}${esc(p.city)}</span><span class="pc-go">${icon('arrow', 'i')}</span></span>
    </a>`;
  };
  const renderList = (from) => {
    const res = P.filter((p) => match(p));
    const n = Math.min(shown, res.length);
    if (from === 0) list.innerHTML = '';
    res.slice(from, n).forEach((p, k) => {
      const li = document.createElement('li');
      li.className = 'is-new';
      li.style.setProperty('--i', String(k));
      li.innerHTML = card(p);
      list.appendChild(li);
    });
    $('[data-count]').textContent = res.length;
    $('[data-empty]').hidden = res.length > 0;
    $('[data-pager]').hidden = res.length === 0;
    $('[data-shown]').textContent = n;
    $('[data-total]').textContent = res.length;
    $('[data-pbar]').style.setProperty('--p', `${res.length ? (n / res.length) * 100 : 0}%`);
    $('[data-more]').hidden = n >= res.length;
  };
  $('[data-more]').addEventListener('click', () => {
    const from = shown;
    shown += PAGE;
    renderList(from);
    const first = list.children[from];
    if (first) $('a', first).focus({ preventScroll: true });
  });

  /* ---------- active filters ---------- */
  const renderActive = () => {
    const chips = [];
    if (F.metier) chips.push(['metier', met(F.metier).n]);
    if (F.wilaya) chips.push(['wilaya', F.wilaya]);
    if (F.q) chips.push(['q', `«${esc(F.q)}»`]);
    $('[data-active]').innerHTML = chips.map(([k, t]) => `<button class="pp-chip" type="button" data-unset="${k}" aria-label="نحّي ${t.replace(/[«»]/g, '')}">${t}<i>${icon('close', 'i')}</i></button>`).join('')
      + (chips.length > 1 ? '<button class="pp-chip pp-chip--clear" type="button" data-clear>نحّي الكلّ</button>' : '');
  };
  document.addEventListener('click', (e) => {
    const u = e.target.closest('[data-unset]');
    if (u) { F[u.dataset.unset] = ''; if (u.dataset.unset === 'q') qIn.value = ''; if (u.dataset.unset === 'wilaya') wSel.value = ''; render(true); }
    if (e.target.closest('[data-clear]')) { F.metier = ''; F.wilaya = ''; F.q = ''; F.groupe = ''; qIn.value = ''; wSel.value = ''; render(true); }
  });

  /* ---------- search + wilaya ---------- */
  let qT = 0;
  qIn.addEventListener('input', () => { clearTimeout(qT); qT = setTimeout(() => { F.q = qIn.value.trim(); render(true); }, 220); });
  wSel.addEventListener('change', () => { F.wilaya = wSel.value; render(true); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(qT);
    F.q = qIn.value.trim();
    F.wilaya = wSel.value;
    render(true);
    qIn.blur();
    const top = $('.pp-body').getBoundingClientRect().top;
    window.scrollTo({ top: window.scrollY + top - 90, behavior: reduce ? 'auto' : 'smooth' });
  });

  /* ---------- everything ---------- */
  const syncUrl = () => {
    const u = new URL(location.href);
    ['groupe', 'metier', 'q', 'wilaya'].forEach((k) => { if (F[k]) u.searchParams.set(k, F[k]); else u.searchParams.delete(k); });
    history.replaceState(null, '', u);
  };
  const render = (reset) => {
    if (reset) shown = PAGE;
    $$('a', tabs).forEach((a) => a.setAttribute('aria-current', String(a.dataset.groupe === F.groupe)));
    placePill(false);
    renderCats();
    renderList(0);
    renderActive();
    syncUrl();
  };
  render(true);
  placePill(true);
  window.addEventListener('resize', () => placePill(true));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => placePill(true));

  /* ---------- came from the simulator / a quote: a pill back to the project ---------- */
  const from = url.get('from') || '';
  const back = $('[data-back]');
  const KIND = { construction: 'بناء دار', cloture: 'سور', amenagement: 'تهيئة محلّ' };
  const TYPE = { immeuble: 'عمارة', usine: 'مصنع', extension: 'توسعة', existant: 'بناء موجود' };
  if (KIND[from]) {
    back.href = `simulateur.html?kind=${from}&etape=finish`;
    $('[data-back-t]').textContent = `ارجع لتقديرك: ${KIND[from]}`;
    back.hidden = false;
  } else if (from.startsWith('devis-') && TYPE[from.slice(6)]) {
    back.href = `devis.html?type=${from.slice(6)}`;
    $('[data-back-t]').textContent = `ارجع لمشروعك: ${TYPE[from.slice(6)]}`;
    back.hidden = false;
  }
})();
