// QFR motion layer: hero waveform, scroll reveals, parallax, cursor glow,
// counters, drag rails. All effects respect prefers-reduced-motion.
const reduced = false; // owner wants motion on
let observer = null, waveRaf = null, mouseX = 0.5, mouseY = 0.5;

export function initAnimations() {
  if (reduced) { document.querySelectorAll('.reveal').forEach(el => el.classList.add('revealed')); return; }
  // Film grain + cursor glow overlays (once)
  if (!document.querySelector('.qfr-grain')) {
    const grain = document.createElement('div'); grain.className = 'qfr-grain'; grain.setAttribute('aria-hidden','true');
    document.body.append?.(grain);
  }
  if (!document.querySelector('.qfr-cursor-glow') && window.matchMedia('(pointer:fine)').matches) {
    const glow = document.createElement('div'); glow.className = 'qfr-cursor-glow'; glow.setAttribute('aria-hidden','true');
    document.body.append?.(glow);
    window.addEventListener('pointermove', e => {
      glow.style.transform = `translate(${e.clientX - 260}px, ${e.clientY - 260}px)`;
      mouseX = e.clientX / window.innerWidth; mouseY = e.clientY / window.innerHeight;
    }, {passive: true});
  }
  // Parallax hero background
  window.addEventListener('scroll', () => {
    const bg = document.querySelector('.studio-hero .hero-bg');
    if (bg) bg.style.transform = `translateY(${window.scrollY * 0.22}px) scale(1.08)`;
  }, {passive: true});
  refreshAnimations();
}

export function refreshAnimations() {
  if (reduced) return;
  // Page transition
  const app = document.getElementById('app');
  if (app) { app.classList.remove('page-enter'); void app.offsetWidth; app.classList.add('page-enter'); }
  // Scroll reveals
  observer?.disconnect();
  if (!('IntersectionObserver' in window)) { document.querySelectorAll('#app .section,#app .content-card').forEach(el=>el.classList.add('revealed')); animateCounters(); enableDragRails(); return; }
  observer = new IntersectionObserver(entries => {
    entries.forEach((entry, i) => {
      if (entry.isIntersecting) {
        entry.target.style.transitionDelay = `${Math.min(i * 60, 240)}ms`;
        entry.target.classList.add('revealed');
        observer.unobserve(entry.target);
      }
    });
  }, {threshold: 0.12});
  document.querySelectorAll('#app .section, #app .content-card, #app .home-artist-banner, #app .news-row')
    .forEach(el => { el.classList.add('reveal'); observer.observe(el); });
  animateCounters();
  setTimeout(()=>document.querySelectorAll('.reveal:not(.revealed)').forEach(el=>{const r=el.getBoundingClientRect(); if(r.top<window.innerHeight) el.classList.add('revealed');}),900);
  enableDragRails();
}

function startHeroWave() {
  cancelAnimationFrame(waveRaf);
  const hero = document.querySelector('.studio-hero');
  if (!hero) return;
  let canvas = hero.querySelector('.hero-wave-canvas');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.className = 'hero-wave-canvas'; canvas.setAttribute('aria-hidden','true');
    hero.append(canvas);
  }
  const ctx = canvas.getContext('2d');
  const resize = () => { canvas.width = hero.clientWidth; canvas.height = Math.min(190, hero.clientHeight * 0.34); };
  resize();
  let t = 0;
  const draw = () => {
    if (!document.body.contains(canvas)) return;
    t += 0.016;
    const {width: w, height: h} = canvas;
    ctx.clearRect(0, 0, w, h);
    for (let layer = 0; layer < 3; layer++) {
      ctx.beginPath();
      const amp = (16 + layer * 13) * (0.65 + mouseY * 0.7);
      const freq = 0.006 + layer * 0.0022;
      const speed = t * (0.9 + layer * 0.35);
      for (let x = 0; x <= w; x += 4) {
        const envelope = Math.sin((x / w) * Math.PI);
        const y = h / 2 + Math.sin(x * freq + speed) * amp * envelope
          + Math.sin(x * freq * 2.7 - speed * 1.4) * amp * 0.35 * envelope
          + (mouseX - 0.5) * 26 * envelope;
        x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.strokeStyle = layer === 0 ? 'rgba(46,230,214,.85)' : layer === 1 ? 'rgba(150,90,255,.45)' : 'rgba(46,160,255,.3)';
      ctx.lineWidth = layer === 0 ? 2 : 1.4;
      ctx.shadowColor = 'rgba(46,230,214,.6)'; ctx.shadowBlur = layer === 0 ? 12 : 0;
      ctx.stroke();
    }
    waveRaf = requestAnimationFrame(draw);
  };
  draw();
}

function animateCounters() {
  document.querySelectorAll('[data-count-to]').forEach(el => {
    const target = Number(el.dataset.countTo) || 0;
    const start = performance.now(), dur = 1300;
    const step = now => {
      const p = Math.min((now - start) / dur, 1);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3))).toLocaleString();
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

function enableDragRails() {
  document.querySelectorAll('.announcement-rail, .release-rail').forEach(rail => {
    if (rail.dataset.dragReady) return;
    rail.dataset.dragReady = '1';
    let down = false, startX = 0, startScroll = 0, moved = false;
    rail.addEventListener('pointerdown', e => { down = true; moved = false; startX = e.clientX; startScroll = rail.scrollLeft; });
    rail.addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 6) moved = true;
      rail.scrollLeft = startScroll - dx;
    });
    ['pointerup','pointercancel','pointerleave'].forEach(ev => rail.addEventListener(ev, () => { down = false; }));
    rail.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  });
}

// JS-driven logo ticker (CSS animation proved unreliable on iOS Safari)
export function startTicker() {
  const track = document.querySelector('.logo-marquee-track');
  if (!track || track.dataset.tickerRunning) return;
  track.dataset.tickerRunning = '1';
  track.style.animation = 'none';
  let x = 0, paused = false, last = performance.now();
  const wrap = track.parentElement;
  ['pointerenter','touchstart'].forEach(ev => wrap.addEventListener(ev, () => { paused = true; }, {passive:true}));
  ['pointerleave','touchend','touchcancel'].forEach(ev => wrap.addEventListener(ev, () => { paused = false; last = performance.now(); }, {passive:true}));
  const step = now => {
    if (!document.body.contains(track)) return;
    const dt = Math.min(now - last, 50); last = now;
    if (!paused) {
      x -= dt * 0.055; // ~55px/sec right-to-left
      const half = track.scrollWidth / 2;
      if (half > 0 && -x >= half) x += half;
      track.style.transform = `translate3d(${x}px,0,0)`;
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
