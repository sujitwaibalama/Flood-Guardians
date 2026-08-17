/**
 * Subtle scroll reveals and bind the theme toggle after navbar injects.
 */
function bindThemeToggle() {
  document.querySelectorAll('#theme-toggle').forEach((btn) => {
    if (btn.dataset.bound === '1') return;
    btn.dataset.bound = '1';
    btn.addEventListener('click', () => {
      if (window.FGTheme) FGTheme.toggle();
    });
  });
  if (window.FGTheme) FGTheme.apply(FGTheme.read());
}

function initReveals() {
  const nodes = document.querySelectorAll('.reveal, .feature-card, .card-fg, .step, .stat-card, .emergency-strip, .desk, .auth-shell, .page-header, .table-fg');
  if (!nodes.length) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    nodes.forEach((el) => el.classList.add('is-in'));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
  );

  nodes.forEach((el, i) => {
    el.classList.add('reveal');
    el.style.setProperty('--reveal-delay', `${Math.min(i % 6, 5) * 60}ms`);
    io.observe(el);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  bindThemeToggle();
  initReveals();
});

window.bindThemeToggle = bindThemeToggle;
window.initReveals = initReveals;
