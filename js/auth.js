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
    this.maybePromptEmergencyContacts();
    return this.user;
  },

  async login(email, password) {
    const res = await API.post('php/login.php', { email, password });
    this.user = res.data.user;
    this.isAuthenticated = true;
    if (res.data.csrf_token) {
      API.csrfToken = res.data.csrf_token;
    }
    try { sessionStorage.removeItem('safecity_ec_prompt_shown'); } catch (e) {}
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
    try { sessionStorage.removeItem('safecity_ec_prompt_shown'); } catch (e) {}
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
    try { sessionStorage.removeItem('safecity_ec_prompt_shown'); } catch (e) {}
    window.location.href = 'login.html';
  },

  hasSavedEmergencyContacts() {
    try {
      const saved = JSON.parse(localStorage.getItem('safecity_emergency_contacts') || 'null');
      if (saved && ((saved.primary_phone && String(saved.primary_phone).trim()) ||
                    (saved.secondary_phone && String(saved.secondary_phone).trim()))) {
        return true;
      }
    } catch (e) {}
    if (this.user && this.user.emergency_contact_phone && String(this.user.emergency_contact_phone).trim()) {
      return true;
    }
    return false;
  },

  maybePromptEmergencyContacts() {
    if (!this.isAuthenticated || !this.user || this.user.role !== 'citizen') return;
    const page = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if (['login.html', 'signup.html', 'profile.html'].includes(page)) return;
    if (this.hasSavedEmergencyContacts()) return;
    if (document.getElementById('sc-ec-onboard-modal')) return;

    const skipKey = 'safecity_ec_skips_' + String(this.user.email || 'citizen').toLowerCase();
    let skips = 0;
    try {
      if (sessionStorage.getItem('safecity_ec_prompt_shown') === '1') return;
      skips = parseInt(localStorage.getItem(skipKey) || '0', 10) || 0;
      if (skips >= 3) return;
      sessionStorage.setItem('safecity_ec_prompt_shown', '1');
    } catch (e) {
      return;
    }

    const tr = (k, fb) => (window.I18N && window.I18N.t) ? window.I18N.t(k) : fb;
    const modal = document.createElement('div');
    modal.id = 'sc-ec-onboard-modal';
    modal.className = 'modal-backdrop active';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML = `
      <div class="modal-card" style="max-width: 500px; padding: 1.75rem;">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:0.75rem;margin-bottom:0.75rem;">
          <span class="badge badge-high"><i class="fa-solid fa-heart-pulse"></i> <span data-i18n="ec.popup_eyebrow">${tr('ec.popup_eyebrow', 'SOS SAFETY SETUP')}</span></span>
          <button type="button" id="sc-ec-later-x" aria-label="Close" style="background:none;border:none;color:var(--text-muted);font-size:1.25rem;cursor:pointer;">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
        <h3 data-i18n="ec.popup_title" style="font-size:1.2rem;line-height:1.4;margin-bottom:1.15rem;color:var(--text-primary);">
          ${tr('ec.popup_title', 'Add your 2 emergency contacts now — they will get your location when you press SOS')}
        </h3>
        <form id="sc-ec-popup-form">
          <div style="font-size:0.78rem;font-weight:700;color:var(--accent-cyan-light);margin-bottom:0.35rem;" data-i18n="ec.popup_c1">${tr('ec.popup_c1', 'Emergency Contact 1')}</div>
          <div class="grid-2" style="gap:0.6rem;margin-bottom:0.85rem;">
            <input type="text" id="sc-ec-p-name" class="form-input" placeholder="${tr('ec.popup_name_ph', 'Full name (e.g. Rohit Sharma)')}" data-i18n-placeholder="ec.popup_name_ph">
            <input type="tel" id="sc-ec-p-phone" class="form-input" placeholder="${tr('ec.popup_phone_ph', 'Phone (e.g. +919876543210)')}" data-i18n-placeholder="ec.popup_phone_ph">
          </div>
          <div style="font-size:0.78rem;font-weight:700;color:var(--accent-cyan-light);margin-bottom:0.35rem;" data-i18n="ec.popup_c2">${tr('ec.popup_c2', 'Emergency Contact 2')}</div>
          <div class="grid-2" style="gap:0.6rem;margin-bottom:1.15rem;">
            <input type="text" id="sc-ec-s-name" class="form-input" placeholder="${tr('ec.popup_name_ph', 'Full name (e.g. Rohit Sharma)')}" data-i18n-placeholder="ec.popup_name_ph">
            <input type="tel" id="sc-ec-s-phone" class="form-input" placeholder="${tr('ec.popup_phone_ph', 'Phone (e.g. +919876543210)')}" data-i18n-placeholder="ec.popup_phone_ph">
          </div>
          <div style="display:flex;gap:0.65rem;justify-content:flex-end;flex-wrap:wrap;">
            <button type="button" id="sc-ec-later-btn" class="btn btn-secondary btn-sm" data-i18n="ec.popup_later">${tr('ec.popup_later', 'Later')}</button>
            <button type="submit" class="btn btn-primary btn-sm">
              <i class="fa-solid fa-floppy-disk"></i> <span data-i18n="ec.popup_save">${tr('ec.popup_save', 'Save Contacts')}</span>
            </button>
          </div>
        </form>
      </div>
    `;
    document.body.appendChild(modal);
    document.body.style.overflow = 'hidden';

    const closeAsLater = () => {
      try { localStorage.setItem(skipKey, String(skips + 1)); } catch (e) {}
      modal.remove();
      document.body.style.overflow = '';
    };

    document.getElementById('sc-ec-later-btn')?.addEventListener('click', closeAsLater);
    document.getElementById('sc-ec-later-x')?.addEventListener('click', closeAsLater);
    modal.addEventListener('click', (e) => { if (e.target === modal) closeAsLater(); });

    document.getElementById('sc-ec-popup-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = {
        primary_name: (document.getElementById('sc-ec-p-name')?.value || '').trim(),
        primary_phone: (document.getElementById('sc-ec-p-phone')?.value || '').trim(),
        secondary_name: (document.getElementById('sc-ec-s-name')?.value || '').trim(),
        secondary_phone: (document.getElementById('sc-ec-s-phone')?.value || '').trim()
      };
      if (!data.primary_phone && !data.secondary_phone) {
        if (typeof SafeCity !== 'undefined' && SafeCity.showToast) {
          SafeCity.showToast(tr('ec.popup_need_one', 'Please enter at least one phone number or tap Later.'), 'warning');
        }
        return;
      }
      // Save identically to profile.html
      if (typeof API !== 'undefined' && API.setStored) {
        API.setStored('emergency_contacts', data);
      } else {
        try { localStorage.setItem('safecity_emergency_contacts', JSON.stringify(data)); } catch (err) {}
      }
      if (this.user) {
        this.user.emergency_contact_name = data.primary_name || data.secondary_name;
        this.user.emergency_contact_phone = data.primary_phone || data.secondary_phone;
        if (typeof API !== 'undefined' && API.setStored) {
          API.setStored('current_user', this.user);
        }
      }
      modal.remove();
      document.body.style.overflow = '';
      if (typeof SafeCity !== 'undefined' && SafeCity.showToast) {
        SafeCity.showToast(tr('profile.toast_saved', 'Emergency contacts saved! They will be pre-filled in SOS alerts.'), 'success');
      }
    });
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
