/**
 * Day mode is the default. Saved choice lives in localStorage.
 * Load this file in <head> so the first paint matches the saved theme.
 */
(function () {
  const KEY = 'fg_theme';

  function read() {
    const saved = localStorage.getItem(KEY);
    return saved === 'dark' ? 'dark' : 'light';
  }

  function apply(theme) {
    const next = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    document.documentElement.style.colorScheme = next;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = next === 'dark' ? '#0a0a0a' : '#f4f3ef';
    document.querySelectorAll('#theme-toggle').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(next === 'dark'));
      btn.setAttribute('aria-label', next === 'dark' ? 'Switch to day mode' : 'Switch to dark mode');
      btn.title = next === 'dark' ? 'Day mode' : 'Dark mode';
    });
  }

  function set(theme) {
    const next = theme === 'dark' ? 'dark' : 'light';
    localStorage.setItem(KEY, next);
    apply(next);
  }

  function toggle() {
    set(read() === 'dark' ? 'light' : 'dark');
  }

  const params = new URLSearchParams(window.location.search);
  const fromQuery = params.get('theme');
  if (fromQuery === 'dark' || fromQuery === 'light') {
    set(fromQuery);
  } else {
    apply(read());
  }

  window.FGTheme = { read, set, toggle, apply };
})();
