/* Al Labina — «أفكار» (afkar.html): the wall of ideas.
   - Lays the pins out Pinterest-style: each pin goes in the shortest column (2 on phones, 3 on tablets, 4 on computers).
   - Kinds (chips) and the search filter the wall; ?f=kitchen opens a kind.
   - «احفظ» keeps a pin in «لوحتي» (this browser). On the 2nd save we ask once for a name + phone so the board isn't lost
     (no password: the owner's rule for the visitor, 07/12/2026). In the app this becomes the client's board.
   - A pin opens in the in-page sheet (window.ALB_SHEET from main.js): the photo, who posted it, the price,
     «احفظ», «حطّها في مشروعي», and «أفكار تشبهها» (tap one: it opens on top, the back arrow returns). */
(() => {
  const wall = document.querySelector('[data-wall]');
  if (!wall) return;
  const pins = [...wall.querySelectorAll('.pin')];
  const byId = new Map(pins.map((p) => [p.dataset.id, p]));
  const KEY = 'alb-afkar-saved';
  const ASKED = 'alb-afkar-asked';
  const OWNER = 'alb-afkar-owner';
  const LABEL = Object.fromEntries([...document.querySelectorAll('.ak-cat')].map((c) => [c.dataset.cat, c.textContent.replace(/\d+\s*$/, '').trim()]));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const get = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: the board lives for this visit */ } };
  let saved = get(KEY, []).filter((id) => byId.has(id));
  const sheet = () => window.ALB_SHEET;

  /* ---------- 1. the wall: shortest column first ---------- */
  let cols = 0;
  const colCount = () => (window.innerWidth >= 1100 ? 4 : window.innerWidth >= 760 ? 3 : 2);
  const ratio = (p) => { const [w, h] = (p.style.getPropertyValue('--r') || '4/5').split('/').map(Number); return h / w; };
  function layout(force) {
    const n = colCount();
    if (n === cols && !force) return;
    cols = n;
    const colW = (wall.clientWidth || window.innerWidth) / n;
    const cap = 62 / colW; // the caption under each photo, in column widths
    const columns = Array.from({ length: n }, () => { const c = document.createElement('div'); c.className = 'ak-col'; return c; });
    const h = new Array(n).fill(0);
    for (const p of pins) {
      if (p.hidden) { columns[0].appendChild(p); continue; }
      let k = 0;
      for (let i = 1; i < n; i += 1) if (h[i] < h[k] - 0.02) k = i;
      columns[k].appendChild(p);
      h[k] += ratio(p) + cap;
    }
    wall.replaceChildren(...columns);
    wall.classList.add('is-laid');
  }
  let rt = 0;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => layout(false), 120); });

  /* ---------- 2. kinds + search ---------- */
  const chips = [...document.querySelectorAll('.ak-cat')];
  const q = document.querySelector('[data-q]');
  const empty = document.querySelector('[data-empty]');
  const bar = document.querySelector('.ak-bar');
  let cat = 'all';
  const norm = (s) => String(s).replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').toLowerCase().trim();
  function apply(scroll) {
    const words = norm(q ? q.value : '').split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const p of pins) {
      const hay = norm(`${p.dataset.title} ${p.dataset.by} ${LABEL[p.dataset.cat] || ''}`);
      const ok = (cat === 'all' || p.dataset.cat === cat) && words.every((w) => hay.includes(w));
      p.hidden = !ok;
      if (ok) shown += 1;
    }
    if (empty) empty.hidden = shown > 0;
    layout(true);
    if (scroll && bar) {
      const top = wall.getBoundingClientRect().top + window.scrollY - bar.offsetHeight - 84;
      if (window.scrollY > top) window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    }
  }
  function pick(c, scroll) {
    cat = byId.size && (c === 'all' || chips.some((x) => x.dataset.cat === c)) ? c : 'all';
    chips.forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.cat === cat)));
    const on = chips.find((x) => x.dataset.cat === cat);
    const row = on && on.parentElement;
    if (row) { // bring the chosen kind into view inside its row only (never scrolls the page)
      const r = row.getBoundingClientRect();
      const c = on.getBoundingClientRect();
      row.scrollBy({ left: (c.left + c.width / 2) - (r.left + r.width / 2), behavior: scroll && !reduce ? 'smooth' : 'auto' });
    }
    const u = new URL(location.href);
    if (cat === 'all') u.searchParams.delete('f'); else u.searchParams.set('f', cat);
    history.replaceState(history.state, '', u);
    apply(scroll);
  }
  chips.forEach((c) => c.addEventListener('click', () => pick(c.dataset.cat, true)));
  let qt = 0;
  if (q) q.addEventListener('input', () => { clearTimeout(qt); qt = setTimeout(() => apply(false), 140); });
  const reset = document.querySelector('[data-reset]');
  if (reset) reset.addEventListener('click', () => { if (q) q.value = ''; pick('all', true); });

  /* ---------- 3. saving ---------- */
  const boardBtn = document.querySelector('[data-board]');
  const boardN = document.querySelector('[data-board-n]');
  const boardFan = document.querySelector('[data-board-fan]');
  const thumbOf = (id) => byId.get(id).dataset.thumb;
  function paint() {
    for (const p of pins) {
      const on = saved.includes(p.dataset.id);
      const b = p.querySelector('[data-save]');
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('span').textContent = on ? 'محفوظة' : 'احفظ';
      b.setAttribute('aria-label', on ? `محفوظة في لوحتك: ${p.dataset.title}` : `احفظ: ${p.dataset.title}`);
    }
    if (boardN) boardN.textContent = String(saved.length);
    if (boardBtn) boardBtn.classList.toggle('has-saves', saved.length > 0);
    if (boardFan) boardFan.innerHTML = saved.slice(0, 3).map((id) => `<img src="${esc(thumbOf(id))}" alt="" width="26" height="26" loading="lazy" decoding="async">`).join('');
  }
  function setSaved(id, on) {
    saved = saved.filter((x) => x !== id);
    if (on) saved.unshift(id);
    put(KEY, saved);
    paint();
  }
  function toggle(id, from) {
    const on = !saved.includes(id);
    setSaved(id, on);
    if (!on) return on;
    if (boardBtn && !reduce) { boardBtn.classList.remove('is-bump'); void boardBtn.offsetWidth; boardBtn.classList.add('is-bump'); }
    if (saved.length >= 2 && !get(ASKED, false) && !get(OWNER, null)) {
      put(ASKED, true);
      setTimeout(() => openKeep(from), reduce ? 0 : 550);
    } else if (!(sheet() && sheet().isOpen)) toast(id);
    return on;
  }

  /* the toast: «تحفظت» + «شوف لوحتي» */
  let tEl = null;
  let tTimer = 0;
  function toast(id) {
    if (!tEl) {
      tEl = document.createElement('div');
      tEl.className = 'ak-toast';
      tEl.setAttribute('role', 'status');
      document.body.appendChild(tEl);
      tEl.addEventListener('click', (e) => { if (e.target.closest('button')) { tEl.classList.remove('is-on'); openBoard(boardBtn); } });
    }
    tEl.innerHTML = `<img src="${esc(thumbOf(id))}" alt="" width="36" height="36" loading="eager" decoding="async"><span>تحفظت في لوحتك</span><button type="button">شوف لوحتي</button>`;
    requestAnimationFrame(() => tEl.classList.add('is-on'));
    clearTimeout(tTimer);
    tTimer = setTimeout(() => tEl.classList.remove('is-on'), 3400);
  }

  /* ---------- 4. the sheet views ---------- */
  const avatar = (p) => (p.classList.contains('pin--alb')
    ? '<span class="pin-av pin-av--alb" aria-hidden="true"><svg><use href="#i-logo"/></svg></span>'
    : `<span class="pin-av" style="--c:${esc(p.querySelector('.pin-av').style.getPropertyValue('--c'))}" aria-hidden="true">${esc(p.dataset.by[0])}</span>`);
  const PHASE = { kitchen: 18, bath: 19, light: 19, doors: 15, floor: 16, paint: 20, garden: 20 };
  const open = (view, from) => { const s = sheet(); if (!s) return; if (s.isOpen) s.push(view); else s.open(view, from); };

  function ideaView(id) {
    const p = byId.get(id);
    const d = p.dataset;
    const alb = p.classList.contains('pin--alb');
    const same = pins.filter((x) => x !== p && x.dataset.cat === d.cat);
    const at = pins.indexOf(p);
    const more = same.sort((a, b) => ((pins.indexOf(a) - at + pins.length) % pins.length) - ((pins.indexOf(b) - at + pins.length) % pins.length)).slice(0, 6);
    const on = saved.includes(id);
    const node = document.createElement('div');
    node.className = 'akx';
    node.innerHTML = `
      <figure class="akx-ph"><img src="${esc(d.big)}" srcset="${esc(d.bigset)}" sizes="(max-width: 760px) 94vw, 590px" width="${d.bw}" height="${d.bh}" alt="${esc(d.title)}" decoding="async" loading="eager"></figure>
      <div class="akx-by">${avatar(p)}<span><b>${esc(d.by)}</b><small>${alb ? 'دار بناتها اللّبنة' : 'شريك اللّبنة'} · مثال</small></span>
        <button class="akx-link" type="button" data-x-who>${alb ? 'القصص' : 'صفحتو'}</button></div>
      <h3 class="akx-h">${esc(d.title)}</h3>
      <div class="akx-facts">
        ${d.price ? `<span class="akx-price"><small>السوم (مثال)</small><b><bdi>${esc(d.price)}</bdi> د.ت</b></span>` : ''}
        ${PHASE[d.cat] ? `<span class="akx-phase"><small>تدخل في</small><b>المرحلة ${PHASE[d.cat]} من البناء</b></span>` : ''}
      </div>
      <div class="akx-acts">
        <button class="btn btn-primary akx-save" type="button" data-x-save aria-pressed="${on}">${on ? 'محفوظة في لوحتك' : 'احفظ في لوحتي'}</button>
        <button class="btn btn-outline-dark" type="button" data-x-ask>حطّها في مشروعي</button>
      </div>
      ${more.length ? `<h4 class="akx-more-h">أفكار تشبهها</h4><div class="akx-more">${more.map((x) => `<button type="button" data-x-open="${esc(x.dataset.id)}" aria-label="${esc(x.dataset.title)}"><img src="${esc(x.dataset.thumb)}" alt="" width="320" height="240" loading="lazy" decoding="async"></button>`).join('')}</div>` : ''}`;
    node.addEventListener('click', (e) => {
      const s = e.target.closest('[data-x-save]');
      if (s) {
        const now = toggle(id, s);
        s.setAttribute('aria-pressed', String(now));
        s.textContent = now ? 'محفوظة في لوحتك' : 'احفظ في لوحتي';
        return;
      }
      if (e.target.closest('[data-x-ask]')) { open(askView(id)); return; }
      if (e.target.closest('[data-x-who]')) { open({ url: alb ? 'realisations.html' : `partenaire.html${d.partner ? `?id=${encodeURIComponent(d.partner)}` : ''}` }); return; }
      const o = e.target.closest('[data-x-open]');
      if (o) open(ideaView(o.dataset.xOpen));
    });
    return { kicker: 'أفكار', title: LABEL[d.cat] || 'فكرة', node };
  }

  /* «حطّها في مشروعي»: it goes into the project's choices («اختياراتي»), so the quote counts it */
  function askView(id) {
    const p = byId.get(id);
    if (!saved.includes(id)) setSaved(id, true);
    const node = document.createElement('div');
    node.className = 'akx akn';
    node.innerHTML = `
      <div class="akn-fan"><img src="${esc(p.dataset.thumb)}" alt="" width="92" height="116" loading="eager" decoding="async"></div>
      <h3>نحطّوها في مشروعك</h3>
      <p>«${esc(p.dataset.title)}» تدخل في «اختياراتي» متاع مشروعك، واللّبنة تحسبها في الديفي. حفظناهالك في لوحتك باش تلقاها.</p>
      <div class="akp-acts">
        <a class="btn btn-primary" href="commencer.html">ما عنديش مشروع: احسب داري</a>
        <a class="btn btn-outline-dark" href="connexion.html">عندي مشروع: ادخل</a>
      </div>`;
    return { kicker: 'حطّها في مشروعي', title: p.dataset.title, node };
  }

  /* «لوحتي» */
  function boardView() {
    const node = document.createElement('div');
    node.className = 'akx akb';
    const draw = () => {
      if (!saved.length) {
        const ex = ['eb786361', '93624956', 'd78b54a4'].filter((x) => byId.has(x));
        node.innerHTML = `<div class="akb-empty"><div class="akb-empty-fan">${ex.map((x) => `<img src="${esc(thumbOf(x))}" alt="" width="86" height="110" loading="eager" decoding="async">`).join('')}</div>
          <b>لوحتك فارغة</b><p>اضغط «احفظ» على أيّ صورة تعجبك، وتلقاها هوني.</p>
          <button class="btn btn-primary" type="button" data-b-close>شوف الأفكار</button></div>`;
        return;
      }
      const owner = get(OWNER, null);
      node.innerHTML = `
        <div class="akb-top"><span>${saved.length === 1 ? '<b>فكرة وحدة</b> محفوظة' : saved.length === 2 ? '<b>زوز أفكار</b> محفوظين' : `<b>${saved.length}</b> أفكار محفوظة`}</span>${owner ? `<span>باسم ${esc(owner)}</span>` : ''}</div>
        ${owner ? '' : '<div class="akb-keep"><span>لوحتك في التليفون هذا برك. خلّيها عندك من أيّ تليفون.</span><button type="button" data-b-keep>خلّيها عندي</button></div>'}
        <div class="akb-grid">${saved.map((id) => { const p = byId.get(id); return `<div class="akb-item">
          <button type="button" data-b-open="${esc(id)}" aria-label="${esc(p.dataset.title)}"><img src="${esc(p.dataset.thumb)}" alt="" width="320" height="240" loading="lazy" decoding="async"></button>
          <p>${esc(p.dataset.title)}</p>
          <button class="akb-x" type="button" data-b-x="${esc(id)}" aria-label="نحّيها من لوحتك: ${esc(p.dataset.title)}"><svg class="i" aria-hidden="true"><use href="#i-close"/></svg></button></div>`; }).join('')}</div>
        <a class="btn btn-primary akb-go" href="commencer.html">ابدأ مشروعي بهذي الأفكار</a>`;
    };
    draw();
    node.addEventListener('click', (e) => {
      const x = e.target.closest('[data-b-x]');
      if (x) { setSaved(x.dataset.bX, false); draw(); return; }
      const o = e.target.closest('[data-b-open]');
      if (o) { open(ideaView(o.dataset.bOpen)); return; }
      if (e.target.closest('[data-b-keep]')) { open(keepView()); return; }
      if (e.target.closest('[data-b-close]')) sheet().close();
    });
    return { kicker: 'أفكار', title: 'لوحتي', node };
  }
  function openBoard(from) { const s = sheet(); if (s) s.open(boardView(), from); }

  /* keep my board: name + phone, no password (asked once, on the 2nd save) */
  function keepView() {
    const node = document.createElement('div');
    node.className = 'akx akn';
    node.innerHTML = `
      <div class="akn-fan">${saved.slice(0, 2).map((id) => `<img src="${esc(thumbOf(id))}" alt="" width="92" height="116" loading="eager" decoding="async">`).join('')}</div>
      <h3>خلّي لوحتك عندك</h3>
      <p>عندك ${saved.length === 2 ? 'زوز أفكار' : `${saved.length} أفكار`} محفوظة. حطّ اسمك ونومرو تليفونك وتلقاها من أيّ تليفون. بلا كلمة سرّ.</p>
      <form class="akn-f" novalidate>
        <label>الاسم<input name="name" autocomplete="name" required></label>
        <label>نومرو التليفون<span class="akn-tel"><input name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" dir="ltr" placeholder="98 123 456" required><span dir="ltr">+216</span></span></label>
        <p class="akn-err" aria-live="polite"></p>
        <button class="btn btn-primary" type="submit">خلّي لوحتي عندي</button>
        <button class="akn-later" type="button" data-k-later>موش توّا</button>
      </form>`;
    node.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.currentTarget;
      const name = f.name.value.trim();
      const phone = f.phone.value.replace(/\D/g, '').replace(/^216/, '');
      const err = f.querySelector('.akn-err');
      if (name.length < 2) { err.textContent = 'اكتب اسمك.'; f.name.focus(); return; }
      if (!/^[2-9]\d{7}$/.test(phone)) { err.textContent = 'النومرو لازم 8 أرقام.'; f.phone.focus(); return; }
      put(OWNER, name);
      node.innerHTML = `<div class="akn-ok"><img class="ic3d" src="icons/ai/medal.webp" alt="" width="256" height="256" loading="eager" decoding="async" srcset="icons/ai/medal-128.webp 128w, icons/ai/medal-192.webp 192w, icons/ai/medal.webp 256w" sizes="72px">
        <b>لوحتك عندك، ${esc(name)}</b><p>كي تدخل بنومرو تليفونك تلقاها، وكي تبدا مشروعك تحطّها فيه.</p>
        <button class="btn btn-primary" type="button" data-k-board>شوف لوحتي</button></div>`;
    });
    node.addEventListener('click', (e) => {
      if (e.target.closest('[data-k-later]')) { const s = sheet(); if (s) s.close(); }
      if (e.target.closest('[data-k-board]')) openBoard();
    });
    return { kicker: 'لوحتي', title: 'خلّيها عندك', node };
  }
  function openKeep(from) { open(keepView(), from); }

  /* ---------- 5. wiring ---------- */
  wall.addEventListener('click', (e) => {
    const s = e.target.closest('[data-save]');
    if (s) { toggle(s.closest('.pin').dataset.id, s); return; }
    const o = e.target.closest('[data-open]');
    if (o) { const v = ideaView(o.closest('.pin').dataset.id); if (sheet()) sheet().open(v, o); }
  });
  if (boardBtn) boardBtn.addEventListener('click', () => openBoard(boardBtn));

  paint();
  const f = new URLSearchParams(location.search).get('f');
  if (f) pick(f, false); else layout(true);
})();
