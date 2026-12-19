/* Flappy Ball — shared motion engine (content pages). Vanilla JS, no dependencies.
   Runs only when <html> has .mo (set in <head> when reduced-motion is NOT requested). */
(() => {
  'use strict';
  const root = document.documentElement;
  if (!root.classList.contains('mo')) return;

  const lite = root.classList.contains('lite');
  const fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const EASE = 'cubic-bezier(.16,1,.3,1)';
  const SPRING = 'cubic-bezier(.34,1.56,.64,1)';
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const mouse = e => e.pointerType === 'mouse';

  /* ---------- 1. Headline: split into words > characters, then 3D blur-to-focus ---------- */
  function splitHeadline(h) {
    const text = h.textContent.trim().replace(/\s+/g, ' ');
    if (!text || h.querySelector('*')) { h.classList.add('sp'); return []; }
    h.setAttribute('aria-label', text);
    h.textContent = '';
    const chars = [];
    text.split(' ').forEach((word, wi, all) => {
      const w = document.createElement('span');
      w.className = 'mw'; w.setAttribute('aria-hidden', 'true');
      for (const ch of word) {
        const c = document.createElement('span');
        c.className = 'mc'; c.textContent = ch; w.appendChild(c); chars.push(c);
      }
      h.appendChild(w);
      if (wi < all.length - 1) h.appendChild(document.createTextNode(' '));
    });
    h.classList.add('sp');
    return chars;
  }
  const h1 = document.querySelector('h1');
  if (h1) {
    const chars = splitHeadline(h1);
    const base = h1.closest('.hero') ? 180 : 140;
    const step = Math.max(10, Math.min(26, 900 / Math.max(chars.length, 1)));
    chars.forEach((c, i) => c.animate([
      { opacity: 0, transform: 'translate3d(0,.55em,0) rotateX(-80deg) scale(1.15)', filter: 'blur(10px)' },
      { opacity: 1, transform: 'none', filter: 'blur(0)' }
    ], { duration: 1000, delay: base + i * step, easing: EASE, fill: 'backwards' }));
  }

  /* ---------- 2. Scroll reveals (below-the-fold only; above-the-fold is pure CSS) ---------- */
  const vh = innerHeight;
  const revealSel = 'main>*:nth-child(n+6), .w>.c, .hero~main>*, .cta, .box, .m';
  const imgSel = 'img.f, .w>img';
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(onReveal, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }) : null;
  const palette = [
    ['rgba(124,140,255,.17)', 'rgba(194,107,255,.13)'],
    ['rgba(77,163,255,.16)', 'rgba(124,140,255,.14)'],
    ['rgba(194,107,255,.17)', 'rgba(255,123,224,.11)'],
    ['rgba(94,224,255,.12)', 'rgba(124,140,255,.15)']
  ];
  let h2n = 0;
  const seen = new Set();

  function arm(el, cls) {
    if (seen.has(el) || el.closest('.rv,.rvi')) return;
    seen.add(el);
    if (el.getBoundingClientRect().top < vh * 0.98 && cls === 'rv') return; // already on screen: leave alone
    el.classList.add(cls);
    io && io.observe(el);
  }
  if (io) {
    $$(imgSel).forEach(el => arm(el, 'rvi'));
    $$(revealSel).forEach(el => { if (!el.matches('h1')) arm(el, 'rv'); });
    $$('main h2').forEach(h => { h.classList.add('hl'); if (h.getBoundingClientRect().top >= vh * 0.98) { h.classList.add('rv'); } else h.classList.add('hl-on'); io.observe(h); h.dataset.i = h2n++; });
  }
  function onReveal(entries) {
    const vis = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
    vis.forEach((e, i) => {
      const el = e.target;
      io.unobserve(el);
      el.style.setProperty('--d', Math.min(i, 5) * 80 + 'ms');
      requestAnimationFrame(() => {
        el.classList.add('in');
        if (el.classList.contains('hl')) { el.classList.add('hl-on'); mood(el.dataset.i | 0); }
        // Clean up so hover/tilt/magnetic styles on the same element are never overridden
        const prop = el.classList.contains('rvi') ? 'scale' : 'opacity';
        const clean = () => { el.classList.remove('rv', 'rvi', 'in'); el.style.removeProperty('--d'); };
        if (el.classList.contains('hl')) { setTimeout(clean, 1400); return; }
        const done = ev => { if (ev.target === el && ev.propertyName === prop) { el.removeEventListener('transitionend', done); clean(); } };
        el.addEventListener('transitionend', done);
        setTimeout(() => { el.removeEventListener('transitionend', done); clean(); }, 2600); // safety net
      });
    });
  }
  // Background mood: the ambient light shifts hue as you move through sections
  function mood(i) {
    const p = palette[i % palette.length];
    root.style.setProperty('--g1', p[0]); root.style.setProperty('--g2', p[1]);
  }

  /* ---------- 3. Pointer-driven cards: spotlight everywhere, 3D tilt on blog cards ---------- */
  if (fine) {
    $$('.card, .m, .box, .toc').forEach(el => el.classList.add('fx'));
    $$('.card, .m, .box, .toc, .c').forEach(el => {
      const isTilt = el.classList.contains('c') && !lite;
      let rect, raf = 0, px = .5, py = .5;
      el.addEventListener('pointerenter', e => { if (!mouse(e)) return; rect = el.getBoundingClientRect(); isTilt && el.classList.add('tl'); });
      el.addEventListener('pointermove', e => {
        if (!mouse(e) || !rect) return;
        px = (e.clientX - rect.left) / rect.width; py = (e.clientY - rect.top) / rect.height;
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          el.style.setProperty('--mx', (px * 100).toFixed(1) + '%'); el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
          if (isTilt) { el.style.setProperty('--ry', ((px - .5) * 7).toFixed(2) + 'deg'); el.style.setProperty('--rx', ((.5 - py) * 5).toFixed(2) + 'deg'); }
        });
      }, { passive: true });
      el.addEventListener('pointerleave', () => {
        el.classList.remove('tl'); rect = null;
        el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ---------- 4. Magnetic buttons (fine pointers) with elastic release ---------- */
  const btnSel = 'a.cta, nav.t a.p, a.g, .cta>a, .art nav.t span a:last-child';
  if (fine && !lite) {
    $$(btnSel).forEach(el => {
      let raf = 0, tx = 0, ty = 0, cur = [0, 0];
      el.addEventListener('pointermove', e => {
        if (!mouse(e)) return;
        const r = el.getBoundingClientRect();
        tx = (e.clientX - (r.left + r.width / 2)) * .28; ty = (e.clientY - (r.top + r.height / 2)) * .4;
        if (raf) return;
        raf = requestAnimationFrame(() => { raf = 0; cur = [tx, ty]; el.style.translate = tx.toFixed(1) + 'px ' + ty.toFixed(1) + 'px'; });
      }, { passive: true });
      el.addEventListener('pointerleave', () => {
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
        const from = cur[0].toFixed(1) + 'px ' + cur[1].toFixed(1) + 'px';
        el.style.translate = '';
        el.animate([{ translate: from }, { translate: '0px 0px' }], { duration: 750, easing: SPRING });
        cur = [0, 0];
      });
    });
  }

  /* ---------- 5. Click feedback: ripple ---------- */
  addEventListener('pointerdown', e => {
    const el = e.target.closest && e.target.closest(btnSel + ', .toc a');
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.classList.add('mo-r');
    const s = document.createElement('i');
    s.className = 'rp';
    s.style.cssText = '--x:' + (e.clientX - r.left) + 'px;--y:' + (e.clientY - r.top) + 'px;--s:' + (Math.max(r.width, r.height) * 2.2) + 'px';
    el.appendChild(s);
    setTimeout(() => s.remove(), 800);
  }, { passive: true });

  /* ---------- 6. Pointer light that follows the cursor and reacts to links ---------- */
  if (fine && !lite) {
    const g = document.createElement('div');
    g.className = 'mo-glow'; g.setAttribute('aria-hidden', 'true');
    document.body.appendChild(g);
    let tx = 0, ty = 0, x = 0, y = 0, raf = 0, on = false;
    const step = () => {
      x += (tx - x) * .13; y += (ty - y) * .13;
      g.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px,0)';
      raf = (Math.abs(tx - x) > .4 || Math.abs(ty - y) > .4) ? requestAnimationFrame(step) : 0;
    };
    addEventListener('pointermove', e => {
      if (!mouse(e)) return;
      tx = e.clientX; ty = e.clientY;
      if (!on) { on = true; x = tx; y = ty; g.style.opacity = 1; }
      if (!raf) raf = requestAnimationFrame(step);
    }, { passive: true });
    root.addEventListener('mouseleave', () => { on = false; g.style.opacity = 0; });
    document.addEventListener('pointerover', e => g.classList.toggle('hot', !!(e.target.closest && e.target.closest('a,button,summary'))), { passive: true });
  }

  /* ---------- 7. Scroll engine: hero depth + scroll-velocity response (one rAF, only while scrolling) ---------- */
  const heroText = document.querySelector('.hero>div');
  const hero = document.querySelector('.hero');
  const skewImgs = lite ? [] : $$('img.f');
  const onScreen = new Set();
  if (skewImgs.length && 'IntersectionObserver' in window) {
    const vio = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? onScreen.add(e.target) : (onScreen.delete(e.target), e.target.style.transform = '')));
    skewImgs.forEach(i => vio.observe(i));
  }
  let lastY = scrollY, vel = 0, ticking = false;
  function frame() {
    const y = scrollY, dv = y - lastY; lastY = y;
    vel += (dv - vel) * .18;
    if (heroText && hero) {
      const hh = hero.offsetHeight;
      if (y < hh) { heroText.style.translate = '0 ' + (y * .22).toFixed(1) + 'px'; heroText.style.opacity = Math.max(0, 1 - y / (hh * .85)).toFixed(3); }
    }
    const k = Math.max(-1.6, Math.min(1.6, vel * .06));
    onScreen.forEach(img => { img.style.transform = Math.abs(k) < .02 ? '' : 'skewY(' + k.toFixed(2) + 'deg)'; });
    if (Math.abs(vel) > .08 || Math.abs(dv) > .08) requestAnimationFrame(frame);
    else { ticking = false; onScreen.forEach(img => img.style.transform = ''); }
  }
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }, { passive: true });
  frame();

  /* ---------- 8. Exit transition fallback (browsers without cross-document view transitions) ---------- */
  if (!('CSSViewTransitionRule' in window)) {
    addEventListener('click', e => {
      if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || a.target || a.hasAttribute('download')) return;
      const u = new URL(a.href, location.href);
      if (u.origin !== location.origin || (u.pathname === location.pathname && u.search === location.search)) return;
      e.preventDefault();
      root.classList.add('mo-leave');
      setTimeout(() => { location.href = a.href; }, 210);
    });
  }
  // Back/forward cache: never come back faded out
  addEventListener('pageshow', e => { if (e.persisted) root.classList.remove('mo-leave'); });
})();
