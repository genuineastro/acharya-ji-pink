// =====================================================================
//  WHATSAPP SETTINGS: change these two lines and the whole page updates
//  (every WhatsApp button, the number shown on the page, the pop-up).
// =====================================================================
const WHATSAPP_NUMBER  = '13068073839';                 // country code + number, digits only (Canada: 1 + 10 digits)
const WHATSAPP_MESSAGE = 'Hello Acharya Ji I need help.'; // text typed into the chat; use '' for none

(function applyWhatsApp() {
  const d = WHATSAPP_NUMBER.replace(/\D/g, '');
  const show = style => d.length === 11 && d[0] === '1'
    ? (style === 'pretty' ? '+1 (' + d.slice(1, 4) + ') ' + d.slice(4, 7) + '-' + d.slice(7) : '+1 ' + d.slice(1, 4) + ' ' + d.slice(4, 7) + ' ' + d.slice(7))
    : '+' + d;
  const link = 'https://wa.me/' + d + (WHATSAPP_MESSAGE ? '?text=' + encodeURIComponent(WHATSAPP_MESSAGE) : '');
  document.querySelectorAll('a[href*="wa.me/"]').forEach(a => { a.href = link; });
  document.querySelectorAll('[data-wa-phone]').forEach(el => { el.textContent = show(el.dataset.waPhone); });
  const hero = document.getElementById('hero-cta');
  if (hero) hero.setAttribute('aria-label', 'Start a private WhatsApp consultation: ' + show('plain'));
})();

// Header state on scroll
const bar = document.getElementById('top-bar');
const onScroll = () => bar.classList.toggle('scrolled', window.scrollY > 40);
window.addEventListener('scroll', onScroll, {passive:true});
onScroll();

// Mobile menu
const burger = document.getElementById('burger');
const mm = document.getElementById('mobile-menu');
burger.addEventListener('click', () => {
  const open = mm.classList.toggle('open');
  burger.setAttribute('aria-expanded', open);
});
mm.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  mm.classList.remove('open');
  burger.setAttribute('aria-expanded', 'false');
}));

// Smooth scroll with header offset
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const target = document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    const y = target.getBoundingClientRect().top + window.scrollY - 60;
    window.scrollTo({top: y, behavior: 'smooth'});
  });
});

// FAQ: one open at a time
document.querySelectorAll('#faq-list details').forEach(d => {
  d.addEventListener('toggle', () => {
    if (d.open) document.querySelectorAll('#faq-list details').forEach(o => { if (o !== d) o.open = false; });
  });
});

// Scroll reveal
const io = new IntersectionObserver(entries => {
  entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
}, {threshold: 0.12, rootMargin: '0px 0px -40px 0px'});
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// ---------- Carousels ----------
const AUTO_MS = 2000; // time between slides; lower is faster

// Slides are added twice so each carousel loops without rewinding
function carousel(rootId, slides) {
  const root = document.getElementById(rootId);
  const track = root.querySelector('.shorts-track'), dots = root.querySelector('.shorts-dots');
  const N = slides.length;
  let timer = null, halted = false;
  [...slides, ...slides].forEach((build, i) => {
    const el = document.createElement('div');
    el.className = 'short';
    build(el, i % N + 1, halt);
    track.appendChild(el);
  });
  const step = () => track.children[1].offsetLeft - track.children[0].offsetLeft;
  const goTo = left => track.scrollTo({left, behavior: 'smooth'});
  const move = dir => {
    const set = step() * N;
    if (!halted) {
      if (dir > 0 && track.scrollLeft >= set - 4) track.scrollTo({left: track.scrollLeft - set, behavior: 'instant'});
      if (dir < 0 && track.scrollLeft < 4) track.scrollTo({left: set, behavior: 'instant'});
    }
    goTo((Math.round(track.scrollLeft / step()) + dir) * step());
  };
  slides.forEach((_, i) => {
    const d = document.createElement('i');
    d.addEventListener('click', () => { goTo(i * step()); start(); });
    dots.appendChild(d);
  });
  const sync = () => {
    const idx = Math.round(track.scrollLeft / step()) % N;
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k === idx));
  };
  track.addEventListener('scroll', sync, {passive:true});
  sync();
  function stop() { clearInterval(timer); }
  function start() { stop(); if (!halted) timer = setInterval(() => move(1), AUTO_MS); }
  function halt() { halted = true; stop(); } // used once a video is playing
  root.querySelector('[data-prev]').addEventListener('click', () => { move(-1); start(); });
  root.querySelector('[data-next]').addEventListener('click', () => { move(1); start(); });
  track.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') stop(); });
  track.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') start(); });
  track.addEventListener('touchstart', stop, {passive:true});
  track.addEventListener('touchend', () => setTimeout(start, 2000), {passive:true});
  start();
  return {start, stop};
}

