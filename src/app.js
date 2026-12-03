(() => {
'use strict';

/* ─────────────────────────────────────────────────────────────
   CONFIG: the only place to edit contact details.
   whatsapp: international format, digits only, e.g. "9665XXXXXXXX".
   While it is empty, every WhatsApp button scrolls to the contact
   section and the number line stays hidden.
   ───────────────────────────────────────────────────────────── */
const CONFIG = {
  whatsapp: '966551386723',
  message: {
    ar: 'مرحبًا سامي، أريد مراجعة مجانية لثلاث صفحات من متجري: ',
    en: "Hi Sami, I'd like a free review of three pages of my store: "
  }
};

const root = document.documentElement;
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
const G = window.gsap, ST = window.ScrollTrigger;
const motion = !!(G && ST) && !reduce;
const lang = () => (root.lang === 'en' ? 'en' : 'ar');
const hh = () => parseFloat(getComputedStyle(root).getPropertyValue('--hh')) || 72;
let menuOpen = false;

/* ── contact links ─────────────────────────────────────────── */
function updateWA() {
  const n = (CONFIG.whatsapp || '').replace(/\D/g, '');
  $$('[data-wa]').forEach(a => {
    if (n) {
      a.href = 'https://wa.me/' + n + '?text=' + encodeURIComponent(CONFIG.message[lang()]);
      a.target = '_blank'; a.rel = 'noopener';
      a.removeAttribute('data-scroll');
    } else {
      a.href = '#contact';
      a.setAttribute('data-scroll', '');
    }
  });
  const box = $('#waNum');
  if (n && box) { box.hidden = false; $('#waNumTxt').textContent = '+' + n; }
}
updateWA();
{ const q0 = document.getElementById("qTyped"); if (q0 && q0.dataset[lang()]) q0.textContent = q0.dataset[lang()]; }

$$('.copy[data-copy]').forEach(btn => btn.addEventListener('click', () => {
  const src = document.getElementById(btn.dataset.copy);
  if (!src) return;
  const done = () => { btn.firstElementChild.textContent = 'تم النسخ'; btn.lastElementChild.textContent = 'Copied'; };
  const fallback = () => { const r = document.createRange(); r.selectNodeContents(src); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
  try { navigator.clipboard.writeText(src.textContent).then(done, fallback); } catch (e) { fallback(); }
}));

/* ── split headings into words (never letters: Arabic must stay joined) ── */
function splitWords(rootEl) {
  if (rootEl.dataset.splitDone) return;
  rootEl.dataset.splitDone = '1';
  const walk = node => {
    Array.from(node.childNodes).forEach(n => {
      if (n.nodeType === 3) {
        if (!n.textContent.trim()) return;
        const frag = document.createDocumentFragment();
        // In Arabic text, keep runs of Latin words ("Search Console") in one box:
        // separate inline-blocks would be reordered right-to-left by the bidi algorithm.
        const inAr = !!(n.parentElement && n.parentElement.closest('.ar, [lang="ar"]'));
        const isLtr = t => /[A-Za-z0-9]/.test(t) && !/[؀-ۿ]/.test(t);
        const toks = [];
        n.textContent.split(/(\s+)/).filter(Boolean).forEach(t => {
          const L = toks.length;
          if (inAr && isLtr(t) && L >= 2 && /^\s+$/.test(toks[L - 1]) && isLtr(toks[L - 2])) { toks[L - 2] += ' ' + t; toks.pop(); }
          else toks.push(t);
        });
        toks.forEach(p => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          const i = document.createElement('span'); i.className = 'wi'; i.textContent = p;
          w.appendChild(i); frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !n.matches('svg, br, .note, .sr')) {
        walk(n);
      }
    });
  };
  walk(rootEl);
}
$$('[data-split]').forEach(splitWords);
splitWords($('#mani'));

/* nearest element that is laid out in both languages (used as a trigger) */
const host = el => {
  let p = el.parentElement;
  while (p && (p.tagName === 'SPAN' || p.classList.contains('ar') || p.classList.contains('en'))) p = p.parentElement;
  return p || el;
};

/* ── smooth scroll ─────────────────────────────────────────── */
let lenis = null;
if (motion) {
  G.registerPlugin(ST);
  G.config({ nullTargetWarn: false });
  if (window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.95 });
    lenis.on('scroll', ST.update);
    G.ticker.add(t => lenis.raf(t * 1000));
    G.ticker.lagSmoothing(0);
  }
}

function scrollToHash(h) {
  if (h === '#top' || h === '#') {
    if (lenis) lenis.scrollTo(0, { duration: 1.6 }); else scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    return;
  }
  const el = document.querySelector(h);
  if (!el) return;
  let y;
  if (h === '#contact') y = document.documentElement.scrollHeight - innerHeight;
  else y = el.getBoundingClientRect().top + scrollY - hh() + 1;
  if (lenis) lenis.scrollTo(y, { duration: 1.5, easing: t => 1 - Math.pow(1 - t, 4) });
  else scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
}
document.addEventListener('click', e => {
  const a = e.target.closest('a[data-scroll]');
  if (!a) return;
  const h = a.getAttribute('href');
  if (!h || h.charAt(0) !== '#') return;
  e.preventDefault();
  closeMenu(true);
  scrollToHash(h);
});

/* ── header: solid on scroll, hides going down, progress line ─ */
const hdr = $('#hdr'), prog = $('#prog'), dock = $('#dock'), mainEl = $('#main'), hero = $('#top');
let lastY = 0, ticking = false;
function onScroll() {
  const y = scrollY;
  hdr.classList.toggle('is-solid', y > 24);
  if (y > innerHeight * 0.7 && y > lastY + 3 && !menuOpen) hdr.classList.add('is-hidden');
  else if (y < lastY - 3 || y < 200) hdr.classList.remove('is-hidden');
  lastY = y;
  const max = document.documentElement.scrollHeight - innerHeight;
  prog.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
  const mb = mainEl.getBoundingClientRect().bottom;
  dock.classList.toggle('is-on', y > hero.offsetHeight * 0.75 && mb > innerHeight + 60);
  ticking = false;
}
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
onScroll();

/* active section in the nav */
const navLinks = $$('[data-nav]');
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      const id = en.target.id === 'faq' ? 'about' : en.target.id === 'process' ? 'fixes' : en.target.id;
      navLinks.forEach(a => a.classList.toggle('is-active', a.dataset.nav === id));
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  ['results', 'work', 'fixes', 'process', 'about', 'faq', 'contact'].forEach(id => { const s = document.getElementById(id); if (s) io.observe(s); });
}

/* ── mobile menu ───────────────────────────────────────────── */
const menu = $('#menu'), menuBtn = $('#menuBtn');

function openMenu() {
  menuOpen = true;
  menu.classList.add('is-open'); menu.setAttribute('aria-hidden', 'false');
  menuBtn.setAttribute('aria-expanded', 'true');
  hdr.classList.remove('is-hidden');
  if (lenis) lenis.stop();
  if (motion) {
    G.fromTo(menu, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 0.8, ease: 'expo.out' });
    G.fromTo($$('#menu nav a'), { yPercent: 70, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.8, stagger: 0.05, ease: 'expo.out', delay: 0.12 });
    G.fromTo('#menu .menu-foot', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6, delay: 0.4 });
  } else menu.style.clipPath = 'none';
}
function closeMenu(instant) {
  if (!menuOpen) return;
  menuOpen = false;
  menuBtn.setAttribute('aria-expanded', 'false');
  menu.setAttribute('aria-hidden', 'true');
  if (lenis) lenis.start();
  const end = () => { menu.classList.remove('is-open'); menu.style.clipPath = ''; };
  if (motion && !instant) G.to(menu, { clipPath: 'inset(0 0 100% 0)', duration: 0.6, ease: 'expo.inOut', onComplete: end });
  else end();
}
menuBtn.addEventListener('click', () => (menuOpen ? closeMenu() : openMenu()));
addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });

/* ── language ──────────────────────────────────────────────── */
const TITLES = { ar: "سامي شرّاب | SEO لمتاجر سلة وزد وشوبيفاي", en: "Sami Shurrab | SEO for Salla, Zid & Shopify stores" };
const inArtifact = !document.querySelector("link[rel=canonical]");
function setTitle() { if (!inArtifact) document.title = TITLES[lang()]; }
setTitle();
function setLang(l) {
  root.lang = l; root.dir = l === 'ar' ? 'rtl' : 'ltr';
  store.set('sami-lang', l);
  setTitle();
  const q = document.getElementById('qTyped');
  if (q && q.dataset[l]) q.textContent = q.dataset[l];
  updateWA();
  if (motion) ST.refresh();
}
$('#langBtn').addEventListener('click', () => {
  const next = lang() === 'ar' ? 'en' : 'ar';
  if (!motion) { setLang(next); return; }
  const parts = [mainEl, $('#contact'), $('.hdr-in')];
  G.to(parts, { opacity: 0, y: 8, duration: 0.25, ease: 'power2.in', onComplete: () => {
    setLang(next);
    G.fromTo(parts, { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out', clearProps: 'transform,opacity' });
  } });
});

/* ── theme: paper / night desk, revealed in a circle from the switch ── */
const themeBtn = $('#themeBtn');
const curTheme = () => (root.dataset.mode === 'dark' ? 'dark' : 'light');
themeBtn.addEventListener('click', () => {
  const next = curTheme() === 'dark' ? 'light' : 'dark';
  const apply = () => { root.dataset.mode = next; store.set('sami-theme', next); };
  if (document.startViewTransition && !reduce) {
    const r = themeBtn.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height / 2;
    const rad = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(apply);
    vt.ready.then(() => {
      root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + rad + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 750, easing: 'cubic-bezier(.16,1,.3,1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(() => {});
  } else apply();
});

/* ── FAQ ───────────────────────────────────────────────────── */
let faqT;
$$('.qa > button').forEach(b => b.addEventListener('click', () => {
  const qa = b.parentElement, open = qa.hasAttribute('data-open');
  if (open) qa.removeAttribute('data-open'); else qa.setAttribute('data-open', '');
  b.setAttribute('aria-expanded', String(!open));
  if (motion) { clearTimeout(faqT); faqT = setTimeout(() => ST.refresh(), 620); }
}));

/* ── magnetic buttons ──────────────────────────────────────── */
if (finePointer && !reduce) $$('[data-magnet]').forEach(b => {
  b.addEventListener('pointermove', e => {
    const r = b.getBoundingClientRect();
    b.style.setProperty('--bx', ((e.clientX - r.left - r.width / 2) * 0.22).toFixed(1) + 'px');
    b.style.setProperty('--by', ((e.clientY - r.top - r.height / 2) * 0.32).toFixed(1) + 'px');
  });
  b.addEventListener('pointerleave', () => { b.style.setProperty('--bx', '0px'); b.style.setProperty('--by', '0px'); });
});

/* ══════════════════════════════════════════════════════════════
   MOTION
   ══════════════════════════════════════════════════════════════ */
if (!motion) { root.classList.add('ready'); return; }

const mm = G.matchMedia();
const DESK = '(min-width: 960px) and (min-height: 640px)';

/* small helpers for the editor's tools (all driven by CSS variables,
   so the same tween draws right-to-left in Arabic and left-to-right in English) */
const sweep = (el, o = {}) => G.fromTo(el, { '--mk': 0 }, Object.assign({ '--mk': 1, duration: 0.9, ease: 'power2.inOut' }, o));
const strike = (el, o = {}) => G.fromTo(el, { '--st': 0 }, Object.assign({ '--st': 1, duration: 0.6, ease: 'power2.inOut' }, o));
const write = (el, o = {}) => G.fromTo(el, { '--p': 0 }, Object.assign({ '--p': 1, duration: 1.1, ease: 'power1.inOut' }, o));
const draw = (el, o = {}) => G.fromTo(el, { attr: { 'stroke-dasharray': 1, 'stroke-dashoffset': 1 } }, Object.assign({ attr: { 'stroke-dashoffset': 0 }, duration: 0.9, ease: 'power2.inOut' }, o));

/* ── preloader → hero intro ────────────────────────────────── */
if (!location.hash) { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; scrollTo(0, 0); }
if (lenis) lenis.stop();
const seen = (() => { try { return sessionStorage.getItem('sami-seen'); } catch (e) { return null; } })();
try { sessionStorage.setItem('sami-seen', '1'); } catch (e) {}

const qEl = $('#qTyped');
const qText = () => qEl.dataset[lang()] || qEl.textContent;
function heroIn() {
  const q = qText();
  const tl = G.timeline({ defaults: { ease: 'expo.out' } });
  tl.fromTo('#hero-h .wi', { yPercent: 115 }, { yPercent: 0, duration: 1.2, stagger: 0.055 }, 0)
    .fromTo('[data-hero="fade"]', { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, stagger: 0.09 }, 0.25)
    .fromTo('#hero-h .mk', { '--mk': 0 }, { '--mk': 1, duration: 0.9, ease: 'power2.inOut' }, 0.85)
    .fromTo('.serp', { y: 80, rotate: 5, opacity: 0 }, { y: 0, rotate: -1.2, opacity: 1, duration: 1.4 }, 0.1)
    .fromTo('.serp-cap', { opacity: 0 }, { opacity: 1, duration: 0.8 }, 0.9)
    .fromTo('#cue', { opacity: 0, y: -10 }, { opacity: 1, y: 0, duration: 0.8 }, 1.2)
    .add(() => { qEl.textContent = ''; }, 0.55)
    .to({ n: 0 }, { n: q.length, duration: q.length * 0.055, ease: 'none',
      onUpdate() { qEl.textContent = q.slice(0, Math.round(this.targets()[0].n)); },
      onComplete() { qEl.textContent = qText(); } }, 0.6)
    .fromTo('#resList .res', { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, stagger: 0.08 }, 0.9);
  return tl;
}

const intro = G.timeline({ defaults: { ease: 'expo.out' }, onComplete: () => { root.classList.add('ready'); if (lenis) lenis.start(); ST.refresh(); } });
G.set('.pl-logo .lg-mk', { scaleX: 0, transformOrigin: '0% 50%' });
G.set('.pl-logo .lg-ul', { attr: { 'stroke-dasharray': 82, 'stroke-dashoffset': 82 } });
intro.from('.pl-logo .lg-ami', { opacity: 0, y: 10, duration: 1 }, 0.1)
  .from('.pl-logo .lg-s', { opacity: 0, y: 6, duration: 0.9 }, 0.22)
  .to('.pl-logo .lg-mk', { scaleX: 1, duration: 0.75, ease: 'power3.inOut' }, 0.5)
  .to('.pl-logo .lg-ul', { attr: { 'stroke-dashoffset': 0 }, duration: 0.6, ease: 'power2.inOut' }, 1.05)
  .to('#pl', { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.05, ease: 'expo.inOut' }, 1.75)
  .add(heroIn(), 2.0);
if (seen) intro.timeScale(1.8);

/* ── hero: the store's result gets edited, then climbs ─────── */
const you = $('#resYou'), others = $$('#resList .res:not(.you)'), lensN = $('#lensN');
const rank = { v: 4 };
lensN.textContent = '#4';
G.set('#youOld', { '--st': 0 });
G.set('#youNew', { '--p': 0 });
G.set('#youTick', { scale: 0 });
G.set('#youTick path', { attr: { 'stroke-dasharray': 1, 'stroke-dashoffset': 1 } });
G.set('#serpNote', { '--p': 0 });
const serpTL = G.timeline({ paused: true, defaults: { ease: 'power2.inOut' } });
serpTL.fromTo('#cue', { opacity: 1 }, { opacity: 0, duration: 0.2 }, 0)
  .fromTo('#youOld', { '--st': 0 }, { '--st': 1, duration: 0.6 }, 0.05)
  .fromTo('#youOld', { opacity: 1 }, { opacity: 0, duration: 0.35 }, '+=0.08')
  .fromTo('#youNew', { '--p': 0 }, { '--p': 1, duration: 0.8, ease: 'none' }, '<')
  .addLabel('rise', '+=0.1')
  .fromTo(you, { y: 0 }, { y: () => -(you.offsetTop - others[0].offsetTop), duration: 1.3, ease: 'power3.inOut' }, 'rise')
  .fromTo(others, { y: 0 }, { y: () => you.offsetHeight + 10, duration: 1.3, ease: 'power3.inOut', stagger: 0.05 }, 'rise')
  .fromTo(rank, { v: 4 }, { v: 1, duration: 1.3, ease: 'power3.inOut', onUpdate() {
      const r = Math.round(rank.v);
      lensN.textContent = '#' + r;
      others.forEach((o, i) => { o.querySelector('.res-rank').textContent = (i + 1 >= r ? i + 2 : i + 1); });
    } }, 'rise')
  .fromTo('#youTick', { scale: 0 }, { scale: 1, duration: 0.35, ease: 'back.out(2.2)' })
  .fromTo('#youTick path', { attr: { 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': 0 }, duration: 0.4 }, '<0.05')
  .fromTo('#serpNote', { '--p': 0 }, { '--p': 1, duration: 0.8, ease: 'none' }, '<0.1')
  .to({}, { duration: 0.25 });

mm.add({ desk: DESK, mob: '(max-width: 959px), (max-height: 639px)' }, ctx => {
  if (ctx.conditions.desk) {
    ST.create({ trigger: '#top', start: 'top top', end: '+=115%', pin: true, scrub: 0.8, animation: serpTL, invalidateOnRefresh: true, anticipatePin: 1 });
    G.to('.hero-copy', { y: -40, opacity: 0.35, ease: 'none', scrollTrigger: { trigger: '#top', start: 'top top', end: '+=115%', scrub: true } });
  } else {
    ST.create({ trigger: '#resList', start: 'top 72%', once: true, onEnter: () => serpTL.play() });
  }
  return () => { serpTL.pause(0); };
});

/* lens floats with the pointer */
if (finePointer) {
  const lens = $('#lens');
  const qx = G.quickTo(lens, 'x', { duration: 0.9, ease: 'power3.out' }), qy = G.quickTo(lens, 'y', { duration: 0.9, ease: 'power3.out' });
  hero.addEventListener('pointermove', e => { qx((e.clientX / innerWidth - 0.5) * 18); qy((e.clientY / innerHeight - 0.5) * 14); });
}

/* ── marquee: drifts on its own, speeds up and flips with the scroll ── */
(() => {
  const row = $('#marq'), set = row.firstElementChild;
  row.appendChild(set.cloneNode(true)); row.appendChild(set.cloneNode(true));
  let off = 0, dir = 1, skew = 0;
  G.ticker.add((t, dt) => {
    const v = lenis ? lenis.velocity : 0;
    if (v > 0.2) dir = 1; else if (v < -0.2) dir = -1;
    const W = set.offsetWidth || 1;
    off += (0.55 + Math.min(Math.abs(v), 60) * 0.35) * dir * (dt / 16.7);
    const m = ((off % W) + W) % W;
    const x = root.dir === 'rtl' ? m : -m;
    skew += ((Math.max(-7, Math.min(7, -v * 0.25))) - skew) * 0.12;
    row.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0) skewX(' + skew.toFixed(2) + 'deg)';
  });
})();

/* ── section headings: words rise, then the one marker sweeps ── */
$$('[data-split]').forEach(h => {
  if (h.id === 'hero-h' || h.id === 'foot-h') return;
  const tl = G.timeline({ scrollTrigger: { trigger: h, start: 'top 86%', once: true } });
  tl.fromTo(h.querySelectorAll('.wi'), { yPercent: 115 }, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.045 });
  const m = h.querySelectorAll('.mk');
  if (m.length) tl.fromTo(m, { '--mk': 0 }, { '--mk': 1, duration: 0.9, ease: 'power2.inOut' }, 0.55);
});

/* labels and running copy: a soft rise */
ST.batch('.sec-head > .label, .sec-head > p, .about-copy > p, .about-copy > .label, .facts > div, .qa, .mani-sign, .mani .label, .foot-side > *, .track-legend', {
  start: 'top 90%', once: true,
  onEnter: els => G.fromTo(els, { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.07, overwrite: true })
});

/* markers, strikes, notes and pen circles outside the scripted scenes */
const scripted = el => el.closest('#top, #mani, #audit, [data-split], #foot-h, .case, #rankTile');
$$('[data-mk]').forEach(el => { if (!scripted(el)) sweep(el, { delay: 0.35, scrollTrigger: { trigger: host(el), start: 'top 84%', once: true } }); });
$$('[data-strike]').forEach(el => { if (!scripted(el)) strike(el, { scrollTrigger: { trigger: host(el), start: 'top 84%', once: true } }); });
$$('[data-note]').forEach(el => { if (!scripted(el)) write(el, { delay: 0.6, scrollTrigger: { trigger: host(el), start: 'top 88%', once: true } }); });

/* ── manifesto: the paragraph is read word by word; the cliché gets struck ── */
$$('#mani > .ar, #mani > .en').forEach(part => {
  const words = $$('.wi', part);
  const s = $('.strike', part), note = $('.note', part), mk = $('.mk', part);
  const idx = el => { const ws = $$('.wi', el); return words.indexOf(ws[ws.length - 1]); };
  G.set(words, { opacity: 0.16 });
  G.set(s, { '--st': 0 }); G.set(note, { '--p': 0 }); G.set(mk, { '--mk': 0 });
  const step = 0.1;
  const tl = G.timeline({ scrollTrigger: { trigger: '#mani', start: 'top 80%', end: 'bottom 42%', scrub: 0.7 } });
  tl.to(words, { opacity: 1, duration: 0.35, stagger: step, ease: 'none' }, 0)
    .to(s, { '--st': 1, duration: 0.5, ease: 'power1.inOut' }, idx(s) * step + 0.3)
    .to(note, { '--p': 1, duration: 0.9, ease: 'none' }, idx(s) * step + 0.7)
    .to(mk, { '--mk': 1, duration: 0.6, ease: 'power1.inOut' }, idx(mk) * step + 0.2);
});

/* ── results ───────────────────────────────────────────────── */
const fmt = (el, v) => { const d = +el.dataset.dec || 0; el.textContent = (el.dataset.pre || '') + v.toFixed(d) + (el.dataset.suf || ''); };
$$('[data-count]').forEach(el => {
  const end = parseFloat(el.dataset.count);
  fmt(el, 0);
  ST.create({ trigger: el.closest('.tile, .cs, .case') || el, start: 'top 86%', once: true, onEnter: () => {
    const o = { v: 0 };
    G.to(o, { v: end, duration: 2, ease: 'power3.out', delay: 0.15, onUpdate: () => fmt(el, o.v), onComplete: () => fmt(el, end) });
  } });
});

const tiles = $$('[data-tile]');
tiles.forEach((t, i) => G.set(t, { y: 70, opacity: 0, rotate: [-1.6, 1.2, -0.8, 1.6, -1.1][i % 5] }));
ST.batch(tiles, { start: 'top 90%', once: true,
  onEnter: els => G.to(els, { y: 0, opacity: 1, rotate: 0, duration: 1.2, ease: 'expo.out', stagger: 0.09 }) });

const bigMk = $('.tile.big .mk'), bigNote = $('.tile.big .note');
G.set(bigMk, { '--mk': 0 }); G.set($$('.tile.big .note'), { '--p': 0 }); G.set($$('.clever .mk'), { '--mk': 0 });
ST.create({ trigger: '.tile.big', start: 'top 75%', once: true, onEnter: () => {
  sweep(bigMk, { delay: 0.5, duration: 1.1 });
  write($$('.tile.big .note'), { delay: 1.4 });
} });
ST.create({ trigger: '.clever', start: 'top 85%', once: true, onEnter: () => sweep($$('.clever .mk'), { delay: 0.9 }) });

/* rank track: the dot walks from 17.1 to 12, the "12" gets circled */
(() => {
  const toEl = $('#rankTo'), circle = $('#rankTile [data-draw]');
  G.set('#trackFill', { scaleX: 0 });
  G.set('#dotNow', { '--x': 15.26 });
  G.set(circle, { attr: { 'stroke-dasharray': 1, 'stroke-dashoffset': 1 } });
  const o = { v: 17.1 };
  toEl.textContent = '17.1';
  const tl = G.timeline({ paused: true });
  tl.to('#trackFill', { scaleX: 1, duration: 1.6, ease: 'power3.inOut' }, 0.2)
    .to('#dotNow', { '--x': 42.11, duration: 1.6, ease: 'power3.inOut' }, 0.2)
    .to(o, { v: 12, duration: 1.6, ease: 'power3.inOut', onUpdate: () => { toEl.textContent = o.v.toFixed(1); }, onComplete: () => { toEl.textContent = '12'; } }, 0.2)
    .to(circle, { attr: { 'stroke-dashoffset': 0 }, duration: 0.9, ease: 'power2.inOut' }, 1.75);
  ST.create({ trigger: '#rankTile', start: 'top 78%', once: true, onEnter: () => tl.play() });
})();

/* ── case studies: sheets slide in, settle, and get buried by the next one ── */
const cases = $$('.case');
cases.forEach(c => {
  const s = $$('[data-strike]', c), m = $$('[data-mk]', c), n = $$('[data-note]', c);
  G.set(s, { '--st': 0 }); G.set(m, { '--mk': 0 }); G.set(n, { '--p': 0 });
  const tl = G.timeline({ scrollTrigger: { trigger: c, start: 'top 72%', once: true } });
  tl.fromTo($$('.case-top, .case-name, .case-role', c), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.08 }, 0)
    .fromTo($$('.ba, .case-stats, .cmp-wrap, .cmp-foot', c), { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: 0.1 }, 0.1)
    .to(s, { '--st': 1, duration: 0.7, ease: 'power2.inOut' }, 0.6)
    .to(m, { '--mk': 1, duration: 0.9, ease: 'power2.inOut' }, 1.1)
    .to(n, { '--p': 1, duration: 1.1, ease: 'power1.inOut' }, 1.5);
});
mm.add(DESK, () => {
  cases.forEach((c, i) => {
    G.fromTo(c, { rotate: i % 2 ? -2.4 : 2.4, y: 40 }, { rotate: 0, y: 0, ease: 'none',
      scrollTrigger: { trigger: c, start: 'top bottom', end: 'top 55%', scrub: true } });
    const next = cases[i + 1];
    if (!next) return;
    G.fromTo(c, { scale: 1, '--dim': 0 }, { scale: 0.93, '--dim': 0.5, ease: 'none',
      scrollTrigger: { trigger: next, start: 'top bottom', end: () => 'top ' + (hh() + 24 + (i + 1) * 18) + 'px', scrub: true, invalidateOnRefresh: true } });
  });
});

/* ── what I fix: the audit sheet is corrected line by line while pinned ── */
(() => {
  const rows = $$('.audit-row'), items = $$('.fix-item'), grid = $('#fixGrid');
  const prep = () => {
    rows.forEach(r => {
      G.set($$('[data-step-strike]', r), { '--st': 0 });
      G.set($$('[data-step-after]', r), { opacity: 0, y: 10 });
      G.set($$('[data-step-mk]', r), { '--mk': 0 });
      G.set($$('[data-step-tick]', r), { attr: { 'stroke-dasharray': 1, 'stroke-dashoffset': 1 } });
    });
    G.set($$('[data-step-note]'), { '--p': 0 });
  };
  const rowTL = (tl, r, at) => tl
    .to($$('[data-step-strike]', r), { '--st': 1, duration: 0.5, ease: 'power2.inOut' }, at)
    .to($$('[data-step-after]', r), { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' }, '-=0.1')
    .to($$('[data-step-mk]', r), { '--mk': 1, duration: 0.5, ease: 'power2.inOut' }, '-=0.15')
    .to($$('[data-step-tick]', r), { attr: { 'stroke-dashoffset': 0 }, duration: 0.35, ease: 'power2.out' }, '-=0.2');
  const setActive = i => items.forEach((it, k) => it.classList.toggle('is-on', k === i));

  mm.add({ desk: '(min-width: 960px) and (min-height: 760px)', other: '(max-width: 959px), (max-height: 759px)' }, ctx => {
    prep();
    if (ctx.conditions.desk) {
      grid.classList.add('is-pinned');
      setActive(0);
      const tl = G.timeline();
      const marks = [];
      rows.forEach((r, i) => { marks.push(i * 1.6); rowTL(tl, r, i * 1.6); });
      tl.to($$('[data-step-note]'), { '--p': 1, duration: 0.8, ease: 'none' }, rows.length * 1.6 - 0.2).to({}, { duration: 0.3 });
      ST.create({ trigger: grid, start: 'center center', end: '+=' + rows.length * 60 + '%', pin: '#fixes', pinSpacing: true, scrub: 0.7, animation: tl,
      });
      tl.eventCallback("onUpdate", () => { const t = tl.time(); let a = 0; marks.forEach((m, i) => { if (t >= m - 0.05) a = i; }); setActive(a); });
      G.fromTo('#audit', { rotate: 4, y: 80, opacity: 0 }, { rotate: 0, y: 0, opacity: 1, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: '#fixes', start: 'top 70%', once: true } });
      return () => { grid.classList.remove('is-pinned'); items.forEach(it => it.classList.remove('is-on')); };
    }
    rows.forEach(r => { const tl = G.timeline({ scrollTrigger: { trigger: r, start: 'top 82%', once: true } }); rowTL(tl, r, 0); });
    write($$('[data-step-note]'), { scrollTrigger: { trigger: '.audit-foot', start: 'top 90%', once: true } });
    ST.batch('.fix-item', { start: 'top 90%', once: true, onEnter: els => G.fromTo(els, { y: 24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: 'expo.out', stagger: 0.08, overwrite: true }) });
  });
})();

/* ── process: the red pen runs through the four steps ─────────── */
(() => {
  const steps = $$('.step');
  const circles = steps.map(s => $('.step-n path', s));
  mm.add({ desk: '(min-width: 960px)', mob: '(max-width: 959px)' }, ctx => {
    G.set(circles, { attr: { 'stroke-dasharray': 1, 'stroke-dashoffset': 1 } });
    G.set($$('.step h3, .step p'), { opacity: 0, y: 18 });
    G.set($$('.step-n'), { opacity: 0.25 });
    const reveal = (tl, s, i, at) => tl
      .to($('.step-n', s), { opacity: 1, duration: 0.2 }, at)
      .to(circles[i], { attr: { 'stroke-dashoffset': 0 }, duration: 0.5, ease: 'power2.inOut' }, at)
      .to($$('h3, p', s), { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: 'power2.out' }, at + 0.1);
    if (ctx.conditions.desk) {
      const tl = G.timeline({ scrollTrigger: { trigger: '#steps', start: 'top 78%', end: 'bottom 62%', scrub: 0.7 } });
      tl.fromTo('#procPath', { attr: { 'stroke-dasharray': 1, 'stroke-dashoffset': 1 } }, { attr: { 'stroke-dashoffset': 0 }, duration: 4, ease: 'none' }, 0);
      steps.forEach((s, i) => reveal(tl, s, i, i * 1.05));
    } else {
      G.fromTo('#vline', { scaleY: 0 }, { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '#steps', start: 'top 75%', end: 'bottom 70%', scrub: 0.6 } });
      steps.forEach((s, i) => { const tl = G.timeline({ scrollTrigger: { trigger: s, start: 'top 78%', once: true } }); reveal(tl, s, i, 0); });
    }
  });
})();

/* ── about: the pinned photo tilts as the page moves ─────────── */
G.fromTo('#photo', { rotate: 5, y: 50 }, { rotate: -1.5, y: -10, ease: 'none', scrollTrigger: { trigger: '#about', start: 'top bottom', end: 'bottom top', scrub: true } });
G.fromTo('#photoImg', { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '#about', start: 'top bottom', end: 'bottom top', scrub: true } });
G.fromTo('.photo-img', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: '#photo', start: 'top 80%', once: true } });
G.fromTo('.tape', { y: -40, rotate: -22, opacity: 0 }, { y: 0, rotate: -4, opacity: 1, duration: 0.9, ease: 'back.out(1.6)', delay: 0.9, scrollTrigger: { trigger: '#photo', start: 'top 80%', once: true } });
G.fromTo('.photo-cap', { opacity: 0 }, { opacity: 1, duration: 1, delay: 1.2, scrollTrigger: { trigger: '#photo', start: 'top 80%', once: true } });

/* ── footer: the desk underneath; Google finishes "sami → seo" ── */
(() => {
  const typed = $('#fsTyped'), ghost = $('#fsGhost'), sugg = $$('#fsSugg li');
  const fh = $('#foot-h');
  G.set(ghost, { opacity: 0 }); G.set(sugg, { opacity: 0, y: -8 }); G.set('#fsSugg', { opacity: 0 });
  typed.textContent = '';
  G.set(fh.querySelectorAll('.wi'), { yPercent: 115 }); G.set(fh.querySelectorAll('.mk'), { '--mk': 0 });
  const tl = G.timeline({ paused: true });
  const word = 'sami';
  tl.to({ n: 0 }, { n: word.length, duration: 0.55, ease: 'none', onUpdate() { typed.textContent = word.slice(0, Math.round(this.targets()[0].n)); } }, 0.2)
    .to(ghost, { opacity: 1, duration: 0.3 }, 0.85)
    .to('#fsSugg', { opacity: 1, duration: 0.25 }, 1)
    .to(sugg, { opacity: 1, y: 0, duration: 0.5, stagger: 0.08, ease: 'expo.out' }, 1)
    .to(fh.querySelectorAll('.wi'), { yPercent: 0, duration: 1.2, ease: 'expo.out', stagger: 0.05 }, 0.5)
    .to(fh.querySelectorAll('.mk'), { '--mk': 1, duration: 0.9, ease: 'power2.inOut' }, 1.3);
  ST.create({ trigger: mainEl, start: 'bottom 85%', once: true, onEnter: () => tl.play() });
  mm.add('(min-width: 760px) and (min-height: 700px)', () => {
    G.fromTo('.foot-in', { yPercent: -12, opacity: 0.4 }, { yPercent: 0, opacity: 1, ease: 'none',
      scrollTrigger: { trigger: mainEl, start: 'bottom bottom', end: () => 'bottom ' + Math.max(0, innerHeight - $('#contact').offsetHeight) + 'px', scrub: true, invalidateOnRefresh: true } });
  });
})();

/* refresh once fonts and images settle */
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ST.refresh());
addEventListener('load', () => ST.refresh());
})();
