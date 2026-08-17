/**
 * Injects public or admin navbar + site footer.
 * <body data-nav="public|admin" data-page="home|alerts|...">
 */

function brandMarkSvg() {
  return `<span class="brand-mark" aria-hidden="true">
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
      <circle cx="10" cy="10" r="8.1" stroke="currentColor" stroke-width="1.25"/>
      <path d="M4.6 11.1c1.7-1.15 3.3.15 5.4.15s3.7-1.3 5.4-.15" stroke="#e56a0c" stroke-width="1.4" stroke-linecap="round"/>
    </svg>
  </span>`;
}

function themeToggleHtml() {
  return `
    <button class="theme-toggle" id="theme-toggle" type="button" aria-pressed="false" aria-label="Switch to dark mode" title="Dark mode">
      <span class="theme-toggle-thumb">
        <svg class="icon-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
          <circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>
        </svg>
        <svg class="icon-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
          <path d="M21 14.5A8.5 8.5 0 1 1 9.5 3 7 7 0 0 0 21 14.5z"/>
        </svg>
      </span>
    </button>`;
}

function getInitials(name) {
  if (!name) return '?';
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

function renderNavbar() {
  const body = document.body;
  const mode = body.dataset.nav || 'public';
  const page = body.dataset.page || '';
  const user = API.getUser();
  const loggedIn = API.isLoggedIn();
  const isAdmin = API.isAdmin();

  const active = (key) => (page === key ? 'active' : '');

  let links = '';
  let right = '';

  if (mode === 'admin') {
    links = `
      <li class="nav-item"><a class="nav-link ${active('dashboard')}" href="/admin/dashboard.html">Overview</a></li>
      <li class="nav-item"><a class="nav-link ${active('alerts')}" href="/admin/alerts.html">Warnings</a></li>
      <li class="nav-item"><a class="nav-link ${active('centres')}" href="/admin/centres.html">Shelters</a></li>
      <li class="nav-item"><a class="nav-link ${active('guides')}" href="/admin/guides.html">Guides</a></li>
      <li class="nav-item"><a class="nav-link ${active('users')}" href="/admin/users.html">People</a></li>
      <li class="nav-item"><a class="nav-link ${active('notify')}" href="/admin/notify.html">Email</a></li>
    `;
    right = `
      <span class="nav-user-chip d-none d-lg-inline-flex">
        <span class="nav-avatar">${escapeHtml(getInitials(user && user.full_name))}</span>
        <span>${user ? escapeHtml(user.full_name) : 'Admin'}</span>
        <span class="badge admin-badge">ADMIN</span>
      </span>
      ${themeToggleHtml()}
      <a class="btn btn-nav btn-nav-ghost" href="/">View site</a>
      <button class="btn btn-nav btn-nav-solid" type="button" id="nav-logout">Sign out</button>
    `;
  } else {
    links = `
      <li class="nav-item"><a class="nav-link ${active('home')}" href="/">Home</a></li>
      <li class="nav-item"><a class="nav-link ${active('alerts')}" href="/alerts.html">Warnings</a></li>
      <li class="nav-item"><a class="nav-link ${active('centres')}" href="/centres.html">Shelters</a></li>
      <li class="nav-item"><a class="nav-link ${active('guides')}" href="/guides.html">Guides</a></li>
    `;

    if (loggedIn) {
      right = `
        ${isAdmin ? '<a class="btn btn-nav btn-nav-admin" href="/admin/dashboard.html">Staff</a>' : ''}
        <a class="nav-user-chip ${active('profile')}" href="/profile.html" title="My profile">
          <span class="nav-avatar">${escapeHtml(getInitials(user && user.full_name))}</span>
          <span class="d-none d-sm-inline">${user ? escapeHtml(user.full_name.split(' ')[0]) : 'Profile'}</span>
        </a>
        <button class="btn btn-nav btn-nav-ghost" type="button" id="nav-logout">Sign out</button>
        ${themeToggleHtml()}
      `;
    } else {
      right = `
        ${themeToggleHtml()}
        <a class="btn btn-nav btn-nav-ghost" href="/login.html">Sign in</a>
        <a class="btn btn-nav btn-nav-solid" href="/register.html">Sign up</a>
      `;
    }
  }

  const html = `
    <nav class="navbar navbar-expand-lg navbar-fg" id="fg-navbar" aria-label="Main navigation">
      <div class="container">
        <a class="navbar-brand" href="${mode === 'admin' ? '/admin/dashboard.html' : '/'}">
          ${brandMarkSvg()}
          <span>Flood Guardians</span>
        </a>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#fgNav"
          aria-controls="fgNav" aria-expanded="false" aria-label="Toggle navigation">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="fgNav">
          <ul class="navbar-nav me-auto mb-2 mb-lg-0">${links}</ul>
          <div class="nav-actions">${right}</div>
        </div>
      </div>
    </nav>
  `;

  const mount = document.getElementById('navbar');
  if (mount) mount.innerHTML = html;

  const logoutBtn = document.getElementById('nav-logout');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      API.clearAuth();
      window.location.href = '/';
    });
  }

  // Stronger shadow while scrolled
  const navEl = document.getElementById('fg-navbar');
  const onScroll = () => {
    if (!navEl) return;
    navEl.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

function renderFooter() {
  const mount = document.getElementById('footer');
  if (!mount) return;

  const year = new Date().getFullYear();
  const mode = document.body.dataset.nav || 'public';
  const isAdmin = mode === 'admin';

  mount.innerHTML = `
    <footer class="footer-fg">
      <div class="container footer-main">
        <div class="row g-4 g-lg-5">
          <div class="col-lg-4 col-md-6">
            <div class="footer-brand">
              ${brandMarkSvg()}
              <span class="footer-brand-name">Flood Guardians</span>
            </div>
            <p class="footer-tagline">
              Flood warnings, open shelters, and household steps for communities across Nepal.
            </p>
          </div>

          <div class="col-6 col-md-3 col-lg-2">
            <h3 class="footer-heading">Find</h3>
            <ul class="footer-links">
              <li><a href="/">Home</a></li>
              <li><a href="/alerts.html">Warnings</a></li>
              <li><a href="/centres.html">Shelters</a></li>
              <li><a href="/guides.html">Guides</a></li>
            </ul>
          </div>

          <div class="col-6 col-md-3 col-lg-2">
            <h3 class="footer-heading">${isAdmin ? 'Staff' : 'You'}</h3>
            <ul class="footer-links">
              ${
                isAdmin
                  ? `
                <li><a href="/admin/dashboard.html">Overview</a></li>
                <li><a href="/admin/alerts.html">Publish a warning</a></li>
                <li><a href="/admin/centres.html">Shelters</a></li>
                <li><a href="/">View site</a></li>
              `
                  : `
                <li><a href="/login.html">Sign in</a></li>
                <li><a href="/register.html">Create an account</a></li>
                <li><a href="/profile.html">Your details</a></li>
                <li><a href="/guides.html">What to do</a></li>
              `
              }
            </ul>
          </div>

          <div class="col-md-6 col-lg-4">
            <h3 class="footer-heading">If you must move</h3>
            <div class="footer-notice">
              <strong>Higher ground first</strong>
              Follow the warning that is in force. Use a listed shelter. Do not walk or drive through flood water.
            </div>
          </div>
        </div>
      </div>

      <div class="footer-bottom">
        <div class="container d-flex flex-wrap justify-content-between align-items-center gap-2">
          <span>© ${year} Flood Guardians. All rights reserved.</span>
          <span>
            <a href="/alerts.html">Warnings</a>
            <span class="mx-2 opacity-50">·</span>
            <a href="/centres.html">Shelters</a>
            <span class="mx-2 opacity-50">·</span>
            <a href="/guides.html">Guides</a>
          </span>
        </div>
      </div>
    </footer>
  `;
}

function ensureHeadChrome() {
  if (!document.querySelector('link[rel="icon"]')) {
    const link = document.createElement('link');
    link.rel = 'icon';
    link.type = 'image/svg+xml';
    link.href = '/favicon.svg';
    document.head.appendChild(link);
  }
  if (!document.querySelector('meta[name="theme-color"]')) {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = (window.FGTheme && FGTheme.read() === 'dark') ? '#0a0a0a' : '#f4f3ef';
    document.head.appendChild(meta);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  ensureHeadChrome();
  renderNavbar();
  renderFooter();
  if (typeof bindThemeToggle === 'function') bindThemeToggle();
});
