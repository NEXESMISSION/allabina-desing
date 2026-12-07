/* Al Labina — page interactions and motion (no backend, no libraries) */

/* ---------- an image that fails to load (a busy server or network drops one request): ask once more; if it
   still fails and it is decorative (alt=""), take it out so no broken-image frame shows ---------- */
(() => {
  const bust = (u) => u + (u.includes('?') ? '&' : '?') + 'retry=1';
  const retry = (img) => {
    if (img.dataset.retried) { if (img.getAttribute('alt') === '') img.classList.add('img-off'); return; }
    img.dataset.retried = '1';
    setTimeout(() => {
      const set = img.getAttribute('srcset');
      if (set) img.setAttribute('srcset', set.split(',').map((c) => c.trim().replace(/^(\S+)/, (u) => bust(u))).join(', '));
      const src = img.getAttribute('src');
      if (src) img.setAttribute('src', bust(src));
    }, 350);
  };
  document.addEventListener('error', (e) => { if (e.target instanceof HTMLImageElement) retry(e.target); }, true);
  /* main.js runs after the page is read (defer): catch what already failed before it arrived */
  /* (an SVG drawn from its viewBox alone can report a width of 0 even when it loaded: those are left alone) */
  document.querySelectorAll('img[src]').forEach((img) => {
    if (img.complete && !img.naturalWidth && !/\.svg(\?|#|$)|^data:/.test(img.currentSrc || img.src)) retry(img);
  });
})();

/* ---------- your account (front end only for now; API: a real session) ----------
   auth.js keeps the signed-in account in localStorage 'alb-account' = { first, last, phone, email, wilaya, at }.
   While it is there, every page shows it instead of «دخول»:
   - the header chip shows your avatar and first name;
   - the phone menu's «دخول» becomes the same chip, and «أنشئ حسابك» hides;
   - the footer shows «حسابي» and «اخرج».
   The chip opens your account in the sheet: who you are, your project, «اخرج». «اخرج» clears it.
   window.ALB_ACCOUNT: get(), signOut(), project() (the simulation you left open, see wizard.js).
   The way back into that project: «ابدأ مشروعك» in the header, in the phone menu, and the basket's buttons
   ([data-continue] on choix.html and catalogue.html) become «كمّل مشروعك» → simulateur.html?kind=…&etape=send
   (the last step, where your picks are listed); [data-continue-t] notes say so. */
(() => {
  const KEY = 'alb-account';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // localStorage = «خلّيني داخل في الجهاز هذا» (kept); sessionStorage = this tab only
  const get = () => { try { const a = JSON.parse(localStorage.getItem(KEY) || sessionStorage.getItem(KEY)); return a && (a.phone || a.email) ? a : null; } catch (e) { return null; } };
  const tel = (d) => (d ? `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5)}` : '');
  const av = (px, load = 'lazy') => `<img class="ic3d" src="icons/ai/avatar.webp" alt="" width="256" height="256" loading="${load}" decoding="async" srcset="icons/ai/avatar-64.webp 64w, icons/ai/avatar-128.webp 128w, icons/ai/avatar-192.webp 192w, icons/ai/avatar.webp 256w" sizes="${px}px">`;
  const KINDS = { construction: 'بناء دار', cloture: 'سور', amenagement: 'تهيئة محلّ' }; // wizard.js KINDS
  const TYPES = { immeuble: 'عمارة', usine: 'مصنع', extension: 'توسعة', existant: 'بناء موجود' }; // wizard.js DEVIS
  /* the project you left open (wizard.js keeps it in localStorage: 'alb-sim-<kind>' for the simulator,
     'alb-devis-<type>' for a quote on plan), the newest first */
  const project = () => {
    let best = null;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const m = /^alb-(sim|devis)-([\w-]+)$/.exec(localStorage.key(i) || '');
        if (!m) continue;
        const v = JSON.parse(localStorage.getItem(m[0]));
        const used = v && v.view && v.view !== 'done' && (v.touched || v.reached >= 1); // opened and left untouched: no project yet
        if (used && (!best || (v.t || 0) > best.t)) best = { mode: m[1], kind: m[2], t: v.t || 0, view: v.view, name: (m[1] === 'sim' ? KINDS : TYPES)[m[2]] || '' };
      }
    } catch (e) { /* no storage */ }
    return best;
  };
  /* its address: at a step (?etape=send), or where you left it */
  const projUrl = (p, view) => `${p.mode === 'devis' ? 'devis' : 'simulateur'}.html?${p.mode === 'devis' ? 'type' : 'kind'}=${encodeURIComponent(p.kind)}${view && view !== 'data' ? `&etape=${view}` : ''}`;

  /* swap a link for its signed-in version and back; the page's own markup is kept for the way back */
  const morph = (el, on, html, act, label) => {
    if (!el) return;
    if (!el.dataset.was) el.dataset.was = JSON.stringify({ h: el.innerHTML, href: el.getAttribute('href') || '' });
    const was = JSON.parse(el.dataset.was);
    if (on) {
      el.innerHTML = html;
      el.dataset.acct = act;
      if (label) el.setAttribute('aria-label', label); else el.removeAttribute('aria-label');
      if (act === 'open') { // «حسابي» is a page (compte.html), a plain link
        el.setAttribute('href', 'compte.html');
        ['role', 'aria-haspopup'].forEach((n) => el.removeAttribute(n));
      } else { // «اخرج» signs out where you are
        el.setAttribute('href', '#compte');
        el.setAttribute('role', 'button');
      }
    } else {
      el.innerHTML = was.h;
      el.setAttribute('href', was.href);
      ['role', 'aria-label', 'aria-haspopup', 'data-acct'].forEach((n) => el.removeAttribute(n));
    }
    el.classList.toggle('is-me', on && act === 'open');
  };

  const paint = () => {
    const a = get();
    const on = !!a;
    const first = a ? (a.first || 'حسابي') : '';
    const label = a ? `حسابك: ${[a.first, a.last].filter(Boolean).join(' ') || tel(a.phone) || a.email}` : '';
    document.documentElement.classList.toggle('is-signed', on);
    document.querySelectorAll('.site-header .nu-login').forEach((el) => morph(el, on, `<span class="nu-av">${av(22, 'eager')}</span><span>${esc(first)}</span>`, 'open', label));
    document.querySelectorAll('#mobile-menu .mm-actions a[href="connexion.html"], #mobile-menu .mm-actions [data-acct]').forEach((el) => morph(el, on, `<span class="mm-dot">${av(24)}</span><span>${esc(first)}</span>`, 'open', label));
    document.querySelectorAll('#mobile-menu .mm-meta a[href="inscription.html"]').forEach((el) => { el.hidden = on; });
    document.querySelectorAll('.site-footer a[href="connexion.html"], .site-footer [data-acct="open"]').forEach((el) => morph(el, on, 'حسابي', 'open'));
    document.querySelectorAll('.site-footer a[href="inscription.html"], .site-footer [data-acct="out"]').forEach((el) => morph(el, on, 'اخرج', 'out'));
    document.querySelectorAll('.ch-saved a[href*="connexion"]').forEach((el) => { el.hidden = on; }); // «عندي حساب» under the basket
  };

  /* «ابدأ مشروعك» ↔ «كمّل مشروعك» */
  const swapText = (el, to) => {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (/ابدأ مشروعك|كمّل مشروعك/.test(n.nodeValue)) { n.nodeValue = n.nodeValue.replace(/ابدأ مشروعك|كمّل مشروعك/, to); return; }
    }
  };
  const paintGo = () => {
    const p = project();
    document.querySelectorAll('[data-continue], .site-header .nav-cta, #mobile-menu .mm-actions .btn-primary').forEach((a) => {
      if (a.dataset.goWas == null) a.dataset.goWas = a.getAttribute('href') || 'commencer.html';
      a.setAttribute('href', p ? projUrl(p, 'send') : a.dataset.goWas);
      swapText(a, p ? 'كمّل مشروعك' : 'ابدأ مشروعك');
      a.classList.toggle('is-continue', !!p);
    });
    // a button that keeps its own words (the home hero's «احكيلنا على مشروعك») still lands on the open project, where you left it
    document.querySelectorAll('[data-resume]').forEach((a) => {
      if (a.dataset.goWas == null) a.dataset.goWas = a.getAttribute('href') || 'commencer.html';
      a.setAttribute('href', p ? projUrl(p, p.view) : a.dataset.goWas);
    });
    document.querySelectorAll('[data-continue-t]').forEach((t) => {
      if (t.dataset.was == null) t.dataset.was = t.textContent;
      t.textContent = p ? `عندك مشروع مفتوح${p.name ? ` (${p.name})` : ''}: كمّل للخطوة الأخيرة، واختياراتك تتزاد عليه.` : t.dataset.was;
    });
  };

  const signOut = () => {
    try { localStorage.removeItem(KEY); sessionStorage.removeItem(KEY); } catch (e) { /* ignore */ }
    paint();
  };

  document.addEventListener('click', (e) => {
    const t = e.target.closest('[data-acct]');
    if (!t || e.button !== 0 || t.dataset.acct !== 'out') return; // «حسابي» is a normal link to compte.html
    e.preventDefault();
    e.stopPropagation();
    signOut();
    if (window.ALB_SHEET && window.ALB_SHEET.isOpen) window.ALB_SHEET.close();
  }, true);

  /* another tab signs in or out, or saves a simulation: follow it */
  window.addEventListener('storage', (e) => {
    if (e.key === KEY || e.key === null) paint();
    if (e.key === null || /^alb-(sim|devis)-/.test(e.key || '')) paintGo();
  });
  window.addEventListener('alb-project', paintGo); // the simulator saved in this tab
  /* back to this page from the history: the account or the project may have changed meanwhile */
  window.addEventListener('pageshow', (e) => { if (e.persisted) { paint(); paintGo(); } });

  window.ALB_ACCOUNT = { get, signOut, project };
  paint();
  paintGo();
})();

