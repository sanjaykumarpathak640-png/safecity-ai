/**
 * SafeCity AI - Citizen & Officer Dashboards Logic
 */

let officerMap = null;
let officerMarkers = [];
let categoryChart = null;

let citizenActiveTab = 'my';
let myComplaintsCache = [];
let allComplaintsCache = [];

function safeEscape(str) {
  if (typeof SafeCity !== 'undefined' && typeof SafeCity.escape === 'function') {
    return SafeCity.escape(str);
  }
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function tr(k, fb, vars) {
  return (window.I18N && window.I18N.t) ? window.I18N.t(k, vars) : fb;
}

// Re-render visible dynamic tables on language toggle
window.addEventListener('safecity:langchange', () => {
  if (document.getElementById('citizen-complaints-tbody')) renderCitizenTable();
  if (document.getElementById('officer-complaints-tbody')) {
    const deptSelect = document.getElementById('officer-dept-select');
    const deptInfo = document.getElementById('officer-dept-info');
    if (deptInfo && deptSelect) {
      deptInfo.textContent = deptSelect.value === 'all'
        ? tr('off.dept_showing_all', 'Showing: All departments (demo mode).')
        : tr('off.dept_showing_own', `Showing: ${Auth.user?.department || 'Electrical & Public Lighting'}.`, { dept: Auth.user?.department || 'Electrical & Public Lighting' });
    }
    loadOfficerComplaints();
  }
});

// Initialize Citizen Dashboard
async function initCitizenDashboard() {
  await Auth.init();

  const noticeBanner = document.getElementById('guest-notice-banner');
  if (noticeBanner) {
    noticeBanner.style.display = Auth.isAuthenticated ? 'none' : 'flex';
  }

  // Setup tab buttons
  const tabMy = document.getElementById('tab-btn-my');
  const tabAll = document.getElementById('tab-btn-all');
  const btnRefresh = document.getElementById('btn-refresh-dashboard');

  if (tabMy) {
    tabMy.addEventListener('click', () => {
      citizenActiveTab = 'my';
      tabMy.classList.remove('btn-secondary');
      tabMy.classList.add('btn-primary');
      if (tabAll) {
        tabAll.classList.remove('btn-primary');
        tabAll.classList.add('btn-secondary');
      }
      renderCitizenTable();
    });
  }

  if (tabAll) {
    tabAll.addEventListener('click', () => {
      citizenActiveTab = 'all';
      tabAll.classList.remove('btn-secondary');
      tabAll.classList.add('btn-primary');
      if (tabMy) {
        tabMy.classList.remove('btn-primary');
        tabMy.classList.add('btn-secondary');
      }
      renderCitizenTable();
    });
  }

  if (btnRefresh) {
    btnRefresh.addEventListener('click', async () => {
      btnRefresh.disabled = true;
      btnRefresh.innerHTML = '<span class="spinner" style="width:12px; height:12px;"></span> Syncing...';
      await loadCitizenStatsAndReports();
      btnRefresh.disabled = false;
      btnRefresh.innerHTML = '<i class="fa-solid fa-rotate"></i> Refresh';
      SafeCity.showToast('Dashboard feed refreshed.', 'success');
    });
  }

  await loadCitizenStatsAndReports();
}

async function loadCitizenStatsAndReports() {
  // Single source of truth: always read via API (which uses PHP in Mode A and unified safecity_complaints in Mode B)
  let serverMy = [];
  let serverAll = [];

  try {
    const resMy = await API.get('php/get_complaints.php', { user_only: 1, limit: 100 });
    if (resMy && resMy.data && Array.isArray(resMy.data.complaints)) {
      serverMy = resMy.data.complaints;
    }
  } catch (e) {
    console.log('My complaints fetch note:', e.message);
  }

  try {
    const resAll = await API.get('php/get_complaints.php', { limit: 100 });
    if (resAll && resAll.data && Array.isArray(resAll.data.complaints)) {
      serverAll = resAll.data.complaints;
    }
  } catch (e) {
    console.log('All complaints fetch note:', e.message);
  }

  myComplaintsCache = serverMy;
  allComplaintsCache = serverAll;

  const badgeMy = document.getElementById('badge-my-count');
  const badgeAll = document.getElementById('badge-all-count');
  if (badgeMy) badgeMy.textContent = myComplaintsCache.length;
  if (badgeAll) badgeAll.textContent = allComplaintsCache.length;

  // Compute personal stats
  let pendingCount = 0;
  let inProgressCount = 0;
  let fixedCount = 0;

  myComplaintsCache.forEach(c => {
    if (c.status === 'pending') pendingCount++;
    else if (c.status === 'in_progress') inProgressCount++;
    else if (c.status === 'fixed') fixedCount++;
  });

  const elTotal = document.getElementById('stat-user-total');
  const elPending = document.getElementById('stat-user-pending');
  const elProgress = document.getElementById('stat-user-progress');
  const elFixed = document.getElementById('stat-user-fixed');

  if (elTotal) elTotal.textContent = myComplaintsCache.length;
  if (elPending) elPending.textContent = pendingCount;
  if (elProgress) elProgress.textContent = inProgressCount;
  if (elFixed) elFixed.textContent = fixedCount;

  // Auto-switch to 'all' if user has 0 personal reports to immediately show active data
  if (myComplaintsCache.length === 0 && allComplaintsCache.length > 0 && citizenActiveTab === 'my') {
    const tabAll = document.getElementById('tab-btn-all');
    const tabMy = document.getElementById('tab-btn-my');
    if (tabAll && tabMy) {
      citizenActiveTab = 'all';
      tabAll.classList.remove('btn-secondary');
      tabAll.classList.add('btn-primary');
      tabMy.classList.remove('btn-primary');
      tabMy.classList.add('btn-secondary');
    }
  }

  renderCitizenTable();
}

function renderCitizenTable() {
  const tableBody = document.getElementById('citizen-complaints-tbody');
  const emptyState = document.getElementById('citizen-empty-state');
  if (!tableBody) return;

  const list = (citizenActiveTab === 'my') ? myComplaintsCache : allComplaintsCache;

  if (list.length === 0) {
    if (emptyState) emptyState.style.display = 'block';
    tableBody.innerHTML = '';
    return;
  }

  if (emptyState) emptyState.style.display = 'none';

  let rowsHtml = '';
  list.forEach(c => {
    const safeCode = safeEscape(c.complaint_code || 'SC-DEMO');
    const safeTitle = safeEscape(c.title || 'Civic Incident');
    const safeAddr = safeEscape(c.address || 'Reported Location');
    const categoryLabel = SafeCity.getCategoryLabel(c.category || 'other');
    const statusBadge = SafeCity.getStatusBadge(c.status || 'pending');
    const priorityBadge = SafeCity.getPriorityBadge(c.priority_level || 'Medium');
    const dateFormatted = SafeCity.formatDate(c.created_at);

    rowsHtml += `
      <tr>
        <td>
          <a href="track.html?code=${encodeURIComponent(c.complaint_code || '')}" style="font-family: var(--font-mono); font-weight:700; color: var(--accent-cyan); text-decoration: underline;">
            ${safeCode}
          </a>
        </td>
        <td>${categoryLabel}</td>
        <td>
          <div style="display: flex; align-items: center; gap: 0.65rem;">
            ${c.photo_path ? `<img src="${safeEscape(c.photo_path)}" alt="" style="width: 38px; height: 38px; object-fit: cover; border-radius: 6px; border: 1px solid var(--border-color); flex-shrink: 0;">` : ''}
            <div style="min-width: 0;">
              <div style="font-weight: 600; max-width: 240px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${safeTitle}">
                ${safeTitle}
              </div>
              <div style="font-size: 0.775rem; color: var(--text-muted); max-width: 240px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                <i class="fa-solid fa-location-dot"></i> ${safeAddr}
              </div>
            </div>
          </div>
        </td>
        <td>${priorityBadge}</td>
        <td>${statusBadge}</td>
        <td style="font-size: 0.825rem; color: var(--text-muted);">${dateFormatted}</td>
        <td>
          <div style="display: flex; gap: 0.35rem;">
            <a href="track.html?code=${encodeURIComponent(c.complaint_code || '')}" class="btn btn-sm btn-outline" style="padding: 0.2rem 0.5rem; font-size: 0.75rem;" title="Track Live">
              <i class="fa-solid fa-magnifying-glass"></i> Track
            </a>
            ${c.latitude && c.longitude ? `
              <a href="heatmap.html?lat=${c.latitude}&lng=${c.longitude}" class="btn btn-sm btn-secondary" style="padding: 0.2rem 0.5rem; font-size: 0.75rem;" title="View on Map">
                <i class="fa-solid fa-map-pin"></i>
              </a>
            ` : ''}
          </div>
        </td>
      </tr>
    `;
  });

  tableBody.innerHTML = rowsHtml;
}

// Initialize Officer Dashboard
async function initOfficerDashboard() {
  await Auth.init();
  if (!Auth.requireAuth('officer')) return;

  const demoBanner = document.getElementById('officer-demo-banner');
  const deptSelect = document.getElementById('officer-dept-select');
  const deptInfo = document.getElementById('officer-dept-info');
  if (demoBanner && Auth.demoMode && Auth.user.role === 'officer') {
    demoBanner.style.display = 'flex';
  }
  if (deptSelect) {
    if (Auth.user.role === 'admin') {
      deptSelect.value = 'all';
    } else if (Auth.demoMode) {
      deptSelect.value = 'own';
      deptSelect.addEventListener('change', () => {
        if (deptInfo) {
          deptInfo.textContent = deptSelect.value === 'all'
            ? 'Showing: All departments (demo mode).'
            : `Showing: ${Auth.user.department || 'Electrical & Public Lighting'}. Pothole/garbage complaints belong to other departments.`;
        }
        loadOfficerComplaints();
      });
    }
  }
  const deptLabel = document.getElementById('officer-dept-label');
  if (deptLabel) {
    deptLabel.textContent = Auth.user.role === 'admin'
      ? tr('off.all_depts_admin', 'All Departments (Admin View)')
      : (Auth.user.department || tr('off.dept_default', 'Municipal Department'));
  }

  initOfficerMap();
  loadOfficerStats();
  loadOfficerComplaints();
  initOfficerFilters();
}

function initOfficerMap() {
  const mapEl = document.getElementById('officer-map');
  if (!mapEl) return;

  officerMap = SafeMap.create('officer-map', [25.5941, 85.1376], 12);
}

async function loadOfficerStats() {
  try {
    const res = await API.get('php/get_dashboard_stats.php');
    const m = res.data.metrics;
    const cats = res.data.categories;

    const elTotal = document.getElementById('stat-total');
    const elPending = document.getElementById('stat-pending');
    const elProgress = document.getElementById('stat-progress');
    const elFixed = document.getElementById('stat-fixed');
    const elHigh = document.getElementById('stat-high-sev');
    const elRate = document.getElementById('stat-resolution-rate');

    if (elTotal) elTotal.textContent = m.total_complaints;
    if (elPending) elPending.textContent = m.pending_complaints;
    if (elProgress) elProgress.textContent = m.in_progress;
    if (elFixed) elFixed.textContent = m.fixed_complaints;
    if (elHigh) elHigh.textContent = m.high_severity;
    if (elRate) elRate.textContent = `${m.resolution_rate}%`;

    // Render Chart.js
    renderCategoryChart(cats);

  } catch (err) {
    console.error('Stats error:', err);
  }
}

function renderCategoryChart(categories) {
  const chartCanvas = document.getElementById('category-chart');
  if (!chartCanvas || typeof Chart === 'undefined') return;

  const labels = categories.map(c => c.label);
  const data = categories.map(c => c.count);
  const colors = [
    '#f97316', '#eab308', '#06b6d4', '#10b981', '#3b82f6', '#ef4444', '#8b5cf6'
  ];

  if (categoryChart) {
    categoryChart.destroy();
  }

  categoryChart = new Chart(chartCanvas, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: colors,
        borderColor: '#111827',
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: {
            color: '#94a3b8',
            font: { family: 'Inter', size: 12 },
            boxWidth: 14
          }
        }
      }
    }
  });
}