// Client review videos. "cover" is optional: without it, YouTube's own thumbnail is used
const VIDEOS = [
  {url:"https://www.youtube.com/watch?v=rEKe_hckR-s", cover:"images/video-covers/review-1.jpg"},
  {url:"https://www.youtube.com/watch?v=md5ZiP_q3IY", cover:"images/video-covers/review-2.jpg"},
  {url:"https://www.youtube.com/watch?v=y4YiHWbG-04", cover:"images/video-covers/review-3.jpg"},
  {url:"https://www.youtube.com/watch?v=laCedqqXQ_E", cover:"images/video-covers/review-4.jpg"}
];
// Tapping a card plays the video right there, inside the card. The player is created on tap, at the card's
// final size, so it always fills the card and the page stays fast on phones.
// YouTube blocks its player in a file opened from a computer and in preview windows, so a short note shows there.
const canEmbed = /^https?:$/.test(location.protocol) && window.top === window.self;
// Browser "mobile view" simulators on scaled Windows screens report sizes wrongly, which makes YouTube draw the
// video too small. This measures the error and corrects it. On real phones and computers there is no error.
function fitPlayer(frame) {
  try {
    new ResizeObserver(([x]) => {
      const k = x.devicePixelContentBoxSize[0].inlineSize / (x.contentRect.width * devicePixelRatio);
      const size = k > 0.2 && k < 0.97 ? 100 / k + '%' : '';
      frame.style.width = frame.style.height = size;
    }).observe(frame.parentNode, {box: 'device-pixel-content-box'});
  } catch (e) { /* older browsers: nothing to correct */ }
}
carousel('reviews', VIDEOS.map(v => (el, n, halt) => {
  const id = v.url.match(/(?:shorts\/|v=|youtu\.be\/|embed\/)([\w-]{11})/)[1];
  el.innerHTML = `<button class="play" aria-label="Play client review ${n}"><img src="${v.cover || 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'}" alt="" draggable="false"></button><p class="offline" hidden>Preview only. This video plays right here once the page is online.</p>`;
  el.firstChild.addEventListener('click', () => {
    if (!canEmbed) { el.lastChild.hidden = false; return; }
    halt();
    el.parentNode.querySelectorAll('iframe').forEach(f => f.remove()); // stops any other review
    el.insertAdjacentHTML('beforeend', `<iframe src="https://www.youtube.com/embed/${id}?autoplay=1&playsinline=1&rel=0" title="Client review ${n}" referrerpolicy="strict-origin-when-cross-origin" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`);
    fitPlayer(el.lastChild);
    el.scrollIntoView({behavior: 'smooth', block: 'nearest', inline: 'center'});
  });
}));

// Client gallery: the pictures are listed in index.html (the <template id="gallery-items"> block); nothing to edit here
const MOMENTS = [...document.getElementById('gallery-items').content.children].map(el => el.tagName === 'VIDEO'
  ? {video: el.getAttribute('src'), img: el.getAttribute('poster') || '', alt: el.getAttribute('aria-label') || ''}
  : {img: el.getAttribute('src'), alt: el.getAttribute('alt') || ''});
const mediaTag = m => m.video
  ? `<video src="${m.video}" poster="${m.img}" aria-label="${m.alt}" autoplay muted loop playsinline></video>`
  : `<img src="${m.img}" alt="${m.alt}" draggable="false">`;
const gallery = carousel('moments', MOMENTS.map((m, i) => el => {
  el.innerHTML = `<button class="zoom" aria-label="Enlarge: ${m.alt}">${mediaTag(m)}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21M10.5 8v5M8 10.5h5"/></svg></button>`;
  el.firstChild.addEventListener('click', () => openViewer(i));
}));

