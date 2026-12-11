const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');

const siteNav = document.querySelector('.site-nav');
const hero = document.querySelector('.hero');
let navProgress = 0;
let navFrame = null;
function updateNav() {
  navFrame = null;
  const target = Math.max(0, Math.min(1, scrollY / Math.max(hero.offsetHeight, 1)));
  navProgress = reduceMotion.matches ? target : navProgress + (target - navProgress) * .16;
  if (Math.abs(target - navProgress) < .001) navProgress = target;
  siteNav.style.setProperty('--nav-progress', navProgress.toFixed(3));
  if (navProgress !== target) navFrame = requestAnimationFrame(updateNav);
}
function scheduleNav() { if (navFrame === null) navFrame = requestAnimationFrame(updateNav); }
addEventListener('scroll', scheduleNav, {passive: true});
addEventListener('resize', scheduleNav);
reduceMotion.addEventListener('change', scheduleNav);
scheduleNav();

let scrollAnimation = null;
document.querySelectorAll('.site-nav a[href^="#"]').forEach(link => {
  link.addEventListener('click', event => {
    const target = document.querySelector(link.getAttribute('href'));
    if (!target || reduceMotion.matches) return;
    event.preventDefault();
    if (scrollAnimation) cancelAnimationFrame(scrollAnimation);
    const start = scrollY;
    const offset = parseFloat(getComputedStyle(target).scrollMarginTop) || 0;
    const distance = target.getBoundingClientRect().top - offset;
    const duration = Math.min(1600, Math.max(1050, Math.abs(distance) * .38));
    const began = performance.now();
    function step(now) {
      const t = Math.min(1, (now - began) / duration);
      const eased = t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t+2, 3)/2;
      window.scrollTo({top: start + distance * eased, behavior: 'instant'});
      if (t < 1) scrollAnimation = requestAnimationFrame(step);
      else { scrollAnimation = null; history.replaceState(null, '', link.getAttribute('href')); }
    }
    scrollAnimation = requestAnimationFrame(step);
  });
});

if (finePointer.matches) {
  const glows = [...document.querySelectorAll('.glow')].map(element => ({element, x: 0, y: 0, targetX: 0, targetY: 0}));
  let running = false;
  function tick() {
    running = false;
    for (const glow of glows) {
      glow.x += (glow.targetX - glow.x) * .055;
      glow.y += (glow.targetY - glow.y) * .055;
      glow.element.style.setProperty('--drift-x', `${glow.x.toFixed(2)}px`);
      glow.element.style.setProperty('--drift-y', `${glow.y.toFixed(2)}px`);
      if (Math.abs(glow.targetX - glow.x) + Math.abs(glow.targetY - glow.y) > .05) running = true;
    }
    if (running) requestAnimationFrame(tick);
  }
  function schedule() { if (!running) { running = true; requestAnimationFrame(tick); } }
  document.addEventListener('pointermove', event => {
    if (reduceMotion.matches) return;
    for (const glow of glows) {
      const rect = glow.element.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      const reach = Math.max(rect.width, rect.height) * .85;
      const influence = Math.max(0, 1 - Math.hypot(dx, dy) / reach);
      glow.targetX = Math.max(-16, Math.min(16, dx / reach * 32 * influence));
      glow.targetY = Math.max(-16, Math.min(16, dy / reach * 32 * influence));
    }
    schedule();
  }, {passive: true});
  document.addEventListener('pointerleave', () => { for (const glow of glows) glow.targetX = glow.targetY = 0; schedule(); });
  reduceMotion.addEventListener('change', () => { for (const glow of glows) glow.targetX = glow.targetY = 0; schedule(); });
}

let zoomed = null;
function resetZoom() { if (zoomed) { zoomed.classList.remove('is-zoomed'); zoomed = null; } }
document.querySelectorAll('.project img.artwork').forEach(image => {
  const frame = document.createElement('div');
  frame.className = 'artwork-frame';
  image.before(frame);
  frame.append(image);
  image.addEventListener('dblclick', event => {
    event.preventDefault(); event.stopPropagation();
    resetZoom();
    const rect = frame.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, event.clientY - rect.top));
    image.style.setProperty('--zoom-x', `${x / rect.width * 100}%`);
    image.style.setProperty('--zoom-y', `${y / rect.height * 100}%`);
    image.style.setProperty('--zoom-shift-x', `${Math.max(-(rect.width-x)*.8, Math.min(x*.8, rect.width/2-x))}px`);
    image.style.setProperty('--zoom-shift-y', `${Math.max(-(rect.height-y)*.8, Math.min(y*.8, rect.height/2-y))}px`);
    image.classList.add('is-zoomed'); zoomed = image;
  });
});
document.addEventListener('click', event => { if (zoomed && !event.target.closest('.project img.artwork')) resetZoom(); });
document.addEventListener('keydown', event => { if (event.key === 'Escape') resetZoom(); });
