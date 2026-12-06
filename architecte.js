/* =========================================================
   Al Labina — one architect's page (architecte.html?id=frn-0035 · frn-0025 · frn-0026 · frn-0027)
   Built in the page from the data below: identity card + photo mosaic, sticky section tabs, designs (each one
   flips through its 4 views and opens in the shared viewer), works, what they draw, where, trust, a consult form,
   other architects and a phone dock. «اختارو لمشروعي» asks for an account in the in-page sheet (ALB_SHEET).
   Pictures stay on the live site: https://www.allabina.site/api/files/<kind>/<id>?w=160|320|640|960|1280
   Facts (city, years, specialties, designs, works) come from the live /ar/partenaires/<id> pages; wording is new.
   ========================================================= */
(() => {
  'use strict';
  const root = document.querySelector('[data-aq]');
  if (!root) return;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  /* ---------- pictures ---------- */
  const LIVE = 'https://www.allabina.site/api/files';
  const UN = 'https://images.unsplash.com/photo-';
  const api = (kind, id, w) => `${LIVE}/${kind}/${id}?w=${w}`;
  /* src: { k: 'api', kind, id } · { k: 'un', id } · { k: 'px', stem, ws, W, H } (images/px) */
  function pic(src, { sizes = '320px', alt = '', cls = '', eager = false, ws } = {}) {
    let srcset;
    let main;
    let W = 640;
    let H = 480;
    if (src.k === 'api') {
      const w = ws || [320, 640];
      srcset = w.map((x) => `${api(src.kind, src.id, x)} ${x}w`).join(', ');
      main = api(src.kind, src.id, w[w.length - 1]);
    } else if (src.k === 'un') {
      const w = ws || [320, 640, 960];
      srcset = w.map((x) => `${UN}${src.id}?w=${x}&q=70&auto=format&fit=crop ${x}w`).join(', ');
      main = `${UN}${src.id}?w=640&q=70&auto=format&fit=crop`;
    } else {
      srcset = src.ws.map((x) => `images/px/${src.stem}-${x}.webp ${x}w`).join(', ');
      main = `images/px/${src.stem}-${src.ws[0]}.webp`;
      W = src.W;
      H = src.H;
    }
    return `<img${cls ? ` class="${cls}"` : ''} src="${main}" srcset="${srcset}" sizes="${eager ? '' : 'auto, '}${sizes}" alt="${esc(alt)}" width="${W}" height="${H}" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`;
  }
  const ICON = (n, px, eager = false) => `<img class="ic3d" src="icons/ai/${n}.webp" srcset="icons/ai/${n}-64.webp 64w, icons/ai/${n}-128.webp 128w, icons/ai/${n}-192.webp 192w, icons/ai/${n}.webp 256w" sizes="${eager ? '' : 'auto, '}${px}px" alt="" width="256" height="256" loading="${eager ? 'eager' : 'lazy'}" decoding="async">`;
  const GLYPH = (n, c = 'i') => `<svg class="${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const ARROW = GLYPH('arrow');
  const SWAP = `<span class="arrow-swap" aria-hidden="true">${ARROW}${ARROW}</span>`;
  const WA = '<svg class="aq-wa-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2a9.7 9.7 0 0 0-8.4 14.6L2.3 21.7l5-1.3A9.7 9.7 0 1 0 12 2.2Zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .1-1.2c0-.2-.2-.2-.5-.4Z"/></svg>';

  /* ---------- what they draw: a label, an icon and a photo for each specialty (the photos only illustrate) ---------- */
  const SPEC = {
    villa: { t: 'فيلات', ic: 'house', ph: { k: 'un', id: '1600585154340-be6161a56a0c' } },
    maison: { t: 'ديار فردية', ic: 'key', ph: { k: 'px', stem: 'proj-house', ws: [480, 1200], W: 480, H: 320 } },
    immeuble: { t: 'عمارات', ic: 'crane', ph: { k: 'px', stem: 'immeuble', ws: [480, 900], W: 480, H: 300 } },
    sante: { t: 'مصحّات وعيادات', ic: 'shield', ph: { k: 'un', id: '1519494026892-80bbd2d6fd0d' } },
    commerce: { t: 'محلّات ومكاتب', ic: 'shop', ph: { k: 'un', id: '1497366216548-37526070297c' } },
    tourisme: { t: 'نزل وسياحة', ic: 'globe', ph: { k: 'un', id: '1566073771259-6a8506099945' } },
    renovation: { t: 'ترميم وتوسعة', ic: 'extension', ph: { k: 'px', stem: 'proj-extension', ws: [480, 1600], W: 480, H: 399 } },
    interieur: { t: 'تصميم داخلي وديكور', ic: 'sofa', ph: { k: 'un', id: '1600210492486-724fe5c67fb0' } },
  };

  /* ---------- the architects ----------
     ex = a sample office made by Al Labina (its phone is not real, so calls go to Al Labina) */
  const ARCHS = {
    'frn-0035': {
      n: 'Mazed', latin: true, city: 'المنستير', years: 5, sp: ['villa', 'immeuble', 'commerce', 'interieur'],
      tel: '58415521', logo: '38189770-9830-4eeb-b9cd-030f50da20f3',
      line: 'معماري من المنستير: فيلات، عمارات، محلّات ومكاتب، وحتّى الديكور من الداخل.',
      designs: [], works: [],
    },
    'frn-0025': {
      n: 'مكتب الدار للعمارة', ex: true, city: 'تونس', years: 14, sp: ['villa', 'maison', 'renovation'],
      logo: 'd0c673d4-93d0-4a59-9a76-8679b99ceedb',
      line: 'فيلات وديار فردية: عصرية، بوسط دار، ولا على الطريقة التونسية. يتبّعك من أوّل خطّ حتّى تخرج الرخصة.',
      designs: ['maison-140-patio', 'maison-150', 'maison-170', 'maison-180-etage'],
      works: [['fbfc710b-f323-4d90-a6a7-a730ce6afb02', 'فيلا بطابق ومسبح'], ['81cf1d8b-c831-4ff4-9917-40b4bc0529da', 'دار بوسط دار وشبابيك زرق'],
        ['0c5e108b-e444-4e37-9aa0-aa70069f2248', 'فيلا بالحجر وواجهات بلّار'], ['ff8d036d-a454-487c-8163-4f03fe546edd', 'دار بقباب وأقواس على الطريقة التونسية']],
    },
    'frn-0026': {
      n: 'مكتب العمران للعمارة', ex: true, city: 'صفاقس', years: 18, sp: ['immeuble', 'sante', 'commerce'],
      logo: '89f416a7-4aba-4487-a9f2-c95ba0568b19',
      line: 'المشاريع الكبار: عمارات للسكنى، مصحّات وعيادات، ومكاتب ومحلّات.',
      designs: ['appartement-95', 'maison-110-moderne', 'maison-120'],
      works: [['269e51d5-758b-4813-add3-01bb312f9a20', 'عمارة سكنى بخمسة طوابق'], ['5ec4bf49-e834-4c5b-a04e-34632c79085e', 'مصحّة بواجهة بيضاء'],
        ['d6237747-d708-44f9-bab5-ab413e4c356d', 'عمارة مكاتب بواجهة بلّار'], ['bdc0f1d1-ac5c-4b8d-9e40-9360223b96d9', 'عمارة سكنى ومحلّات في الأرضي']],
    },
    'frn-0027': {
      n: 'مكتب القوس للعمارة', ex: true, city: 'سوسة', years: 11, sp: ['maison', 'tourisme', 'renovation'],
      logo: 'c24ae47a-1c5f-49e5-9507-d8e32cfe911f',
      line: 'يحبّ الطراز التونسي: نزل صغار ودور ضيافة، يرمّم الديار القديمة ويزيد على البني الموجود.',
      designs: ['maison-70', 'maison-80', 'maison-90', 'maison-110'],
      works: [['60c29dcb-a4b1-47c6-8334-cba7d6a38518', 'نزل صغير بأقواس دايرة بالمسبح'], ['6de07612-c312-4afc-9136-c4b1319f289f', 'ترميم وسط دار قديمة في المدينة'],
        ['062da410-3673-445c-b7e2-96543152422a', 'دار ضيافة على البحر'], ['84ebd944-2f94-4f86-a856-fb8ca8bebdda', 'توسعة دار حجر بجناح بلّار']],
    },
  };
  /* the interior architect shown with the others (a real partner, on its own partner page) */
  const FRIEND = { href: 'partenaire.html?id=frn-0032', n: 'FATISKA design', latin: true, role: 'معماري داخلي', city: 'صفاقس', logo: 'd6546b01-3536-4946-9bdd-b16070fc7a6c', cover: '94498662-387a-490c-9388-d39aa7e3c70d', sp: 'تصميم داخلي' };

  /* the designs (same data as modeles.html): s slug · t name · m2 · ty type · fl floors · bd bedrooms · bt bathrooms
     img = [facade, 3D plan, 2D plan, inside] · c[0] = structure only, from–to, in dinars */
  const MODELS = {
    'maison-180-etage': { t: 'دار بطابق: النهار لوطة والليل الفوق', m2: 180, ty: 'dar', fl: 2, bd: 4, bt: 2, img: ['3e90e97a-19ea-45bd-84c4-b30e32807238', 'f5d5c4d8-9f8e-404b-907f-fe3423445371', 'ef854cf3-51e5-4db5-a2c0-3d5337f1b730', '40833b3d-2423-447a-bf79-4da7b14ba7aa'], c: [99578, 125024] },
    'maison-170': { t: 'دار عايلة واسعة', m2: 170, ty: 'dar', fl: 1, bd: 4, bt: 3, img: ['81afb6fc-e1ee-4d59-b285-8f9e64840a29', '9effb771-0492-4ded-84b0-8d0df04d1068', '15c8e07d-1990-4b19-9507-671c1a42c528', '34280a7b-3574-419d-9904-2053ef5dbf64'], c: [89487, 112354] },
    'maison-150': { t: 'دار والصالون في قلبها', m2: 150, ty: 'dar', fl: 1, bd: 4, bt: 2, img: ['1ce75380-6f3d-4d5b-ba0c-dc4867cba810', '7c990ac4-31d0-4ce6-92f7-b9a5a305ed4d', '0f936c2a-eb27-49fe-9b41-0baab03015e2', '2c77bd2f-c4fb-42df-9a89-f42f40fb1974'], c: [78959, 99136] },
    'maison-140-patio': { t: 'دار عربي بفسقية وشجرة قارص', m2: 140, ty: 'dar', fl: 1, bd: 3, bt: 2, img: ['b4144279-ed69-4a68-b9fe-4bc9427e317b', 'b9e48ee4-708f-4ad7-a005-47a27f7d5d2e', '05f9a97c-905e-42d4-81ec-2497c0988053', '3438ec67-b626-4f35-a350-993858dcb394'], c: [73695, 92527] },
    'maison-120': { t: 'أربع غرف، وكل متر محسوب', m2: 120, ty: 'dar', fl: 1, bd: 4, bt: 1, img: ['09ad81dd-79af-4a72-a0e8-8964359b45ba', 'c7b863a7-e524-441f-a1b6-5a48e45f05ff', '4263c140-f3fe-4dc4-9158-f79aca90488c', 'a18688f9-e81f-48f0-bf8a-a77b54a4db8a'], c: [63167, 79309] },
    'maison-110-moderne': { t: 'دار عصرية تحلّ على البرقولة', m2: 110, ty: 'dar', fl: 1, bd: 3, bt: 3, img: ['9d5c96b1-31e2-423b-8168-8507956e2c20', 'f13d7215-da41-4e57-9de7-802cc31e9c87', 'bb846f46-571e-4d9c-b920-4e3d6bb34c1b', '40db659b-24d1-4574-806e-9337120662d2'], c: [57903, 72700] },
    'maison-110': { t: 'دار ثلاث غرف وتراس بأقواس', m2: 110, ty: 'dar', fl: 1, bd: 3, bt: 1, img: ['3919587d-d518-4deb-8622-05df9f1e7052', 'e7471e2e-81d3-46c1-9225-b486849f2cac', 'bbbc7b70-d0c2-4acb-8e9e-e66a30d47312', '2450103a-4239-4db2-881b-c74aac4fe526'], c: [57903, 72700] },
    'appartement-95': { t: 'شقّة بزوز غرف وشرفة', m2: 95, ty: 'appart', fl: 1, bd: 2, bt: 1, img: ['f87afaa7-a136-48f0-be3a-afc8ee8add12', '959e0bd4-bfe4-498a-a8b0-a2827fb6432a', '0346ac56-7344-4352-ae15-7ecda1cb7c1f'], c: [50007, 62786] },
    'maison-90': { t: 'دار صغيّرة بزوز غرف', m2: 90, ty: 'dar', fl: 1, bd: 2, bt: 1, img: ['1510ef1d-f32e-4f8c-b3da-ec44188f4908', 'c110e342-8921-4168-a723-a8f287ce8140', '46c5f547-c37c-4e65-8842-fb823c354eb9', '1c49c08e-bf54-49a3-aa81-6ee1c2f30db9'], c: [47375, 59481] },
    'maison-80': { t: 'دار بجنينة صغيرة من التالي', m2: 80, ty: 'dar', fl: 1, bd: 2, bt: 1, img: ['40c2ec5f-3e95-4d74-9768-70d4817ac983', '539b3045-962a-459f-95ce-c958c6d2d857', '7c3201bf-5c10-4802-a692-8be7574f86fa', 'a6a658a1-d82e-487c-8953-94e25ead2bd6'], c: [42111, 52872] },
    'maison-70': { t: 'أوّل دار: صغيرة وتكفي', m2: 70, ty: 'dar', fl: 1, bd: 1, bt: 1, img: ['783969bf-907f-4360-9eb3-29b4d9d60db0', 'b99139b5-6154-4ccd-a224-89e726491532', '5b32c703-55b4-493e-8061-613518b0857f', 'a307cdf1-ebf4-4305-b13b-f55c8eeb1123'], c: [36847, 46263] },
  };
  const VIEWS = ['الواجهة', 'البلان 3D', 'البلان 2D', 'من الداخل'];
  const VIEWS_APT = ['من الداخل', 'البلان 3D', 'البلان 2D']; // the flat has no facade: its inside view comes first
  const TYPES = { villa: 'فيلا', dar: 'دار', duplex: 'دوبلكس', appart: 'شقّة' };
  const CITY = { 'المنستير': [35.7643, 10.8113], 'تونس': [36.8065, 10.1815], 'صفاقس': [34.7406, 10.7603], 'سوسة': [35.8256, 10.6084] };
  const MALL = '98 124 111';

  const id = (new URLSearchParams(location.search).get('id') || 'frn-0035').toLowerCase();
  const A = ARCHS[id];
  if (!A) {
    root.innerHTML = `<section class="aq-404"><div class="container"><div class="aq-404-card">${ICON('blueprint', 96, true)}<h1>ما لقيناش المعماري هذا</h1><p>ينجم يكون الرابط تبدّل. شوف الكلّ وأختار.</p><a class="aq-btn aq-btn--dark" href="architectes.html"><span>كلّ المعماريين</span>${SWAP}</a></div></div></section>`;
    return;
  }
  const NAME = A.latin ? `<bdi lang="en" dir="ltr">${esc(A.n)}</bdi>` : esc(A.n);
  const telFmt = (t) => `${t.slice(0, 2)} ${t.slice(2, 5)} ${t.slice(5)}`;
  const waText = encodeURIComponent(`السلام، لقيت المعماري «${A.n}» في اللّبنة ونحبّ نستشيرو على مشروعي.`);
  const waHref = A.tel ? `https://wa.me/216${A.tel}?text=${waText}` : `https://wa.me/21698124111?text=${waText}`;
  const designs = A.designs.map((s) => ({ s, ...MODELS[s] })).filter((d) => d.t);
  const views = (d) => (d.ty === 'appart' ? VIEWS_APT : VIEWS);
  document.title = `${A.n} — معماري في ${A.city} · اللّبنة`;
  $$('[data-name]').forEach((el) => { el.innerHTML = NAME; });

  /* ---------- hero: identity card ---------- */
  const spChips = A.sp.map((k) => `<li><a href="architectes.html?sp=${k}"><span class="aq-sp-ic">${ICON(SPEC[k].ic, 26, true)}</span>${SPEC[k].t}</a></li>`).join('');
  const callBtn = A.tel
    ? `<a class="aq-pill" href="tel:+216${A.tel}"><span>${ICON('phone', 30, true)}</span><bdi dir="ltr">${telFmt(A.tel)}</bdi></a><a class="aq-pill aq-pill--wa" href="${waHref}" target="_blank" rel="noopener" aria-label="واتساب ${esc(A.n)}"><span>${WA}</span>واتساب</a>`
    : `<a class="aq-pill" href="tel:+21698124111" aria-label="اسأل فريق اللّبنة"><span>${ICON('phone', 30, true)}</span><bdi dir="ltr">${MALL}</bdi></a>`;
  $('[data-id-card]').innerHTML = `
    <div class="aq-id-top">
      <span class="aq-logo">${pic({ k: 'api', kind: 'partner', id: A.logo }, { sizes: '76px', ws: [160, 320], eager: true })}</span>
      <div class="aq-tags">
        <span class="aq-tag">${ICON('compass', 22, true)}معماري</span>
        <span class="aq-tag aq-tag--id" dir="ltr">${id.toUpperCase()}</span>
        ${A.ex ? '<span class="aq-tag aq-tag--ex" title="مكتب مثال عملناه نحنا، موش مكتب حقيقي">مثال</span>' : '<span class="aq-tag aq-tag--live"><i></i>ناشط</span>'}
      </div>
    </div>
    <h1 id="aq-name">${NAME}</h1>
    <p class="aq-meta">${GLYPH('pin', 'ico')}${esc(A.city)}<i>·</i>شريك في اللّبنة</p>
    <p class="aq-line">${esc(A.line)}</p>
    <ul class="aq-stats">
      <li><b data-count="${A.years}">${A.years}</b><span>سنين خبرة</span></li>
      <li><b data-count="${designs.length}">${designs.length}</b><span>${designs.length === 1 ? 'تصميم' : 'تصاميم'}</span></li>
      <li><b data-count="${A.sp.length}">${A.sp.length}</b><span>اختصاصات</span></li>
    </ul>
    <ul class="aq-sp" aria-label="الاختصاصات">${spChips}</ul>
    <div class="aq-acts" data-acts>
      <a class="aq-btn aq-btn--y magnetic" href="#ask" data-ask><span>استشيرو</span>${SWAP}</a>
      ${callBtn}
    </div>
    <div class="aq-acts2">
      <button class="aq-mini" type="button" data-pick>${ICON('key', 24, true)}اختارو لمشروعي</button>
      <a class="aq-mini" href="brique-par-brique.html">${ICON('bricks', 24, true)}«لبنة بلبنة» · المرحلة <b dir="ltr">02</b></a>
      <button class="aq-mini aq-mini--print" type="button" data-print>${ICON('laptop', 24, true)}اطبع بطاقتو</button>
    </div>
    ${A.ex ? '<p class="aq-ex-note"><b>مثال</b>المكتب هذا عملناه نحنا باش تشوف كيفاش تبان صفحة المعماري. الصور للفرجة، والطلبات توصل لفريق اللّبنة.</p>' : ''}`;
  $('[data-crumb]').innerHTML = NAME;

  /* ---------- hero: photo mosaic (their works, or what they draw when there are none yet) ---------- */
  const mosaic = $('[data-mosaic]');
  if (A.works.length) {
    const tiles = A.works.slice(0, 3).map(([f, cap], i) => `
      <button class="aq-tile${i === 0 ? ' aq-tile--big' : ''}" type="button" data-gallery="works" data-index="${i}" style="--k:${i}" aria-label="${esc(cap)}">
        ${pic({ k: 'api', kind: 'partner', id: f }, { sizes: i === 0 ? '(max-width: 980px) 92vw, 560px' : '(max-width: 980px) 45vw, 270px', ws: i === 0 ? [640, 960, 1280] : [320, 640], eager: true, alt: cap })}
        <span class="aq-cap">${esc(cap)}</span>${i === 2 && A.works.length > 3 ? `<span class="aq-more" dir="ltr">+${A.works.length - 3}</span>` : ''}
      </button>`).join('');
    const d0 = designs[0];
    mosaic.innerHTML = `${tiles}
      ${d0 ? `<a class="aq-float aq-float--dz" href="#designs" style="--k:3"><span class="aq-float-ph">${pic({ k: 'api', kind: 'model', id: d0.img[0] }, { sizes: '64px', ws: [160, 320], eager: true })}</span><span><b>${designs.length} ${designs.length === 1 ? 'تصميم' : 'تصاميم'}</b><small>جاهزين للفرجة</small></span></a>` : ''}
      <span class="aq-float aq-float--ic" aria-hidden="true">${ICON('compass', 58, true)}</span>`;
  } else {
    const four = [...A.sp, ...Object.keys(SPEC).filter((k) => !A.sp.includes(k))].slice(0, 4);
    mosaic.classList.add('aq-mosaic--spec');
    mosaic.innerHTML = `${four.map((k, i) => `
      <a class="aq-tile" href="#works" style="--k:${i}">
        ${pic(SPEC[k].ph, { sizes: '(max-width: 980px) 45vw, 280px', eager: true, alt: '' })}
        <span class="aq-cap"><span class="aq-cap-ic">${ICON(SPEC[k].ic, 22, true)}</span>${SPEC[k].t}</span>
      </a>`).join('')}
      <span class="aq-ribbon">صور توضيحية: هاذي الحاجات اللي يرسمها</span>
      <a class="aq-float aq-float--soon" href="#designs" style="--k:4"><span class="aq-float-ic">${ICON('blueprint', 40, true)}</span><span><b>تصاميمو جايين</b><small>ما نشرش للتوّ</small></span></a>`;
  }

  /* ---------- tabs ---------- */
  const nW = $('[data-n-works]');
  const nD = $('[data-n-designs]');
  if (nD) nD.textContent = designs.length || '';
  if (nW) nW.textContent = A.works.length || '';

  /* ---------- designs ---------- */
  const dzHost = $('[data-designs]');
  const dzCard = (d, i, other) => {
    const v = views(d);
    const imgs = d.img.map((f, j) => pic({ k: 'api', kind: 'model', id: f }, { sizes: '(max-width: 760px) 46vw, 290px', alt: j ? '' : d.t, cls: j ? '' : 'is-on' })).join('');
    const who = other ? `<a class="aq-dz-who" href="architecte.html?id=${other.id}"><span>${pic({ k: 'api', kind: 'partner', id: other.logo }, { sizes: '22px', ws: [160] })}</span>${esc(other.n)}</a>` : '';
    return `<li class="aq-dz-card" style="--k:${i}">
      <button class="aq-dz-ph" type="button" data-dz="${other ? `o${i}` : i}" aria-label="شوف «${esc(d.t)}» من كلّ جيهة">
        <span class="aq-dz-views">${imgs}</span>
        <span class="aq-dz-m2"><b dir="ltr">${d.m2}</b> م²</span>
        <span class="aq-dz-view" data-vname>${v[0]}</span>
        <span class="aq-dz-dots" aria-hidden="true">${v.map((_, j) => `<i${j ? '' : ' class="is-on"'}></i>`).join('')}</span>
      </button>
      <div class="aq-dz-b">
        <h3>${esc(d.t)}</h3>
        <p class="aq-dz-meta">${TYPES[d.ty]}<i>·</i>${d.bd} ${d.bd === 1 ? 'غرفة' : 'غرف'}<i>·</i>${d.fl === 1 ? 'طابق واحد' : `${d.fl} طوابق`}</p>
        <p class="aq-dz-cost">الهيكل من <b dir="ltr">${fmt(d.c[0])}</b> د.ت</p>
        ${who || `<a class="aq-dz-go" href="modeles.html?m=${d.s}">في النماذج${ARROW}</a>`}
      </div>
    </li>`;
  };
  let others = [];
  if (designs.length) {
    $('[data-designs-sub]').textContent = 'كلّ تصميم بواجهتو، البلان متاعو ومن الداخل. حطّ الماوس ولا اضغط تشوفو من كلّ جيهة.';
    dzHost.innerHTML = `<ul class="aq-dz">${designs.map((d, i) => dzCard(d, i)).join('')}</ul>`;
  } else {
    /* nothing published yet: an empty drafting sheet, then ready designs by the other architects */
    others = Object.entries(ARCHS).filter(([k, a]) => k !== id && a.designs.length).map(([k, a]) => ({ id: k, n: a.n, logo: a.logo, d: { s: a.designs[0], ...MODELS[a.designs[0]] } }));
    const extra = Object.entries(ARCHS).filter(([k]) => k === 'frn-0025').map(([k, a]) => ({ id: k, n: a.n, logo: a.logo, d: { s: a.designs[2], ...MODELS[a.designs[2]] } }));
    others = [...others, ...extra].slice(0, 4);
    $('[data-designs-sub]').innerHTML = `${NAME} ما نشرش تصاميمو للتوّ. كي يزيدهم، يبانو هنا.`;
    const slots = A.sp.slice(0, 4).map((k, i) => `<li style="--k:${i}"><span>${ICON(SPEC[k].ic, 44)}</span><b>${SPEC[k].t}</b></li>`).join('');
    dzHost.innerHTML = `
      <div class="aq-blank">
        <div class="aq-blank-sheet" aria-hidden="true">
          <ul>${slots}</ul>
          <span class="aq-pencil">${ICON('compass', 54)}</span>
        </div>
        <div class="aq-blank-txt">
          <h3>تحبّ تصميم على قدّ أرضك؟</h3>
          <p>قلّو قدّاش أرضك، شنوّة تحبّ تبني وقدّاش عندك، وهو يرسملك. ولا تفرّج في نماذج جاهزين من معماريين آخرين.</p>
          <div class="aq-blank-acts">
            <a class="aq-btn aq-btn--dark" href="#ask" data-ask="plan"><span>اطلب منو مخطّط</span>${SWAP}</a>
            <a class="aq-textlink" href="modeles.html">كلّ النماذج${ARROW}</a>
          </div>
        </div>
      </div>
      <h3 class="aq-sub-h">نماذج جاهزين من معماريين آخرين</h3>
      <ul class="aq-dz aq-dz--others">${others.map((o, i) => dzCard(o.d, i, o)).join('')}</ul>`;
  }

  /* each design flips through its views on hover; a click opens all of them in the viewer, one tab per design */
  const dzList = designs.length ? designs : others.map((o) => o.d);
  const gItems = [];
  const firstOf = [];
  dzList.forEach((d) => {
    firstOf.push(gItems.length);
    d.img.forEach((f, j) => gItems.push({ src: api('model', f, 1280), thumb: api('model', f, 320), cap: `${views(d)[j]} · ${d.m2} م²`, group: d.t, alt: `${d.t}: ${views(d)[j]}` }));
  });
  $$('.aq-dz-card').forEach((card, i) => {
    const btn = $('.aq-dz-ph', card);
    const imgs = $$('.aq-dz-views img', card);
    const dots = $$('.aq-dz-dots i', card);
    const name = $('[data-vname]', card);
    const d = dzList[i];
    let v = 0;
    let t = 0;
    const show = (n) => {
      v = n;
      imgs.forEach((im, j) => im.classList.toggle('is-on', j === n));
      dots.forEach((o, j) => o.classList.toggle('is-on', j === n));
      name.textContent = views(d)[n];
    };
    if (fine && !reduce) {
      card.addEventListener('mouseenter', () => { clearInterval(t); t = setInterval(() => show((v + 1) % imgs.length), 950); });
      card.addEventListener('mouseleave', () => { clearInterval(t); show(0); });
    }
    btn.addEventListener('click', () => {
      if (!window.ALB_GALLERY) return;
      window.ALB_GALLERY.open({
        items: gItems, index: firstOf[i] + v, title: designs.length ? A.n : 'نماذج جاهزين', opener: imgs[v],
        tile: (k) => { const c = firstOf.findIndex((s, q) => k >= s && (q === firstOf.length - 1 || k < firstOf[q + 1])); return $$('.aq-dz-card')[c]?.querySelector('.aq-dz-ph img.is-on') || null; },
      });
    });
  });

  /* ---------- works ---------- */
  const wHost = $('[data-works]');
  if (A.works.length) {
    $('[data-works-sub]').textContent = A.ex ? 'صور مثال، باش تشوف كيفاش تبان خدمة المعماري هنا.' : 'صور من مشاريع كمّلهم.';
    wHost.innerHTML = `<ul class="aq-wk">${A.works.map(([f, cap], i) => `
      <li style="--k:${i}"><button type="button" data-gallery="works" data-index="${i}">
        ${pic({ k: 'api', kind: 'partner', id: f }, { sizes: '(max-width: 760px) 46vw, 290px', alt: cap })}
        <span class="aq-cap">${esc(cap)}</span>${A.ex ? '<span class="aq-wk-ex">مثال</span>' : ''}
      </button></li>`).join('')}</ul>`;
    window.ALB_GALLERY?.set('works', { title: A.n, items: A.works.map(([f, cap]) => ({ src: api('partner', f, 1280), thumb: api('partner', f, 320), cap, alt: cap })) });
  } else {
    $('[data-works-sub]').innerHTML = `${NAME} ما زادش تصاور من خدمتو للتوّ. كي يزيدهم، تلقاهم هنا.`;
    wHost.innerHTML = '';
  }
  $('[data-spec]').innerHTML = A.sp.map((k, i) => `
    <li style="--k:${i}"><a href="architectes.html?sp=${k}">
      ${pic(SPEC[k].ph, { sizes: '(max-width: 760px) 46vw, 290px', alt: '' })}
      <span class="aq-spec-t"><span class="aq-cap-ic">${ICON(SPEC[k].ic, 26)}</span>${SPEC[k].t}</span>
      <small>معماريين آخرين<span class="aq-spec-in">&nbsp;في ${SPEC[k].t}</span>${ARROW}</small>
    </a></li>`).join('') + (A.sp.length % 2 ? `
    <li class="aq-spec-cta" style="--k:${A.sp.length}"><a href="#ask" data-ask>
      ${ICON('headset', 64)}
      <b>مشروعك موش هوني؟</b>
      <small>إسألو، يقلّك إذا يخدمو${ARROW}</small>
    </a></li>` : '');

  /* ---------- where ---------- */
  const [la, lo] = CITY[A.city] || CITY['صفاقس'];
  const bbox = [lo - 0.06, la - 0.035, lo + 0.06, la + 0.035].map((n) => n.toFixed(4)).join(',');
  const map = $('[data-map]');
  map.href = `https://www.openstreetmap.org/?mlat=${la}&mlon=${lo}#map=13/${la}/${lo}`;
  $('iframe', map).src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik`;
  $('iframe', map).title = `خريطة ${A.city}`;
  $('[data-city]', map).textContent = A.city;
  $('[data-where-rows]').innerHTML = `
    <li><span>المقرّ</span><b>${esc(A.city)}</b></li>
    <li><span>الهاتف</span>${A.tel ? `<a href="tel:+216${A.tel}" dir="ltr">${telFmt(A.tel)}</a>` : '<b>مكتب مثال، ما عندوش نمرة</b>'}</li>
    <li><span>يخدم في</span><b>ولاية ${esc(A.city)}</b></li>`;

  /* ---------- the consult form ---------- */
  const askPh = $('[data-ask-ph]');
  askPh.innerHTML = A.works.length
    ? pic({ k: 'api', kind: 'partner', id: A.works[A.works.length - 1][0] }, { sizes: '(max-width: 980px) 100vw, 480px', ws: [640, 960], alt: '' })
    : pic({ k: 'un', id: '1503387762-592deb58ef4e' }, { sizes: '(max-width: 980px) 100vw, 480px', alt: '' });
  $('[data-ask-logo]').innerHTML = pic({ k: 'api', kind: 'partner', id: A.logo }, { sizes: '52px', ws: [160] });
  $('[data-ask-meta]').innerHTML = `${esc(A.city)}<i>·</i>${A.years} سنين خبرة`;
  $('[data-ask-sp]').innerHTML = A.sp.map((k) => `<li>${SPEC[k].t}</li>`).join('');
  $('[data-ask-lead]').innerHTML = A.ex
    ? 'اكتب إسمك ونمرتك وشنوّة تحبّ تبني. المكتب هذا مثال، فهمّا فريق اللّبنة اللي يكلّمك.'
    : `اكتب إسمك ونمرتك وشنوّة تحبّ تبني، و${NAME} يكلّمك.`;

  const form = $('[data-form]');
  const err = $('[data-err]', form);
  const telIn = form.elements.tel;
  telIn.addEventListener('input', () => {
    const d = telIn.value.replace(/\D/g, '').slice(0, 8);
    telIn.value = [d.slice(0, 2), d.slice(2, 5), d.slice(5)].filter(Boolean).join(' ');
    telIn.closest('.aq-f').classList.remove('is-bad');
  });
  form.elements.name.addEventListener('input', () => form.elements.name.closest('.aq-f').classList.remove('is-bad'));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = form.elements.name.value.trim();
    const tel = telIn.value.replace(/\D/g, '');
    err.textContent = '';
    if (name.length < 2) { err.textContent = 'اكتب إسمك باش يعرف شكون يكلّم.'; form.elements.name.closest('.aq-f').classList.add('is-bad'); form.elements.name.focus(); return; }
    if (!/^[2-9]\d{7}$/.test(tel)) { err.textContent = 'النمرة فيها 8 أرقام، كيما 20 123 456.'; telIn.closest('.aq-f').classList.add('is-bad'); telIn.focus(); return; }
    const btn = $('[type="submit"]', form);
    btn.classList.add('is-busy');
    btn.disabled = true;
    // API: POST /api/partners/{id}/consultation { name, tel, kind, msg } — the request goes to the architect (or to Al Labina for a sample office)
    await new Promise((r) => setTimeout(r, 900));
    btn.classList.remove('is-busy');
    btn.disabled = false;
    const kind = form.elements.kind.value;
    const msg = form.elements.msg.value.trim();
    $('[data-done-t]', form).innerHTML = A.ex
      ? `فريق اللّبنة باش يكلّمك على <bdi dir="ltr">${telFmt(tel)}</bdi> ويحكي معاك على مشروعك.`
      : `${NAME} باش يكلّمك على <bdi dir="ltr">${telFmt(tel)}</bdi>. تحبّ تحكي معاه توّا؟`;
    const wa = encodeURIComponent(`السلام، أنا ${name}. لقيتك في اللّبنة.${kind ? ` المشروع: ${kind}.` : ''}${msg ? ` ${msg}` : ''}`);
    $('[data-done-wa]', form).href = A.tel ? `https://wa.me/216${A.tel}?text=${wa}` : `https://wa.me/21698124111?text=${wa}`;
    $('[data-form-in]', form).hidden = true;
    $('[data-done]', form).hidden = false;
    $('[data-done]', form).focus();
  });
  $('[data-again]', form).addEventListener('click', () => {
    form.reset();
    $('[data-done]', form).hidden = true;
    $('[data-form-in]', form).hidden = false;
    form.elements.name.focus();
  });
  /* «استشيرو» / «اطلب منو مخطّط»: go to the form, preset what fits */
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-ask]');
    if (!a) return;
    e.preventDefault();
    if (a.dataset.ask === 'plan') form.elements.msg.value = form.elements.msg.value || 'نحبّ مخطّط لدار على قدّ أرضي: ';
    $('#ask').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    setTimeout(() => form.elements.name.focus({ preventScroll: true }), reduce ? 0 : 650);
  });

  /* ---------- other architects ---------- */
  const card = (href, n, latin, role, city, logo, cover, sp, ex) => `
    <li><a class="aq-oc" href="${href}">
      <span class="aq-oc-ph">${cover}${ex ? '<span class="aq-wk-ex">مثال</span>' : ''}</span>
      <span class="aq-oc-logo">${pic({ k: 'api', kind: 'partner', id: logo }, { sizes: '48px', ws: [160] })}</span>
      <span class="aq-oc-b"><b>${latin ? `<bdi lang="en" dir="ltr">${esc(n)}</bdi>` : esc(n)}</b><small>${role}<i>·</i>${esc(city)}</small><em>${esc(sp)}</em></span>
    </a></li>`;
  const coverOf = (a) => (a.works.length
    ? pic({ k: 'api', kind: 'partner', id: a.works[0][0] }, { sizes: '(max-width: 760px) 46vw, 290px' })
    : pic(SPEC[a.sp[0]].ph, { sizes: '(max-width: 760px) 46vw, 290px' }));
  $('[data-others]').innerHTML = Object.entries(ARCHS).filter(([k]) => k !== id)
    .map(([k, a]) => card(`architecte.html?id=${k}`, a.n, a.latin, 'معماري', a.city, a.logo, coverOf(a), a.sp.map((s) => SPEC[s].t).join(' · '), a.ex)).join('')
    + card(FRIEND.href, FRIEND.n, true, FRIEND.role, FRIEND.city, FRIEND.logo, pic({ k: 'api', kind: 'partner', id: FRIEND.cover }, { sizes: '(max-width: 760px) 46vw, 290px' }), FRIEND.sp, false);

  /* ---------- the phone dock ---------- */
  const dock = $('[data-dock]');
  dock.innerHTML = `
    <a class="aq-dock-ask" href="#ask" data-ask>${ICON('blueprint', 26, true)}استشيرو</a>
    <a class="aq-dock-b" href="tel:+216${A.tel || '98124111'}" aria-label="${A.tel ? `اتّصل بـ${esc(A.n)}` : 'اتّصل بفريق اللّبنة'}">${ICON('phone', 28, true)}</a>
    <a class="aq-dock-b aq-dock-wa" href="${waHref}" target="_blank" rel="noopener" aria-label="واتساب">${WA}</a>`;
  const acts = $('[data-acts]');
  const ask = $('#ask');
  let actsOut = false;
  let askIn = false;
  const dockSync = () => dock.classList.toggle('is-on', actsOut && !askIn);
  new IntersectionObserver(([e]) => { actsOut = !e.isIntersecting && e.boundingClientRect.top < 0; dockSync(); }).observe(acts);
  new IntersectionObserver(([e]) => { askIn = e.isIntersecting; dockSync(); }, { threshold: 0.15 }).observe(ask);

  /* ---------- tabs follow the page ---------- */
  const tabs = $$('[data-tab]');
  const secs = tabs.map((t) => $(`#${t.dataset.tab}`)).filter(Boolean);
  const seen = new Map();
  const io = new IntersectionObserver((list) => {
    list.forEach((e) => seen.set(e.target.id, e.isIntersecting ? e.intersectionRatio : 0));
    const best = secs.map((s) => [s.id, seen.get(s.id) || 0]).sort((x, y) => y[1] - x[1])[0];
    if (!best || !best[1]) return;
    tabs.forEach((t) => {
      const on = t.dataset.tab === best[0];
      t.classList.toggle('is-on', on);
      if (on) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current');
      if (on && t.parentElement.scrollWidth > t.parentElement.clientWidth) t.parentElement.scrollTo({ left: t.offsetLeft - t.parentElement.clientWidth / 2 + t.offsetWidth / 2, behavior: reduce ? 'auto' : 'smooth' });
    });
  }, { threshold: [0, 0.15, 0.35, 0.6], rootMargin: '-120px 0px -35% 0px' });
  secs.forEach((s) => io.observe(s));

  /* ---------- count up ---------- */
  const counts = $$('[data-count]');
  if (!reduce) {
    counts.forEach((b) => { b.textContent = '0'; });
    const t0 = performance.now() + 350;
    const tick = (now) => {
      const k = Math.min(1, Math.max(0, (now - t0) / 1100));
      counts.forEach((b) => { b.textContent = Math.round(Number(b.dataset.count) * (1 - (1 - k) ** 3)); });
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    setTimeout(() => counts.forEach((b) => { b.textContent = b.dataset.count; }), 2200); // hidden tabs skip frames
  }

  /* ---------- «اختارو لمشروعي»: needs an account, asked in the sheet ---------- */
  $('[data-pick]').addEventListener('click', (e) => {
    const next = encodeURIComponent(`architecte.html?id=${id}`);
    const node = document.createElement('div');
    node.className = 'aq-pick';
    node.innerHTML = `
      <span class="aq-pick-logo">${pic({ k: 'api', kind: 'partner', id: A.logo }, { sizes: '64px', ws: [160], eager: true })}</span>
      <p>باش تزيد ${NAME} لمشروعك، يلزمك حساب في اللّبنة. دقيقة وحدة، وترجع لهنا وين كنت.</p>
      <div class="aq-pick-acts">
        <a class="aq-btn aq-btn--y" href="inscription.html?next=${next}"><span>أنشئ حسابك</span>${SWAP}</a>
        <a class="aq-btn aq-btn--line" href="connexion.html?next=${next}">عندي حساب، ندخل</a>
      </div>
      <p class="aq-pick-fine">ما تحبّش حساب توّا؟ <a href="#ask" data-ask>ابعثلو طلب استشارة</a> وخلاص.</p>`;
    node.addEventListener('click', (ev) => { if (ev.target.closest('[data-ask]')) window.ALB_SHEET?.close(); });
    if (window.ALB_SHEET) window.ALB_SHEET.open({ kicker: 'اختيار المعماري', title: 'زيدو لمشروعك', node }, e.currentTarget);
    else location.href = `connexion.html?next=${next}`;
  });

  /* ---------- print the card ---------- */
  $('[data-print]').addEventListener('click', () => window.print());
})();
