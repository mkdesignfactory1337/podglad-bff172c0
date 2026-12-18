/* MK Design Factory v4 — vanilla JS */
(() => {
  // ===== KONFIGURACJA (uzupełnij przed publikacją) =====
  const CONTACT = { whatsapp: '', messenger: '', phone: '' }; // np. '48500100200', 'https://m.me/strona', '+48500100200'
  const GA_ID = ''; // 'G-XXXXXXXXXX' — pusty = brak analityki i paska zgody

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;

  // wejście hero (raz)
  const hi = $('.hero-media img');
  const go = () => root.classList.add('ready');
  if (hi.complete) requestAnimationFrame(go); else { hi.addEventListener('load', go); setTimeout(go, 1500); }

  // nagłówek
  const hdr = $('#hdr'); let lastY = 0, tick = false;
  const onScroll = () => {
    tick = false; const y = scrollY;
    hdr.classList.toggle('scrolled', y > 30);
    hdr.classList.toggle('hide', y > 600 && y > lastY && !document.body.classList.contains('menu-open'));
    lastY = y;
  };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });

  // pasek z ceną na telefonie: po pierwszym ekranie, chowa się przy kontakcie
  const sbar = $('#sbar'), kontakt = $('#kontakt');
  let pastHero = false, atContact = false;
  const upd = () => { const on = pastHero && !atContact; sbar.classList.toggle('on', on); sbar.setAttribute('aria-hidden', !on); $('a', sbar).tabIndex = on ? 0 : -1; };
  new IntersectionObserver(([e]) => { pastHero = !e.isIntersecting; upd(); }).observe($('.hero'));
  new IntersectionObserver(([e]) => { atContact = e.isIntersecting; upd(); }).observe(kontakt);

  // menu mobilne
  const mnav = $('#mnav'), mb = $('#menuBtn');
  const setMenu = o => { mnav.classList.toggle('open', o); mnav.setAttribute('aria-hidden', !o); mb.setAttribute('aria-expanded', o); document.body.classList.toggle('menu-open', o); document.body.style.overflow = o ? 'hidden' : ''; (o ? $('#menuClose') : mb).focus(); };
  mb.addEventListener('click', () => setMenu(true)); $('#menuClose').addEventListener('click', () => setMenu(false));
  $$('#mnav a').forEach(a => a.addEventListener('click', () => setMenu(false)));

  // delikatne wejście przy przewijaniu (tylko przesunięcie; treść zawsze widoczna)
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -10% 0px' });
  $$('[data-rise], #chain').forEach(el => reduce ? el.classList.add('in') : io.observe(el));

  // przeglądarka arkuszy
  const thumbs = $$('.thumb'), panes = $$('.pane');
  const show = (i, focus) => {
    thumbs.forEach((t, k) => { const on = k === i; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    panes.forEach((p, k) => p.classList.toggle('on', k === i));
  };
  thumbs.forEach((t, i) => {
    t.addEventListener('click', () => show(i));
    t.addEventListener('keydown', e => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); show((i + d + thumbs.length) % thumbs.length, true); }
    });
  });

  // przed / po
  const ba = $('#ba'), rng = $('input', ba), setX = v => ba.style.setProperty('--x', v + '%');
  rng.addEventListener('input', () => setX(rng.value));
  ['pointerdown', 'keydown'].forEach(ev => rng.addEventListener(ev, () => ba.dataset.t = 1));
  if (!reduce) {
    const o = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; o.disconnect(); const t0 = performance.now();
      const a = t => { if (ba.dataset.t) return; const k = Math.min(1, (t - t0) / 1800); const v = 50 + Math.sin(k * Math.PI * 2) * 26 * (1 - k); setX(v); rng.value = v; if (k < 1) requestAnimationFrame(a); };
      setTimeout(() => requestAnimationFrame(a), 400);
    }), { threshold: .5 });
    o.observe(ba);
  }

  // realizacje: filtry, więcej, podgląd
  const grid = $('#grid'), tiles = $$('.tile', grid), moreBtn = $('#moreBtn');
  moreBtn.addEventListener('click', () => { grid.classList.add('all'); moreBtn.hidden = true; });
  $$('.filters button').forEach(b => b.addEventListener('click', () => {
    $$('.filters button').forEach(x => x.setAttribute('aria-pressed', x === b));
    const f = b.dataset.f;
    grid.classList.toggle('filtered', f !== 'all');
    if (f !== 'all') grid.classList.add('all');
    moreBtn.hidden = grid.classList.contains('all');
    tiles.forEach(t => {
      const on = f === 'all' || t.dataset.cat.split(' ').includes(f);
      t.classList.toggle('out', !on);
      if (on && !reduce) t.animate([{ opacity: 0, transform: 'scale(.98)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
    });
  }));
  const lb = $('#lb'), li = $('#lbImg'); let cur = 0, opener = null;
  const vis = () => tiles.filter(t => t.offsetParent !== null);
  const open = i => {
    const v = vis(); cur = (i + v.length) % v.length; const t = v[cur];
    li.classList.add('swap'); const p = new Image(); p.src = t.dataset.full;
    p.onload = () => { li.src = p.src; li.alt = t.dataset.title; li.classList.remove('swap'); };
    $('#lbKind').textContent = t.dataset.kind; $('#lbTitle').textContent = t.dataset.title; $('#lbCount').textContent = `${cur + 1} / ${v.length}`;
  };
  const lbOpen = t => { opener = t; lb.classList.add('open'); lb.setAttribute('aria-hidden', 'false'); document.body.style.overflow = 'hidden'; open(vis().indexOf(t)); $('#lbClose').focus(); };
  const lbClose = () => { lb.classList.remove('open'); lb.setAttribute('aria-hidden', 'true'); document.body.style.overflow = ''; opener && opener.focus(); };
  tiles.forEach(t => t.addEventListener('click', () => lbOpen(t)));
  $('#lbClose').addEventListener('click', lbClose); $('#lbPrev').addEventListener('click', () => open(cur - 1)); $('#lbNext').addEventListener('click', () => open(cur + 1));
  lb.addEventListener('click', e => { if (e.target === lb || e.target.classList.contains('lb-stage')) lbClose(); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (lb.classList.contains('open')) lbClose(); if (mnav.classList.contains('open')) setMenu(false); }
    if (lb.classList.contains('open')) { if (e.key === 'ArrowRight') open(cur + 1); if (e.key === 'ArrowLeft') open(cur - 1); }
  });
  let sx = 0; lb.addEventListener('touchstart', e => sx = e.touches[0].clientX, { passive: true });
  lb.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 50) open(cur + (d < 0 ? 1 : -1)); });

  // kontakt: tylko skonfigurowane kanały
  const href = { whatsapp: CONTACT.whatsapp && `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent('Dzień dobry, chciałbym porozmawiać o projekcie ogrodzenia.')}`, messenger: CONTACT.messenger, phone: CONTACT.phone && `tel:${CONTACT.phone}` };
  let any = false; $$('[data-ch]').forEach(a => { const h = href[a.dataset.ch]; if (h) { a.href = h; any = true; } else a.hidden = true; });
  $('#todo').hidden = any;

  // analityka: tylko z ID i za zgodą
  $$('[data-track]').forEach(a => a.addEventListener('click', () => window.gtag && gtag('event', a.dataset.track)));
  if (GA_ID) {
    const load = () => { const s = document.createElement('script'); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`; document.head.appendChild(s); window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag('js', new Date()); gtag('config', GA_ID, { anonymize_ip: true }); };
    const c = localStorage.getItem('mk-consent');
    if (c === 'yes') load(); else if (!c) { const b = $('#consent'); b.classList.add('show'); $('#cOk').onclick = () => { localStorage.setItem('mk-consent', 'yes'); b.classList.remove('show'); load(); }; $('#cNo').onclick = () => { localStorage.setItem('mk-consent', 'no'); b.classList.remove('show'); }; }
  }
})();

/* ===== v5: strona żyje ===== */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // linie pod nagłówkami sekcji rysują się przy wejściu
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
  $$('.sheet-head').forEach(el => reduce ? el.classList.add('in') : io.observe(el));
  if (reduce) { $$('.chain li').forEach(li => li.classList.add('lit')); return; }

  // hero: głębia (kursor + przewijanie), zdjęcie i wymiary na różnych warstwach
  const hero = $('.hero'), hm = $('.hero-media');
  let hx = 0, hy = 0, sy = 0;
  const hset = () => { hm.style.setProperty('--hx', (hx * -14) + 'px'); hm.style.setProperty('--hy', (hy * -10 + sy * 0.18) + 'px');
    hm.style.setProperty('--dx', (hx * -26) + 'px'); hm.style.setProperty('--dy', (hy * -18 + sy * 0.08) + 'px'); };
  if (fine) hero.addEventListener('pointermove', e => { hx = e.clientX / innerWidth * 2 - 1; hy = e.clientY / innerHeight * 2 - 1; hset(); });
  hero.addEventListener('pointerleave', () => { hx = hy = 0; hset(); });

  // proces: linia rośnie razem z przewijaniem, etapy zapalają się po kolei
  const chain = $('#chain'), lis = $$('li', chain);
  let tick = false;
  const onScroll = () => {
    tick = false; sy = Math.min(scrollY, innerHeight); hset();
    const r = chain.getBoundingClientRect(), vh = innerHeight;
    const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.55)));
    chain.style.setProperty('--p', p.toFixed(3));
    lis.forEach((li, i) => li.classList.toggle('lit', p >= (i + 0.15) / lis.length));
  };
  addEventListener('scroll', () => { if (!tick) { tick = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  if (!fine) return;
  // realizacje: przechylenie kart 3D + odblask pod kursorem
  $$('.tile').forEach(t => {
    t.addEventListener('pointermove', e => { const r = t.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      t.style.setProperty('--rx', ((x - .5) * 7).toFixed(2) + 'deg'); t.style.setProperty('--ry', ((.5 - y) * 6).toFixed(2) + 'deg');
      t.style.setProperty('--gx', (x * 100) + '%'); t.style.setProperty('--gy', (y * 100) + '%'); });
    t.addEventListener('pointerleave', () => { t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg'); });
  });
  // przyciski główne lekko przyciągają się do kursora
  $$('.btn-main,.btn-dark').forEach(b => {
    b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${((e.clientX - r.left) / r.width - .5) * 6}px,${((e.clientY - r.top) / r.height - .5) * 5}px)`; });
    b.addEventListener('pointerleave', () => { b.style.transform = ''; });
  });
})();
