/**
 * Shared API client with JWT support
 */
const API = {
  base: '/api',

  getToken() {
    return localStorage.getItem('fg_token');
  },

  setAuth(token, user) {
    localStorage.setItem('fg_token', token);
    localStorage.setItem('fg_user', JSON.stringify(user));
  },

  clearAuth() {
    localStorage.removeItem('fg_token');
    localStorage.removeItem('fg_user');
  },

  getUser() {
    try {
      const raw = localStorage.getItem('fg_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },

  isLoggedIn() {
    return Boolean(this.getToken());
  },

  isAdmin() {
    const user = this.getUser();
    return user && user.role === 'admin';
  },

  async request(path, options = {}) {
    const headers = {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    };

    const token = this.getToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch(`${this.base}${path}`, {
      ...options,
      headers,
    });

    let body = null;
    const text = await res.text();
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = { success: false, message: text || 'Unexpected response' };
    }

    if (!res.ok) {
      const message = (body && body.message) || `Request failed (${res.status})`;
      const error = new Error(message);
      error.status = res.status;
      error.body = body;
      throw error;
    }

    return body;
  },

  get(path) {
    return this.request(path);
  },

  post(path, data) {
    return this.request(path, { method: 'POST', body: JSON.stringify(data) });
  },

  put(path, data) {
    return this.request(path, { method: 'PUT', body: JSON.stringify(data) });
  },

  patch(path, data) {
    return this.request(path, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  },

  delete(path) {
    return this.request(path, { method: 'DELETE' });
  },
};

window.API = API;