async function loadOfficerComplaints() {
  const tableBody = document.getElementById('officer-complaints-tbody');
  const statusFilter = document.getElementById('filter-status')?.value || '';
  const catFilter = document.getElementById('filter-category')?.value || '';
  const sevFilter = document.getElementById('filter-severity')?.value || '';

  try {
    const params = { limit: 100, officer_scope: 1 };
    const deptSelect = document.getElementById('officer-dept-select');
    if (deptSelect && deptSelect.value === 'all' && (Auth.demoMode || Auth.user?.role === 'admin')) {
      params.department = 'all';
    }
    if (statusFilter) params.status = statusFilter;
    if (catFilter) params.category = catFilter;
    if (sevFilter) params.severity = sevFilter;

    const res = await API.get('php/get_complaints.php', params);
    const complaints = res.data.complaints;

    // Clear old map markers
    officerMarkers.forEach(m => m.remove());
    officerMarkers = [];

    if (!complaints.length) {
      if (tableBody) tableBody.innerHTML = `<tr><td colspan="8" style="text-align:center; padding: 2rem; color: var(--text-muted);">${tr('off.no_match', 'No complaints match the selected filter criteria.')}</td></tr>`;
      return;
    }

    let rowsHtml = '';
    complaints.forEach(c => {
      // Add marker to map
      if (officerMap && c.latitude && c.longitude) {
        const icon = SafeMap.createMarkerIcon(SafeMap.getCategoryColor(c.category), SafeMap.getCategoryIcon(c.category));
        const marker = L.marker([c.latitude, c.longitude], { icon })
          .addTo(officerMap)
          .bindPopup(`
            <div style="font-family: var(--font-sans); font-size: 13px; color: #0a0f1d;">
              <strong>${safeEscape(c.title)}</strong><br>
              ID: ${c.complaint_code} &bull; ${c.status}<br>
              <button onclick="openOfficerModal(${c.id})" style="margin-top: 6px; padding: 4px 8px; background: #06b6d4; color: #fff; border: none; border-radius: 4px; cursor: pointer;">
                Inspect & Update
              </button>
            </div>
          `);
        officerMarkers.push(marker);
      }

      rowsHtml += `
        <tr>
          <td><strong style="font-family: var(--font-mono); color: var(--accent-cyan);">${c.complaint_code}</strong></td>
          <td>${SafeCity.getCategoryLabel(c.category)}</td>
          <td>
            <div style="display: flex; align-items: center; gap: 0.6rem;">
              ${c.photo_path ? `<img src="${safeEscape(c.photo_path)}" alt="" style="width: 36px; height: 36px; object-fit: cover; border-radius: 6px; border: 1px solid var(--border-color); flex-shrink: 0;">` : ''}
              <div style="min-width: 0;">
                <div style="font-weight: 600; max-width: 210px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                  ${safeEscape(c.title)}
                </div>
                <div style="font-size: 0.75rem; color: var(--text-muted);">${safeEscape(c.address || '')}</div>
              </div>
            </div>
          </td>
          <td>
            <span class="badge ${c.severity >= 4 ? 'badge-critical' : 'badge-low'}">
              Level ${c.severity}
            </span>
          </td>
          <td>
            ${SafeCity.getPriorityBadge(c.priority_level)}
            ${c.supporters_count ? `<div style="font-size:0.7rem;color:var(--amber);font-family:var(--font-mono);margin-top:0.2rem;"><i class="fa-solid fa-users"></i> ${Number(c.supporters_count)}</div>` : ''}
          </td>
          <td>${SafeCity.getStatusBadge(c.status)}</td>
          <td style="font-size: 0.8rem; color: var(--text-muted);">${safeEscape(c.reporter_name || 'Citizen')}</td>
          <td>
            <button onclick="openOfficerModal(${c.id})" class="btn btn-sm btn-primary">
              <i class="fa-solid fa-pen-to-square"></i> ${tr('off.review_btn', 'Review')}
            </button>
          </td>
        </tr>
      `;
    });

    if (tableBody) tableBody.innerHTML = rowsHtml;

  } catch (err) {
    SafeCity.showToast('Failed to load complaints: ' + err.message, 'error');
  }
}

