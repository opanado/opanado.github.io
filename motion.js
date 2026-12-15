// motion.js — shared animation layer. Load in <head>. Pages with <meta name="motion" content="lite"> (games) skip scroll reveals.
(function () {
  const root = document.documentElement;
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lite = !!document.querySelector('meta[name="motion"][content="lite"]');
  const finePointer = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
  root.classList.add('motion');
  if (!reduce && !lite && 'IntersectionObserver' in window) root.classList.add('motion-rv');

  let booted = false;
  try { booted = !!sessionStorage.getItem('booted'); } catch (e) { booted = true; }
  const wantBoot = !reduce && !booted;
  if (wantBoot) root.classList.add('booting');

  const lang = () => { try { return localStorage.getItem('lang') || ((navigator.language || '').startsWith('fr') ? 'fr' : 'en'); } catch (e) { return 'fr'; } };

  document.addEventListener('DOMContentLoaded', () => {
    net();
    links();
    fx();
    if (wantBoot) boot(reveals); else reveals();
  });

  /* ---------- boot intro (once per visit, skippable) ---------- */
  function boot(done) {
    const fr = lang() === 'fr';
    const lines = fr
      ? ['$ ssh guest@wassim.dev', 'connexion chiffrée établie', 'chargement du portfolio…', '<span class="ok">accès autorisé ✓</span>']
      : ['$ ssh guest@wassim.dev', 'encrypted connection established', 'loading portfolio…', '<span class="ok">access granted ✓</span>'];
    const el = document.createElement('div');
    el.id = 'boot';
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="bx"><div class="ln"></div><div class="bar"><i></i></div><div class="skip">' + (fr ? 'clic ou touche pour passer' : 'click or press a key to skip') + '</div></div>';
    document.body.prepend(el);
    const ln = el.querySelector('.ln'), bar = el.querySelector('.bar i');
    let i = 0, finished = false;
    const timers = [];
    const step = () => {
      if (i < lines.length) {
        const d = document.createElement('div');
        d.innerHTML = lines[i];
        ln.querySelectorAll('.cur').forEach(c => c.classList.remove('cur'));
        d.className = 'cur';
        ln.appendChild(d);
        i++;
        bar.style.width = (i / lines.length * 100) + '%';
        timers.push(setTimeout(step, i === lines.length ? 380 : 230));
      } else end();
    };
    const end = () => {
      if (finished) return; finished = true;
      timers.forEach(clearTimeout);
      try { sessionStorage.setItem('booted', '1'); } catch (e) {}
      root.classList.remove('booting');
      el.classList.add('done');
      setTimeout(() => el.remove(), 400);
      ['click', 'keydown', 'touchstart'].forEach(t => removeEventListener(t, end, true));
      done();
    };
    ['click', 'keydown', 'touchstart'].forEach(t => addEventListener(t, end, true));
    timers.push(setTimeout(step, 60));
    setTimeout(end, 2500); // hard stop, never block the page
  }

  /* ---------- scroll reveals + counters ---------- */
  const SEL = '.hero>*,.highlights>*,section>h2,.grid>*,.skills>*,.two>*,.stats,.mission,.steps>li,.cols3>*,.callout,.term,.prose,footer,.kicker';
  function reveals() {
    if (!root.classList.contains('motion-rv')) return;
    const io = new IntersectionObserver(entries => {
      let n = 0;
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const el = e.target, k = Math.min(n++, 6);
        io.unobserve(el);
        el.style.setProperty('--d', (k * 0.06) + "s");
        el.classList.add('rv-in');
        count(el);
        setTimeout(() => { el.classList.add('rv-done'); el.style.removeProperty('--d'); }, 650 + k * 60);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -6% 0px' });
    const scan = () => document.querySelectorAll(SEL).forEach(el => { if (!el.dataset.rv) { el.dataset.rv = '1'; io.observe(el); } });
    scan();
    new MutationObserver(() => { scan(); fx(); }).observe(document.body, { childList: true, subtree: true });
    setTimeout(() => document.querySelectorAll(SEL).forEach(el => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add('rv-in'); }), 3000); // safety net
  }
  function count(scope) {
    scope.querySelectorAll('.stat b').forEach(b => {
      const m = b.textContent.trim().match(/^(\d{1,5})(\+?)$/);
      if (!m || b.dataset.counted) return;
      b.dataset.counted = '1';
      const target = +m[1], suffix = m[2], t0 = performance.now(), dur = 1200;
      const tick = now => {
        const p = Math.min(1, (now - t0) / dur), v = Math.round(target * (1 - Math.pow(1 - p, 3)));
        b.textContent = v + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  /* ---------- card tilt + cursor glow ---------- */
  function fx() {
    if (reduce || !finePointer) return;
    document.querySelectorAll('.card,.feature,.ctf,.skill,.box,.stat').forEach(el => {
      if (el.dataset.fx) return;
      el.dataset.fx = '1';
      el.classList.add('fx');
      const tilt = el.matches('.card,.feature,.ctf');
      let r = null, ev = null, queued = false;
      const apply = () => {
        queued = false; if (!ev || !r) return;
        const x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
        el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        if (tilt) el.style.transform = `perspective(900px) rotateX(${((0.5 - y) * 4).toFixed(2)}deg) rotateY(${((x - 0.5) * 4).toFixed(2)}deg) translateY(-2px)`;
      };
      el.addEventListener('pointerenter', () => { r = el.getBoundingClientRect(); if (tilt) el.style.willChange = 'transform'; });
      el.addEventListener('pointermove', e => { ev = e; if (!r) r = el.getBoundingClientRect(); if (!queued) { queued = true; requestAnimationFrame(apply); } }, { passive: true });
      el.addEventListener('pointerleave', () => { ev = null; r = null; el.style.transform = ''; el.style.willChange = ''; });
    });
  }

  /* ---------- animated network background ---------- */
  function net() {
    const c = document.createElement('canvas');
    c.id = 'bg-net';
    c.setAttribute('aria-hidden', 'true');
    document.body.prepend(c);
    const ctx = c.getContext('2d');
    if (!ctx) return;
    let W, H, dpr, pts = [], mouse = null, raf = 0;
    const LINK = 130;
    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, 1.5);
      W = innerWidth; H = innerHeight;
      c.width = W * dpr; c.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.max(20, Math.min(60, W * H / 26000)) * (lite ? 0.6 : 1));
      while (pts.length < n) pts.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35 });
      pts.length = n;
    };
    const B = 4, buckets = Array.from({ length: B }, () => []);
    const draw = () => {
      ctx.clearRect(0, 0, W, H);
      for (const p of pts) {
        if (!reduce) { p.x += p.vx; p.y += p.vy; }
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
      }
      for (const k of buckets) k.length = 0;
      const L2 = LINK * LINK;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        for (let j = i + 1; j < pts.length; j++) {
          const b = pts[j], dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy;
          if (d2 < L2) buckets[Math.min(B - 1, (d2 / L2 * B) | 0)].push(a.x, a.y, b.x, b.y);
        }
      }
      ctx.lineWidth = 1;
      for (let k = 0; k < B; k++) {
        const arr = buckets[k]; if (!arr.length) continue;
        ctx.strokeStyle = `rgba(198,243,107,${(0.17 * (1 - k / B)).toFixed(3)})`;
        ctx.beginPath();
        for (let m = 0; m < arr.length; m += 4) { ctx.moveTo(arr[m], arr[m + 1]); ctx.lineTo(arr[m + 2], arr[m + 3]); }
        ctx.stroke();
      }
      if (mouse) {
        ctx.strokeStyle = 'rgba(198,243,107,.22)';
        ctx.beginPath();
        for (const a of pts) { const dx = a.x - mouse.x, dy = a.y - mouse.y; if (dx * dx + dy * dy < 28900) { ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); } }
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(198,243,107,.45)';
      ctx.beginPath();
      for (const a of pts) { ctx.moveTo(a.x + 1.3, a.y); ctx.arc(a.x, a.y, 1.3, 0, Math.PI * 2); }
      ctx.fill();
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    size();
    addEventListener('resize', () => { size(); if (reduce) draw(); });
    if (finePointer && !reduce) {
      addEventListener('pointermove', e => { mouse = { x: e.clientX, y: e.clientY }; }, { passive: true });
      document.addEventListener('pointerleave', () => { mouse = null; });
    }
    document.addEventListener('visibilitychange', () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduce) raf = requestAnimationFrame(draw);
    });
    draw();
    requestAnimationFrame(() => c.classList.add('on'));
  }

  /* ---------- page transitions ---------- */
  function links() {
    if (reduce) return;
    document.addEventListener('click', e => {
      const a = e.target.closest && e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target && a.target !== '_self') return;
      if (a.hasAttribute('download')) return;
      const url = new URL(a.href, location.href);
      if (url.protocol !== location.protocol || url.host !== location.host) return;
      if (url.pathname === location.pathname) return; // same page (hash links)
      e.preventDefault();
      document.body.classList.add('leaving');
      setTimeout(() => { location.href = url.href; }, 140);
    });
    const pre = new Set();
    const prefetch = e => {
      const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
      const url = new URL(a.href, location.href); url.hash = '';
      if (url.host !== location.host || url.protocol !== location.protocol || url.pathname === location.pathname || pre.has(url.href)) return;
      pre.add(url.href);
      const l = document.createElement('link'); l.rel = 'prefetch'; l.href = url.href; document.head.appendChild(l);
    };
    document.addEventListener('pointerover', prefetch, { passive: true });
    document.addEventListener('touchstart', prefetch, { passive: true });
    addEventListener('pageshow', e => { if (e.persisted) document.body.classList.remove('leaving'); });
  }
})();
