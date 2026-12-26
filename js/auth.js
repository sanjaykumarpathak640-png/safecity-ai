/**
 * SafeCity AI - Authentication & Role State Manager
 */

const Auth = {
  user: null,
  isAuthenticated: false,
  demoMode: true,

  async init() {
    try {
      const res = await API.get('php/me.php');
      if (res.data && typeof res.data.demo_mode === 'boolean') {
        this.demoMode = res.data.demo_mode;
      }
      if (res.data && res.data.authenticated) {
        this.user = res.data.user;
        this.isAuthenticated = true;
      } else {
        this.user = null;
        this.isAuthenticated = false;
      }
    } catch (e) {
      this.user = null;
      this.isAuthenticated = false;
    }
    this.updateNavUI();
    return this.user;
  },

  async login(email, password) {
    const res = await API.post('php/login.php', { email, password });
    this.user = res.data.user;
    this.isAuthenticated = true;
    if (res.data.csrf_token) {
      API.csrfToken = res.data.csrf_token;
    }
    this.updateNavUI();
    return this.user;
  },

  async signup(data) {
    const res = await API.post('php/signup.php', data);
    this.user = res.data.user;
    this.isAuthenticated = true;
    if (res.data.csrf_token) {
      API.csrfToken = res.data.csrf_token;
    }
    this.updateNavUI();
    return this.user;
  },

  async logout() {
    try {
      await API.post('php/logout.php', {});
    } catch (e) {
      console.warn('Logout notice:', e);
    }
    this.user = null;
    this.isAuthenticated = false;
    API.csrfToken = null;
    window.location.href = 'login.html';
  },

  requireAuth(requiredRole = null) {
    const page = window.location.pathname.split('/').pop() || 'dashboard.html';
    if (!this.isAuthenticated || !this.user) {
      window.location.href = `login.html?redirect=${encodeURIComponent(page)}`;
      return false;
    }
    if (requiredRole === 'officer' && this.user.role !== 'officer' && this.user.role !== 'admin') {
      window.location.href = `login.html?redirect=${encodeURIComponent(page)}&error=officer_only`;
      return false;
    }
    if (requiredRole === 'admin' && this.user.role !== 'admin') {
      window.location.href = `login.html?redirect=${encodeURIComponent(page)}&error=admin_only`;
      return false;
    }
    return true;
  },

  updateNavUI() {
    const authContainer = document.getElementById('nav-auth-container');
    if (!authContainer) return;
    const tr = (k, fb) => (window.I18N && window.I18N.t) ? window.I18N.t(k) : fb;

    if (this.isAuthenticated && this.user) {
      const isAdmin = this.user.role === 'admin';
      const isOfficer = this.user.role === 'officer' || isAdmin;
      const roleKey = isAdmin ? 'role.admin' : (isOfficer ? 'role.officer' : 'role.citizen');
      const roleLabel = tr(roleKey, isAdmin ? 'Admin' : (isOfficer ? 'Officer' : 'Citizen'));
      const dashboardLink = isAdmin ? 'admin.html' : (isOfficer ? 'officer-dashboard.html' : 'dashboard.html');
      const dashKey = isAdmin ? 'nav.admin' : 'nav.dashboard';
      const dashLabel = tr(dashKey, isAdmin ? 'Admin' : 'Dashboard');

      authContainer.innerHTML = `
        <div style="display: flex; align-items: center; gap: 0.75rem;">
          <a href="${dashboardLink}" class="btn btn-sm btn-outline">
            <i class="fa-solid fa-gauge"></i> <span data-i18n="${dashKey}">${dashLabel}</span>
          </a>
          <a href="profile.html" class="btn btn-sm btn-secondary" title="View Profile">
            <i class="fa-solid fa-user"></i> ${this.escape(this.user.name.split(' ')[0])}
            <span class="brand-badge" style="margin-left: 0.25rem;" data-i18n="${roleKey}">${roleLabel}</span>
          </a>
          <button onclick="Auth.logout()" class="btn btn-sm btn-secondary" title="${tr('nav.logout', 'Sign Out')}">
            <i class="fa-solid fa-arrow-right-from-bracket"></i>
          </button>
        </div>
      `;
    } else {
      authContainer.innerHTML = `
        <div style="display: flex; align-items: center; gap: 0.6rem;">
          <a href="login.html" class="btn btn-sm btn-outline" data-i18n="nav.login">${tr('nav.login', 'Log In')}</a>
          <a href="signup.html" class="btn btn-sm btn-primary" data-i18n="nav.signup">${tr('nav.signup', 'Sign Up')}</a>
        </div>
      `;
    }
  },

  fillDemo(role) {
    const emailField = document.getElementById('login-email');
    const passField = document.getElementById('login-password');
    if (!emailField || !passField) return;

    if (role === 'citizen') {
      emailField.value = 'citizen@safecity.org';
      passField.value = 'password123';
    } else if (role === 'officer') {
      emailField.value = 'officer@safecity.org';
      passField.value = 'password123';
    } else if (role === 'admin') {
      emailField.value = 'admin@safecity.org';
      passField.value = 'password123';
    }
    emailField.focus();
  },

  async demoLogin(role) {
    this.fillDemo(role);
    const form = document.getElementById('login-form');
    if (form) {
      form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
    }
  },

  escape(str) {
    if (!str) return '';
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
};
