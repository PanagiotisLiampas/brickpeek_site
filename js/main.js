(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3.5v17a1 1 0 0 0 1.5.86l14-8.5a1 1 0 0 0 0-1.72l-14-8.5A1 1 0 0 0 5 3.5z"/></svg>';

  /* ---------- Menu ---------- */
  const header = $('.site-header');
  const burger = $('.burger');
  const setMenu = (open) => {
    header.classList.toggle('nav-open', open);
    burger.setAttribute('aria-expanded', String(open));
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  };
  burger.addEventListener('click', () => setMenu(!header.classList.contains('nav-open')));
  $$('.menu a').forEach((a) => a.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });
  window.matchMedia('(min-width: 821px)').addEventListener('change', () => setMenu(false));

  const links = new Map($$('.menu a[href^="#"]').map((a) => [a.getAttribute('href').slice(1), a]));
  const setActive = (id) => links.forEach((a, key) => a.classList.toggle('active', key === id));

  /* ---------- Interactive dots (canvas) ---------- */
  const cv = $('#dots');
  const ctx = cv.getContext('2d');
  const GAP = 30;        // distance between dots
  const BASE_R = 2;      // resting radius
  const REACH = 170;     // how far the cursor lights up dots
  const RISE = 0.055;    // how slowly a dot lights up (per frame)
  const FALL = 0.014;    // how slowly it fades back
  let W = 0, H = 0, cols = 0, rows = 0, level = new Float32Array(0);
  let mx = -9999, my = -9999, fade = 1, running = false;

  function sizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(W / GAP) + 1; rows = Math.ceil(H / GAP) + 1;
    level = new Float32Array(cols * rows);
    kick();
  }

  function frame() {
    ctx.clearRect(0, 0, W, H);
    if (fade <= 0.005) { running = false; return; }
    let active = false;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const x = c * GAP + GAP / 2, y = r * GAP + GAP / 2;
        const d = Math.hypot(x - mx, y - my);
        const target = !reduced && d < REACH ? Math.pow(1 - d / REACH, 2) : 0;
        let l = level[i];
        l += (target - l) * (target > l ? RISE : FALL);
        if (l < 0.003 && target === 0) l = 0;
        level[i] = l;
        if (l > 0 || target > 0) active = true;

        const a = (0.1 + 0.9 * l) * fade;
        const rad = BASE_R + 2.6 * l;
        // white at rest, towards brand gold when lit
        const g = Math.round(255 - 47 * l), b = Math.round(255 - 135 * l);
        if (l > 0.15) {
          ctx.fillStyle = `rgba(236,${g},${b},${a * 0.16})`;
          ctx.beginPath(); ctx.arc(x, y, rad * 2.8, 0, 6.2832); ctx.fill();
        }
        ctx.fillStyle = `rgba(255,${g},${b},${a})`;
        ctx.beginPath(); ctx.arc(x, y, rad, 0, 6.2832); ctx.fill();
      }
    }
    if (active) requestAnimationFrame(frame); else running = false;
  }
  function kick() { if (!running) { running = true; requestAnimationFrame(frame); } }

  window.addEventListener('pointermove', (e) => { mx = e.clientX; my = e.clientY; kick(); }, { passive: true });
  window.addEventListener('pointerdown', (e) => { mx = e.clientX; my = e.clientY; kick(); }, { passive: true });
  document.documentElement.addEventListener('mouseleave', () => { mx = my = -9999; kick(); });
  window.addEventListener('resize', sizeCanvas);

  /* ---------- Scroll: dots fade away, social icons rise one by one ---------- */
  const socials = $$('.social');
  let ticking = false;

  function onScroll() {
    ticking = false;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;

    // dots disappear over the first ~85% of a screen of scrolling
    const nextFade = clamp(1 - y / (window.innerHeight * 0.85));
    if (nextFade !== fade) { fade = nextFade; kick(); }

    // icons: progress runs over the last stretch of the page, so it always completes at the bottom
    const range = Math.max(1, Math.min(max, window.innerHeight * 0.9));
    const r = reduced || max <= 0 ? 1 : clamp((y - (max - range)) / range);
    const dur = 0.55, step = (1 - dur) / Math.max(1, socials.length - 1);
    socials.forEach((el, i) => {
      const t = clamp((r - i * step) / dur);
      const e = 1 - Math.pow(1 - t, 3);          // ease out
      el.style.setProperty('--p', e.toFixed(3));
      el.classList.toggle('on', e > 0.5);
    });
  }
  const requestScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  window.addEventListener('scroll', requestScroll, { passive: true });
  window.addEventListener('resize', requestScroll);

  // menu highlight, based on which section sits mid-screen
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) setActive(en.target.id); });
  }, { rootMargin: '-45% 0px -50% 0px' });
  links.forEach((_, id) => { const el = document.getElementById(id); if (el) spy.observe(el); });

  /* ---------- Videos ---------- */
  async function loadVideos() {
    try {
      const res = await fetch('data/youtube.json', { cache: 'no-cache' });
      if (!res.ok) throw new Error(res.status);
      const data = await res.json();
      return (data.items || []).filter((v) => !v.short);
    } catch { return []; }
  }

  function renderHero(latest) {
    const player = $('#player .player-frame');
    const title = $('#player-title');
    player.classList.remove('skeleton');

    if (!latest) {
      player.innerHTML = `<a class="facade" href="https://www.youtube.com/@BrickPeek" target="_blank" rel="noopener" aria-label="Open the BrickPeek channel"><img src="assets/og.jpg" alt=""><span class="play">${PLAY}</span></a>`;
      title.textContent = 'Watch BrickPeek on YouTube';
      return;
    }
    player.innerHTML = `
      <button class="facade" type="button" aria-label="Play: ${esc(latest.title)}">
        <img src="https://i.ytimg.com/vi/${esc(latest.id)}/maxresdefault.jpg" alt=""
             onerror="this.onerror=null;this.src='https://i.ytimg.com/vi/${esc(latest.id)}/hqdefault.jpg'">
        <span class="play">${PLAY}</span>
      </button>`;
    title.textContent = latest.title;
    $('.facade', player).addEventListener('click', () => {
      player.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(latest.id)}?autoplay=1&rel=0&modestbranding=1"
        title="${esc(latest.title)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`;
    });
  }

  function renderStrip(items) {
    const strip = $('#strip');
    if (!items.length) { $('#videos').hidden = true; return; }
    strip.innerHTML = items.map((v) => `
      <a href="https://www.youtube.com/watch?v=${esc(v.id)}" target="_blank" rel="noopener">
        <div class="thumb"><img loading="lazy" src="https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg" alt=""></div>
        <b>${esc(v.title)}</b>
      </a>`).join('');
  }

  /* ---------- Theme playlists (pop-up player) ---------- */
  const dlg = $('#playlist-dialog');
  const dlgFrame = $('.dlg-frame', dlg);
  const dlgTitle = $('#dlg-title');
  const dlgLink = $('#dlg-link');

  function openPlaylist(btn) {
    const id = btn.dataset.playlist;
    dlgTitle.textContent = `${btn.dataset.title} playlist`;
    dlgLink.href = `https://www.youtube.com/playlist?list=${encodeURIComponent(id)}`;
    dlgFrame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(id)}&autoplay=1&rel=0"
      title="${esc(btn.dataset.title)} playlist" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`;
    dlg.showModal();
  }
  $$('.polaroid').forEach((b) => b.addEventListener('click', () => openPlaylist(b)));
  $('.dlg-close', dlg).addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // click on the dark backdrop
  dlg.addEventListener('close', () => { dlgFrame.innerHTML = ''; });          // removing the iframe stops playback

  /* ---------- Boot ---------- */
  $('#year').textContent = new Date().getFullYear();
  sizeCanvas();
  onScroll();

  loadVideos().then((videos) => {
    renderHero(videos[0]);
    renderStrip(videos.slice(1, 5));
    requestScroll(); // page height changed
  });
})();
