const nav = document.querySelector('.nav'), burger = nav.querySelector('.burger');
const menu = (on) => { nav.classList.toggle('open', on); burger.setAttribute('aria-expanded', on); };
burger.onclick = () => menu(!nav.classList.contains('open')); nav.querySelector('nav').onclick = (e) => { if (e.target.closest('a')) menu(false); };
addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });
// Sections appear once, when they are reached
const seen = new IntersectionObserver((L) => L.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' }); document.querySelectorAll('.rv').forEach((x) => seen.observe(x));
// Films play only on screen, never when the visitor asked for less motion, and can always be paused
const calm = matchMedia('(prefers-reduced-motion: reduce)');
document.querySelectorAll('[data-film]').forEach((f) => {
  const v = f.querySelector('video'), b = f.querySelector('.play'); let stopped = calm.matches, on = false; if (stopped && v.dataset.still) v.poster = v.dataset.still;
  const paint = () => { b.setAttribute('aria-pressed', !v.paused); b.setAttribute('aria-label', v.paused ? 'Lire la vidéo' : 'Mettre la vidéo en pause'); }, go = () => { if (on && !stopped) v.play().catch(() => {}); else v.pause(); };
  v.onplay = v.onpause = paint; b.onclick = () => { stopped = !v.paused; on = true; go(); };
  new IntersectionObserver(([e]) => { on = e.isIntersecting; go(); }, { threshold: .15 }).observe(f); calm.addEventListener('change', () => { stopped = calm.matches; go(); });
});
document.querySelectorAll('pre.code').forEach((p) => { if (p.textContent.includes('https://headtrack-retail.vercel.app')) p.innerHTML = p.innerHTML.replaceAll('https://headtrack-retail.vercel.app', location.origin); });
