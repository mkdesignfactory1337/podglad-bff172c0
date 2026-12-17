/* MK Design Factory v3 — vanilla JS, bez bibliotek */
(() => {
  // ===== KONFIGURACJA (uzupełnij przed publikacją) =====
  const CONTACT = {
    whatsapp: '',   // np. '48500100200' (bez +, spacji) -> https://wa.me/...
    messenger: '',  // np. 'https://m.me/nazwa.strony'
    phone: ''       // np. '+48500100200'
  };
  const GA_ID = ''; // np. 'G-XXXXXXXXXX' — pusty = brak analityki i brak paska zgody

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ===== wejście hero =====
  const start = () => document.documentElement.classList.add('loaded');
  const heroImg = $('.hero-media img');
  if (heroImg.complete) requestAnimationFrame(start); else { heroImg.addEventListener('load', start); setTimeout(start, 1600); }

  // ===== nagłówek: tło po przewinięciu, chowa się w dół, wraca w górę =====
  const hdr = $('#hdr'); let lastY = 0;
  const onScrollHdr = () => {
    const y = scrollY;
    hdr.classList.toggle('scrolled', y > 40);
    hdr.classList.toggle('hide', y > 500 && y > lastY && !document.body.classList.contains('menu-open'));
    lastY = y;
  };

  // ===== menu mobilne =====
  const mnav = $('#mnav'), mb = $('#menuBtn');
  const setMenu = open => {
    mnav.classList.toggle('open', open); mnav.setAttribute('aria-hidden', !open);
    mb.setAttribute('aria-expanded', open); document.body.classList.toggle('menu-open', open);
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) $('#menuClose').focus(); else mb.focus();
  };
  mb.addEventListener('click', () => setMenu(true));
  $('#menuClose').addEventListener('click', () => setMenu(false));
  $$('#mnav a').forEach(a => a.addEventListener('click', () => setMenu(false)));

  // ===== reveal przy przewijaniu =====
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  $$('[data-reveal]').forEach(el => reduce ? el.classList.add('in') : io.observe(el));

  // ===== podświetlanie słów w manifeście =====
  const st = $('[data-words]');
  if (st) st.innerHTML = st.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
  const words = st ? $$('.w', st) : [];

  // ===== rozdziały oferty (sticky) =====
  const chapIO = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const i = e.target.dataset.chap;
    $$('.chap-item').forEach(c => c.classList.toggle('on', c === e.target));
    $$('.chap-vis .v').forEach(v => v.classList.toggle('on', v.dataset.v === i));
  }), { rootMargin: '-45% 0px -45% 0px' });
  $$('.chap-item').forEach(c => chapIO.observe(c));

  // ===== kroki procesu =====
  const steps = $$('[data-step]'), track = $('#track'), stepsBox = steps[0].parentElement;
  const stepIO = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('on', e.isIntersecting || e.boundingClientRect.top < 0)), { rootMargin: '0px 0px -40% 0px' });
  steps.forEach(s => stepIO.observe(s));

  // ===== pętla przewijania: parallax, słowa, oś procesu =====
  const par = reduce ? [] : $$('[data-parallax]');
  let ticking = false;
  const frame = () => {
    ticking = false; onScrollHdr();
    const vh = innerHeight;
    par.forEach(img => {
      const r = img.parentElement.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const k = parseFloat(img.dataset.parallax) || .1;
      const p = (r.top + r.height / 2 - vh / 2) / vh;
      img.style.transform = `translate3d(0,${(-p * k * 100).toFixed(2)}%,0)`;
    });
    if (!reduce && st) {
      const r = st.getBoundingClientRect();
      const prog = Math.min(1, Math.max(0, (vh * .85 - r.top) / (r.height + vh * .35)));
      const n = Math.round(prog * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    }
    if (track) {
      const r = stepsBox.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, (vh * .5 - r.top) / r.height));
      track.style.setProperty('--p', (p * 100).toFixed(1) + '%');
    }
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); frame();

  // ===== portfolio: filtry + lightbox =====
  const grid = $('#grid'), tiles = $$('.tile', grid), moreBtn = $('#moreBtn');
  moreBtn.addEventListener('click', () => { grid.classList.add('showall'); moreBtn.parentElement.hidden = true; $$('.tile.more', grid).forEach(t => { t.classList.add('in'); if (!reduce) t.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.2,.7,.1,1)' }); }); });
  $$('.filters button').forEach(b => b.addEventListener('click', () => {
    $$('.filters button').forEach(x => x.setAttribute('aria-pressed', x === b));
    const f = b.dataset.f;
    grid.classList.toggle('filtered', f !== 'all');
    moreBtn.parentElement.hidden = f !== 'all' || grid.classList.contains('showall');
    tiles.forEach(t => {
      const show = f === 'all' || t.dataset.cat.split(' ').includes(f);
      t.classList.toggle('out', !show);
      if (show && !reduce) t.animate([{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.2,.7,.1,1)' });
    });
  }));
  const lb = $('#lb'), lbImg = $('#lbImg'); let cur = 0, opener = null;
  const vis = () => tiles.filter(t => t.offsetParent !== null);
  const show = i => {
    const v = vis(); cur = (i + v.length) % v.length; const t = v[cur];
    lbImg.classList.add('swap');
    const src = t.dataset.full; const pre = new Image(); pre.src = src;
    pre.onload = () => { lbImg.src = src; lbImg.alt = t.dataset.title; requestAnimationFrame(() => lbImg.classList.remove('swap')); };
    $('#lbKind').textContent = t.dataset.kind; $('#lbTitle').textContent = t.dataset.title;
    $('#lbCount').textContent = `${cur + 1} / ${v.length}`;
  };
  const openLb = t => { opener = t; lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; show(vis().indexOf(t)); $('#lbClose').focus(); };
  const closeLb = () => { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; opener && opener.focus(); };
  tiles.forEach(t => t.addEventListener('click', () => openLb(t)));
  $('#lbClose').addEventListener('click', closeLb);
  $('#lbPrev').addEventListener('click', () => show(cur - 1));
  $('#lbNext').addEventListener('click', () => show(cur + 1));
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-stage')) closeLb(); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (lb.classList.contains('open')) closeLb(); if (mnav.classList.contains('open')) setMenu(false); }
    if (!lb.classList.contains('open')) return;
    if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1);
  });
  let tx = 0; lb.addEventListener('touchstart', e => tx = e.touches[0].clientX, { passive: true });
  lb.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 50) show(cur + (d < 0 ? 1 : -1)); });

  // ===== przed / po =====
  const ba = $('#ba'), rng = $('input', ba);
  const setX = v => ba.style.setProperty('--x', v + '%');
  rng.addEventListener('input', () => setX(rng.value));
  if (!reduce) {
    const baIO = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; baIO.disconnect();
      const t0 = performance.now();
      const anim = t => { if (ba.dataset.touched) return; const k = Math.min(1, (t - t0) / 2200); const v = 50 + Math.sin(k * Math.PI * 2) * 30 * (1 - k); setX(v); rng.value = v; if (k < 1) requestAnimationFrame(anim); };
      setTimeout(() => requestAnimationFrame(anim), 500);
    }), { threshold: .5 });
    baIO.observe(ba);
  }
  ['pointerdown', 'keydown'].forEach(ev => rng.addEventListener(ev, () => ba.dataset.touched = 1));

  // ===== zakładki przykładowego projektu =====
  const tabs = $$('[role=tab]');
  const sel = t => {
    tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
    const p = $('#' + t.getAttribute('aria-controls'));
    if (!reduce) p.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'ease-out' });
  };
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => sel(t));
    t.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); sel(n); } });
  });

  // ===== kontakt: tylko skonfigurowane kanały =====
  const hrefs = {
    whatsapp: CONTACT.whatsapp && `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent('Dzień dobry, chciałbym porozmawiać o projekcie ogrodzenia.')}`,
    messenger: CONTACT.messenger, phone: CONTACT.phone && `tel:${CONTACT.phone}`
  };
  let any = false;
  $$('[data-ch]').forEach(a => { const h = hrefs[a.dataset.ch]; if (h) { a.href = h; any = true; } else a.hidden = true; });
  $('#todo').hidden = any;

  // ===== analityka (tylko z ID i za zgodą) =====
  const sendEvent = (name) => { if (window.gtag) gtag('event', name); };
  $$('[data-track]').forEach(a => a.addEventListener('click', () => sendEvent(a.dataset.track)));
  if (GA_ID) {
    const load = () => {
      const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`; document.head.appendChild(s);
      window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
      gtag('js', new Date()); gtag('config', GA_ID, { anonymize_ip: true });
    };
    const c = localStorage.getItem('mk-consent');
    if (c === 'yes') load(); else if (!c) {
      const bar = $('#consent'); bar.classList.add('show');
      $('#cOk').onclick = () => { localStorage.setItem('mk-consent', 'yes'); bar.classList.remove('show'); load(); };
      $('#cNo').onclick = () => { localStorage.setItem('mk-consent', 'no'); bar.classList.remove('show'); };
    }
  }
})();