function initOfficerFilters() {
  ['filter-status', 'filter-category', 'filter-severity'].forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('change', () => {
        loadOfficerComplaints();
      });
    }
  });

  const resetBtn = document.getElementById('btn-reset-filters');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      document.getElementById('filter-status').value = '';
      document.getElementById('filter-category').value = '';
      document.getElementById('filter-severity').value = '';
      loadOfficerComplaints();
    });
  }
}

// Modal inspection & status update workflow
async function openOfficerModal(complaintId) {
  try {
    const res = await API.get('php/get_complaint.php', { id: complaintId });
    const c = res.data.complaint;
    const history = res.data.history;

    document.getElementById('modal-complaint-id').value = c.id;
    document.getElementById('modal-code-title').textContent = `${c.complaint_code} — ${c.title}`;
    document.getElementById('modal-category-label').textContent = SafeCity.getCategoryLabel(c.category);
    document.getElementById('modal-desc').textContent = c.description;
    document.getElementById('modal-address').textContent = c.address || 'Geocoded Address';
    document.getElementById('modal-reporter').textContent = `${c.reporter_name || 'Citizen'} (${c.reporter_phone || 'No phone'})`;
    document.getElementById('modal-status-select').value = c.status;
    document.getElementById('modal-notes').value = c.repair_notes || '';

    // Route segment linkage indicator
    const segInfo = document.getElementById('modal-linked-segment');
    if (segInfo) {
      if (c.associated_segment_id || c.route_name) {
        segInfo.innerHTML = `
          <div style="background: rgba(6, 182, 212, 0.1); border: 1px solid var(--border-highlight); padding: 0.75rem; border-radius: var(--radius-md); font-size: 0.85rem; color: var(--accent-cyan-light); margin-bottom: 1rem;">
            <i class="fa-solid fa-link"></i> <strong>Linked to Safety Route Corridor:</strong> ${safeEscape(c.route_name || 'Corridor')} (${safeEscape(c.segment_name || 'Road Segment')}).
            <br><span style="font-size: 0.8rem; color: var(--text-secondary);">Marking this complaint Fixed triggers an automated recalculation of the matching safety factor on this corridor!</span>
          </div>
        `;
      } else {
        segInfo.innerHTML = '';
      }
    }

    // Photo preview (safe for both file paths and resized data URLs)
    const photoContainer = document.getElementById('modal-photos-preview');
    if (photoContainer) {
      photoContainer.innerHTML = '';
      if (c.photo_path) {
        photoContainer.innerHTML += `
          <div>
            <div style="font-size: 0.75rem; color: var(--text-muted); margin-bottom: 0.25rem;">Citizen Problem Photo</div>
            <img src="${safeEscape(c.photo_path)}" alt="Citizen problem photo" style="max-width: 180px; height: 120px; object-fit: cover; border-radius: var(--radius-sm); border: 1px solid var(--border-color);">
          </div>
        `;
      }
      if (c.repair_evidence_photo) {
        photoContainer.innerHTML += `
          <div>
            <div style="font-size: 0.75rem; color: var(--color-safe); margin-bottom: 0.25rem;">Verified Repair Photo</div>
            <img src="${safeEscape(c.repair_evidence_photo)}" alt="Verified repair photo" style="max-width: 180px; height: 120px; object-fit: cover; border-radius: var(--radius-sm); border: 1px solid var(--color-safe);">
          </div>
        `;
      }
    }

    // Audit History Section inside officer modal (officer name, time, status, note)
    const histBox = document.getElementById('modal-history-list');
    if (histBox) {
      const hList = Array.isArray(history) ? history : (Array.isArray(c.history) ? c.history : (Array.isArray(c.timeline) ? c.timeline : []));
      if (!hList.length) {
        histBox.innerHTML = `<div style="font-size:0.8rem;color:var(--text-muted);">${tr('off.modal_no_hist', 'No status updates recorded yet.')}</div>`;
      } else {
        histBox.innerHTML = hList.map(h => `
          <div style="padding:0.55rem 0.7rem;border-radius:8px;background:rgba(255,255,255,0.04);border:1px solid var(--border-color);margin-bottom:0.45rem;font-size:0.8rem;">
            <div style="display:flex;justify-content:space-between;gap:0.5rem;flex-wrap:wrap;">
              <strong>${safeEscape(h.to_status || 'updated')} &bull; ${safeEscape(h.officer_name || h.updated_by || 'Municipal Officer')}</strong>
              <span style="color:var(--text-muted);font-family:var(--font-mono);font-size:0.72rem;">${SafeCity.formatDate(h.timestamp)}</span>
            </div>
            <div style="color:var(--text-secondary);margin-top:0.2rem;">${safeEscape(h.note || '')}</div>
          </div>
        `).join('');
      }
    }

    SafeCity.openModal('officer-action-modal');

  } catch (err) {
    SafeCity.showToast('Failed to load complaint details: ' + err.message, 'error');
  }
}

