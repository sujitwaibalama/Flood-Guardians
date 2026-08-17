function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-NP', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function levelBadge(level) {
  return `<span class="badge badge-level-${escapeHtml(level)}">${escapeHtml(level)}</span>`;
}

function statusBadge(status) {
  return `<span class="badge badge-status-${escapeHtml(status)}">${escapeHtml(status)}</span>`;
}

function showToast(message, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container position-fixed top-0 end-0 p-3';
    document.body.appendChild(container);
  }

  const id = `toast-${Date.now()}`;
  const bg =
    type === 'error' ? 'text-bg-danger' : type === 'warning' ? 'text-bg-warning' : 'text-bg-success';

  container.insertAdjacentHTML(
    'beforeend',
    `<div id="${id}" class="toast align-items-center ${bg} border-0" role="alert">
      <div class="d-flex">
        <div class="toast-body">${escapeHtml(message)}</div>
        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
      </div>
    </div>`
  );

  const el = document.getElementById(id);
  const toast = new bootstrap.Toast(el, { delay: 3500 });
  toast.show();
  el.addEventListener('hidden.bs.toast', () => el.remove());
}

function requireAuth(redirectTo = '/login.html') {
  if (!API.isLoggedIn()) {
    window.location.href = redirectTo;
    return false;
  }
  return true;
}

function requireAdmin(redirectTo = '/login.html') {
  if (!API.isLoggedIn() || !API.isAdmin()) {
    window.location.href = redirectTo;
    return false;
  }
  return true;
}

function setLoading(el, loading, loadingText = 'Loading...') {
  if (!el) return;
  if (loading) {
    el.dataset.originalHtml = el.innerHTML;
    el.disabled = true;
    el.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span>${loadingText}`;
  } else {
    el.disabled = false;
    if (el.dataset.originalHtml) {
      el.innerHTML = el.dataset.originalHtml;
    }
  }
}

window.escapeHtml = escapeHtml;
window.formatDate = formatDate;
window.levelBadge = levelBadge;
window.statusBadge = statusBadge;
window.showToast = showToast;
window.requireAuth = requireAuth;
window.requireAdmin = requireAdmin;
window.setLoading = setLoading;
