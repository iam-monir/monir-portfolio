(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;

  /* ---------- Theme (light / dark) ---------- */
  const themeBtn = $('#theme');
  const metaTheme = $('meta[name="theme-color"]');
  function applyTheme(t) {
    root.dataset.theme = t;
    themeBtn.setAttribute('aria-pressed', String(t === 'dark'));
    themeBtn.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    if (metaTheme) metaTheme.content = t === 'dark' ? '#0a0f1f' : '#f6f8ff';
  }
  applyTheme(root.dataset.theme || 'light');
  themeBtn.addEventListener('click', () => {
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem('theme', next); } catch (e) {}
  });

  /* ---------- Footer year ---------- */
  const year = $('#year'); if (year) year.textContent = new Date().getFullYear();

  /* ---------- Links that are not filled in yet ---------- */
  // Social icons with href="#" are hidden; project links with href="#" show as "coming soon".
  $$('.social a[href="#"], .follow a[href="#"]').forEach(a => a.remove());
  $$('.pl a[href="#"]').forEach(a => {
    a.classList.add('soon');
    a.setAttribute('aria-disabled', 'true');
    a.title = 'Coming soon';
    a.addEventListener('click', e => e.preventDefault());
  });

  /* ---------- Scroll spy for the navigation ---------- */
  const links = $$('#nav a[href^="#"]');
  const map = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  if ('IntersectionObserver' in window) {
    const spy = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        links.forEach(l => l.classList.remove('on'));
        const a = map.get(en.target.id); if (a) a.classList.add('on');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    map.forEach((_, id) => { const el = document.getElementById(id); if (el) spy.observe(el); });

    /* ---------- Reveal on scroll ---------- */
    const targets = $$('.hero-text, .hero-pic, .about, .pc, .sk, .tile, .cta, .cf');
    targets.forEach(el => el.classList.add('reveal'));
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.12 });
    targets.forEach(el => io.observe(el));
  }

  /* ---------- Copy email ---------- */
  const copyBtn = $('#copy-email'), msg = $('#msg');
  if (copyBtn) copyBtn.addEventListener('click', async () => {
    const email = $('.em-addr').textContent.trim();
    try { await navigator.clipboard.writeText(email); msg.textContent = 'Email address copied.'; }
    catch (e) { msg.textContent = 'Copy failed. Please copy it manually.'; }
    setTimeout(() => { msg.textContent = ''; }, 2500);
  });

  /* ---------- Contact form -> /api/contact ---------- */
  const form = $('#contact-form'), status = $('#form-status'), btn = $('#cf-btn');
  if (form) form.addEventListener('submit', async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const say = (t, c) => { status.textContent = t; status.className = c || ''; };
    if (!data.name.trim() || !/^\S+@\S+\.\S+$/.test(data.email) || data.message.trim().length < 10) {
      return say('Please enter your name, a valid email and a message of at least 10 characters.', 'err');
    }
    btn.disabled = true; say('Sending…');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
      });
      if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || 'Request failed');
      form.reset(); say('Thank you! Your message has been sent.', 'ok');
    } catch (err) {
      say('Could not send right now. Please email me directly using the address above.', 'err');
    } finally { btn.disabled = false; }
  });
})();
