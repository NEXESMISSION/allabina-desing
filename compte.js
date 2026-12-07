/* Al Labina — «حسابي» (compte.html), your account page.
   Top to bottom: your project (its photo, the 7 stages, the one thing to do now), who's with you,
   what you picked from the catalogue, what happened, and your details.
   Everything is read from this browser (no backend yet):
     'alb-account'        you (auth.js): { first, last, phone, email, wilaya, pro?, at }, in localStorage or sessionStorage
     'alb-sim-<kind>'     an open simulation (wizard.js): { s, view, reached, touched, ref, t, est?, estW? }
     'alb-devis-<type>'   an open quote on plan (wizard.js), same shape
     'alb-sent'           the requests you sent (wizard.js, newest first): [{ ref, mode, kind, t, s, est?, estW?, picks? }]
     'alb-basket'         your picks (choix.js, partenaire.js): { 'art-00026': { p: 'frn-0008', t } }
   Not signed in: straight to connexion.html?next=compte.html. */
(() => {
  const root = document.querySelector('[data-ac]');
  if (!root) return;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: kept for this visit only */ } };
  const me = () => (window.ALB_ACCOUNT ? window.ALB_ACCOUNT.get() : null);
  const LIVE = 'https://www.allabina.site';
  const TEL = '98 124 111';

  if (!me()) { location.replace('connexion.html?next=compte.html'); return; }

  /* ---------- small pieces ---------- */
  const ic3d = (n, px, eager) => `<img class="ic3d" src="icons/ai/${n}.webp" srcset="icons/ai/${n}-64.webp 64w, icons/ai/${n}-128.webp 128w, icons/ai/${n}-192.webp 192w, icons/ai/${n}.webp 256w" sizes="${eager ? '' : 'auto, '}${px}px" alt="" width="256" height="256"${eager ? '' : ' loading="lazy"'} decoding="async">`;
  const svg = (id) => `<svg class="i" aria-hidden="true"><use href="#i-${id}"/></svg>`;
  /* a site photo in images/: its widths, the biggest one as src */
  const photo = (ph, sizes, alt, eager) => `<img src="images/${ph.f}-${ph.w[ph.w.length - 1]}.webp" srcset="${ph.w.map((w) => `images/${ph.f}-${w}.webp ${w}w`).join(', ')}" sizes="${sizes}" alt="${esc(alt)}" width="1200" height="800"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
  const tel = (d) => (d ? `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}` : '');
  /* «245 000» keeps its digits together in RTL (narrow no-break space) */
  const money = (n) => `<bdi>${Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}</bdi> د.ت`;
  const day = (t) => {
    const d = new Date(t);
    const days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5);
    return days === 0 ? 'اليوم' : days === 1 ? 'البارح' : `<bdi>${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}</bdi>`;
  };

  /* ---------- the projects: what wizard.js keeps (KINDS / DEVIS there), with a photo each ---------- */
  const KIND = {
    sim: {
      construction: { name: 'بناء دار', your: (s) => (s.ptype === 'appart' ? 'شقّتك' : 'دارك'), ph: { f: 'px/maison', w: [240, 900, 1800] },
        facts: (s) => [s.area && `<bdi>${s.area}</bdi> م²`, s.floors > 0 ? `أرضي + <bdi>${s.floors}</bdi>` : s.area && 'طابق أرضي'] },
      cloture: { name: 'سور', your: () => 'السور متاعك', ph: { f: 'px/chantier-2', w: [240, 480, 700] }, facts: (s) => [s.len && `<bdi>${s.len}</bdi> م.ط`] },
      amenagement: { name: 'تهيئة محلّ', your: () => 'محلّك', ph: { f: 'proj-shop', w: [480, 800] }, facts: (s) => [s.area && `<bdi>${s.area}</bdi> م²`] },
    },
    devis: {
      immeuble: { name: 'عمارة', your: () => 'العمارة متاعك', ph: { f: 'px/immeuble', w: [240, 480, 900] },
        facts: (s) => [s.units && `<bdi>${s.units}</bdi> شقق`, s.levels && `أرضي + <bdi>${s.levels}</bdi>`] },
      usine: { name: 'مصنع', your: () => 'المصنع متاعك', ph: { f: 'px/phase-structure', w: [240, 480, 900, 1600] }, facts: (s) => [s.covered && `<bdi>${s.covered}</bdi> م² مغطّاة`] },
      extension: { name: 'توسعة', your: () => 'التوسعة متاعك', ph: { f: 'px/proj-extension', w: [240, 480, 1600] }, facts: (s) => [s.area && `<bdi>${s.area}</bdi> م²`] },
      existant: { name: 'بناء موجود', your: () => 'البناية متاعك', ph: { f: 'px/chantier-4', w: [240, 480, 700] }, facts: (s) => [s.area && `<bdi>${s.area}</bdi> م²`] },
    },
  };
  const NO_PROJECT = { f: 'px/apropos', w: [240, 480, 900, 1300] };
  const PRO_PHOTO = { f: 'proj-shop', w: [480, 800] };

  /* the 7 stages, the same on every project: you do 1–3, the team does 4–7 */
  const STAGES = { sim: ['التقدير', 'التشطيب', 'ابعث'], devis: ['المشروع', 'الملخّص', 'ابعث'] };
  const AFTER = ['نتّصلو بيك', 'الدراسة', 'العرض', 'الحضيرة'];

  const url = (p, view) => `${p.mode === 'devis' ? 'devis' : 'simulateur'}.html?${p.mode === 'devis' ? 'type' : 'kind'}=${encodeURIComponent(p.kind)}${view && view !== 'data' ? `&etape=${view}` : ''}`;
  /* where you are and the one thing to do now */
  const NEXT = {
    sim: {
      data: { at: 0, t: 'كمّل الحساب', go: 'كمّل' },
      estimate: { at: 0, t: 'التقدير حاضر', go: 'شوفو' },
      finish: { at: 1, t: 'اختار التشطيب', go: 'كمّل' },
      send: { at: 2, t: 'ابعثلنا مشروعك', go: 'ابعث' },
    },
    devis: {
      data: { at: 0, t: 'كمّل الطلب', go: 'كمّل' },
      recap: { at: 1, t: 'شوف الملخّص', go: 'شوفو' },
      send: { at: 2, t: 'ابعثلنا مشروعك', go: 'ابعث' },
    },
  };

  const projects = () => {
    const open = [];
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const m = /^alb-(sim|devis)-([\w-]+)$/.exec(localStorage.key(i) || '');
        if (!m || !KIND[m[1]][m[2]]) continue;
        const v = read(m[0]);
        // opened and left untouched is no project yet (main.js does the same)
        if (!v || !v.view || v.view === 'done' || !(v.touched || v.reached >= 1)) continue;
        open.push({ mode: m[1], kind: m[2], key: m[0], t: v.t || 0, view: NEXT[m[1]][v.view] ? v.view : 'data', s: v.s || {}, ref: v.ref, est: v.est, estW: v.estW });
      }
    } catch (e) { /* no storage */ }
    const sent = (read('alb-sent') || []).filter((r) => r && KIND[r.mode] && KIND[r.mode][r.kind]).map((r) => ({ ...r, s: r.s || {}, sent: true }));
    return [...open, ...sent].sort((a, b) => (b.t || 0) - (a.t || 0));
  };

  /* ---------- your picks: the same pieces as the catalogue (choix.js) ---------- */
  const PIECES = (() => {
    const P = window.ALB_PARTNERS || [];
    const C = window.ALB_CATALOG || {};
    const X = (window.ALB_CHOIX && window.ALB_CHOIX.extra) || {};
    const out = {};
    Object.keys(C).forEach((id) => {
      const firm = P.find((x) => x.id === id);
      if (firm) (C[id].items || []).forEach((it) => { out[it.a] = { ...it, firm: firm.name, city: firm.city }; });
    });
    Object.entries(X).forEach(([id, e]) => (e.items || []).forEach((it) => { if (!out[it.a]) out[it.a] = { ...it, firm: e.name, city: e.city }; }));
    return out;
  })();
  const basket = () => read('alb-basket') || {};
  const picks = () => Object.entries(basket()).filter(([a]) => PIECES[a]).map(([a, v]) => ({ ...PIECES[a], t: (v && v.t) || 0 })).sort((x, y) => y.t - x.t);
  const piece = (src, w) => `${LIVE}/api/files/partner/${src}?w=${w}`;

  /* =========================================================
     RENDER
     ========================================================= */
  const hello = (a) => {
    const sub = [a.phone && `<bdi dir="ltr">${tel(a.phone)}</bdi>`, a.wilaya && esc(a.wilaya)].filter(Boolean).join(' · ');
    return `<header class="ac-hi">
      <span class="ac-av" aria-hidden="true">${ic3d('avatar', 56, true)}</span>
      <div><p class="ac-kick">حسابي${a.pro ? ' · حساب شركة' : ''}</p><h1 class="ac-h1" id="ac-title">أهلا ${esc(a.first || '')}</h1>${sub ? `<p class="ac-sub">${sub}</p>` : ''}</div>
    </header>`;
  };

  const bar = (labels, at) => `<ol class="ac-bar" aria-label="مراحل مشروعك">${labels.map((n, i) => `<li class="${i < at ? 'is-done' : i === at ? 'is-now' : ''}"${i === at ? ' aria-current="step"' : ''}><span class="sr-only">${i + 1}. ${n}${i < at ? ' (تمّت)' : ''}</span></li>`).join('')}</ol>
    <p class="ac-stage">المرحلة <b><bdi>${at + 1}</bdi> من <bdi>${labels.length}</bdi></b> · ${labels[at]}</p>`;

  const project = (p, a) => {
    if (a.pro && !p) {
      return `<section class="ac-proj" aria-labelledby="ac-proj-t">
        <figure class="ac-ph">${photo(PRO_PHOTO, '(max-width: 980px) 100vw, 760px', '', true)}<figcaption><h2 id="ac-proj-t">شركتك في اللَّبنة</h2><p>مسجّلة، تستنّى الباك</p></figcaption></figure>
        <div class="ac-next"><div><p class="ac-next-k">الخطوة الجاية</p><p class="ac-next-t">اختار باكك</p></div><a class="btn btn-primary" href="packs.html">الباكات ${svg('arrow')}</a></div>
      </section>`;
    }
    if (!p) {
      return `<section class="ac-proj" aria-labelledby="ac-proj-t">
        <figure class="ac-ph">${photo(NO_PROJECT, '(max-width: 980px) 100vw, 760px', '', true)}<figcaption><h2 id="ac-proj-t">مازال ما بديتش مشروع</h2><p>احسب كلفتو في دقيقتين، بلا ما تبعث شيء</p></figcaption></figure>
        <div class="ac-next"><div><p class="ac-next-k">الخطوة الأولى</p><p class="ac-next-t">ابدأ مشروعك</p></div><a class="btn btn-primary" href="commencer.html">ابدأ ${svg('arrow')}</a></div>
      </section>`;
    }
    const K = KIND[p.mode][p.kind];
    const where = p.s.wilaya ? ` في ${esc(p.s.wilaya)}` : '';
    const facts = [K.name, ...K.facts(p.s)].filter(Boolean).join(' · ');
    const labels = [...STAGES[p.mode], ...AFTER];
    const n = p.sent ? { at: 3 } : NEXT[p.mode][p.view];
    const next = p.sent
      ? `<div class="ac-next"><div><p class="ac-next-k">مطلبك وصل</p><p class="ac-next-t">نتّصلو بيك قريب</p><p class="ac-next-s">رقم الطلب <b dir="ltr">${esc(p.ref || '')}</b></p></div><a class="btn btn-primary" href="tel:+21698124111">كلّمنا ${svg('arrow')}</a></div>`
      : `<div class="ac-next"><div><p class="ac-next-k">الخطوة الجاية</p><p class="ac-next-t">${n.t}</p></div><a class="btn btn-primary" href="${url(p, p.view)}">${n.go} ${svg('arrow')}</a></div>`;
    const est = p.est > 0 ? `<p class="ac-est"><span>التقدير</span><b>${money(p.est)}</b><small>دون أداءات${p.estW ? ` · ${esc(p.estW)}` : ''}</small></p>` : '';
    return `<section class="ac-proj" aria-labelledby="ac-proj-t">
      <figure class="ac-ph">${photo(K.ph, '(max-width: 980px) 100vw, 760px', '', true)}<figcaption><h2 id="ac-proj-t">${esc(K.your(p.s))}${where}</h2><p>${facts}</p></figcaption></figure>
      ${bar(labels, n.at)}
      ${next}
      ${est}
    </section>`;
  };

  const team = () => `<section class="ac-card ac-team" aria-labelledby="ac-team-t">
      <span class="ac-team-av" aria-hidden="true">${ic3d('hardhat', 48)}</span>
      <div class="ac-team-t"><h2 id="ac-team-t">فريق اللَّبنة</h2><p>يجاوبك اليوم</p></div>
      <div class="ac-team-go">
        <a class="ac-round" href="tel:+21698124111" aria-label="اتّصل بنا: ${TEL}">${ic3d('phone', 26)}</a>
        <a class="ac-wa" href="https://wa.me/21698124111" target="_blank" rel="noopener">واتساب</a>
      </div>
    </section>`;

  /* empty: four doors into the catalogue, with photos */
  const DOORS = [
    ['cuisine', 'المطبخ', { f: 'tile-interior', w: [300, 450] }],
    ['revetement-sol', 'الأرضيات', { f: 'tile-marble', w: [300, 560] }],
    ['fenetres', 'الشبابيك', { f: 'tile-glass', w: [300, 450] }],
    ['jardin', 'الحديقة', { f: 'tile-garden', w: [300, 560] }],
  ];
  const picksHTML = () => {
    const list = picks();
    const head = `<div class="ac-h"><h2 id="ac-pk-t">اختياراتي${list.length ? ` <em><bdi>${list.length}</bdi></em>` : ''}</h2><a class="ac-more" href="choix.html">${list.length ? 'زيد' : 'الكتالوج'} ${svg('arrow')}</a></div>`;
    if (!list.length) {
      return `<section class="ac-sec ac-picks" aria-labelledby="ac-pk-t">${head}
        <p class="ac-empty">اختار ما يدخل دارك: كلّ قطعة تزيدها تجي معاك وقت تبعث مشروعك.</p>
        <ul class="ac-doors">${DOORS.map(([s, n, ph]) => `<li><a href="choix.html?categorie=${s}">${photo(ph, '(max-width: 640px) 46vw, 200px', '')}<span>${n}</span></a></li>`).join('')}</ul>
      </section>`;
    }
    return `<section class="ac-sec ac-picks" aria-labelledby="ac-pk-t">${head}
      <ul class="ac-pk">${list.map((it) => `<li>
        <a class="ac-pk-ph" href="choix.html#${it.a}" tabindex="-1" aria-hidden="true"><img src="${piece(it.img, 320)}" srcset="${piece(it.img, 320)} 320w, ${piece(it.img, 640)} 640w" sizes="(max-width: 640px) 46vw, 220px" alt="" width="640" height="480" loading="lazy" decoding="async"></a>
        <div class="ac-pk-t"><h3><a href="choix.html#${it.a}">${esc(it.n)}</a></h3><p>${esc(it.firm)} · ${esc(it.city)}</p><p class="ac-pk-p"><b><bdi>${esc(String(it.p).replace(/ /g, ' '))}</bdi></b> د.ت <small>${esc(it.u)}</small></p></div>
        <button class="ac-pk-x" type="button" data-drop="${it.a}" aria-label="نحّي ${esc(it.n)} من اختياراتي">${svg('close')}</button>
      </li>`).join('')}</ul>
    </section>`;
  };

  const log = (a, all) => {
    const ev = [];
    all.forEach((p) => {
      const n = KIND[p.mode][p.kind].name;
      if (p.sent) ev.push([p.t, `بعثت مطلبك: ${n}`, p.ref]);
      else ev.push([p.t, `${p.view === 'data' ? 'بديت' : 'حسبت'}: ${n}`]);
    });
    const byDay = {};
    picks().forEach((it) => { const k = new Date(it.t).toDateString(); byDay[k] = byDay[k] || { t: it.t, n: 0 }; byDay[k].n += 1; });
    Object.values(byDay).forEach((d) => ev.push([d.t, d.n === 1 ? 'زدت قطعة لاختياراتك' : `زدت <bdi>${d.n}</bdi> قطع لاختياراتك`]));
    if (a.at) ev.push([Date.parse(a.at), 'دخلت لحسابك']);
    const list = ev.filter(([t]) => t > 0).sort((x, y) => y[0] - x[0]).slice(0, 6);
    if (!list.length) return '';
    return `<section class="ac-sec ac-log" aria-labelledby="ac-log-t"><h2 id="ac-log-t">شنوّة صار</h2>
      <ol>${list.map(([t, what, ref]) => `<li><time datetime="${new Date(t).toISOString()}">${day(t)}</time><span>${what}${ref ? ` <small dir="ltr">${esc(ref)}</small>` : ''}</span></li>`).join('')}</ol></section>`;
  };

  /* your other projects (the newest one is on top) */
  const others = (rest) => (!rest.length ? '' : `<section class="ac-card ac-others" aria-labelledby="ac-ot-t"><h2 id="ac-ot-t">مشاريعك الأخرى</h2>
    <ul>${rest.map((p) => {
      const K = KIND[p.mode][p.kind];
      return `<li><a href="${p.sent ? 'tel:+21698124111' : url(p, p.view)}">${photo(K.ph, '72px', '')}<span><b>${K.name}</b><small>${p.sent ? `بعثتو · <bdi dir="ltr">${esc(p.ref || '')}</bdi>` : NEXT[p.mode][p.view].t}</small></span>${svg('arrow')}</a></li>`;
    }).join('')}</ul></section>`);

  const WIL = window.ALB_WILAYAS || [];
  const details = (a) => {
    const rows = [['الاسم', esc([a.first, a.last].filter(Boolean).join(' '))], ['التليفون', a.phone ? `<bdi dir="ltr">${tel(a.phone)}</bdi>` : ''], ['الإيمايل', a.email ? `<bdi dir="ltr">${esc(a.email)}</bdi>` : ''], ['الولاية', esc(a.wilaya || '')]];
    return `<section class="ac-card ac-me" aria-labelledby="ac-me-t">
      <div class="ac-h"><h2 id="ac-me-t">معلوماتي</h2><button class="ac-more" type="button" data-edit aria-expanded="false" aria-controls="ac-form">بدّل</button></div>
      <dl class="ac-rows">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v || '<span class="ac-none">—</span>'}</dd></div>`).join('')}</dl>
      <form class="ac-form" id="ac-form" hidden novalidate>
        <div class="ac-two">
          <label class="ac-f"><span>الاسم</span><input name="first" value="${esc(a.first || '')}" autocomplete="given-name" required minlength="2"></label>
          <label class="ac-f"><span>اللقب</span><input name="last" value="${esc(a.last || '')}" autocomplete="family-name"></label>
        </div>
        <label class="ac-f"><span>التليفون</span><input name="phone" type="tel" dir="ltr" inputmode="numeric" value="${esc(tel(a.phone || ''))}" autocomplete="tel-national" required></label>
        <label class="ac-f"><span>الإيمايل <small>(اختياري)</small></span><input name="email" type="email" dir="ltr" value="${esc(a.email || '')}" autocomplete="email"></label>
        <label class="ac-f"><span>الولاية</span><select name="wilaya"><option value="">—</option>${WIL.map((w) => `<option${a.wilaya === w[0] ? ' selected' : ''}>${esc(w[0])}</option>`).join('')}</select></label>
        <p class="ac-err" data-err role="alert"></p>
        <div class="ac-form-go"><button class="btn btn-primary" type="submit">سجّل</button><button class="btn btn-outline-dark" type="button" data-cancel>رجوع</button></div>
      </form>
    </section>`;
  };

  const render = () => {
    const a = me();
    if (!a) return;
    const all = projects();
    const [top, ...rest] = all;
    root.innerHTML = `${hello(a)}
      <div class="ac-grid">
        <div class="ac-col ac-col--main">${project(top, a)}${picksHTML()}${log(a, all)}</div>
        <div class="ac-col ac-col--side">${team()}${others(rest)}${details(a)}
          <button class="ac-out" type="button" data-acct="out">${svg('login')}اخرج من حسابك</button></div>
      </div>`;
  };

  /* =========================================================
     ACTIONS
     ========================================================= */
  root.addEventListener('click', (e) => {
    const drop = e.target.closest('[data-drop]');
    if (drop) {
      const b = basket();
      delete b[drop.dataset.drop];
      write('alb-basket', b);
      render();
      $('#ac-pk-t')?.setAttribute('tabindex', '-1');
      $('#ac-pk-t')?.focus({ preventScroll: true });
      return;
    }
    const edit = e.target.closest('[data-edit], [data-cancel]');
    if (edit) {
      const form = $('#ac-form');
      const open = form.hidden;
      form.hidden = !open;
      $('.ac-rows', root).hidden = open;
      $('[data-edit]', root).setAttribute('aria-expanded', String(open));
      $('[data-edit]', root).hidden = open;
      if (open) form.elements.first.focus();
    }
  });

  root.addEventListener('submit', (e) => {
    const form = e.target.closest('#ac-form');
    if (!form) return;
    e.preventDefault();
    const f = form.elements;
    const phone = f.phone.value.replace(/\D/g, '').replace(/^216(?=\d{8}$)/, '');
    const email = f.email.value.trim();
    const err = f.first.value.trim().length < 2 ? [f.first, 'اكتب اسمك.']
      : !/^[2-9]\d{7}$/.test(phone) ? [f.phone, 'النمرة فيها 8 أرقام، كيما 20 123 456.']
        : email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? [f.email, 'الإيمايل هذا موش صحيح.'] : null;
    $$('.ac-f', form).forEach((l) => l.classList.remove('is-bad'));
    if (err) {
      err[0].closest('.ac-f').classList.add('is-bad');
      $('[data-err]', form).textContent = err[1];
      err[0].focus();
      return;
    }
    const a = { ...me(), first: f.first.value.trim(), last: f.last.value.trim(), phone, email, wilaya: f.wilaya.value };
    // the account stays where it was: this browser (localStorage) or this tab only (sessionStorage)
    const inTab = (() => { try { return !localStorage.getItem('alb-account') && !!sessionStorage.getItem('alb-account'); } catch (x) { return false; } })();
    try { (inTab ? sessionStorage : localStorage).setItem('alb-account', JSON.stringify(a)); } catch (x) { /* private mode */ }
    const known = read('alb-accounts') || [];
    write('alb-accounts', [{ first: a.first, last: a.last, phone: a.phone, email: a.email, wilaya: a.wilaya }, ...known.filter((k) => k.phone !== a.phone)].slice(0, 20));
    window.dispatchEvent(new StorageEvent('storage', { key: 'alb-account' })); // main.js repaints the header (your first name)
    render();
    $('#ac-me-t').setAttribute('tabindex', '-1');
    $('#ac-me-t').focus({ preventScroll: true });
  });

  /* «اخرج من حسابك» (main.js signs you out): nothing left to show here */
  new MutationObserver(() => { if (!me()) location.replace('index.html'); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
  /* another tab changed your account, a project or your picks */
  window.addEventListener('storage', (e) => {
    if (!e.isTrusted) return; // our own repaint signal above
    if (!me()) { location.replace('index.html'); return; }
    if (e.key === null || /^alb-(account|basket|sent|sim-|devis-)/.test(e.key || '')) render();
  });
  window.addEventListener('pageshow', (e) => { if (e.persisted) render(); });

  render();
  setTimeout(() => { root.dataset.ready = '1'; }, 900);
})();