// Picture viewer: click a small picture to see it large; arrows, arrow keys, Esc or a click outside all work
const viewer = document.getElementById('viewer'), viewerMedia = document.getElementById('viewer-media');
let shown = 0;
function show(i) { shown = (i + MOMENTS.length) % MOMENTS.length; viewerMedia.innerHTML = mediaTag(MOMENTS[shown]); }
function openViewer(i) { show(i); gallery.stop(); viewer.showModal(); document.documentElement.style.overflow = 'hidden'; }
document.getElementById('viewer-close').addEventListener('click', () => viewer.close());
document.getElementById('viewer-prev').addEventListener('click', () => show(shown - 1));
document.getElementById('viewer-next').addEventListener('click', () => show(shown + 1));
viewer.addEventListener('click', e => { if (e.target === viewer) viewer.close(); });
viewer.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(shown - 1); if (e.key === 'ArrowRight') show(shown + 1); });
viewer.addEventListener('close', () => { viewerMedia.innerHTML = ''; document.documentElement.style.overflow = ''; gallery.start(); });

// Sticky WhatsApp pop-up: shown while the hero CTA is scrolled out of view above, hidden when it is back on screen
const heroCta = document.getElementById('hero-cta');
const waPop = document.getElementById('wa-pop');
// also hidden at the very bottom of the page so it never covers the footer text
const syncPop = () => waPop.classList.toggle('show', heroCta.getBoundingClientRect().bottom < 0 && window.innerHeight + window.scrollY < document.documentElement.scrollHeight - 60);
window.addEventListener('scroll', syncPop, {passive:true});
window.addEventListener('resize', syncPop);
syncPop();

// "Now In Canada!" waving flag: the flag picture is sliced into thin vertical strips that bob up and down in turn.
// The left edge (the pole side) barely moves and the wave grows towards the right.
(function () {
  const host = document.getElementById('cflag');
  if (!host) return;
  const leaf = [[0,0],[8,17],[17,13],[14,33],[31,25],[27,41],[45,46],[31,56],[35,64],[10,60],[2,62],[2,90]];
  const pts = leaf.concat(leaf.slice(0, -1).reverse().map(p => [-p[0], p[1]])).map(p => (p[0] + 50) + ',' + p[1]).join(' ');
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100" preserveAspectRatio="none">'
    + '<rect width="200" height="100" fill="#fff"/><rect width="50" height="100" fill="#d52b1e"/><rect x="150" width="50" height="100" fill="#d52b1e"/>'
    + '<polygon fill="#d52b1e" transform="translate(50 6) scale(1 .9)" points="' + pts + '"/></svg>';
  const url = 'url("data:image/svg+xml,' + encodeURIComponent(svg) + '")';
  const N = 18;
  for (let i = 0; i < N; i++) {
    const s = document.createElement('i');
    s.style.cssText = '--i:' + i + ';--a:' + (0.3 + 2.2 * i / (N - 1)).toFixed(2) + ';background-image:' + url
      + ';background-size:' + N * 100 + '% 100%;background-position:' + (i / (N - 1) * 100) + '% 0';
    host.appendChild(s);
  }
})();

