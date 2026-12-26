/**
 * SafeCity AI - Public Complaint Tracking Script
 */

let trackingMap = null;
let lastTrackedComplaint = null;

function tr(k, fb) {
  return (window.I18N && window.I18N.t) ? window.I18N.t(k) : fb;
}

document.addEventListener('DOMContentLoaded', () => {
  window.addEventListener('safecity:langchange', () => {
    if (lastTrackedComplaint) renderComplaintTracking(lastTrackedComplaint);
  });

  const urlParams = new URLSearchParams(window.location.search);
  const codeParam = urlParams.get('code');

  if (codeParam) {
    const input = document.getElementById('track-input');
    if (input) input.value = codeParam;
    lookupComplaint(codeParam);
  }

  const trackForm = document.getElementById('track-form');
  if (trackForm) {
    trackForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = document.getElementById('track-input').value.trim();
      if (!code) {
        SafeCity.showToast(tr('track.toast_empty', 'Please enter a Complaint Code (e.g. SC-2026-1001).'), 'warning');
        return;
      }
      lookupComplaint(code);
    });
  }
});

async function lookupComplaint(code) {
  const container = document.getElementById('tracking-results');
  const btn = document.getElementById('btn-track');

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner" style="width:14px; height:14px;"></span> ${tr('track.searching', 'Searching...')}`;
  }

  if (container) {
    container.innerHTML = `
      <div class="card" style="text-align: center; padding: 3rem;">
        <span class="spinner" style="width:36px; height:36px; margin-bottom: 1rem;"></span>
        <div style="color: var(--text-secondary);">${tr('track.querying', 'Querying municipal records for')} <strong>${SafeCity.escape(code)}</strong>...</div>
      </div>
    `;
  }

  try {
    const res = await API.get('php/get_status.php', { code });
    const c = res.data;
    lastTrackedComplaint = c;

    renderComplaintTracking(c);

  } catch (err) {
    lastTrackedComplaint = null;
    if (container) {
      container.innerHTML = `
        <div class="card" style="text-align: center; padding: 3rem 1.5rem;">
          <div style="font-size: 3rem; color: var(--color-danger); margin-bottom: 1rem;">
            <i class="fa-solid fa-triangle-exclamation"></i>
          </div>
          <h3 style="font-size: 1.35rem; margin-bottom: 0.5rem;">${tr('track.not_found_title', 'No Complaint Found')}</h3>
          <p style="color: var(--text-secondary); max-width: 480px; margin: 0 auto 1.5rem;">
            ${SafeCity.escape(err.message || tr('track.not_found_default', 'No complaint found with this tracking code.'))}
          </p>
          <div style="display: flex; justify-content: center; gap: 0.5rem; flex-wrap: wrap;">
            <button onclick="lookupComplaint('SC-2026-1001')" class="btn btn-outline btn-sm">${tr('track.sample_pothole', 'SC-2026-1001 (Pothole)')}</button>
            <button onclick="lookupComplaint('SC-2026-1002')" class="btn btn-outline btn-sm">${tr('track.sample_light', 'SC-2026-1002 (Streetlight)')}</button>
            <button onclick="lookupComplaint('SC-2026-1004')" class="btn btn-outline btn-sm">${tr('track.sample_fixed', 'SC-2026-1004 (Fixed)')}</button>
          </div>
        </div>
      `;
    }
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = `<i class="fa-solid fa-magnifying-glass"></i> <span data-i18n="track.btn">${tr('track.btn', 'Track Issue')}</span>`;
    }
  }
}

