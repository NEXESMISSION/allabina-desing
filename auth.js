/* =========================================================
   Al Labina — sign in (connexion.html) and sign up (inscription.html)
   Front end only for now: every "send" waits a moment, then moves on.
   The spots to wire to the real API are marked  API:
   The art beside the form follows the typing:
   - sign in: the little site on its plot lights up and the ring fills, the key flies in and turns on success;
   - sign up: the client card prints your name, one AI brick drops into its wall per finished field,
     and the SMS stamp lands when the code is right.
   ========================================================= */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const stage = $('[data-stage]');
  if (!stage) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const touch = matchMedia('(hover: none)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, reduce ? Math.min(ms, 300) : ms));
  const S = { flow: document.body.dataset.auth === 'signup' ? 'signup' : 'login', phone: '', name: '' };
  const PRO = document.body.dataset.auth === 'signup' && new URLSearchParams(location.search).get('as') === 'pro'; // a company sign-up
  const trail = []; // the views we came from, for the back buttons

  /* ---------- numbers, phones, e-mails ---------- */
  const digits = (v) => String(v || '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, '');
  const local = (v) => {
    let d = digits(v);
    if (d.length > 8 && d.startsWith('00216')) d = d.slice(5);
    else if (d.length > 8 && d.startsWith('216')) d = d.slice(3);
    return d.slice(0, 8);
  };
  const fmtTel = (d) => [d.slice(0, 2), d.slice(2, 5), d.slice(5, 8)].filter(Boolean).join(' ');
  const okTel = (d) => /^[2-9]\d{7}$/.test(d);
  const okMail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v).trim());
  const fieldOf = (el) => el && el.closest('.ax-f');

  /* ---------- errors under a field ---------- */
  function bad(el, msg) {
    const f = fieldOf(el);
    if (!f) return;
    const out = $('.ax-err > span', f);
    f.classList.toggle('is-bad', !!msg);
    if (out) out.textContent = msg || '';
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (msg) { f.classList.remove('is-shake'); void f.offsetWidth; f.classList.add('is-shake'); }
  }
  const clearOn = (e) => { const f = fieldOf(e.target); if (f && f.classList.contains('is-bad')) bad(e.target, ''); };
  stage.addEventListener('input', clearOn);
  stage.addEventListener('change', clearOn);
  stage.addEventListener('animationend', (e) => { if (e.animationName === 'axShake') fieldOf(e.target)?.classList.remove('is-shake'); });

  /* ---------- phone fields: digits only, shown as 20 123 456 ---------- */
  $$('[data-tel]').forEach((inp) => {
    inp.addEventListener('input', () => {
      const pos = inp.selectionStart == null ? inp.value.length : inp.selectionStart;
      const before = Math.min(8, digits(inp.value.slice(0, pos)).length);
      const d = local(inp.value);
      inp.value = fmtTel(d);
      if (document.activeElement === inp) {
        let p = 0;
        let n = 0;
        const keep = Math.min(before, d.length);
        while (p < inp.value.length && n < keep) { if (/\d/.test(inp.value[p])) n++; p++; }
        try { inp.setSelectionRange(p, p); } catch (_) { /* some types refuse */ }
      }
      fieldOf(inp)?.classList.toggle('is-ok', okTel(d));
    });
  });
  $$('[data-mail]').forEach((inp) => inp.addEventListener('input', () => fieldOf(inp)?.classList.toggle('is-ok', okMail(inp.value))));
  $$('[data-namein]').forEach((inp) => inp.addEventListener('input', () => fieldOf(inp)?.classList.toggle('is-ok', inp.value.trim().length >= 2)));

  /* ---------- show / hide the password, Caps Lock warning ---------- */
  $$('[data-eye]').forEach((b) => b.addEventListener('click', () => {
    const inp = $('input', b.closest('.ax-box'));
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    b.setAttribute('aria-pressed', String(show));
    b.setAttribute('aria-label', show ? 'خبّي كلمة السرّ' : 'ورّي كلمة السرّ');
    inp.focus({ preventScroll: true });
    try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (_) { /* ignore */ }
  }));
  $$('.ax-box input[autocomplete$="password"]').forEach((inp) => {
    const hint = $('[data-caps]', fieldOf(inp));
    if (!hint) return;
    const check = (e) => { if (e.getModifierState) hint.hidden = !e.getModifierState('CapsLock'); };
    inp.addEventListener('keydown', check);
    inp.addEventListener('keyup', check);
    inp.addEventListener('blur', () => { hint.hidden = true; });
  });

  /* ---------- password strength ---------- */
  const strength = (p) => {
    if (!p) return 0;
    let s = 0;
    if (p.length >= 8) s++;
    if (/\d/.test(p) && /[^\d\s]/.test(p)) s++;
    if ((/[A-Z]/.test(p) && /[a-z]/.test(p)) || /[^\w\s؀-ۿ]/.test(p)) s++;
    if (p.length >= 12) s++;
    return Math.max(1, s);
  };
  const WORDS = ['', 'ضعيفة', 'متوسطة', 'مليحة', 'قويّة'];
  const RULES = { len: (p) => p.length >= 8, num: (p) => /\d/.test(p), abc: (p) => /[^\d\s]/.test(p) };
  $$('[data-strength]').forEach((inp) => {
    const f = fieldOf(inp);
    const bars = $('.ax-bars', f);
    const word = $('[data-meter-t]', f);
    const paint = () => {
      const p = inp.value;
      const s = strength(p);
      if (bars) bars.dataset.s = s;
      if (word) word.textContent = WORDS[s];
      $$('[data-rule]', f).forEach((li) => li.classList.toggle('is-ok', RULES[li.dataset.rule](p)));
    };
    inp.addEventListener('input', paint);
    paint();
  });

  /* ---------- phone or e-mail (sign in) ---------- */
  const setBy = (m) => $$('[data-by]', stage).forEach((box) => {
    const on = box.dataset.by === m;
    box.hidden = !on;
    $$('input', box).forEach((i) => { i.disabled = !on; });
  });
  $$('.ax-seg input').forEach((r) => r.addEventListener('change', () => {
    setBy(r.value);
    const box = $(`[data-by="${r.value}"] input`, stage);
    if (box && !touch) box.focus({ preventScroll: true });
    art.read();
  }));
  const by0 = $('.ax-seg input:checked');
  if (by0) setBy(by0.value);

  /* ---------- "add an e-mail" (sign up) ---------- */
  const more = $('[data-more]');
  more?.addEventListener('click', () => {
    const box = document.getElementById(more.getAttribute('aria-controls'));
    if (!box) return;
    const open = box.hidden;
    box.hidden = !open;
    more.setAttribute('aria-expanded', String(open));
    if (open) { box.classList.remove('is-in'); void box.offsetWidth; box.classList.add('is-in'); $('input', box)?.focus(); }
  });

  /* ---------- views ---------- */
  const views = $$('[data-view]', stage);
  const stepper = $('[data-steps]');
  const curView = () => views.find((v) => !v.hidden);
  function setStep(n) {
    if (!stepper) return;
    $$('li', stepper).forEach((li, i) => {
      li.classList.toggle('is-done', i < n - 1);
      li.classList.toggle('is-on', i === n - 1);
      if (i === n - 1) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
  }
  function enter(v) {
    [...v.children].forEach((c, i) => c.style.setProperty('--k', i));
    $$('.ax-form > *', v).forEach((c, i) => c.style.setProperty('--k', i + 3));
    v.classList.remove('is-in'); void v.offsetWidth; v.classList.add('is-in');
  }
  function show(name, back = false) {
    const cur = curView();
    const next = views.find((v) => v.dataset.view === name);
    if (!next || cur === next) return;
    if ('root' in next.dataset) trail.length = 0;
    else if (!back && cur) trail.push(cur.dataset.view);
    const go = () => {
      if (cur) { cur.hidden = true; cur.classList.remove('is-out', 'is-in'); }
      next.hidden = false;
      next.style.setProperty('--dir', back ? -1 : 1);
      enter(next);
      $$('[data-nameout]').forEach((o) => { o.textContent = S.name; });
      if (stepper) setStep({ code: 2, done: 3 }[name] || 1);
      const top = stage.getBoundingClientRect().top;
      if (top < 0) window.scrollTo({ top: Math.max(0, scrollY + top - 90), behavior: reduce ? 'auto' : 'smooth' });
      const auto = $('[data-autofocus]', next);
      if (auto && (!touch || auto.dataset.autofocus === 'always')) auto.focus({ preventScroll: true });
      else $('.ax-h', next)?.focus({ preventScroll: true });
      art.view(name);
    };
    if (cur && !reduce) { cur.style.setProperty('--dir', back ? -1 : 1); cur.classList.add('is-out'); setTimeout(go, 170); } else go();
  }
  stage.addEventListener('click', (e) => {
    const g = e.target.closest('[data-go]');
    if (g) { e.preventDefault(); show(g.dataset.go); return; }
    const b = e.target.closest('[data-back]');
    if (b) { e.preventDefault(); show(trail.pop() || views[0].dataset.view, true); }
  });

  /* ---------- the SMS code boxes ---------- */
  const otp = $('[data-otp]');
  const boxes = otp ? $$('input', otp) : [];
  const code = () => boxes.map((b) => b.value).join('');
  const mark = (b) => b.classList.toggle('is-filled', !!b.value);
  function full() {
    if (!otp) return;
    art.read();
    if (code().length === 6) {
      otp.classList.add('is-done');
      clearTimeout(otp.t);
      otp.t = setTimeout(() => { const f = otp.closest('form'); if (f && !f.dataset.busy) f.requestSubmit(); }, 420);
    } else { otp.classList.remove('is-done'); clearTimeout(otp.t); }
  }
  function fill(from, str) {
    let i = from;
    digits(str).split('').forEach((d) => { if (i < 6) { boxes[i].value = d; i++; } });
    boxes.forEach(mark);
    boxes[Math.min(i, 5)].focus();
    full();
  }
  function otpReset() {
    boxes.forEach((b) => { b.value = ''; mark(b); });
    if (otp) { otp.classList.remove('is-done'); clearTimeout(otp.t); bad(boxes[0], ''); }
  }
  boxes.forEach((b, i) => {
    b.addEventListener('input', (e) => {
      let v = digits(b.value);
      if (v.length > 1 && e.inputType === 'insertText') v = v.slice(-1);
      if (v.length > 1) { fill(v.length >= 6 ? 0 : i, v); return; }
      b.value = v;
      mark(b);
      if (v && i < 5) boxes[i + 1].focus();
      full();
    });
    b.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !b.value && i > 0) { e.preventDefault(); boxes[i - 1].value = ''; mark(boxes[i - 1]); boxes[i - 1].focus(); full(); }
      else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); boxes[i - 1].focus(); }
      else if (e.key === 'ArrowRight' && i < 5) { e.preventDefault(); boxes[i + 1].focus(); }
    });
    b.addEventListener('paste', (e) => {
      e.preventDefault();
      const t = digits((e.clipboardData || window.clipboardData).getData('text'));
      if (t) fill(t.length >= 6 ? 0 : i, t);
    });
    b.addEventListener('focus', () => setTimeout(() => b.select(), 0));
  });

  /* resend, with a countdown */
  const rs = $('[data-resend]');
  let tick = 0;
  function countdown(sec = 45) {
    if (!rs) return;
    clearInterval(tick);
    let t = sec;
    const paint = () => {
      rs.disabled = t > 0;
      rs.innerHTML = t > 0 ? `عاود ابعثو بعد <span dir="ltr">${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}</span>` : 'عاود ابعثو';
    };
    paint();
    tick = setInterval(() => { t--; paint(); if (t <= 0) clearInterval(tick); }, 1000);
  }
  rs?.addEventListener('click', () => {
    otpReset();
    toast('بعثنالك كود جديد.');
    countdown();
    boxes[0]?.focus();
    /* API: send the code again to S.phone */
  });
  function toCode() {
    $$('[data-phoneout]').forEach((o) => { o.textContent = `+216 ${fmtTel(S.phone)}`; });
    otpReset();
    show('code');
    countdown();
  }

  /* ---------- toast ---------- */
  const toastEl = $('.ax-toast');
  function toast(msg) {
    if (!toastEl) return;
    $('span', toastEl).textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastEl.t);
    toastEl.t = setTimeout(() => toastEl.classList.remove('is-on'), 3200);
  }

  /* =========================================================
     The art beside the form
     ========================================================= */
  const art = (() => {
    const site = $('[data-art="site"]');
    const card = $('[data-art="badge"]');
    const noop = { read() {}, view() {}, busy() {}, done() {} };
    if (!site && !card) return noop;

    /* pointer parallax: layers with data-depth drift against the pointer */
    const panel = site || card;
    const layers = $$('[data-depth]', panel);
    const tilt = $('[data-tilt]', panel);
    if (!reduce && !touch) {
      let raf = 0;
      let mx = 0;
      let my = 0;
      const paint = () => {
        raf = 0;
        layers.forEach((l) => {
          const k = Number(l.dataset.depth) || 0;
          l.style.translate = `${(-mx * k * 18).toFixed(1)}px ${(-my * k * 14).toFixed(1)}px`;
        });
        if (tilt) { tilt.style.setProperty('--ry', `${(mx * 12).toFixed(2)}deg`); tilt.style.setProperty('--rx', `${(-my * 9).toFixed(2)}deg`); }
      };
      panel.addEventListener('pointermove', (e) => {
        const r = panel.getBoundingClientRect();
        mx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2));
        my = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2));
        if (!raf) raf = requestAnimationFrame(paint);
      });
      panel.addEventListener('pointerleave', () => { mx = 0; my = 0; if (!raf) raf = requestAnimationFrame(paint); });
    }

    /* ---------- sign in: the site on its plot ---------- */
    if (site) {
      const said = $('[data-site-t]', site);
      let last = '';
      const say = (t) => {
        if (!said || t === last) return;
        last = t;
        said.textContent = t;
        said.classList.remove('is-swap'); void said.offsetWidth; said.classList.add('is-swap');
      };
      const set = (p, msg) => {
        const v = Math.max(0, Math.min(1, p));
        site.style.setProperty('--p', v.toFixed(3));
        site.classList.toggle('has-p', v > 0.001);
        site.classList.toggle('is-ready', v >= 0.999);
        $$('.st-chip', site).forEach((c, i) => c.classList.toggle('is-on', v >= [0.3, 0.62, 0.999][i]));
        const f = $('form', curView() || stage);
        if (f) f.classList.toggle('is-ready', v >= 0.999);
        if (msg) say(msg);
      };
      const read = () => {
        const v = curView();
        if (!v || site.classList.contains('is-open')) return;
        const name = v.dataset.view;
        const E = $('form', v)?.elements;
        if (name === 'login' && E) {
          const byMail = E.by && E.by.value === 'mail';
          const id = byMail
            ? (okMail(E.email.value) ? 1 : Math.min(0.85, E.email.value.trim().length / 16))
            : (okTel(local(E.phone.value)) ? 1 : Math.min(0.85, local(E.phone.value).length / 8));
          const pw = Math.min(1, E.password.value.length / 8);
          const p = id * 0.5 + pw * 0.5;
          set(p, p >= 0.999 ? 'جاهز، اضغط «ادخل»'
            : id === 1 ? (byMail ? 'الإيميل صحيح، باقي كلمة السرّ' : 'النمرة صحيحة، باقي كلمة السرّ')
              : (byMail ? 'اكتب الإيميل، وحضيرتك تشعل' : 'اكتب نمرتك، وحضيرتك تشعل'));
        } else if ((name === 'sms' || name === 'reset') && E) {
          const d = local(E.phone.value);
          set(okTel(d) ? 1 : Math.min(0.85, d.length / 8), okTel(d) ? 'النمرة صحيحة، ابعث الكود' : 'اكتب نمرتك ونبعثولك كود');
        } else if (name === 'code') {
          const n = code().length;
          set(n / 6, n === 6 ? 'الكود كامل…' : `الكود: ${n} من 6`);
        } else if (name === 'new-pass' && E) {
          const pw = E.password.value;
          const okPw = RULES.len(pw) && RULES.num(pw) && RULES.abc(pw);
          const same = okPw && E.confirm.value && E.confirm.value === pw;
          set((okPw ? 0.6 : Math.min(0.5, pw.length / 16)) + (same ? 0.4 : 0), same ? 'جاهز، احفظها' : okPw ? 'عاود اكتبها باش نتأكّدو' : 'اختار كلمة سرّ جديدة');
        } else if (name === 'done-reset') {
          set(0, 'ادخل بكلمة السرّ الجديدة');
        }
      };
      stage.addEventListener('input', read);
      stage.addEventListener('change', read);
      return {
        read,
        view(name) {
          if (name === 'done') { this.done(); return; }
          site.classList.remove('is-open', 'is-turn');
          read();
        },
        busy(on, form) {
          site.classList.toggle('is-turn', on);
          if (on) say(form === 'login' || form === 'code' ? 'نشعلو في الضو…' : 'نبعثو في الكود…');
          else read();
        },
        done() { site.classList.remove('is-turn'); set(1); site.classList.add('is-open'); say('مرحبا بيك!'); },
      };
    }

    /* ---------- sign up: the client card and its wall ---------- */
    const form = $('form[data-form="signup"]', stage);
    const E = form?.elements;
    const nameOut = $('[data-b-name]', card);
    const wilOut = $('[data-b-wil]', card);
    const telOut = $('[data-b-tel]', card);
    const stampB = $('[data-st-b]', card);
    const stampS = $('[data-st-s]', card);
    const since = $('[data-b-since]', card);
    if (since) {
      try { since.textContent = new Intl.DateTimeFormat('ar-TN-u-nu-latn', { month: 'long', year: 'numeric' }).format(new Date()); } catch (_) { since.textContent = String(new Date().getFullYear()); }
    }
    const put = (el, text, ph) => {
      if (!el) return;
      const t = text || ph;
      if (el.textContent !== t) { el.textContent = t; if (text) { el.classList.remove('bd-pop'); void el.offsetWidth; el.classList.add('bd-pop'); } }
      el.classList.toggle('is-ph', !text);
    };
    const had = {};
    const read = () => {
      if (!E) return;
      const first = E.first.value.trim();
      const last = E.last.value.trim();
      put(nameOut, `${first} ${last}`.trim(), 'اسمك ولقبك');
      const ini = `${first.charAt(0)}${last ? ` ${last.charAt(0)}` : ''}`.toUpperCase();
      $$('[data-b-ini]').forEach((o) => { o.textContent = ini; });
      card.classList.toggle('has-ini', !!first);
      $$('.ax-mini').forEach((m) => m.classList.toggle('has-ini', !!first));
      put(wilOut, E.wilaya.value, 'الولاية');
      const d = local(E.phone.value);
      if (telOut) telOut.textContent = `+216 ${fmtTel((d + '••••••••').slice(0, 8))}`;
      const ok = {
        first: first.length >= 2, last: last.length >= 2, phone: okTel(d),
        wilaya: !!E.wilaya.value, pass: E.password.value.length >= 8, terms: E.terms.checked,
      };
      let n = 0;
      Object.keys(ok).forEach((k) => {
        if (ok[k]) n++;
        if (!!had[k] !== ok[k]) {
          had[k] = ok[k];
          $$(`[data-brick="${k}"]`).forEach((b) => b.classList.toggle('is-set', ok[k]));
          if (ok[k]) { card.classList.remove('is-tap'); void card.offsetWidth; card.classList.add('is-tap'); }
        }
      });
      $$('[data-b-n]').forEach((o) => { o.textContent = n; });
      $$('[data-b-msg]').forEach((o) => { o.textContent = n === 6 ? 'الحيط كامل!' : o.closest('.ax-mini') ? 'حجرات' : 'حجرات في الحيط'; });
      const was = card.classList.contains('is-full');
      card.classList.toggle('is-full', n === 6);
      $$('.ax-mini').forEach((m) => m.classList.toggle('is-full', n === 6));
      if (n === 6 && !was) { card.classList.remove('is-pulse'); void card.offsetWidth; card.classList.add('is-pulse'); }
      form.classList.toggle('is-ready', n === 6);
    };
    if (form) {
      form.addEventListener('input', read);
      form.addEventListener('change', read);
      $$('[data-namein]', form).forEach((i) => {
        i.addEventListener('focus', () => card.classList.add('is-typing'));
        i.addEventListener('blur', () => card.classList.remove('is-typing'));
      });
    }
    const stamp = () => {
      const n = code().length;
      card.style.setProperty('--sp', (n / 6).toFixed(3));
      if (!card.classList.contains('is-on')) { if (stampB) stampB.textContent = `${n}/6`; if (stampS) stampS.textContent = 'الكود'; }
    };
    return {
      read() { read(); if (curView()?.dataset.view === 'code') stamp(); },
      view(name) {
        card.classList.toggle('is-wait', name === 'code');
        if (name === 'code') stamp();
        if (name === 'done') this.done();
        if (name === 'info') card.classList.remove('is-on');
      },
      busy() {},
      done() {
        card.classList.remove('is-wait');
        card.style.setProperty('--sp', 1);
        if (stampB) stampB.textContent = 'مفعّل';
        if (stampS) stampS.textContent = 'بالـ SMS';
        card.classList.add('is-on');
      },
    };
  })();

  /* ---------- the signed-in account, kept in this browser (front end only for now; API: a real session) ----------
     localStorage 'alb-account'  = { first, last, phone, email, wilaya, at }: main.js shows it in every page's header
                                   (avatar + first name instead of «دخول»), simulateur.html fills its send step from it.
     localStorage 'alb-accounts' = the accounts made on this browser, so a later sign-in with the same phone or
                                   e-mail finds the name again.
     «خلّيني داخل في الجهاز هذا» unticked: the account goes to sessionStorage instead (this tab only, gone when it closes). */
  const keep = {
    get: (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode: not kept */ } },
  };
  const known = (q) => (keep.get('alb-accounts') || []).find((a) => (q.phone && a.phone === q.phone)
    || (q.email && a.email && a.email.toLowerCase() === q.email.toLowerCase()));
  function signIn(who, remember = true) {
    const given = Object.fromEntries(Object.entries(who).filter(([, v]) => v));
    const acc = { ...(known(given) || {}), ...given, at: new Date().toISOString() };
    try { localStorage.removeItem('alb-account'); sessionStorage.removeItem('alb-account'); } catch (e) { /* ignore */ }
    if (remember) keep.set('alb-account', acc);
    else try { sessionStorage.setItem('alb-account', JSON.stringify(acc)); } catch (e) { /* private mode */ }
    if (acc.first && acc.phone) {
      const { first, last = '', phone, email = '', wilaya = '' } = acc;
      keep.set('alb-accounts', [{ first, last, phone, email, wilaya }, ...(keep.get('alb-accounts') || []).filter((a) => a.phone !== phone)].slice(0, 20));
    }
    if (acc.first) { // the welcome says your name
      const h = $('#v-done-h');
      if (h && S.flow !== 'signup') h.textContent = `حضيرتك شعلت، مرحبا بيك يا ${acc.first}!`;
    }
    return acc;
  }

  /* ---------- the forms ---------- */
  const telMsg = (el) => { const d = local(el.value); return !d ? 'اكتب نمرة تليفونك.' : okTel(d) ? '' : 'النمرة فيها 8 أرقام، كيما 20 123 456.'; };
  const mailMsg = (el, optional) => { const v = el.value.trim(); return !v ? (optional ? '' : 'اكتب الإيميل متاعك.') : okMail(v) ? '' : 'الإيميل هذا موش صحيح، ثبّت فيه.'; };
  const passMsg = (el) => (el.value.length >= 8 ? '' : el.value ? 'كلمة السرّ لازمها 8 حروف على الأقل.' : 'اختار كلمة سرّ.');
  const need = (list) => {
    let first = null;
    list.forEach(([el, msg]) => { if (!el) return; bad(el, msg); if (msg && !first) first = el; });
    return first;
  };

  const STEPS = {
    login: {
      check: (E) => need([
        E.by && E.by.value === 'mail' ? [E.email, mailMsg(E.email)] : [E.phone, telMsg(E.phone)],
        [E.password, E.password.value ? '' : 'اكتب كلمة السرّ.'],
      ]),
      next: (E) => { // API: sign in with phone/e-mail + password
        S.flow = 'login';
        signIn(E.by && E.by.value === 'mail' ? { email: E.email.value.trim() } : { phone: local(E.phone.value) }, !E.remember || E.remember.checked);
        show('done');
      },
    },
    sms: {
      check: (E) => need([[E.phone, telMsg(E.phone)]]),
      next: (E) => { S.phone = local(E.phone.value); S.flow = 'login'; toCode(); }, // API: send a sign-in code
    },
    reset: {
      check: (E) => need([[E.phone, telMsg(E.phone)]]),
      next: (E) => { S.phone = local(E.phone.value); S.flow = 'reset'; toCode(); }, // API: send a reset code
    },
    code: {
      check: () => need([[boxes.find((b) => !b.value) || boxes[0], code().length === 6 ? '' : 'كمّل الكود: 6 أرقام.']]),
      next: () => { // API: check the code
        if (S.flow === 'reset') { show('new-pass'); return; }
        signIn(S.flow === 'signup' ? S.acct : { phone: S.phone });
        show('done');
      },
    },
    'new-pass': {
      check: (E) => need([
        [E.password, passMsg(E.password)],
        [E.confirm, !E.confirm.value ? 'عاود اكتب كلمة السرّ.' : E.confirm.value === E.password.value ? '' : 'الكلمتين موش كيف كيف.'],
      ]),
      next: () => show('done-reset'), // API: save the new password
    },
    signup: {
      check: (E) => need([
        [E.first, E.first.value.trim().length >= 2 ? '' : 'اكتب اسمك.'],
        [E.last, E.last.value.trim().length >= 2 ? '' : 'اكتب لقبك.'],
        [E.phone, telMsg(E.phone)],
        [E.wilaya, E.wilaya.value ? '' : 'اختار ولايتك.'],
        [E.password, passMsg(E.password)],
        [E.email, E.email.closest('[hidden]') ? '' : mailMsg(E.email, true)],
        [E.terms, E.terms.checked ? '' : 'وافق على الشروط باش تكمّل.'],
      ]),
      next: (E) => { // API: create the account
        S.phone = local(E.phone.value);
        S.name = E.first.value.trim();
        S.acct = { first: S.name, last: E.last.value.trim(), phone: S.phone, wilaya: E.wilaya.value, email: E.email.closest('[hidden]') ? '' : E.email.value.trim(), pro: PRO };
        S.flow = 'signup';
        toCode();
      },
    },
  };

  $$('form[data-form]', stage).forEach((form) => {
    form.noValidate = true;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const step = STEPS[form.dataset.form];
      if (!step || form.dataset.busy) return;
      const first = step.check(form.elements);
      if (first) { first.focus(); return; }
      const btn = $('[type="submit"]', form);
      form.dataset.busy = '1';
      btn?.classList.add('is-busy');
      btn?.setAttribute('aria-busy', 'true');
      art.busy(true, form.dataset.form);
      await wait(form.dataset.form === 'code' ? 800 : 1000);
      btn?.classList.remove('is-busy');
      btn?.removeAttribute('aria-busy');
      delete form.dataset.busy;
      art.busy(false, form.dataset.form);
      step.next(form.elements);
    });
  });

  /* ?as=pro: the same sign-up, for a company. Every «سجّل شركتك» on the site lands here (never on the live site);
     the welcome then leads to the packs and to how the company page looks */
  if (PRO) {
    const h = $('#v-info-h');
    if (h) {
      h.textContent = 'سجّل شركتك';
      const sub = h.nextElementSibling;
      if (sub && sub.matches('.ax-sub')) sub.textContent = 'حساب لشركتك في دقيقة، وبعدها تختار الباك.';
    }
    const wil = $('#su-wilaya'); // picker.js (after this script) builds its list from these words
    if (wil) { wil.dataset.pkTitle = 'وين شركتك؟'; if (wil.options[0] && !wil.options[0].value) wil.options[0].textContent = 'وين شركتك؟'; }
    const card = (el, href, ic, t, s) => {
      if (!el) return;
      el.href = href;
      const img = $('.ax-tile img', el);
      if (img) { img.src = `icons/ai/${ic}.webp`; img.srcset = [64, 128, 192].map((w) => `icons/ai/${ic}-${w}.webp ${w}w`).concat(`icons/ai/${ic}.webp 256w`).join(', '); }
      const b = $('.ax-card-t b', el); if (b) b.textContent = t;
      const sm = $('.ax-card-t small', el); if (sm) sm.textContent = s;
    };
    const [main, other] = $$('.ax-done .ax-card');
    card(main, 'packs.html', 'pricetag', 'اختار باكك', 'صفحة شركتك وكتالوجك على قدّ حاجتك');
    card(other, 'pro.html', 'shop', 'كيفاش تظهر شركتك', 'صفحتك كيما يشوفوها الحرفاء');
    const sw = $('.ax-pro');
    if (sw) { sw.href = 'inscription.html'; sw.lastElementChild.textContent = 'حساب عادي'; sw.childNodes.forEach((n) => { if (n.nodeType === 3 && n.nodeValue.trim()) n.nodeValue = 'عندك مشروع تبنيه؟ '; }); }
    document.title = document.title.replace(/^[^—]+/, 'سجّل شركتك ');
  }

  /* ?next=page.html: after signing in, the main button goes back there, and the other auth page keeps it */
  const nx = new URLSearchParams(location.search).get('next');
  if (nx && /^[\w-]+\.html(?:[?#][\w=&%#.-]*)?$/.test(nx)) {
    $$('[data-next]').forEach((a) => { a.href = nx; });
    $$('[data-keep-next]').forEach((a) => { a.href = `${a.getAttribute('href').split('?')[0]}?next=${encodeURIComponent(nx)}`; });
  }

  /* the first view comes in like the others */
  const first = curView();
  if (first) enter(first);
  setStep(1);
  art.read();

  /* deep links: connexion.html#reset (forgot password) or #sms open that view straight away; «رجوع» goes back to the login */
  const deep = location.hash.slice(1);
  if (['reset', 'sms'].includes(deep) && views.some((v) => v.dataset.view === deep)) show(deep);
})();