// ---------- Starry sky background ----------
(function () {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const GOLD = '255,210,63';

  // Glowing crescent moon in the hero
  const hero = document.querySelector('.hero');
  if (hero) hero.insertAdjacentHTML('afterbegin',
    '<div class="sky-moon" aria-hidden="true"><svg viewBox="-110 -110 220 220">'
    + '<defs><mask id="moonmask"><rect x="-110" y="-110" width="220" height="220" fill="#000"/><circle r="100" fill="#fff"/><circle cx="42" cy="-16" r="86" fill="#000"/></mask>'
    + '<radialGradient id="moongrad" cx="30%" cy="40%"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ffd23f"/></radialGradient></defs>'
    + '<rect x="-110" y="-110" width="220" height="220" fill="url(#moongrad)" mask="url(#moonmask)"/></svg></div>');

  // Fixed layer: soft glow + canvas of twinkling stars, drifting stars and moons, and shooting stars
  const layer = document.createElement('div');
  layer.className = 'cosmos'; layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = '<div class="neb"></div>';
  const cv = document.createElement('canvas');
  layer.appendChild(cv); document.body.appendChild(layer);
  const ctx = cv.getContext('2d');
  let W, H, dpr, stars = [], shapes = [], shoot = null, nextShoot = 3;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const tints = ['255,255,255', '255,244,200', '255,214,230', GOLD];

  function path(kind, r) {
    ctx.beginPath();
    if (kind === 'spark') {          // four-point sparkle
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, d = i % 2 ? r * .28 : r; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); }
    } else if (kind === 'star') {    // five-point star
      for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, d = i % 2 ? r * .45 : r; ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); }
    } else {                         // crescent moon
      const d = r * .5, ri = r * 1.2, x = (d * d + r * r - ri * ri) / (2 * d), y = Math.sqrt(r * r - x * x), b = Math.atan2(y, x - d);
      ctx.arc(0, 0, r, Math.atan2(y, x), -Math.atan2(y, x), false);   // outer edge, around the left
      ctx.arc(d, 0, ri, -b, b, true);                                  // inner edge back to the start
    }
    ctx.closePath();
  }

  function build() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const n = Math.max(70, Math.min(230, Math.round(W * H / 8500)));
    stars = Array.from({length: n}, () => {
      const r = rnd(.4, 1.7);
      return {x: rnd(0, W), y: rnd(0, H), r, a: rnd(.35, 1), tw: rnd(.6, 2.8), ph: rnd(0, 6.28), c: tints[Math.random() * tints.length | 0], d: r * .05};
    });
    const kinds = ['spark', 'moon', 'star', 'spark', 'moon', 'star'];
    const g = W < 700 ? 6 : 12;
    shapes = Array.from({length: g}, (_, i) => ({kind: kinds[i % 6], x: rnd(0, W), y: rnd(0, H), r: rnd(9, 20), vy: rnd(7, 16), a: rnd(.16, .34), sw: rnd(8, 26), sp: rnd(.2, .6), ph: rnd(0, 6.28), rot: rnd(-.5, .5)}));
  }

  function frame(ms) {
    const t = ms / 1000, dt = frame.last ? Math.min(t - frame.last, .1) : 0;
    frame.last = t;
    ctx.clearRect(0, 0, W, H);
    const sy = scrollY;
    for (const s of stars) {
      const y = ((s.y - sy * s.d) % H + H) % H;
      const al = s.a * (.5 + .5 * Math.sin(t * s.tw + s.ph));
      ctx.fillStyle = 'rgba(' + s.c + ',' + al.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(s.x, y, s.r, 0, 6.283); ctx.fill();
      if (s.r > 1.3) {   // bigger stars get a four-point sparkle
        ctx.strokeStyle = 'rgba(' + s.c + ',' + (al * .7).toFixed(3) + ')'; ctx.lineWidth = .7;
        const L = s.r * 4.2 * (.6 + .4 * al);
        ctx.beginPath(); ctx.moveTo(s.x - L, y); ctx.lineTo(s.x + L, y); ctx.moveTo(s.x, y - L); ctx.lineTo(s.x, y + L); ctx.stroke();
      }
    }
    for (const g of shapes) {
      g.y -= g.vy * dt;
      if (g.y < -40) { g.y = H + 40; g.x = rnd(0, W); }
      ctx.save();
      ctx.translate(g.x + Math.sin(t * g.sp + g.ph) * g.sw, g.y);
      ctx.rotate(g.rot + Math.sin(t * g.sp + g.ph) * .25);
      ctx.fillStyle = 'rgba(' + GOLD + ',' + g.a + ')';
      ctx.shadowColor = 'rgba(' + GOLD + ',.6)'; ctx.shadowBlur = 12;
      path(g.kind, g.r); ctx.fill();
      ctx.restore();
    }
    if (!still) {
      nextShoot -= dt;
      if (!shoot && nextShoot <= 0) { shoot = {x: rnd(W * .3, W), y: rnd(0, H * .4), life: 0}; nextShoot = rnd(5, 10); }
      if (shoot) {
        shoot.life += dt; const k = shoot.life / .9, v = 720;
        const x = shoot.x - v * shoot.life, y = shoot.y + v * .45 * shoot.life;
        const grd = ctx.createLinearGradient(x, y, x + 150, y - 67);
        grd.addColorStop(0, 'rgba(255,255,255,' + (1 - k).toFixed(3) + ')'); grd.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = grd; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 150, y - 67); ctx.stroke();
        if (k >= 1) shoot = null;
      }
      requestAnimationFrame(frame);
    }
  }
  build();
  addEventListener('resize', () => { build(); if (still) frame(0); });
  if (still) frame(0); else requestAnimationFrame(frame);
})();

// Footer year
document.getElementById('year').textContent = new Date().getFullYear();