(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const motion = !reduce && finePointer;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const pad = (n) => String(n).padStart(2, '0');
  /* restart a CSS animation (used for the number / caption swaps) */
  const swap = (el, text) => {
    if (!el) return;
    el.textContent = text;
    el.classList.remove('is-swap');
    void el.offsetWidth;
    el.classList.add('is-swap');
  };
  /* run fn(true/false) when el enters / leaves the screen */
  const watch = (el, fn, margin = '0px') => {
    if (!el || !('IntersectionObserver' in window)) { fn(true); return; }
    new IntersectionObserver(([en]) => fn(en.isIntersecting), { rootMargin: margin }).observe(el);
  };

  /* ---------- always open at the top (the browser would otherwise restore the old scroll position on reload);
     a link to a section (#partners…) still lands on that section ---------- */
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  const toTopNow = () => { if (!location.hash) window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); };
  toTopNow();
  window.addEventListener('load', toTopNow);
  window.addEventListener('pageshow', (e) => { if (e.persisted) toTopNow(); });

  const header = $('.site-header');
  const hero = $('.hero');
  const toTop = $('.to-top');

  /* ---------- scroll: header state, hero parallax, back-to-top, ribbon speed ---------- */
  let ticking = false;
  let lastY = window.scrollY;
  let ribbonBoost = 0; // extra ribbon speed from scrolling (px/s)
  let loopBoost = 0;   // same idea for the endless logo / tag rows
  const onScroll = () => {
    const y = window.scrollY;
    ribbonBoost = Math.max(-900, Math.min(900, ribbonBoost + (y - lastY) * 9));
    loopBoost = Math.min(1200, loopBoost + Math.abs(y - lastY) * 6);
    lastY = y;
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const sy = window.scrollY;
      header.classList.toggle('is-scrolled', sy > 24);
      toTop.classList.toggle('is-visible', sy > 700);
      if (!reduce && hero && sy < hero.offsetHeight + 200) hero.style.setProperty('--sy', String(Math.round(sy)));
      ticking = false;
    });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  /* ---------- header: pill that slides under the hovered link ---------- */
  const navLinks = $('.nav-links');
  const pill = $('.nav-pill', navLinks);
  const dd = $('.dd');
  const ddBtn = $('.dd-btn', dd);
  const pillTo = (el) => {
    const r = el.getBoundingClientRect();
    const p = navLinks.getBoundingClientRect();
    const first = !navLinks.classList.contains('has-pill');
    if (first) pill.style.transition = 'opacity .3s'; // appear in place, don't slide in from the side
    navLinks.style.setProperty('--nx', `${(r.left - p.left).toFixed(1)}px`);
    navLinks.style.setProperty('--pw', `${r.width.toFixed(1)}px`);
    if (first) { void pill.offsetWidth; pill.style.transition = ''; }
    navLinks.classList.add('has-pill');
  };
  const pillOff = () => { if (!dd.classList.contains('open') && !navLinks.matches(':hover')) navLinks.classList.remove('has-pill'); };
  $$(':scope > a, .dd-btn', navLinks).forEach((el) => {
    el.addEventListener('pointerenter', () => pillTo(el));
    el.addEventListener('focus', () => pillTo(el));
    el.addEventListener('blur', () => setTimeout(pillOff, 0));
  });
  navLinks.addEventListener('pointerleave', pillOff);

  /* ---------- "اكتشف" dropdown ---------- */
  const setDD = (open) => {
    dd.classList.toggle('open', open);
    ddBtn.setAttribute('aria-expanded', String(open));
    if (open) pillTo(ddBtn); else pillOff();
  };
  let hoverOpenedAt = 0;
  ddBtn.addEventListener('click', () => {
    if (Date.now() - hoverOpenedAt < 600) return; // the hover just opened it: keep it open
    setDD(!dd.classList.contains('open'));
  });
  if (finePointer) {
    let t;
    dd.addEventListener('pointerenter', () => {
      clearTimeout(t);
      if (!dd.classList.contains('open')) hoverOpenedAt = Date.now();
      setDD(true);
    });
    dd.addEventListener('pointerleave', () => { t = setTimeout(() => setDD(false), 180); });
  }
  document.addEventListener('click', (e) => { if (!dd.contains(e.target)) setDD(false); });

  /* ---------- mobile menu: opens as a circle growing from the menu button ---------- */
  const toggle = $('.nav-toggle');
  const menu = $('#mobile-menu');
  menu.inert = true;
  const setMenu = (open) => {
    const r = toggle.getBoundingClientRect();
    menu.style.setProperty('--ox', `${Math.round(r.left + r.width / 2)}px`);
    menu.style.setProperty('--oy', `${Math.round(r.top + r.height / 2)}px`);
    menu.classList.toggle('is-open', open);
    menu.inert = !open;
    header.classList.toggle('menu-open', open);
    document.body.classList.toggle('no-scroll', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'سكّر القائمة' : 'حلّ القائمة');
    $('use', toggle).setAttribute('href', open ? '#i-close' : '#i-menu');
  };
  toggle.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  window.addEventListener('resize', () => { if (window.innerWidth > 1100 && menu.classList.contains('is-open')) setMenu(false); });

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    if (dd.classList.contains('open')) { setDD(false); ddBtn.focus(); }
    if (menu.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
  });

  /* ---------- hero: the photo drifts slightly with the cursor ---------- */
  if (motion && hero) {
    let raf;
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      const x = e.clientX - r.left;
      const y = e.clientY - r.top;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        hero.style.setProperty('--px', ((x / r.width) * 2 - 1).toFixed(3));
        hero.style.setProperty('--py', ((y / r.height) * 2 - 1).toFixed(3));
      });
    });
    hero.addEventListener('pointerleave', () => {
      hero.style.setProperty('--px', '0');
      hero.style.setProperty('--py', '0');
    });
  }

  /* ---------- hero slideshow: the next photo is laid brick by brick ----------
     Photos (AVIF + WebP srcsets), captions and framing live on the .hs-bar buttons in index.html.
     Time per photo: --slide-ms in style.css. */
  const slides = $('.hero-slides');
  const bars = $$('.hs-bar');
  const heroImg = $('.hero-img');
  const canvas = $('.hero-bricks');
  if (slides && bars.length && heroImg && canvas) {
    const nowEl = $('.hs-now', slides);
    const capEl = $('.hs-cap span', slides);
    // use AVIF when the browser picked AVIF for the first photo, else WebP; the browser picks the size
    const setFor = (bar) => ((heroImg.currentSrc || '').includes('.avif') ? bar.dataset.avif : bar.dataset.webp);
    // pick one file from the srcset ourselves: an <img> loaded through srcset reports a "density-corrected"
    // size, which made the brick canvas frame the photo differently from the real image (the photo jumped)
    const urlFor = (bar) => {
      const list = setFor(bar).split(',').map((c) => c.trim().split(/\s+/))
        .map(([u, w]) => ({ u, w: parseInt(w, 10) })).sort((a, b) => a.w - b.w);
      const need = Math.max(canvas.clientWidth, canvas.clientHeight * 1.6) * Math.min(window.devicePixelRatio || 1, 2);
      return (list.find((c) => c.w >= need) || list[list.length - 1]).u;
    };
    const cache = new Map();
    const load = (url) => {
      if (!cache.has(url)) {
        cache.set(url, new Promise((res, rej) => {
          const im = new Image();
          im.decoding = 'async';
          im.onload = () => res(im);
          im.onerror = rej;
          im.src = url;
        }));
      }
      return cache.get(url);
    };
    const ctx = canvas.getContext('2d');
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);

    const layBricks = (im, pos) => new Promise((resolve) => {
      const W = canvas.clientWidth;
      const H = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // same framing as object-fit: cover + object-position
      const [px, py] = (pos || '50% 50%').split(/\s+/).map((v) => parseFloat(v) / 100);
      const s = Math.max(W / im.naturalWidth, H / im.naturalHeight);
      const ox = (W - im.naturalWidth * s) * px;
      const oy = (H - im.naturalHeight * s) * py;
      const rows = W < 600 ? 6 : 7;
      const bh = H / rows;
      const bw = bh * 2.2;
      const bricks = [];
      for (let r = 0; r < rows; r++) {
        for (let x = r % 2 ? -bw / 2 : 0; x < W; x += bw) {
          const x0 = Math.max(0, x);
          const x1 = Math.min(W, x + bw);
          if (x1 - x0 < 1) continue;
          bricks.push({
            x: x0, y: r * bh, w: x1 - x0, h: bh,
            // bottom row first, right to left, with a little randomness
            d: (rows - 1 - r) * 0.075 + (1 - (x0 + x1) / 2 / W) * 0.22 + Math.random() * 0.06,
          });
        }
      }
      const DUR = 0.55;
      const total = Math.max(...bricks.map((b) => b.d)) + DUR;
      let t0 = 0;
      const frame = (now) => {
        if (!t0) t0 = now;
        const t = (now - t0) / 1000;
        ctx.clearRect(0, 0, W, H);
        for (const b of bricks) {
          const p = Math.min(1, Math.max(0, (t - b.d) / DUR));
          if (p <= 0) continue;
          const e = easeOut(p);
          const sc = 0.9 + 0.1 * e;
          const o = 0.6; // overlap so no seams show between finished bricks
          ctx.save();
          ctx.globalAlpha = Math.min(1, p * 2.5);
          ctx.translate(b.x + b.w / 2, b.y + b.h / 2 - (1 - e) * b.h * 0.5);
          ctx.scale(sc, sc);
          ctx.drawImage(im, (b.x - o - ox) / s, (b.y - o - oy) / s, (b.w + 2 * o) / s, (b.h + 2 * o) / s,
            -b.w / 2 - o, -b.h / 2 - o, b.w + 2 * o, b.h + 2 * o);
          if (p < 1) { // yellow glint on a freshly laid brick
            ctx.globalAlpha = (1 - p) * 0.9;
            ctx.strokeStyle = '#F6C324';
            ctx.lineWidth = 2 / sc;
            ctx.strokeRect(-b.w / 2 + 1, -b.h / 2 + 1, b.w - 2, b.h - 2);
          }
          ctx.restore();
        }
        if (t < total) requestAnimationFrame(frame); else resolve();
      };
      requestAnimationFrame(frame);
    });

    let cur = 0;
    let busy = false;
    const show = async (n, animate = true) => {
      if (busy || n === cur) return;
      busy = true;
      const bar = bars[n];
      const pos = bar.dataset.pos || '50% 50%';
      let im;
      try { im = await load(urlFor(bar)); } catch { busy = false; return; }
      bars.forEach((b, i) => {
        b.classList.remove('is-on');
        b.classList.toggle('is-done', i < n);
        b.removeAttribute('aria-current');
      });
      bar.setAttribute('aria-current', 'true');
      if (!reduce) bar.classList.add('is-on'); // the bar fills while this photo is up
      swap(nowEl, pad(n + 1));
      swap(capEl, bar.dataset.cap || '');
      if (animate && !reduce) await layBricks(im, pos);
      // show exactly the file the canvas used (already downloaded)
      $$('source', heroImg.parentElement).forEach((el) => el.remove());
      heroImg.removeAttribute('srcset');
      heroImg.removeAttribute('sizes');
      heroImg.src = im.src;
      heroImg.style.objectPosition = pos;
      try { await heroImg.decode(); } catch { /* shown anyway */ }
      heroImg.classList.remove('is-slide');
      void heroImg.offsetWidth;
      heroImg.classList.add('is-slide');
      requestAnimationFrame(() => {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      });
      cur = n;
      busy = false;
      preloadNext();
    };
    // fetch only the photo that comes next, while this one is up (not all of them at once: phones pay for every byte)
    const preloadNext = () => load(urlFor(bars[(cur + 1) % bars.length])).catch(() => {});

    bars.forEach((b, i) => b.addEventListener('click', () => show(i)));
    bars[0].setAttribute('aria-current', 'true');

    if (!reduce) {
      // when a bar has filled, lay the next photo
      slides.addEventListener('animationend', (e) => {
        if (e.animationName === 'fillBar' && e.target.closest('.hs-bar') === bars[cur]) show((cur + 1) % bars.length);
      });
      // start the first timer once the entrance animation has played
      bars[0].classList.remove('is-on');
      setTimeout(() => bars[0].classList.add('is-on'), 1800);
      // pause while the hero is off screen or the tab is hidden
      let heroVisible = true;
      const sync = () => slides.classList.toggle('is-paused', !heroVisible || document.hidden);
      watch(hero, (v) => { heroVisible = v; sync(); });
      document.addEventListener('visibilitychange', sync);
    }
    // fetch the second photo once the page has loaded; each later one is fetched while the one before it shows
    window.addEventListener('load', () => setTimeout(preloadNext, 600));
  }

  /* ---------- ribbons: two marquees that react to scroll speed ---------- */
  const ribbons = $('.ribbons');
  if (ribbons) {
    const tracks = $$('.rb-track', ribbons).map((el) => ({ el, html: el.innerHTML, dir: Number(el.dataset.dir) || 1, x: 0, period: 0 }));
    const build = () => {
      tracks.forEach((t) => {
        t.el.innerHTML = t.html;
        const set = [...t.el.children];
        const first = set[0];
        const fill = t.el.parentElement.clientWidth;
        // copy the words until the band is covered twice over
        let copies = 0;
        do {
          set.forEach((n) => t.el.appendChild(n.cloneNode(true)));
          copies++;
          t.period = t.el.children[set.length].offsetLeft - first.offsetLeft;
        } while (t.period * copies < fill + t.period && copies < 12);
        t.x = -Math.random() * t.period;
        t.el.style.transform = `translate3d(${t.x}px,0,0)`;
      });
    };
    build();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(build);
    let rw = window.innerWidth;
    window.addEventListener('resize', () => { if (window.innerWidth !== rw) { rw = window.innerWidth; build(); } });

    if (!reduce) {
      let raf = 0;
      let last = 0;
      const tick = (now) => {
        const dt = Math.min(0.05, (now - (last || now)) / 1000);
        last = now;
        ribbonBoost *= Math.pow(0.03, dt); // scroll boost fades out
        const speed = 70 + ribbonBoost;    // px per second
        tracks.forEach((t) => {
          if (!t.period) return;
          t.x -= t.dir * speed * dt;
          t.x = ((t.x % t.period) - t.period) % t.period; // keep it in (-period, 0]
          t.el.style.transform = `translate3d(${t.x.toFixed(2)}px,0,0)`;
        });
        raf = requestAnimationFrame(tick);
      };
      watch(ribbons, (v) => {
        cancelAnimationFrame(raf);
        last = 0;
        if (v) raf = requestAnimationFrame(tick);
      }, '100px');
    }
  }

  /* ---------- endless rows (partner logos, project tags). The HTML holds ONE set; it is copied here until the row is
     covered with a whole set to spare, then moved in px by the exact width of one set: the seam can never show.
     data-loop = speed in px/s, data-dir = 1 (runs left) or -1 (runs right). Scrolling speeds the rows up,
     a pointer on a row eases it almost to a stop so a logo can be clicked. ---------- */
  const loops = $$('[data-loop]').map((el) => ({
    el, box: el.parentElement, html: el.innerHTML, speed: Number(el.dataset.loop) || 40, dir: Number(el.dataset.dir) || 1,
    x: 0, period: 0, k: 1, slow: false, seen: false,
  }));
  if (loops.length) {
    const fit = (t) => {
      const phase = t.period ? t.x / t.period : -Math.random(); // keep the place on refit, random start the first time
      t.el.innerHTML = t.html;
      const set = [...t.el.children];
      t.period = 0;
      if (!set.length) return;
      const room = t.box.clientWidth;
      let sets = 1;
      do {
        set.forEach((n) => {
          const c = n.cloneNode(true);
          c.setAttribute('aria-hidden', 'true');
          if (c.matches('a, button')) c.tabIndex = -1;
          t.el.appendChild(c);
        });
        sets++;
        t.period = t.el.children[set.length].offsetLeft - set[0].offsetLeft;
      } while (t.period > 0 && t.period * (sets - 1) < room + 4 && sets < 40);
      t.x = Math.max(-t.period, Math.min(0, phase * t.period));
      t.el.style.transform = `translate3d(${t.x.toFixed(2)}px,0,0)`;
    };
    const fitAll = () => loops.forEach(fit);
    fitAll();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);
    window.addEventListener('load', fitAll);
    let lw = window.innerWidth;
    window.addEventListener('resize', () => { if (window.innerWidth !== lw) { lw = window.innerWidth; fitAll(); } });

    if (!reduce) {
      let raf = 0;
      let last = 0;
      const tick = (now) => {
        const dt = Math.min(0.05, (now - (last || now)) / 1000);
        last = now;
        loopBoost *= Math.pow(0.04, dt);                    // scroll boost fades out
        const lift = 1 + Math.min(3, loopBoost / 300);
        let any = false;
        loops.forEach((t) => {
          if (!t.seen || !t.period) return;
          any = true;
          t.k += ((t.slow ? 0.12 : 1) - t.k) * Math.min(1, dt * 5); // ease in / out of the hover slow-down
          t.x -= t.dir * t.speed * t.k * lift * dt;
          t.x = ((t.x % t.period) - t.period) % t.period;  // keep it in (-period, 0]
          t.el.style.transform = `translate3d(${t.x.toFixed(2)}px,0,0)`;
        });
        raf = any ? requestAnimationFrame(tick) : 0;
      };
      const wake = () => { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } };
      loops.forEach((t) => {
        watch(t.box, (v) => { t.seen = v; if (v) wake(); }, '80px');
        if (finePointer) {
          t.box.addEventListener('pointerenter', () => { t.slow = true; });
          t.box.addEventListener('pointerleave', () => { t.slow = false; });
        }
      });
    }
  }

  /* ---------- «لبنة بلبنة»: the card's numbers count up while the finished stages fill ---------- */
  const lbCard = $('.lb-card');
  if (lbCard && !reduce && 'IntersectionObserver' in window) {
    const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F');
    const nums = $$('[data-count]', lbCard).map((el) => ({ el, to: Number(el.dataset.count) || 0, final: el.textContent }));
    nums.forEach((n) => { n.el.textContent = '0'; });
    let started = false;
    watch(lbCard, (v) => {
      if (!v || started) return;
      started = true;
      const t0 = performance.now() + 1100;
      const step = (now) => {
        const p = Math.min(1, Math.max(0, (now - t0) / 1500));
        nums.forEach((n) => { n.el.textContent = p < 1 ? fmt(n.to * p) : n.final; });
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, '0px 0px -80px 0px');
  }

  /* ---------- projects: each card leans toward the cursor, with a soft light on it ---------- */
  if (motion) {
    $$('.pj-card').forEach((card) => {
      let raf;
      card.addEventListener('pointermove', (e) => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const r = card.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width;
          const y = (e.clientY - r.top) / r.height;
          card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
          card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
          card.style.setProperty('--ry', `${((x - 0.5) * 5).toFixed(2)}deg`);
          card.style.setProperty('--rx', `${((0.5 - y) * 5).toFixed(2)}deg`);
        });
      });
      card.addEventListener('pointerleave', () => {
        cancelAnimationFrame(raf);
        card.style.removeProperty('--rx');
        card.style.removeProperty('--ry');
      });
    });
  }

  /* ---------- phases: expanding cards that play on their own ---------- */
  const phases = $('.phases');
  if (phases) {
    const cards = $$('.phx', phases);
    const nowEl = $('.ph-now b', phases);
    let active = Math.max(0, cards.findIndex((c) => c.classList.contains('is-active')));
    const setPhase = (n) => {
      n = (n + cards.length) % cards.length;
      if (n === active) return;
      active = n;
      cards.forEach((c, i) => {
        c.classList.toggle('is-active', i === n);
        $('.phx-hit', c).setAttribute('aria-pressed', String(i === n));
      });
      swap(nowEl, pad(n + 1));
    };
    cards.forEach((c, i) => $('.phx-hit', c).addEventListener('click', () => setPhase(i)));
    $('.ph-next', phases).addEventListener('click', () => setPhase(active + 1));
    $('.ph-prev', phases).addEventListener('click', () => setPhase(active - 1));

    if (!reduce) {
      $('.ph-cards', phases).addEventListener('animationend', (e) => {
        if (e.animationName === 'fillBar' && e.target.closest('.phx') === cards[active]) setPhase(active + 1);
      });
      let visible = false;
      const sync = () => phases.classList.toggle('is-paused', !visible || document.hidden);
      sync();
      watch(phases, (v) => { visible = v; sync(); }, '0px 0px -20% 0px');
      document.addEventListener('visibilitychange', sync);
    } else {
      phases.classList.add('is-paused');
    }
  }

  /* ---------- journey: one step opens at a time; its bar fills, then the next opens ----------
     Time per step: --jr-ms in style.css (default 3.4 s). */
  const journey = $('.journey');
  if (journey) {
    const items = $$('.jr-item', journey);
    const icons = $$('.jr-icons .ic3d', journey);
    const dots = $$('.jr-dots i', journey);
    const big = $('.jr-big b', journey);
    const cur = $('.jr-cur', journey);
    let at = 0;
    const open = (n) => {
      n = (n + items.length) % items.length;
      if (n === at) return;
      at = n;
      items.forEach((it, i) => {
        it.classList.toggle('is-on', i === n);
        $('.jr-btn', it).setAttribute('aria-expanded', String(i === n));
      });
      icons.forEach((im, i) => im.classList.toggle('is-on', i === n));
      dots.forEach((d, i) => { d.classList.toggle('is-done', i <= n); d.classList.toggle('is-cur', i === n); });
      swap(big, pad(n + 1));
      swap(cur, pad(n + 1));
    };
    dots[0] && dots[0].classList.add('is-cur');
    items.forEach((it, i) => $('.jr-btn', it).addEventListener('click', () => open(i)));
    if (!reduce) {
      journey.addEventListener('animationend', (e) => {
        if (e.animationName === 'jrFill' && e.target.closest('.jr-item') === items[at]) open(at + 1);
      });
      // pause while off screen or the tab is hidden (hover pauses it in CSS)
      let seen = false;
      const sync = () => journey.classList.toggle('is-paused', !seen || document.hidden);
      sync();
      watch(journey, (v) => { seen = v; sync(); });
      document.addEventListener('visibilitychange', sync);
    }
  }

  /* ---------- team: the project passes from role to role ----------
     The yellow line under the active role fills (it is the timer, --tm-ms in style.css); when it reaches the
     next dot, that role lights up. After the last one the keys light up, then it starts again. Hover pauses it. */
  const team = $('.team');
  if (team) {
    const steps = $$('.tm-step', team);
    const list = $('.tm-steps', team);
    let at = 0;
    let again = 0;
    const set = (n) => {
      clearTimeout(again);
      at = n;
      steps.forEach((s, i) => { s.classList.toggle('is-on', i === n); s.classList.toggle('is-done', i < n); });
      team.classList.toggle('is-end', n >= steps.length);
      list.style.setProperty('--at', Math.min(n, steps.length - 1));
    };
    if (reduce) {
      set(steps.length);               // no movement: every line full, keys lit
    } else {
      list.addEventListener('animationend', (e) => {
        if (!e.animationName.startsWith('tmFill') || !steps[at] || !steps[at].contains(e.target)) return;
        if (at < steps.length - 1) { set(at + 1); return; }
        set(steps.length);
        again = setTimeout(() => set(0), 1800);
      });
      if (motion) steps.forEach((s, i) => s.addEventListener('pointerenter', () => { if (i !== at) set(i); }));
      let seen = false;
      const sync = () => team.classList.toggle('is-paused', !seen || document.hidden);
      sync();
      watch(team, (v) => { seen = v; sync(); });
      document.addEventListener('visibilitychange', sync);
    }
  }

  /* ---------- partners: spotlight carousel ----------
     The centre logo sits on the dark card; the others line up on both sides, smaller. Arrows, dots, swipe,
     and a click on a side card bring it to the centre. It moves on its own every 2.8 s (paused on hover,
     off screen or in a hidden tab). The two endless rows under it are pure CSS. */
  const partners = $('.partners');
  if (partners) {
    const row = $('.pt-row', partners);
    const items = $$('li', row);
    const dots = $$('.pt-dots button', partners);
    const n = items.length;
    const SCALE = [1, 0.8, 0.68, 0.6];
    let cur = 0;
    let timer = 0;
    let seen = false;
    let hover = false;
    const place = () => {
      const cw = Math.min(250, row.clientWidth * 0.46);
      const gap = cw * 0.07;
      row.style.setProperty('--cw', `${cw.toFixed(1)}px`);
      items.forEach((li, i) => {
        let o = (((i - cur) % n) + n) % n;
        if (o > n / 2) o -= n;
        const a = Math.abs(o);
        let x = 0;
        for (let k = 1; k <= a; k += 1) x += (cw * (SCALE[Math.min(k - 1, 3)] + SCALE[Math.min(k, 3)])) / 2 + gap;
        li.style.transform = `translateX(${(-Math.sign(o) * x).toFixed(1)}px) scale(${SCALE[Math.min(a, 3)]})`;
        li.style.zIndex = String(10 - Math.min(a, 9));
        li.classList.toggle('is-center', a === 0);
        li.classList.toggle('is-out', a > 2);
        $('a', li).tabIndex = a > 2 ? -1 : 0;
      });
      dots.forEach((d, i) => { d.classList.toggle('is-on', i === cur); d.setAttribute('aria-current', String(i === cur)); });
    };
    const go = (k) => { cur = ((k % n) + n) % n; place(); };
    const sync = () => {
      partners.classList.toggle('is-paused', !seen || document.hidden);
      clearInterval(timer);
      if (seen && !hover && !document.hidden && !reduce) timer = setInterval(() => go(cur + 1), 2800);
    };
    $('.pt-next', partners).addEventListener('click', () => { go(cur + 1); sync(); });
    $('.pt-prev', partners).addEventListener('click', () => { go(cur - 1); sync(); });
    dots.forEach((d, i) => d.addEventListener('click', () => { go(i); sync(); }));
    items.forEach((li, i) => $('a', li).addEventListener('click', (e) => {
      if (i !== cur) { e.preventDefault(); go(i); sync(); }
    }));
    // swipe (RTL: the next partners wait on the left, so a swipe to the right brings them in)
    let x0 = null;
    row.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') x0 = e.clientX; });
    row.addEventListener('pointerup', (e) => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 40) { go(cur + (dx > 0 ? 1 : -1)); sync(); }
    });
    const stage = $('.pt-stage', partners);
    stage.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { hover = true; sync(); } });
    stage.addEventListener('pointerleave', () => { hover = false; sync(); });
    window.addEventListener('resize', place);
    place();
    watch(partners, (v) => { seen = v; sync(); });
    document.addEventListener('visibilitychange', sync);
  }

  /* ---------- offers «واجهة الشركاء»: tabs by space; the active tab's line fills, then the next space shows by itself.
     A pointer or keyboard focus on the products pauses it; it only runs while the section is on screen. ---------- */
  const offers = $('.offers');
  if (offers && $('.of-tab', offers)) {
    const bar = $('.of-tabs', offers);
    const tabs = $$('.of-tab', offers);
    const grid = $('.of-grid', offers);
    const items = $$('.of-item', grid);
    const body = $('.of-body', offers);
    let at = 0;
    let seen = false;
    let hover = false;
    const show = (n, focus, first) => {
      at = (n + tabs.length) % tabs.length;
      const k = tabs[at].dataset.k;
      tabs.forEach((t) => t.classList.remove('is-on'));
      void bar.offsetWidth; // restart the timer line even when the same tab is picked again
      tabs.forEach((t, i) => {
        const on = i === at;
        t.classList.toggle('is-on', on);
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      let j = 0;
      items.forEach((li) => {
        const on = k === 'all' ? li.dataset.pick === '1' : li.dataset.k === k;
        li.hidden = !on;
        if (on) li.style.setProperty('--j', String(j++));
      });
      if (!first) { grid.classList.remove('is-swap'); void grid.offsetWidth; grid.classList.add('is-swap'); }
      // keep the active tab visible inside the scrolling tab bar (phones) without moving the page
      const r = tabs[at].getBoundingClientRect();
      const b = bar.getBoundingClientRect();
      if (r.left < b.left || r.right > b.right) {
        bar.scrollBy({ left: r.left < b.left ? r.left - b.left - 12 : r.right - b.right + 12, behavior: reduce ? 'auto' : 'smooth' });
      }
      if (focus) tabs[at].focus();
    };
    const sync = () => offers.classList.toggle('is-paused', reduce || !seen || hover || document.hidden);
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => show(i));
      t.addEventListener('keydown', (e) => {
        const step = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? -1 : 0; // RTL: left = next
        if (step) { e.preventDefault(); show(at + step, true); }
      });
    });
    bar.addEventListener('animationend', (e) => { if (e.animationName === 'ofFill' && !reduce) show(at + 1); });
    body.addEventListener('pointerenter', () => { hover = true; sync(); });
    body.addEventListener('pointerleave', () => { hover = false; sync(); });
    body.addEventListener('focusin', () => { hover = true; sync(); });
    body.addEventListener('focusout', () => { hover = false; sync(); });
    offers.classList.add('is-paused');
    show(0, false, true);
    watch(offers, (v) => { seen = v; sync(); }, '-20% 0px');
    document.addEventListener('visibilitychange', sync);
  }

  /* ---------- call band: the engineer rises onto his disc; he and the floating icons follow the cursor a little ---------- */
  const ctaBand = $('.cta-band');
  const ctaStage = $('.cta-stage');
  if (ctaBand && ctaStage) {
    watch(ctaStage, (v) => { if (v) ctaBand.classList.add('is-on'); }, '0px 0px -80px 0px');
    if (motion) {
      let raf = 0;
      ctaBand.addEventListener('pointermove', (e) => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          const r = ctaBand.getBoundingClientRect();
          ctaStage.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
          ctaStage.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
        });
      });
      ctaBand.addEventListener('pointerleave', () => { ctaStage.style.setProperty('--px', '0'); ctaStage.style.setProperty('--py', '0'); });
    }
  }

  /* ---------- start page (commencer.html): the 7 "how it goes" steps light up one after the other ---------- */
  const tl = $('.st-tl');
  if (tl) {
    const steps = $$('li', tl);
    const dotMid = (li) => { const d = $('.st-n', li); return d.offsetTop + d.offsetHeight / 2; };
    let at = 0;
    let timer = 0;
    let seen = false;
    let hover = false;
    const light = (n) => {
      at = (n + steps.length) % steps.length;
      steps.forEach((li, i) => { li.classList.toggle('is-on', i === at); li.classList.toggle('is-done', i < at); });
      tl.style.setProperty('--top', `${dotMid(steps[0])}px`);
      tl.style.setProperty('--end', `${dotMid(steps[steps.length - 1])}px`);
      tl.style.setProperty('--fill', `${dotMid(steps[at])}px`);
    };
    const sync = () => {
      clearInterval(timer);
      if (seen && !hover && !document.hidden && !reduce) timer = setInterval(() => light(at + 1), 2600);
    };
    light(0);
    if (finePointer) steps.forEach((li, i) => li.addEventListener('pointerenter', () => light(i)));
    tl.addEventListener('pointerenter', () => { hover = true; sync(); });
    tl.addEventListener('pointerleave', () => { hover = false; sync(); });
    window.addEventListener('resize', () => light(at));
    watch(tl, (v) => { seen = v; sync(); });
    document.addEventListener('visibilitychange', sync);
  }

  /* ---------- magnetic buttons ---------- */
  if (motion) {
    $$('.magnetic').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        el.style.translate = `${(dx * 0.18).toFixed(1)}px ${(dy * 0.3).toFixed(1)}px`;
      });
      el.addEventListener('pointerleave', () => { el.style.translate = ''; });
    });
  }

  /* ---------- reveal on scroll (sections + single items) ---------- */
  const targets = $$('[data-animate], [data-reveal]');
  if ('IntersectionObserver' in window && !reduce) {
    root.classList.add('anim-ready');
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    targets.forEach((el) => io.observe(el));
  }

  /* ---------- footer: yellow light follows the cursor over the big wordmark ---------- */
  const word = $('.ft-word-in');
  if (motion && word) {
    let raf;
    $('.site-footer').addEventListener('pointermove', (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = word.getBoundingClientRect();
        word.style.setProperty('--fx', `${Math.round(e.clientX - r.left)}px`);
        word.style.setProperty('--fy', `${Math.round(e.clientY - r.top)}px`);
      });
    });
  }

  /* ---------- footer: copy the phone number or the email ---------- */
  $$('.fc-copy').forEach((btn) => {
    const label = $('span', btn);
    const text = label.textContent;
    let back = 0;
    btn.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(btn.dataset.copy); } catch (err) { return; }
      btn.classList.add('is-done');
      label.textContent = 'تنسخ';
      clearTimeout(back);
      back = setTimeout(() => { btn.classList.remove('is-done'); label.textContent = text; }, 1800);
    });
  });

  /* ---------- footer year ---------- */
  $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
})();

