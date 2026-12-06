/* Al Labina — the catalogue «اختر ما يدخل دارك» (choix.html), as on the live /ar/choix.
   Products: partners-catalog.js (ALB_CATALOG) + choix-data.js (ALB_CHOIX.extra); names and cities: partners-data.js.
   The address keeps the filters like the live page: ?categorie=portes&partenaire=frn-0008&wilaya=…&q=…&tri=prix-asc
   «زيد لمشروعي» uses the same browser basket as the partner pages (localStorage 'alb-basket'). */
(() => {
  const P = window.ALB_PARTNERS || [];
  const C = window.ALB_CATALOG || {};
  const X = window.ALB_CHOIX || { cats: [], wilayas: [], extra: {} };
  const LIVE = 'https://www.allabina.site';
  const PAGE = 12;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ic3d = (n, lazy = true) => `<img class="ic3d" src="icons/ai/${n}.webp" srcset="icons/ai/${n}-64.webp 64w, icons/ai/${n}-128.webp 128w, icons/ai/${n}-192.webp 192w, icons/ai/${n}.webp 256w" sizes="${lazy ? 'auto, ' : ''}48px" alt="" width="256" height="256"${lazy ? ' loading="lazy"' : ''} decoding="async">`;
  const svg = (n, cls = 'i') => `<svg class="${cls}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const img = (id, sizes, alt = '') => `<img src="${LIVE}/api/files/partner/${id}?w=640" srcset="${LIVE}/api/files/partner/${id}?w=320 320w, ${LIVE}/api/files/partner/${id}?w=640 640w" sizes="${sizes}" width="640" height="480" alt="${esc(alt)}" loading="lazy" decoding="async">`;
  const logo = (id, alt = '') => `<img src="${LIVE}/api/files/partner/${id}?w=160" alt="${esc(alt)}" width="160" height="160" loading="lazy" decoding="async">`;
  /* "1 650,000" keeps its digits together in RTL (narrow no-break space) */
  const money = (s) => `<bdi>${esc(String(s).replace(/ /g, ' '))}</bdi> د.ت`;
  const toNum = (s) => parseFloat(String(s).replace(/\s/g, '').replace(',', '.')) || 0;
  const fmt = (n) => {
    const [i, d] = n.toFixed(3).split('.');
    return `${i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')},${d}`;
  };
  /* Arabic search: no short vowels or tatweel, one alef, ة = ه, ى = ي */
  const norm = (s) => String(s).toLowerCase()
    .replace(/[ً-ْٰـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').trim();

  /* =========================================================
     DATA: every product with its company
     ========================================================= */
  const cats = X.cats;
  const catOf = (n) => cats.find((c) => c.n === n);
  const firms = {};
  const items = [];
  const seen = new Set();
  const addItems = (id, list) => list.forEach((it) => {
    if (seen.has(it.a) || !catOf(it.c)) return;
    seen.add(it.a);
    const f = firms[id];
    items.push({
      ...it, f: id, city: f.city, cat: catOf(it.c).s, num: toNum(it.p), ord: parseInt(it.a.replace(/\D/g, ''), 10) || 0,
      hay: norm(`${it.n} ${it.d} ${it.c} ${f.name}`),
    });
  });
  Object.keys(C).forEach((id) => {
    const p = P.find((x) => x.id === id);
    const c = C[id];
    if (!p || !c || !c.items || !c.items.length) return;
    firms[id] = { id, name: p.name, city: p.city, logo: c.logo, local: true };
    addItems(id, c.items);
  });
  Object.entries(X.extra || {}).forEach(([id, e]) => {
    if (!firms[id]) firms[id] = { id, name: e.name, city: e.city, logo: e.logo, local: false };
    addItems(id, e.items || []);
  });
  const firmIds = Object.keys(firms).sort((a, b) => firms[a].name.localeCompare(firms[b].name, 'ar'));
  const byArt = Object.fromEntries(items.map((it) => [it.a, it]));
  const firmPage = (id, hash = '') => (firms[id] && firms[id].local ? `partenaire.html?id=${id}${hash}` : `${LIVE}/ar/partenaires/${id}${hash}`);
  const wilayas = (X.wilayas && X.wilayas.length ? X.wilayas : [...new Set(items.map((it) => it.city))]);

  /* =========================================================
     STATE ⇄ ADDRESS
     ========================================================= */
  const TRI = ['', 'prix-asc', 'prix-desc', 'recent'];
  const read = () => {
    const q = new URLSearchParams(location.search);
    const s = {
      cat: q.get('categorie') || '',
      f: q.get('partenaire') || '',
      w: q.get('wilaya') || '',
      q: q.get('q') || '',
      tri: q.get('tri') || '',
    };
    if (!cats.some((c) => c.s === s.cat)) s.cat = '';
    if (!firms[s.f]) s.f = '';
    if (!wilayas.includes(s.w)) s.w = '';
    if (!TRI.includes(s.tri)) s.tri = '';
    return s;
  };
  const url = (s) => {
    const q = new URLSearchParams();
    if (s.cat) q.set('categorie', s.cat);
    if (s.f) q.set('partenaire', s.f);
    if (s.w) q.set('wilaya', s.w);
    if (s.q) q.set('q', s.q);
    if (s.tri) q.set('tri', s.tri);
    const t = q.toString();
    return `choix.html${t ? `?${t}` : ''}`;
  };
  let S = read();
  let shown = PAGE;

  /* =========================================================
     FILTER + SORT
     ========================================================= */
  const match = (it, s, skip) => {
    if (skip !== 'cat' && s.cat && it.cat !== s.cat) return false;
    if (skip !== 'f' && s.f && it.f !== s.f) return false;
    if (s.w && it.city !== s.w) return false;
    if (s.q) {
      const words = norm(s.q).split(/\s+/).filter(Boolean);
      if (!words.every((w) => it.hay.includes(w))) return false;
    }
    return true;
  };
  const sorted = (list, s) => {
    const newest = (a, b) => b.ord - a.ord;
    if (s.tri === 'prix-asc') return [...list].sort((a, b) => a.num - b.num || newest(a, b));
    if (s.tri === 'prix-desc') return [...list].sort((a, b) => b.num - a.num || newest(a, b));
    if (s.tri === 'recent' || s.cat) return [...list].sort(newest);
    /* «المقترح» on the full catalogue: one of each category in turn, so the first rows show the whole house */
    const lanes = cats.map((c) => list.filter((it) => it.cat === c.s).sort(newest));
    const out = [];
    for (let k = 0; out.length < list.length; k += 1) lanes.forEach((l) => { if (l[k]) out.push(l[k]); });
    return out;
  };

  /* =========================================================
     BASKET «مشروعي» (shared with the partner pages)
     ========================================================= */
  const KEY = 'alb-basket';
  let basket = {};
  try { basket = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { basket = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(basket)); } catch (e) { /* private mode */ } };
  const picks = () => Object.keys(basket).filter((a) => byArt[a]).sort((a, b) => (basket[a].t || 0) - (basket[b].t || 0)).map((a) => byArt[a]);

  /* =========================================================
     RENDER
     ========================================================= */
  const elCats = $('[data-cats]');
  const elFirms = $('[data-firms]');
  const elList = $('[data-list]');
  const elCount = $('[data-count]');
  const elActive = $('[data-active]');
  const elEmpty = $('[data-empty]');
  const elPager = $('[data-pager]');
  const form = $('[data-search]');
  const selW = $('[data-wilaya]');

  selW.insertAdjacentHTML('beforeend', wilayas.map((w) => `<option value="${esc(w)}">${esc(w)}</option>`).join(''));
  $('[data-total-line]').innerHTML = `<bdi>${items.length}</bdi> قطعة عند <bdi>${firmIds.length}</bdi> شركة`;

  const paintCats = () => {
    const pool = items.filter((it) => match(it, S, 'cat'));
    const tile = (s, n, ic, count, all) => {
      const on = S.cat === s;
      const off = !on && !count;
      return `<li><a class="ch-cat${all ? ' ch-cat--all' : ''}${off ? ' is-off' : ''}" href="${url({ ...S, cat: s })}" data-cat="${s}"${on ? ' aria-current="true"' : ''}${off ? ' aria-disabled="true" tabindex="-1"' : ''}>
        <span class="ch-cat-ic">${ic3d(ic, false)}</span><span class="ch-cat-n">${n}</span><em>${count}</em></a></li>`;
    };
    elCats.innerHTML = tile('', 'الكلّ', 'house', pool.length, true)
      + cats.map((c) => tile(c.s, c.n, c.ic, pool.filter((it) => it.cat === c.s).length)).join('');
  };

  const paintFirms = () => {
    const pool = items.filter((it) => match(it, S, 'f'));
    const ids = firmIds.filter((id) => id === S.f || pool.some((it) => it.f === id));
    $('[data-firms-n]').textContent = String(ids.length);
    elFirms.innerHTML = `<li><a class="ch-fi ch-fi--all" href="${url({ ...S, f: '' })}" data-firm-id=""${S.f ? '' : ' aria-current="true"'}><span class="ch-fi-lg">${svg('handshake', 'ico')}</span><span class="ch-fi-t"><b>كلّ الشركات</b></span><em>${pool.length}</em></a></li>`
      + ids.map((id) => {
        const f = firms[id];
        const n = pool.filter((it) => it.f === id).length;
        return `<li><a class="ch-fi" href="${url({ ...S, f: id })}" data-firm-id="${id}"${S.f === id ? ' aria-current="true"' : ''}>
          <span class="ch-fi-lg">${f.logo ? logo(f.logo) : ic3d('handshake')}</span>
          <span class="ch-fi-t"><b>${esc(f.name)}</b><small>${esc(f.city)}</small></span><em>${n}</em></a></li>`;
      }).join('');
  };

  const paintFirm = () => {
    const box = $('[data-firm]');
    const f = firms[S.f];
    box.hidden = !f;
    if (!f) return;
    $('[data-firm-logo]').innerHTML = f.logo ? logo(f.logo, f.name) : ic3d('handshake');
    $('[data-firm-name]').textContent = f.name;
    $('[data-firm-city]').textContent = f.city;
    $('[data-firm-ask]').href = firmPage(f.id, '#contact');
    $('[data-firm-page]').href = firmPage(f.id);
    $('[data-firm-all]').href = url({ ...S, f: '' });
    box.classList.remove('is-new');
    void box.offsetWidth;
    box.classList.add('is-new');
  };

  const chip = (k, label) => `<button class="ch-chip" type="button" data-drop="${k}">${label}<i>${svg('close')}</i><span class="ch-sr">نحّي</span></button>`;
  const paintActive = () => {
    const c = [];
    if (S.f) c.push(chip('f', esc(firms[S.f].name)));
    if (S.cat) c.push(chip('cat', esc(cats.find((x) => x.s === S.cat).n)));
    if (S.w) c.push(chip('w', esc(S.w)));
    if (S.q) c.push(chip('q', `«${esc(S.q)}»`));
    if (c.length > 1) c.push('<button class="ch-chip ch-chip--clear" type="button" data-drop="all">نحّي الكلّ</button>');
    elActive.innerHTML = c.join('');
  };

  const card = (it, k) => {
    const f = firms[it.f];
    const on = !!basket[it.a];
    const cat = catOf(it.c);
    return `<li class="ch-item is-new" style="--k:${k % PAGE}" data-a="${it.a}">
      <a class="ch-ph" href="${LIVE}/ar/choix/${it.a}" tabindex="-1" aria-hidden="true">${it.img ? img(it.img, '(max-width: 640px) 46vw, (max-width: 1100px) 30vw, 290px', it.n) : ''}
        <span class="ch-tag"><span class="ch-tag-ic">${ic3d(cat.ic)}</span>${esc(it.c)}</span>
        ${S.f ? '' : `<span class="ch-by">${f.logo ? `<span class="ch-by-lg">${logo(f.logo)}</span>` : ''}${esc(f.name)}</span>`}</a>
      <div class="ch-info">
        <h3 class="ch-name"><a href="${LIVE}/ar/choix/${it.a}">${esc(it.n)}</a></h3>
        <p class="ch-desc">${esc(it.d)}</p>
        <p class="ch-city"><span class="ch-pin">${ic3d('pin')}</span>${esc(it.city)}</p>
        <div class="ch-price">
          <p class="ch-price-v">${money(it.p)} <span>${esc(it.u)}</span></p>
          <p class="ch-price-w">${esc(it.w)}</p>
          <p class="ch-price-k">دون احتساب الأداءات</p>
        </div>
        <div class="ch-acts">
          <button class="ch-add${on ? ' is-in' : ''}" type="button" data-add="${it.a}" aria-pressed="${on}"><span class="ch-add-plus" aria-hidden="true">${svg('plus')}${svg('check')}</span><span class="ch-add-t">${on ? 'في مشروعي' : 'زيد لمشروعي'}</span></button>
          <a class="ch-see" href="${LIVE}/ar/choix/${it.a}">شوف القطعة ${svg('arrow')}</a>
        </div>
      </div>
    </li>`;
  };

  let list = [];
  const paintList = (fresh) => {
    const from = fresh ? 0 : elList.children.length;
    const part = list.slice(from, shown);
    if (fresh) elList.innerHTML = '';
    elList.insertAdjacentHTML('beforeend', part.map((it, k) => card(it, from + k)).join(''));
    elEmpty.hidden = list.length > 0;
    elPager.hidden = list.length <= PAGE;
    const n = Math.min(shown, list.length);
    $('[data-shown]').textContent = String(n);
    $('[data-total]').textContent = String(list.length);
    $('[data-pbar]').style.width = `${list.length ? (n / list.length) * 100 : 0}%`;
    $('[data-more]').hidden = n >= list.length;
  };

  const bar = $('[data-sort]');
  const placeSort = () => {
    const a = $('[data-tri][aria-current]', bar);
    if (!a) return;
    bar.style.setProperty('--px', `${a.offsetLeft}px`);
    bar.style.setProperty('--pw', `${a.offsetWidth}px`);
  };
  const paintSort = () => {
    $$('[data-tri]', bar).forEach((a) => {
      a.href = url({ ...S, tri: a.dataset.tri });
      if (a.dataset.tri === S.tri) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    placeSort();
  };
  window.addEventListener('resize', placeSort);
  if (document.fonts) document.fonts.ready.then(placeSort);

  const render = (fresh = true) => {
    list = sorted(items.filter((it) => match(it, S)), S);
    const nf = new Set(list.map((it) => it.f)).size;
    elCount.innerHTML = `<bdi>${list.length}</bdi> قطعة عند <bdi>${nf}</bdi> شركة`;
    form.elements.q.value = S.q;
    selW.value = S.w;
    paintCats();
    paintFirms();
    paintFirm();
    paintActive();
    paintSort();
    paintList(fresh);
    document.title = `${S.f ? `${firms[S.f].name} — ` : S.cat ? `${cats.find((c) => c.s === S.cat).n} — ` : ''}اختر ما يدخل دارك — اللّبنة للبناء والإعمار`;
  };

  /* jump to the results if they're out of sight */
  const toResults = () => {
    const top = $('.ch-main').getBoundingClientRect().top;
    const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 86;
    if (top < hh || top > window.innerHeight * 0.7) {
      window.scrollTo({ top: window.scrollY + top - hh - 10, behavior: reduce ? 'auto' : 'smooth' });
    }
  };
  const go = (next, { push = true, scroll = true } = {}) => {
    S = { ...S, ...next };
    shown = PAGE;
    if (push) history.pushState(null, '', url(S)); else history.replaceState(null, '', url(S));
    render();
    if (scroll) toResults();
  };
  window.addEventListener('popstate', () => { S = read(); shown = PAGE; render(); });

  /* =========================================================
     EVENTS
     ========================================================= */
  elCats.addEventListener('click', (e) => {
    const a = e.target.closest('[data-cat]');
    if (!a) return;
    e.preventDefault();
    if (a.getAttribute('aria-disabled') === 'true') return;
    go({ cat: a.dataset.cat });
  });
  elFirms.addEventListener('click', (e) => {
    const a = e.target.closest('[data-firm-id]');
    if (!a) return;
    e.preventDefault();
    go({ f: a.dataset.firmId });
  });
  $('[data-firm-all]').addEventListener('click', (e) => { e.preventDefault(); go({ f: '' }, { scroll: false }); });
  bar.addEventListener('click', (e) => {
    const a = e.target.closest('[data-tri]');
    if (!a) return;
    e.preventDefault();
    go({ tri: a.dataset.tri }, { push: false, scroll: false });
  });
  elActive.addEventListener('click', (e) => {
    const b = e.target.closest('[data-drop]');
    if (!b) return;
    const k = b.dataset.drop;
    go(k === 'all' ? { cat: '', f: '', w: '', q: '' } : { [k]: '' }, { scroll: false });
  });
  $('[data-clear]').addEventListener('click', () => go({ cat: '', f: '', w: '', q: '' }, { scroll: false }));
  $('[data-more]').addEventListener('click', () => { shown += PAGE; paintList(false); });

  /* search: filters while typing, «رشّح» jumps to the results */
  let typing;
  form.elements.q.addEventListener('input', () => {
    clearTimeout(typing);
    typing = setTimeout(() => go({ q: form.elements.q.value.trim() }, { push: false, scroll: false }), 220);
  });
  selW.addEventListener('change', () => go({ w: selW.value }, { scroll: false }));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    clearTimeout(typing);
    go({ q: form.elements.q.value.trim(), w: selW.value }, { push: false });
  });

  /* ---------- «مشروعي»: pill + side sheet ---------- */
  const tray = $('[data-tray]');
  const sheet = $('[data-sheet]');
  const paintTray = (bump) => {
    const mine = picks();
    const sum = mine.reduce((s, it) => s + it.num, 0);
    tray.hidden = mine.length === 0 && !sheet.open;
    $('[data-tray-n]').textContent = String(mine.length);
    $('[data-tray-sum]').innerHTML = money(fmt(sum));
    tray.setAttribute('aria-label', `مشروعي: ${mine.length} اختيار`);
    if (bump && !reduce) { tray.classList.remove('is-bump'); void tray.offsetWidth; tray.classList.add('is-bump'); }
    $('[data-sheet-n]').innerHTML = mine.length ? `<bdi>${mine.length}</bdi> اختيار من <bdi>${new Set(mine.map((it) => it.f)).size}</bdi> شركة` : 'ما اخترت حتّى شي بعد.';
    $('[data-sheet-sum]').innerHTML = money(fmt(sum));
    $('[data-sheet-list]').innerHTML = mine.length ? mine.map((it) => `<li class="ch-pick">
        <a class="ch-pick-ph" href="${LIVE}/ar/choix/${it.a}" tabindex="-1" aria-hidden="true">${it.img ? `<img src="${LIVE}/api/files/partner/${it.img}?w=320" alt="" width="320" height="240" loading="lazy" decoding="async">` : ''}</a>
        <div class="ch-pick-t"><small>${esc(it.c)} · ${esc(firms[it.f].name)}</small><a href="${LIVE}/ar/choix/${it.a}">${esc(it.n)}</a><span>${money(it.p)} <i>${esc(it.u)}</i></span></div>
        <button class="ch-pick-x" type="button" data-unpick="${it.a}" aria-label="نحّي ${esc(it.n)}">${svg('close')}</button>
      </li>`).join('') : `<li class="ch-pick-none">${ic3d('toolbox')}<p>زيد القطع اللي عجبتك بـ «زيد لمشروعي»، وتلقاها الكلّ هنا.</p></li>`;
    $('[data-sheet-clear]').hidden = mine.length === 0;
  };
  const paintAdds = () => $$('[data-add]').forEach((b) => {
    const on = !!basket[b.dataset.add];
    b.classList.toggle('is-in', on);
    b.setAttribute('aria-pressed', String(on));
    $('.ch-add-t', b).textContent = on ? 'في مشروعي' : 'زيد لمشروعي';
  });

  /* the photo flies into the pill */
  const fly = (from) => {
    if (reduce || !from || !tray.animate) return;
    const a = from.getBoundingClientRect();
    const b = tray.getBoundingClientRect();
    if (!a.width || !b.width) return;
    const ghost = from.cloneNode(true);
    ghost.className = 'ch-fly';
    ghost.removeAttribute('srcset');
    ghost.removeAttribute('loading');
    Object.assign(ghost.style, { left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px` });
    document.body.appendChild(ghost);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    const s = 44 / a.width;
    ghost.animate([
      { transform: 'translate(0, 0) scale(1)', opacity: 1, borderRadius: '17px' },
      { transform: `translate(${dx * 0.55}px, ${dy * 0.35 - 80}px) scale(${(1 + s) / 2.4})`, opacity: 1, borderRadius: '40%', offset: 0.55 },
      { transform: `translate(${dx}px, ${dy}px) scale(${s})`, opacity: 0.2, borderRadius: '50%' },
    ], { duration: 720, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => ghost.remove();
  };

  const toggle = (a, btn) => {
    const it = byArt[a];
    if (!it) return;
    const adding = !basket[a];
    if (adding) basket[a] = { p: it.f, t: Date.now() }; else delete basket[a];
    save();
    paintAdds();
    paintTray(adding);
    if (adding && btn) fly($('.ch-ph img', btn.closest('.ch-item')));
  };
  elList.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (b) toggle(b.dataset.add, b);
  });
  tray.addEventListener('click', () => {
    if (typeof sheet.showModal === 'function') sheet.showModal(); else sheet.setAttribute('open', '');
    document.documentElement.classList.add('ch-locked');
  });
  const closeSheet = () => {
    if (!sheet.open) return;
    if (reduce) { sheet.close(); return; }
    sheet.classList.add('is-closing');
    setTimeout(() => { sheet.classList.remove('is-closing'); sheet.close(); }, 250);
  };
  sheet.addEventListener('close', () => { document.documentElement.classList.remove('ch-locked'); paintTray(); });
  sheet.addEventListener('cancel', (e) => { e.preventDefault(); closeSheet(); });
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet || e.target.closest('[data-sheet-close]')) { closeSheet(); return; }
    const x = e.target.closest('[data-unpick]');
    if (x) { delete basket[x.dataset.unpick]; save(); paintAdds(); paintTray(); }
  });
  $('[data-sheet-clear]').addEventListener('click', () => {
    Object.keys(basket).forEach((a) => { if (byArt[a]) delete basket[a]; });
    save();
    paintAdds();
    paintTray();
  });
  /* another tab (a partner page) changed the basket */
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    try { basket = JSON.parse(e.newValue || '{}') || {}; } catch (err) { basket = {}; }
    paintAdds();
    paintTray();
  });

  render();
  paintTray();

  /* a link to one piece (choix.html?partenaire=frn-0002#art-00004, from the partner page): open the page on it and make it glow */
  const toPiece = () => {
    const a = decodeURIComponent(location.hash.slice(1));
    const k = list.findIndex((it) => it.a === a);
    if (k < 0) return;
    if (k >= shown) { shown = Math.ceil((k + 1) / PAGE) * PAGE; paintList(false); }
    const li = $(`.ch-item[data-a="${a}"]`, elList);
    if (!li) return;
    const hh = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--header-h')) || 86;
    const top = li.getBoundingClientRect().top + window.scrollY - Math.max(hh + 16, (window.innerHeight - li.offsetHeight) / 2);
    window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    li.classList.remove('is-target');
    void li.offsetWidth;
    li.classList.add('is-target');
  };
  window.addEventListener('hashchange', toPiece);
  /* after main.js has put the page at the top on load */
  if (location.hash.length > 1) window.addEventListener('load', () => setTimeout(toPiece, 350), { once: true });
})();
