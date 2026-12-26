/**
 * SafeCity AI - Global Application Shell & UI Utilities
 */

const SafeCity = {
  init() {
    // Mobile navigation toggle
    const menuBtn = document.querySelector('.mobile-menu-btn');
    const navLinks = document.querySelector('.nav-links');
    if (menuBtn && navLinks) {
      menuBtn.addEventListener('click', () => {
        navLinks.classList.toggle('mobile-open');
      });
    }

    // Modal backdrop click to close
    document.querySelectorAll('.modal-backdrop').forEach(modal => {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          this.closeModal(modal.id);
        }
      });
    });

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.modal-backdrop.active').forEach(modal => {
          this.closeModal(modal.id);
        });
      }
    });

    // Initialize Auth
    if (typeof Auth !== 'undefined') {
      Auth.init();
    }

    // Add subtle "Reset demo data" button to every page footer
    this.mountResetDemoButton();
  },

  mountResetDemoButton() {
    if (typeof API === 'undefined' || typeof API.resetDemoData !== 'function') return;
    const footerBottom = document.querySelector('.footer-bottom');
    if (!footerBottom || document.getElementById('btn-reset-demo-data')) return;

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'btn-reset-demo-data';
    btn.className = 'btn btn-sm btn-secondary';
    btn.style.cssText = 'font-size: 0.725rem; padding: 0.25rem 0.65rem; opacity: 0.85;';
    btn.innerHTML = '<i class="fa-solid fa-rotate-left"></i> <span data-i18n="nav.reset_demo">' + ((window.I18N && I18N.t) ? I18N.t('nav.reset_demo') : 'Reset demo data') + '</span>';
    btn.addEventListener('click', () => {
      const msg = (window.I18N && I18N.t) ? I18N.t('nav.reset_confirm') : 'Reset all local demo complaints, route scores, ratings, and sessions back to the original Patna seed data?';
      if (confirm(msg)) {
        API.resetDemoData();
      }
    });
    footerBottom.appendChild(btn);
  },

  escape(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  },

  showToast(message, type = 'info', duration = 4000) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    const icons = {
      success: '<i class="fa-solid fa-circle-check" style="color: var(--color-safe);"></i>',
      error: '<i class="fa-solid fa-triangle-exclamation" style="color: var(--color-danger);"></i>',
      warning: '<i class="fa-solid fa-circle-exclamation" style="color: var(--color-caution);"></i>',
      info: '<i class="fa-solid fa-circle-info" style="color: var(--accent-cyan);"></i>'
    };

    toast.innerHTML = `
      ${icons[type] || icons.info}
      <div style="flex: 1;">${message}</div>
      <button style="background:none; border:none; color:var(--text-muted); cursor:pointer;" onclick="this.parentElement.remove()">
        <i class="fa-solid fa-xmark"></i>
      </button>
    `;

    container.appendChild(toast);

    setTimeout(() => {
      toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(50px)';
      setTimeout(() => toast.remove(), 300);
    }, duration);
  },

  openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    }
  },

  closeModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    }
  },

  // Local time stamp formatted as "YYYY-MM-DD HH:mm:ss" (avoids UTC 5.5h IST offset bug)
  nowStamp(date = new Date()) {
    const pad = n => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} `
         + `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  },

  // Safari-safe local Date parser for "YYYY-MM-DD HH:mm:ss" and ISO timestamps
  parseLocalDate(dateString) {
    if (!dateString) return null;
    if (dateString instanceof Date) return isNaN(dateString.getTime()) ? null : dateString;
    const str = String(dateString).trim();
    // Match "YYYY-MM-DD HH:mm:ss" or "YYYY-MM-DD" explicitly as LOCAL time
    const m = str.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?$/);
    if (m) {
      return new Date(
        parseInt(m[1], 10),
        parseInt(m[2], 10) - 1,
        parseInt(m[3], 10),
        parseInt(m[4] || '0', 10),
        parseInt(m[5] || '0', 10),
        parseInt(m[6] || '0', 10)
      );
    }
    const parsed = new Date(str);
    return isNaN(parsed.getTime()) ? null : parsed;
  },

  formatDate(dateString) {
    if (!dateString) return 'N/A';
    const date = this.parseLocalDate(dateString);
    if (!date) return String(dateString);
    return date.toLocaleDateString('en-IN', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  },

  getCategoryLabel(category) {
    const tr = (k, fb) => (window.I18N && window.I18N.t) ? window.I18N.t(k) : fb;
    const labels = {
      pothole: tr('cat.pothole', 'Pothole / Road Damage'),
      broken_streetlight: tr('cat.broken_streetlight', 'Broken Streetlight'),
      garbage: tr('cat.garbage', 'Garbage Accumulation'),
      waterlogging: tr('cat.waterlogging', 'Monsoon Waterlogging'),
      damaged_footpath: tr('cat.damaged_footpath', 'Damaged Footpath'),
      drainage: tr('cat.drainage', 'Drainage / Open Manhole'),
      other: tr('cat.other', 'Other Civic Issue')
    };
    return labels[category] || category;
  },

  getStatusBadge(status) {
    const tr = (k, fb) => (window.I18N && window.I18N.t) ? window.I18N.t(k) : fb;
    const badges = {
      pending: `<span class="badge badge-pending"><i class="fa-solid fa-clock"></i> ${tr('status.pending', 'Pending')}</span>`,
      in_progress: `<span class="badge badge-progress"><i class="fa-solid fa-screwdriver-wrench"></i> ${tr('status.in_progress', 'In Progress')}</span>`,
      fixed: `<span class="badge badge-fixed"><i class="fa-solid fa-circle-check"></i> ${tr('status.fixed', 'Fixed')}</span>`,
      rejected: `<span class="badge badge-low"><i class="fa-solid fa-ban"></i> ${tr('status.rejected', 'Rejected')}</span>`
    };
    return badges[status] || `<span class="badge badge-low">${status}</span>`;
  },

  getPriorityBadge(level) {
    const tr = (k, fb) => (window.I18N && window.I18N.t) ? window.I18N.t(k) : fb;
    const badges = {
      Critical: `<span class="badge badge-critical"><i class="fa-solid fa-fire"></i> ${tr('priority.Critical', 'Critical')}</span>`,
      High: `<span class="badge badge-high"><i class="fa-solid fa-arrow-up"></i> ${tr('priority.High', 'High')}</span>`,
      Medium: `<span class="badge badge-medium">${tr('priority.Medium', 'Medium')}</span>`,
      Low: `<span class="badge badge-low">${tr('priority.Low', 'Low')}</span>`
    };
    return badges[level] || `<span class="badge badge-low">${level}</span>`;
  }
};

document.addEventListener('DOMContentLoaded', () => {
  SafeCity.init();
});

