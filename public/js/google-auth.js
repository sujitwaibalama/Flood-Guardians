/**
 * Optional Google Identity Services sign-in.
 * Hidden unless the server has GOOGLE_CLIENT_ID configured.
 */
async function initGoogleAuth({ buttonId, wrapId }) {
  const wrap = document.getElementById(wrapId);
  const mount = document.getElementById(buttonId);
  if (!wrap || !mount) return;

  let clientId = null;
  try {
    const res = await API.get('/config');
    clientId = res.data && res.data.googleClientId;
  } catch {
    return;
  }
  if (!clientId) return;

  function render() {
    if (!window.google || !google.accounts || !google.accounts.id) return false;
    google.accounts.id.initialize({
      client_id: clientId,
      callback: handleGoogleCredential,
      auto_select: false,
      ux_mode: 'popup',
    });
    google.accounts.id.renderButton(mount, {
      theme: 'outline',
      size: 'large',
      width: 360,
      text: 'continue_with',
      shape: 'pill',
    });
    wrap.classList.remove('d-none');
    const divider = document.getElementById('auth-divider');
    if (divider) divider.classList.remove('d-none');
    return true;
  }

  if (render()) return;

  let tries = 0;
  const timer = setInterval(() => {
    tries += 1;
    if (render() || tries > 25) clearInterval(timer);
  }, 200);
}

async function handleGoogleCredential(response) {
  const errBox = document.getElementById('form-error');
  try {
    if (errBox) errBox.classList.add('d-none');
    const res = await API.post('/auth/google', { credential: response.credential });
    API.setAuth(res.data.token, res.data.user);
    showToast(res.data.created ? 'Gmail account created' : 'Signed in with Google');
    window.location.href = res.data.user.role === 'admin' ? '/admin/dashboard.html' : '/alerts.html';
  } catch (err) {
    if (errBox) {
      errBox.textContent = err.message;
      errBox.classList.remove('d-none');
    } else if (typeof showToast === 'function') {
      showToast(err.message, 'error');
    }
  }
}

window.initGoogleAuth = initGoogleAuth;
window.handleGoogleCredential = handleGoogleCredential;