function renderComplaintTracking(c) {
  const container = document.getElementById('tracking-results');
  if (!container) return;

  // Determine active step index
  const statusSteps = ['pending', 'in_progress', 'fixed'];
  const curIdx = statusSteps.indexOf(c.status);

  // Timeline items
  let timelineHtml = '';
  if (c.timeline && c.timeline.length > 0) {
    c.timeline.forEach(item => {
      const isFixed = item.to_status === 'fixed';
      timelineHtml += `
        <div class="timeline-item">
          <div class="timeline-dot ${isFixed ? 'fixed' : 'active'}"></div>
          <div class="timeline-content">
            <div style="display: flex; justify-content: space-between; align-items: baseline; flex-wrap: wrap; gap: 0.4rem;">
              <strong>${tr('track.status_label', 'Status:')} ${SafeCity.getStatusBadge(item.to_status)} <span style="font-size:0.78rem;color:var(--text-muted);font-weight:500;">&bull; ${tr('track.by_label', 'by')} ${SafeCity.escape(item.updated_by || item.officer_name || 'System')}</span></strong>
              <span class="timeline-date">${SafeCity.formatDate(item.timestamp)}</span>
            </div>
            <p style="font-size: 0.875rem; color: var(--text-secondary); margin-top: 0.4rem;">
              ${SafeCity.escape(item.note || tr('track.default_note', 'Status updated by municipal system.'))}
            </p>
            ${item.evidence_photo ? `
              <div style="margin-top: 0.75rem;">
                <div style="font-size: 0.75rem; color: var(--color-safe); font-weight: 600; margin-bottom: 0.25rem;">
                  <i class="fa-solid fa-camera"></i> ${tr('track.repair_evidence_attached', 'Verified Repair Evidence Attached:')}
                </div>
                <img src="${SafeCity.escape(item.evidence_photo)}" alt="Repair Evidence" style="max-width: 240px; border-radius: var(--radius-sm); border: 1px solid var(--color-safe);">
              </div>
            ` : ''}
          </div>
        </div>
      `;
    });
  }

  container.innerHTML = `
    <div class="card" style="margin-bottom: 1.5rem;">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 1rem; margin-bottom: 1.5rem;">
        <div>
          <div style="display: flex; align-items: center; gap: 0.75rem; margin-bottom: 0.25rem;">
            <span style="font-family: var(--font-mono); font-size: 1.5rem; font-weight: 800; color: var(--accent-cyan);">
              ${c.complaint_code}
            </span>
            ${SafeCity.getStatusBadge(c.status)}
            ${SafeCity.getPriorityBadge(c.priority_level)}
            ${c.citizen_verified ? `<span class="badge badge-fixed"><i class="fa-solid fa-badge-check"></i> ${tr('status.citizen_verified', 'Citizen verified')}</span>` : ''}
            ${c.supporters_count ? `<span class="badge badge-medium"><i class="fa-solid fa-users"></i> ${Number(c.supporters_count)} ${tr('track.supporters', 'supporters')}</span>` : ''}
          </div>
          ${(c.status === 'fixed' && c.is_reporter && !c.citizen_verified) ? `
            <div style="margin-top:0.75rem;padding:0.75rem 1rem;border-radius:12px;background:rgba(52,195,143,0.12);border:1px solid rgba(52,195,143,0.4);display:flex;align-items:center;gap:0.6rem;flex-wrap:wrap;">
              <span style="font-size:0.85rem;font-weight:600;">${tr('track.confirm_prompt', 'As the original reporter, is this actually fixed?')}</span>
              <button type="button" class="btn btn-sm btn-primary" onclick="confirmComplaintFix('${SafeCity.escape(c.complaint_code)}', true)">✅ ${tr('track.confirm_yes', 'Yes, it is fixed')}</button>
              <button type="button" class="btn btn-sm btn-danger" onclick="confirmComplaintFix('${SafeCity.escape(c.complaint_code)}', false)">❌ ${tr('track.confirm_no', 'Still not fixed')}</button>
            </div>
          ` : ''}
          <h2 style="font-size: 1.25rem; font-weight: 700; margin-top: 0.25rem;">${SafeCity.escape(c.title)}</h2>
          <div style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 0.25rem;">
            <i class="fa-solid fa-location-dot"></i> ${SafeCity.escape(c.location.address || 'Geocoded Location')} &bull;
            ${tr('track.dept_label', 'Department:')} <strong>${SafeCity.escape(c.department)}</strong>
          </div>
        </div>
        <div style="text-align: right;">
          <div style="font-size: 0.8rem; color: var(--text-muted);">${tr('track.filed_on', 'Filed On')}</div>
          <div style="font-weight: 600; font-size: 0.9rem;">${SafeCity.formatDate(c.created_at)}</div>
          <div style="font-size: 0.8rem; color: var(--text-muted); margin-top: 0.25rem;">${tr('track.last_updated', 'Last Updated')}</div>
          <div style="font-weight: 600; font-size: 0.9rem;">${SafeCity.formatDate(c.updated_at)}</div>
        </div>
      </div>

      <!-- Step Indicator -->
      <div style="display: flex; justify-content: space-between; position: relative; margin: 2rem 0; padding: 0 1.5rem;">
        <div style="position: absolute; top: 18px; left: 2rem; right: 2rem; height: 3px; background: var(--border-color); z-index: 1;"></div>
        
        <div style="position: relative; z-index: 2; text-align: center;">
          <div style="width: 36px; height: 36px; border-radius: 50%; background: ${curIdx >= 0 ? 'var(--accent-cyan)' : 'var(--bg-surface)'}; color: #fff; display: flex; align-items: center; justify-content: center; margin: 0 auto 0.5rem; border: 2px solid var(--border-color);">
            <i class="fa-solid fa-file-lines"></i>
          </div>
          <span style="font-size: 0.8rem; font-weight: 600; color: ${curIdx >= 0 ? 'var(--text-primary)' : 'var(--text-muted)'};">${tr('track.step1', '1. Submitted')}</span>
        </div>

        <div style="position: relative; z-index: 2; text-align: center;">
          <div style="width: 36px; height: 36px; border-radius: 50%; background: ${curIdx >= 1 ? 'var(--accent-blue)' : 'var(--bg-surface)'}; color: #fff; display: flex; align-items: center; justify-content: center; margin: 0 auto 0.5rem; border: 2px solid var(--border-color);">
            <i class="fa-solid fa-screwdriver-wrench"></i>
          </div>
          <span style="font-size: 0.8rem; font-weight: 600; color: ${curIdx >= 1 ? 'var(--text-primary)' : 'var(--text-muted)'};">${tr('track.step2', '2. In Progress')}</span>
        </div>

        <div style="position: relative; z-index: 2; text-align: center;">
          <div style="width: 36px; height: 36px; border-radius: 50%; background: ${curIdx >= 2 ? 'var(--color-safe)' : 'var(--bg-surface)'}; color: #fff; display: flex; align-items: center; justify-content: center; margin: 0 auto 0.5rem; border: 2px solid var(--border-color);">
            <i class="fa-solid fa-circle-check"></i>
          </div>
          <span style="font-size: 0.8rem; font-weight: 600; color: ${curIdx >= 2 ? 'var(--text-primary)' : 'var(--text-muted)'};">${tr('track.step3', '3. Fixed & Verified')}</span>
        </div>
      </div>

      <!-- Detail Grid -->
      <div class="grid-2" style="margin-top: 2rem;">
        <div>
          <h4 style="font-size: 1rem; margin-bottom: 0.75rem;"><i class="fa-solid fa-circle-info"></i> ${tr('track.issue_desc', 'Issue Description')}</h4>
          <p style="color: var(--text-secondary); font-size: 0.925rem; line-height: 1.6; background: var(--bg-surface); padding: 1rem; border-radius: var(--radius-md); border: 1px solid var(--border-color);">
            ${SafeCity.escape(c.description)}
          </p>

          ${c.associated_route ? `
            <div style="margin-top: 1rem; padding: 0.85rem 1rem; background: rgba(6, 182, 212, 0.08); border: 1px solid var(--border-highlight); border-radius: var(--radius-md);">
              <div style="font-size: 0.75rem; text-transform: uppercase; color: var(--accent-cyan); font-weight: 700;">
                <i class="fa-solid fa-route"></i> ${tr('track.linked_impact', 'Linked Corridor Impact')}
              </div>
              <div style="font-size: 0.9rem; margin-top: 0.2rem;">
                ${tr('track.connected_to', 'Connected to')} <strong>${SafeCity.escape(c.associated_route)}</strong>.
                ${c.recalculated_at ? `<span style="color: var(--color-safe); font-weight: 600;"><br>&bull; ${tr('track.recalc_done', 'Road condition data updated following an officer-reviewed repair record.')}</span>` : `<span style="color: var(--text-muted);"><br>&bull; ${tr('track.recalc_pending', 'Pending repair review before recalculating route safety factors.')}</span>`}
              </div>
            </div>
          ` : ''}

          ${c.photo_path ? `
            <div style="margin-top: 1.25rem;">
              <h4 style="font-size: 0.95rem; margin-bottom: 0.5rem;"><i class="fa-solid fa-camera"></i> ${tr('track.submitted_photo', 'Submitted Problem Photograph')}</h4>
              <img src="${SafeCity.escape(c.photo_path)}" alt="Issue Photograph" style="max-width: 100%; height: auto; max-height: 260px; border-radius: var(--radius-md); border: 1px solid var(--border-color); object-fit: cover;">
            </div>
          ` : ''}

          ${c.repair_evidence_photo ? `
            <div style="margin-top: 1.25rem;">
              <h4 style="font-size: 0.95rem; margin-bottom: 0.5rem; color: var(--color-safe);"><i class="fa-solid fa-circle-check"></i> ${tr('track.verified_photo', 'Verified Repair Photograph')}</h4>
              <img src="${SafeCity.escape(c.repair_evidence_photo)}" alt="Verified Repair Photograph" style="max-width: 100%; height: auto; max-height: 260px; border-radius: var(--radius-md); border: 1px solid var(--color-safe); object-fit: cover;">
              ${c.repair_notes ? `<p style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 0.4rem;">${SafeCity.escape(c.repair_notes)}</p>` : ''}
            </div>
          ` : ''}
        </div>

        <div>
          <h4 style="font-size: 1rem; margin-bottom: 0.75rem;"><i class="fa-solid fa-map-pin"></i> ${tr('track.location_map', 'Issue Location Map')}</h4>
          <div id="tracking-map" style="width: 100%; height: 260px; border-radius: var(--radius-md); border: 1px solid var(--border-color); overflow: hidden;"></div>

          <h4 style="font-size: 1rem; margin-top: 1.5rem; margin-bottom: 0.75rem;"><i class="fa-solid fa-clock-rotate-left"></i> ${tr('track.audit_history', 'Status Audit History')}</h4>
          <div class="timeline" style="margin-top: 0.5rem;">
            ${timelineHtml}
          </div>
        </div>
      </div>
    </div>
  `;

  // Render tracking map
  setTimeout(() => {
    if (c.location && c.location.latitude && c.location.longitude) {
      if (trackingMap) {
        trackingMap.remove();
      }
      trackingMap = SafeMap.create('tracking-map', [c.location.latitude, c.location.longitude], 15);
      const icon = SafeMap.createMarkerIcon(SafeMap.getCategoryColor(c.category), SafeMap.getCategoryIcon(c.category));
      L.marker([c.location.latitude, c.location.longitude], { icon })
        .addTo(trackingMap)
        .bindPopup(`<strong>${SafeCity.escape(c.title)}</strong><br>${SafeCity.escape(c.location.address)}`)
        .openPopup();
    }
  }, 100);
}

async function confirmComplaintFix(code, confirmed) {
  try {
    const res = await API.post('php/confirm_fix.php', { complaint_code: code, confirmed });
    SafeCity.showToast(res.message || 'Updated!', 'success');
    const inp = document.getElementById('track-input');
    if (inp) inp.value = code;
    if (typeof performLookup === 'function') performLookup(code);
    else location.reload();
  } catch (e) {
    SafeCity.showToast(e.message || 'Could not update confirmation.', 'error');
  }
}

