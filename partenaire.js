/* Al Labina — one partner's page (partenaire.html?id=frn-0032).
   Facts: partners-data.js (ALB_PARTNERS, ALB_METIERS, ALB_PIC) · content: partners-catalog.js (ALB_CATALOG).
   Pictures stay on the live file server. The basket is shared with choix.html: localStorage 'alb-basket' = {artId: {p: partnerId, t}}. */
(() => {
  const P = window.ALB_PARTNERS || [];
  const M = window.ALB_METIERS || [];
  const C = window.ALB_CATALOG || {};
  const PIC = window.ALB_PIC;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ic3d = (n) => `<img class="ic3d" src="icons/ai/${n}.webp" srcset="icons/ai/${n}-64.webp 64w, icons/ai/${n}-128.webp 128w, icons/ai/${n}-192.webp 192w, icons/ai/${n}.webp 256w" sizes="auto, 48px" alt="" width="256" height="256" loading="lazy" decoding="async">`;
  const arrow = '<svg class="i" aria-hidden="true"><use href="#i-arrow"/></svg>';
  /* a live picture with its sizes; the first cover photo loads first */
  const pic = (kind, file, sizes, alt = '', ws = [320, 640], first = false) => `<img src="${PIC.url(kind, file, ws[ws.length - 1])}" srcset="${ws.map((w) => `${PIC.url(kind, file, w)} ${w}w`).join(', ')}" sizes="${sizes}" width="640" height="480" alt="${esc(alt)}" ${first ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  /* "1 650,000" keeps its digits together in RTL */
  const money = (s) => `<bdi>${esc(String(s).replace(/ /g, ' '))}</bdi> د.ت`;
  const toNum = (s) => parseFloat(String(s).replace(/\s/g, '').replace(',', '.')) || 0;
  const fmt = (n) => { const [i, d] = n.toFixed(3).split('.'); return `${i.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')},${d}`; };
  const telShow = (t) => t.replace(/^\+216/, '').replace(/(\d{2})(\d{3})(\d{3})/, '$1 $2 $3');
  const count = (n, one, many) => `${n} ${n >= 3 && n <= 10 ? many : one}`;
  const text = (sel, t) => $$(sel).forEach((e) => { e.textContent = t; });

  const id = new URLSearchParams(location.search).get('id') || 'frn-0032';
  const p = P.find((x) => x.id === id);
  const c = C[id];
  if (!p || !c || !PIC) {
    $('.pv-hero').hidden = true;
    $('.pv-body').hidden = true;
    $('[data-missing]').hidden = false;
    $('[data-dock]').remove();
    return;
  }
  const m = M.find((x) => x.s === p.m) || { n: '', ic: 'handshake', g: 'fournisseurs' };
  const arch = m.g === 'architectes';
  const example = /\s*\(مثال\)$/.test(p.name);
  const short = p.name.replace(/\s*\(مثال\)$/, '');
  const pics = PIC.all(id);

  /* ---------- who they are ---------- */
  document.title = `${short} — اللّبنة للبناء والإعمار`;
  const cat = $('[data-bc-cat]');
  cat.textContent = m.n;
  cat.href = `partenaires.html?metier=${p.m}`;
  const logo = PIC.logo(id, 320);
  $('[data-logo]').innerHTML = logo ? `<img src="${logo}" alt="${esc(short)}" width="320" height="320" loading="eager" decoding="async">` : ic3d(m.ic);
  $('[data-logo-mini]').innerHTML = logo ? `<img src="${PIC.logo(id, 160)}" alt="" width="160" height="160" loading="lazy" decoding="async">` : ic3d(m.ic);
  $('[data-name]').innerHTML = p.real ? `<span lang="en" dir="ltr">${esc(p.name)}</span>` : esc(short);
  text('[data-cat]', m.n);
  $('[data-cat-ic]').innerHTML = ic3d(m.ic);
  text('[data-city]', p.city);
  $('[data-ex]').hidden = !example;
  const line = PIC.line(id);
  const tag = $('[data-tagline]');
  tag.textContent = line;
  tag.hidden = !line;

  const tel = c.tel || '';
  const hasTel = /^\+216[2-9]\d{7}$/.test(tel);
  if (hasTel) {
    $$('[data-tel]').forEach((a) => { a.href = `tel:${tel}`; });
    text('[data-tel-t]', telShow(tel));
  } else {
    $$('.pv-call, .pv-dock-call').forEach((a) => { a.hidden = true; });
    $$('.pv-facts [data-tel]').forEach((a) => { a.outerHTML = '<b>مازال ما تحطّش</b>'; });
  }
  if (c.hours) text('[data-hours]', `أوقات العمل: ${c.hours}`);
  const ask = arch ? 'احكي مع المعماري' : 'اطلب عرض سعر';
  text('[data-ask-t]', ask);
  text('[data-ask-title]', ask);
  text('[data-ask-who]', `${short} · ${p.city}`);
  text('[data-ask-lead]', arch
    ? 'اكتب اسمك ورقمك، والمعماري يكلّمك باش تحكيو على مشروعك.'
    : `اكتب اسمك ورقمك، و${short} يكلّمك ويعطيك العرض.`);
  if (c.st && c.st.length) {
    $('[data-stage]').hidden = false;
    const st = c.st.map((s) => String(s).padStart(2, '0'));
    text('[data-stage-t]', st.length > 1 ? `تبان في المراحل ${st.join(' و')}` : `تبان في المرحلة ${st[0]}`);
  }
  // a sample company's about text is its tagline again (its "sample" sentence is in the notice): show it once
  const about = example ? line : (c.about || p.d);
  text('[data-about]', about);
  $('.pv-about').hidden = !about || about === line;

  /* ---------- cover: up to three of their photos, the rest in the viewer ---------- */
  const cover = $('[data-cover]');
  const shown = pics.slice(0, 3);
  cover.classList.add(`pv-cover--${shown.length}`);
  cover.innerHTML = shown.length
    ? shown.map((x, k) => `<button class="pv-cv" type="button" data-photo="${k}" aria-label="كبّر الصورة ${k + 1}">${pic(x[0], x[1], k ? '(max-width: 760px) 50vw, 420px' : '(max-width: 760px) 100vw, 820px', '', k ? [320, 640] : [640, 960, 1280], k === 0)}${x[2] ? `<span class="pv-cv-t">${esc(x[2])}</span>` : ''}</button>`).join('')
      + (pics.length > 1 ? `<button class="gv-more" type="button" data-photo="0"><span class="gv-more-fan" aria-hidden="true">${[0, 1, 2].map((k) => { const x = pics[k % pics.length]; return `<img src="${PIC.url(x[0], x[1], 160)}" alt="" width="28" height="26" loading="lazy" decoding="async">`; }).join('')}</span>كلّ الصور<b>${pics.length}</b></button>` : '')
    : `<span class="pv-cv-empty">${ic3d(m.ic)}</span>`;

  /* ---------- products + basket ---------- */
  const KEY = 'alb-basket';
  let basket = {};
  try { basket = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { basket = {}; }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(basket)); } catch (e) { /* private mode */ } };
  const choix = `choix.html?partenaire=${id}`;
  const paintBasket = () => {
    const mine = c.items.filter((it) => basket[it.a]);
    $('[data-basket]').hidden = mine.length === 0;
    const sum = mine.reduce((s, it) => s + toNum(it.p), 0);
    $('[data-basket-t]').innerHTML = `في سلّتك من ${esc(short)}: <b>${mine.length}</b> · ${money(fmt(sum))}`;
    $$('[data-add]').forEach((b) => {
      const on = !!basket[b.dataset.add];
      b.classList.toggle('is-in', on);
      b.setAttribute('aria-pressed', String(on));
    });
  };
  if (c.items.length) {
    $('[data-sec-items]').hidden = false;
    text('[data-items-n]', String(c.items.length));
    $('[data-all]').href = choix;
    $('[data-basket-go]').href = choix;
    $('[data-items]').innerHTML = c.items.map((it, k) => `
      <li class="pv-item" style="--k:${k}">
        <a class="pv-item-ph" href="${choix}#${it.a}" tabindex="-1" aria-hidden="true">${it.img ? pic('partner', it.img, '(max-width: 760px) 46vw, 200px', '') : ic3d(m.ic)}</a>
        <div class="pv-item-b">
          ${it.c ? `<small>${esc(it.c)}</small>` : ''}
          <a class="pv-item-n" href="${choix}#${it.a}">${esc(it.n)}</a>
          <p>${esc(it.d)}</p>
          <div class="pv-item-f">
            <span class="pv-price"><span>${money(it.p)}</span><i>${esc(it.u)}</i></span>
            <button class="pv-add" type="button" data-add="${it.a}" aria-pressed="false" aria-label="زيد «${esc(it.n)}» لسلّتي" title="سلّتي"><svg class="i" aria-hidden="true"><use href="#i-plus"/></svg><svg class="i" aria-hidden="true"><use href="#i-check"/></svg></button>
          </div>
        </div>
      </li>`).join('');
    $('[data-items]').addEventListener('click', (e) => {
      const b = e.target.closest('[data-add]');
      if (!b) return;
      const k = b.dataset.add;
      if (basket[k]) delete basket[k]; else basket[k] = { p: id, t: Date.now() };
      save();
      paintBasket();
    });
    $('[data-basket-clear]').addEventListener('click', () => {
      c.items.forEach((it) => { delete basket[it.a]; });
      save();
      paintBasket();
    });
    window.addEventListener('storage', (e) => {
      if (e.key !== KEY) return;
      try { basket = JSON.parse(e.newValue || '{}') || {}; } catch (err) { basket = {}; }
      paintBasket();
    });
    paintBasket();
  }

  /* ---------- their designs (their work photos are the cover) ---------- */
  if (c.models.length) {
    $('[data-sec-models]').hidden = false;
    text('[data-models-n]', String(c.models.length));
    $('[data-models]').innerHTML = c.models.map((d, k) => `
      <li style="--k:${k}"><a class="pv-model" href="https://www.allabina.site/ar/modeles/${esc(d.s)}">
        <span class="pv-model-ph">${pic('model', d.img, '(max-width: 760px) 46vw, 260px', d.n)}<span class="pv-m2"><bdi>${esc(d.m2)}</bdi> م²</span></span>
        <b>${esc(d.n)}</b><small>${esc(d.x)}</small>
      </a></li>`).join('');
  }

  /* ---------- partners nearby ---------- */
  const others = P.filter((x) => x.id !== id && x.city === p.city).slice(0, 4);
  if (others.length) {
    $('[data-others-box]').hidden = false;
    text('[data-others-t]', `شركاء آخرين في ${p.city}`);
    $('[data-others-all]').href = `partenaires.html?wilaya=${encodeURIComponent(p.city)}`;
    $('[data-others]').innerHTML = others.map((x) => {
      const xm = M.find((y) => y.s === x.m) || { n: '', ic: 'handshake' };
      const cv = PIC.cover(x.id);
      const lg = PIC.logo(x.id);
      return `<li><a class="pv-other" href="partenaire.html?id=${x.id}">
        <span class="pv-other-cv">${cv ? pic(cv[0], cv[1], '(max-width: 760px) 46vw, 200px', '') : ic3d(xm.ic)}</span>
        <span class="pv-other-lg">${lg ? `<img src="${lg}" alt="" width="160" height="160" loading="lazy" decoding="async">` : ic3d(xm.ic)}</span>
        <b>${esc(x.name.replace(/\s*\(مثال\)$/, ''))}</b><small>${esc(xm.n)}</small>
      </a></li>`;
    }).join('');
  }

  /* ---------- the contact card ---------- */
  const form = $('[data-form]');
  const done = $('[data-done]');
  const name = form.elements.name;
  const phone = form.elements.tel;
  const goContact = (e) => {
    e.preventDefault();
    const card = $('.pv-card');
    const r = card.getBoundingClientRect();
    if (r.top < 90 || r.bottom > window.innerHeight) window.scrollTo({ top: window.scrollY + r.top - 110, behavior: reduce ? 'auto' : 'smooth' });
    setTimeout(() => (form.hidden ? done : name).focus({ preventScroll: true }), reduce ? 0 : 450);
  };
  $$('[data-ask-btn]').forEach((a) => a.addEventListener('click', goContact));
  phone.addEventListener('input', () => {
    const d = phone.value.replace(/\D/g, '').slice(0, 8);
    const f = [d.slice(0, 2), d.slice(2, 5), d.slice(5)].filter(Boolean).join(' ');
    if (phone.value !== f) phone.value = f;
  });
  form.addEventListener('input', (e) => { const q = e.target.closest('.pv-q.has-err'); if (q) q.classList.remove('has-err'); });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const nm = name.value.trim();
    const t = phone.value.replace(/\D/g, '');
    const bad = [['name', nm.length < 3], ['tel', !/^[2-9]\d{7}$/.test(t)]].filter(([, b]) => b).map(([k]) => k);
    $$('.pv-q[data-q]', form).forEach((q) => q.classList.toggle('has-err', bad.includes(q.dataset.q)));
    if (bad.length) { $(`[data-q="${bad[0]}"] input`, form).focus(); return; }
    /* no backend yet: this is where the request would be sent to the partner */
    $('[data-done-t]').innerHTML = `شكراً ${esc(nm.split(/\s+/)[0])}. ${esc(short)} يكلّمك على <bdi dir="ltr">${t.slice(0, 2)} ${t.slice(2, 5)} ${t.slice(5)}</bdi>.`;
    form.hidden = true;
    done.hidden = false;
    done.focus({ preventScroll: true });
  });
  $('[data-again]').addEventListener('click', () => {
    form.reset();
    done.hidden = true;
    form.hidden = false;
    name.focus();
  });

  /* phones: the call + ask dock shows once the hero buttons are gone, and hides at the contact card */
  const dock = $('[data-dock]');
  if ('IntersectionObserver' in window) {
    let heroOut = false;
    let cardIn = false;
    const paint = () => {
      const on = heroOut && !cardIn;
      dock.classList.toggle('is-on', on);
      dock.setAttribute('aria-hidden', String(!on));
      document.body.classList.toggle('pv-dock-on', on);
      $$('a', dock).forEach((a) => { a.tabIndex = on ? 0 : -1; });
    };
    new IntersectionObserver(([en]) => { heroOut = !en.isIntersecting && en.boundingClientRect.top < 0; paint(); }).observe($('.pv-acts'));
    // the card counts as reached once its top passes the lower third of the screen
    new IntersectionObserver(([en]) => { cardIn = en.isIntersecting; paint(); }, { rootMargin: '0px 0px -35% 0px' }).observe($('.pv-side'));
  }

  /* ---------- photos: the shared viewer (gallery.js → window.ALB_GALLERY) ---------- */
  if (pics.length) {
    const items = pics.map(([kind, file, cap]) => ({ src: PIC.url(kind, file, 1280), thumb: PIC.url(kind, file, 320), cap: cap || '', alt: cap || short }));
    const tiles = $$('.pv-cv', cover);
    cover.addEventListener('click', (e) => {
      const b = e.target.closest('[data-photo]');
      if (!b || !window.ALB_GALLERY) return;
      window.ALB_GALLERY.open({ items, index: Number(b.dataset.photo) || 0, title: short, opener: b, tile: (i) => tiles[i] || null });
    });
  }
})();