/* ---------- the sheet («ورقة»): a side trip opens over the page instead of leaving it.
   Side panel on wide screens, bottom sheet on phones. The page behind keeps everything the client typed.
   - On a flow page (simulateur, devis, commencer, choix, brique-par-brique), a link in the content to a
     side page (partners, a partner, choix, realisations, publicite, brique-par-brique) opens here.
   - Anywhere: [data-peek] on a link or an ancestor forces it; [data-no-peek] keeps the normal page change.
   - Pages shown inside load with ?embed=1: header, footer and the to-top button hide (html.is-embed).
   - Page scripts can show their own content: window.ALB_SHEET.open({ kicker, title, node }). ---------- */
(() => {
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SIDE = /(?:^|\/)(partenaires|partenaire|choix|realisations|publicite|brique-par-brique|presentation|etapes|conditions|confidentialite)\.html$/;
  const FLOW = /(?:^|\/)(simulateur|devis|commencer|choix|brique-par-brique)\.html$/;
  const TOP = /(?:^|\/)(index|commencer|simulateur|devis)\.html$/; // inside the sheet, these leave it
  const params = new URLSearchParams(location.search);
  const embedded = params.get('embed') === '1' && window.parent !== window;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cleanTitle = (t) => (t || '').replace(/\s*—\s*اللّبنة للبناء والإعمار\s*$/, '').trim();
  const sameOrigin = (u) => u.origin === location.origin;

  /* ----- inside the sheet: hide the site chrome, keep every move inside the sheet (or say clearly when it leaves) ----- */
  if (embedded) {
    root.classList.add('is-embed');
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const raw = a.getAttribute('href');
      if (raw.startsWith('#')) { // in-page jump: scroll, but add no history step
        const to = raw.length > 1 && document.getElementById(decodeURIComponent(raw.slice(1)));
        e.preventDefault();
        if (to) to.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
        return;
      }
      const url = new URL(a.href, location.href);
      if (!/^https?:$/.test(url.protocol)) return; // tel:, mailto:
      if (!sameOrigin(url)) { a.target = '_blank'; a.rel = 'noopener'; return; }
      // a link back to the page under the sheet (e.g. «ارجع لتقديرك», «كمّل مشروعك») closes the sheet;
      // the page under it then moves to the step the link names (?etape=send), see 'alb-sheet-to' below
      let under = '';
      try { under = window.parent.location.pathname; } catch (err) { /* not ours */ }
      if (url.pathname === under) { e.preventDefault(); window.parent.postMessage({ alb: 'sheet-close', to: url.search }, location.origin); return; }
      if (TOP.test(url.pathname)) { a.target = '_top'; return; }
      url.searchParams.set('embed', '1');
      a.href = url.href;
    }, true);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') window.parent.postMessage({ alb: 'sheet-close' }, location.origin);
    });
    window.ALB_SHEET = null; // no sheet inside a sheet
    return;
  }

  /* ----- the sheet itself ----- */
  let el = null;
  let views = [];       // [{ kind: 'inline', kicker, title, node } | { kind: 'frame', url, stack: [] }]
  let pushed = false;   // a history step was added on open (the phone's back button closes the sheet)
  let opener = null;
  let open = false;

  const build = () => {
    el = document.createElement('div');
    el.className = 'sheet';
    el.hidden = true;
    el.innerHTML = `
      <div class="sheet-scrim" data-sheet-x></div>
      <section class="sheet-panel" role="dialog" aria-modal="true" aria-labelledby="sheet-title">
        <header class="sheet-bar">
          <span class="sheet-grab" aria-hidden="true"></span>
          <button class="sheet-btn sheet-back" type="button" aria-label="رجوع" data-sheet-back hidden><svg class="i" aria-hidden="true"><use href="#i-arrow"/></svg></button>
          <div class="sheet-ttl"><small data-sheet-kicker></small><b id="sheet-title" data-sheet-title></b></div>
          <a class="sheet-full" href="#" target="_blank" rel="noopener" data-sheet-full hidden><span>افتحها وحدها</span><svg class="i" aria-hidden="true"><use href="#i-external"/></svg></a>
          <button class="sheet-btn sheet-x" type="button" aria-label="سكّر" data-sheet-x><svg class="i" aria-hidden="true"><use href="#i-close"/></svg></button>
        </header>
        <div class="sheet-body" data-sheet-body></div>
        <p class="sheet-keep" data-sheet-keep hidden><span class="sheet-keep-dot" aria-hidden="true"></span>خدمتك محفوظة وراء الورقة: سكّرها وكمّل من وين وقفت.</p>
      </section>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-sheet-x]')) close();
      else if (e.target.closest('[data-sheet-back]')) back();
    });
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key !== 'Tab') return;
      const f = [...el.querySelectorAll('button:not([hidden]), a[href]:not([hidden]), input, select, textarea, iframe, [tabindex]:not([tabindex="-1"])')]
        .filter((n) => n.offsetParent !== null);
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    /* phones: drag the bar down to close */
    const bar = el.querySelector('.sheet-bar');
    const panel = el.querySelector('.sheet-panel');
    let y0 = null;
    let dy = 0;
    bar.addEventListener('pointerdown', (e) => {
      if (!window.matchMedia('(max-width: 760px)').matches || e.target.closest('button, a')) return;
      y0 = e.clientY; dy = 0;
      bar.setPointerCapture(e.pointerId);
      panel.classList.add('is-drag');
    });
    bar.addEventListener('pointermove', (e) => {
      if (y0 === null) return;
      dy = Math.max(0, e.clientY - y0);
      panel.style.transform = `translateY(${dy}px)`;
    });
    const end = () => {
      if (y0 === null) return;
      y0 = null;
      panel.classList.remove('is-drag');
      panel.style.transform = '';
      if (dy > 110) close();
    };
    bar.addEventListener('pointerup', end);
    bar.addEventListener('pointercancel', end);
  };

  const $ = (s) => el.querySelector(s);
  const current = () => views[views.length - 1];

  const frameUrl = (href) => {
    const u = new URL(href, location.href);
    u.searchParams.set('embed', '1');
    return u.href;
  };
  const plainUrl = (href) => {
    const u = new URL(href, location.href);
    u.searchParams.delete('embed');
    return u.href;
  };

  const paintBar = () => {
    const v = current();
    const frame = v.kind === 'frame';
    $('[data-sheet-kicker]').textContent = v.kicker || (frame ? 'تتفرّج بلا ما تخرج' : '');
    $('[data-sheet-title]').textContent = v.title || '';
    const full = $('[data-sheet-full]');
    full.hidden = !frame;
    if (frame) full.href = plainUrl(v.stack[v.stack.length - 1] || v.url);
    $('[data-sheet-back]').hidden = !(views.length > 1 || (frame && v.stack.length > 1));
    $('[data-sheet-keep]').hidden = !frame || !FLOW.test(location.pathname);
    el.querySelector('.sheet-panel').classList.toggle('sheet-panel--wide', frame);
  };

  const render = () => {
    const v = current();
    const body = $('[data-sheet-body]');
    body.replaceChildren();
    body.scrollTop = 0;
    if (v.kind === 'inline') {
      body.classList.remove('is-frame');
      body.appendChild(v.node);
      paintBar();
      return;
    }
    body.classList.add('is-frame', 'is-loading');
    body.insertAdjacentHTML('beforeend', `<div class="sheet-load" aria-hidden="true"><span class="sheet-bricks"><i></i><i></i><i></i></span><small>نحلّو الصفحة…</small></div>`);
    const f = document.createElement('iframe');
    f.className = 'sheet-frame';
    f.title = 'صفحة داخل الورقة';
    v.stack = [];
    f.addEventListener('load', () => {
      let href = '';
      try { href = f.contentWindow.location.href; } catch (err) { href = v.url; }
      if (href === 'about:blank') return;
      const s = v.stack;
      if (s.length > 1 && s[s.length - 2] === href) s.pop(); else if (s[s.length - 1] !== href) s.push(href);
      try {
        v.title = cleanTitle(f.contentDocument.title);
        f.contentDocument.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
      } catch (err) { /* another site: nothing to read */ }
      body.classList.remove('is-loading');
      paintBar();
    });
    f.src = frameUrl(v.url);
    body.appendChild(f);
    paintBar();
  };

  const show = () => {
    if (open) return;
    open = true;
    el.hidden = false;
    root.classList.add('sheet-on');
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('is-open')));
    if (!pushed) { history.pushState({ albSheet: 1 }, ''); pushed = true; }
    setTimeout(() => $('.sheet-x').focus({ preventScroll: true }), 60);
  };

  const teardown = () => {
    if (!open) return;
    open = false;
    el.classList.remove('is-open');
    root.classList.remove('sheet-on');
    const body = $('[data-sheet-body]');
    const done = () => { if (!open) { el.hidden = true; body.replaceChildren(); } };
    // drop the iframe at once: its history steps go with it
    const f = body.querySelector('iframe');
    if (f) f.remove();
    if (reduce) done(); else setTimeout(done, 420);
    views = [];
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
    opener = null;
  };

  function close() {
    if (!open) return;
    teardown();
    if (pushed) { pushed = false; history.back(); }
  }

  function back() {
    const v = current();
    if (v && v.kind === 'frame' && v.stack.length > 1) {
      const f = $('iframe');
      try { f.contentWindow.history.back(); return; } catch (err) { /* fall through */ }
    }
    if (views.length > 1) { views.pop(); render(); } else close();
  }

  window.addEventListener('popstate', () => {
    if (open && pushed) { pushed = false; teardown(); }
  });
  window.addEventListener('message', (e) => {
    if (e.origin !== location.origin || !e.data || e.data.alb !== 'sheet-close') return;
    const to = typeof e.data.to === 'string' ? e.data.to : null;
    const wasPushed = pushed;
    close();
    if (to == null || to === location.search) return;
    // the page may move there itself (wizard.js: same project → that step, no reload); otherwise load it
    const land = () => {
      if (window.dispatchEvent(new CustomEvent('alb-sheet-to', { detail: to, cancelable: true }))) location.assign(location.pathname + to);
    };
    if (wasPushed) window.addEventListener('popstate', land, { once: true }); else land();
  });

  const api = {
    /* open({ kicker, title, node }) or open({ url }) — replaces whatever the sheet shows */
    open(view, from) {
      if (!el) build();
      if (from) opener = from; else if (!open) opener = document.activeElement;
      views = [view.url ? { kind: 'frame', url: view.url, stack: [] } : { kind: 'inline', ...view }];
      render();
      show();
    },
    /* push a view on top (the back arrow returns to the one under it) */
    push(view) {
      if (!open) { api.open(view); return; }
      views.push(view.url ? { kind: 'frame', url: view.url, stack: [] } : { kind: 'inline', ...view });
      render();
    },
    /* swap the top inline view's content (e.g. next / previous stage) */
    replace(view) {
      if (!open) { api.open(view); return; }
      views[views.length - 1] = { kind: 'inline', ...view };
      render();
    },
    close,
    get isOpen() { return open; },
  };
  window.ALB_SHEET = api;
  // a reload while the sheet was open leaves our history step behind: drop it
  if (history.state && history.state.albSheet) history.replaceState(null, '');

  /* ----- which links open in the sheet ----- */
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download') || a.closest('[data-no-peek]')) return;
    const url = new URL(a.href, location.href);
    if (!sameOrigin(url) || !SIDE.test(url.pathname) || url.pathname === location.pathname) return;
    const forced = a.closest('[data-peek]');
    const inSheet = el && el.contains(a);
    if (!forced && !inSheet && (!FLOW.test(location.pathname) || a.closest('.site-header, .site-footer'))) return;
    e.preventDefault();
    if (inSheet) api.push({ url: url.href }); else api.open({ url: url.href }, a);
  });
})();

/* ---------- homepage «كيفاش يعمل البرنامج؟» (.hw): three steps drive one live example on a small screen.
   While the section is on screen the steps play on their own (a yellow ring times each one; hover or focus pauses it);
   once you pick a step yourself, it stays on that step. ---------- */
(() => {
  const hw = document.querySelector('[data-hw]');
  if (!hw) return;
  const tabs = [...hw.querySelectorAll('[data-hw-tab]')];
  const views = [...hw.querySelectorAll('[data-hw-view]')];
  const screen = hw.querySelector('[data-hw-screen]');
  const costEl = hw.querySelector('[data-hw-cost]');
  const leftEl = hw.querySelector('[data-hw-left]');
  const doneEl = hw.querySelector('[data-hw-done]');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tabsBox = hw.querySelector('.hw-tabs');

  // the yellow line along the thread, and (tablets and phones) the white card that glides to the chosen step
  const thread = document.createElement('span');
  thread.className = 'hw-thread';
  thread.setAttribute('aria-hidden', 'true');
  thread.append(document.createElement('i'));
  const glide = document.createElement('span');
  glide.className = 'hw-glide';
  glide.setAttribute('aria-hidden', 'true');
  tabsBox.prepend(thread, glide);
  hw.classList.add('has-glide');
  const place = () => {
    const k = Math.max(cur, 0);
    const t = tabs[k];
    tabsBox.style.setProperty('--gx', `${t.offsetLeft}px`);
    tabsBox.style.setProperty('--gy', `${t.offsetTop}px`);
    tabsBox.style.setProperty('--gw', `${t.offsetWidth}px`);
    tabsBox.style.setProperty('--gh', `${t.offsetHeight}px`);
    tabsBox.style.setProperty('--p', k / (tabs.length - 1));
  };
  const nb = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202F');
  let cur = -1;
  let timers = [];
  let auto = !reduce;
  let seen = false;
  let visible = false;
  let held = false;

  const count = (el, from, to, ms) => {
    if (!el) return;
    const run = {};
    el.hwRun = run;
    if (reduce) { el.textContent = nb(to); return; }
    const t0 = performance.now();
    const step = (t) => {
      if (el.hwRun !== run) return;
      const p = Math.min(1, (t - t0) / ms);
      el.textContent = nb(from + (to - from) * (1 - (1 - p) ** 3));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const setDone = (n, bump) => {
    doneEl.textContent = n;
    const box = doneEl.closest('.hw-done');
    box.classList.remove('is-bump');
    if (bump && !reduce) { void box.offsetWidth; box.classList.add('is-bump'); }
  };

  const show = (k, focus) => {
    if (k === cur) return;
    cur = k;
    timers.forEach(clearTimeout);
    timers = [];
    tabs.forEach((t, i) => {
      const on = i === k;
      t.classList.toggle('is-on', on);
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
    });
    views.forEach((v, i) => v.classList.toggle('is-on', i === k));
    screen.dataset.step = k;
    screen.setAttribute('aria-labelledby', tabs[k].id);
    screen.classList.remove('is-paid');
    leftEl.hwRun = null;
    leftEl.textContent = nb(6060);
    setDone(4);
    place();
    if (k === 1) count(costEl, 0, 6900, 400);
    if (k === 2) {
      timers.push(setTimeout(() => {
        screen.classList.add('is-paid');
        count(leftEl, 6060, 6900, 300);
        setDone(5, true);
      }, reduce ? 0 : 420)); // right after the first beat (≈.36s) ends
    }
    if (focus) tabs[k].focus();
  };

  place();
  if ('ResizeObserver' in window) new ResizeObserver(place).observe(tabsBox);
  document.fonts?.ready.then(place);

  const sync = () => hw.classList.toggle('is-run', auto && visible && !held);
  const stopAuto = () => { auto = false; hw.classList.remove('is-auto', 'is-run'); };
  if (auto) hw.classList.add('is-auto');

  // the ring of the chosen step ran out: next step (and round again)
  hw.addEventListener('animationend', (e) => {
    if (e.animationName !== 'hwRing' || !auto) return;
    show((cur + 1) % tabs.length);
  });

  tabs.forEach((t, i) => t.addEventListener('click', () => { stopAuto(); show(i); }));
  hw.querySelector('[role="tablist"]').addEventListener('keydown', (e) => {
    const rtl = getComputedStyle(hw).direction === 'rtl';
    const moves = { ArrowLeft: rtl ? 1 : -1, ArrowRight: rtl ? -1 : 1, ArrowDown: 1, ArrowUp: -1 };
    let k = null;
    if (e.key in moves) k = (cur + moves[e.key] + tabs.length) % tabs.length;
    else if (e.key === 'Home') k = 0;
    else if (e.key === 'End') k = tabs.length - 1;
    if (k === null) return;
    e.preventDefault();
    stopAuto();
    show(k, true);
  });

  // pause while the pointer or focus is inside
  hw.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { held = true; sync(); } });
  hw.addEventListener('pointerleave', () => { held = false; sync(); });
  hw.addEventListener('focusin', () => { held = true; sync(); });
  hw.addEventListener('focusout', (e) => { if (!hw.contains(e.relatedTarget)) { held = false; sync(); } });

  if (!('IntersectionObserver' in window)) { show(0); return; }
  // start fresh the first time it comes on screen, so the first view plays in front of you
  views[0].classList.remove('is-on');
  new IntersectionObserver(([en]) => {
    visible = en.isIntersecting;
    if (visible && !seen) { seen = true; show(0); }
    sync();
  }, { threshold: 0.35 }).observe(hw);
})();