// Submit officer status update form
document.addEventListener('DOMContentLoaded', () => {
  const updateForm = document.getElementById('officer-update-form');
  if (updateForm) {
    updateForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      const btn = document.getElementById('btn-save-officer-update');
      btn.disabled = true;
      btn.innerHTML = '<span class="spinner" style="width:14px; height:14px;"></span> Updating & Recalculating...';

      const formData = new FormData(updateForm);
    const deptSel = document.getElementById('officer-dept-select');
    if (deptSel && deptSel.value === 'all' && Auth.demoMode) {
      formData.append('demo_all_departments', '1');
    }

      try {
        const res = await API.post('php/update_status.php', formData);
        const data = res.data;

        SafeCity.closeModal('officer-action-modal');
        SafeCity.showToast(res.message, 'success');

        // If recalculation occurred, show simple matching repair notice (no contradictory numbers)
        if (data.recalculation && data.recalculation.recalculated) {
          const r = data.recalculation;
          setTimeout(() => {
            SafeCity.showToast(r.reason, 'info', 7000);
          }, 600);
        } else if (data.recalculation && data.recalculation.message && data.new_status !== 'fixed') {
          setTimeout(() => {
            SafeCity.showToast(data.recalculation.message, 'info', 5000);
          }, 600);
        }

        // Refresh stats and table
        loadOfficerStats();
        loadOfficerComplaints();

      } catch (err) {
        SafeCity.showToast(err.message || 'Failed to update complaint status.', 'error');
      } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Save & Recalculate Road Safety';
      }
    });
  }
});

