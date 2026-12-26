/**
 * SafeCity AI - Safe Journey Monitor & Shared Link Logic
 */

let journeyInterval = null;
let journeyWatchId = null;
let lastPingAt = 0;
let currentJourney = null;
let sharedMap = null;
let sharedMarker = null;
let sharedPollId = null;

function tr(k, fb) {
  return (window.I18N && window.I18N.t) ? window.I18N.t(k) : fb;
}

function stopJourneyGps() {
  if (journeyWatchId !== null && navigator.geolocation) {
    navigator.geolocation.clearWatch(journeyWatchId);
    journeyWatchId = null;
  }
}

function startJourneyGps(journeyId) {
  if (!navigator.geolocation || !journeyId) return;
  stopJourneyGps();
  journeyWatchId = navigator.geolocation.watchPosition(
    async (pos) => {
      const now = Date.now();
      if (now - lastPingAt < 20000) return; // send latest position every ~20 s
      lastPingAt = now;
      try {
        const fd = new FormData();
        fd.append('journey_id', journeyId);
        fd.append('status', 'active');
        fd.append('last_lat', pos.coords.latitude.toFixed(6));
        fd.append('last_lng', pos.coords.longitude.toFixed(6));
        await API.post('php/update_journey.php', fd);
      } catch (e) {}
    },
    () => {},
    { enableHighAccuracy: true, maximumAge: 15000, timeout: 10000 }
  );
}

// Initialize Active Journey View
async function initJourneyMonitor() {
  await Auth.init();
  if (!Auth.requireAuth()) return;

  const urlParams = new URLSearchParams(window.location.search);
  const routeParam = urlParams.get('route') || 'Route A';
  const scoreParam = parseFloat(urlParams.get('score')) || 85.8;

  // Retrieve pending journey info if stored
  let origin = 'Patna Junction';
  let dest = 'Gandhi Maidan, Patna';
  const pending = sessionStorage.getItem('pending_journey');
  if (pending) {
    try {
      const p = JSON.parse(pending);
      origin = p.origin || origin;
      dest = p.destination || dest;
    } catch (e) {}
  }

  // Populate view
  document.getElementById('jrn-origin').textContent = origin;
  document.getElementById('jrn-destination').textContent = dest;
  document.getElementById('jrn-route').textContent = routeParam;
  document.getElementById('jrn-score').textContent = `${scoreParam} / 100`;

  // Start journey on backend
  try {
    const formData = new FormData();
    formData.append('start_location', origin);
    formData.append('destination_location', dest);
    formData.append('selected_route', routeParam);
    formData.append('route_safety_score', scoreParam);

    const res = await API.post('php/save_journey.php', formData);
    if (!res || !res.success || !res.data || !res.data.journey_code) {
      throw new Error((res && res.message) || 'Could not start journey monitoring.');
    }
    currentJourney = res.data;

    document.getElementById('jrn-code').textContent = currentJourney.journey_code;

    // Set share link safely (never .../undefined)
    const baseDir = window.location.pathname.replace(/[^/]*$/, '');
    const fullShareUrl = `${window.location.origin}${baseDir}${currentJourney.share_url}`;
    const shareInput = document.getElementById('share-link-input');
    if (shareInput) shareInput.value = fullShareUrl;

    // Show transparent static demo mode note if applicable
    if (currentJourney.is_demo_mode && shareInput && !document.getElementById('jrn-demo-note')) {
      const note = document.createElement('div');
      note.id = 'jrn-demo-note';
      note.style.cssText = 'font-size:0.78rem;color:var(--text-muted);margin-top:0.5rem;';
      note.setAttribute('data-i18n', 'jrn.demo_note');
      note.textContent = tr('jrn.demo_note', 'Demo mode: live sharing works fully with the PHP backend (this link works in the same browser).');
      shareInput.parentNode?.insertAdjacentElement('afterend', note);
    }

    // Start timer + live GPS watcher (~20 s ping interval)
    startJourneyTimer(new Date());
    startJourneyGps(currentJourney.journey_id);

    SafeCity.showToast('Safe Journey active. Share link generated for your trusted contacts.', 'success');

  } catch (err) {
    SafeCity.showToast('Failed to initialize journey: ' + err.message, 'error');
  }

  // Copy share link button
  const copyBtn = document.getElementById('btn-copy-share');
  if (copyBtn) {
    copyBtn.addEventListener('click', () => {
      const shareInput = document.getElementById('share-link-input');
      if (shareInput) {
        shareInput.select();
        navigator.clipboard.writeText(shareInput.value);
        SafeCity.showToast('Secure tracking link copied to clipboard!', 'info');
      }
    });
  }

  // Revoke share link button
  const revokeBtn = document.getElementById('btn-revoke-share');
  if (revokeBtn) {
    revokeBtn.addEventListener('click', async () => {
      if (!currentJourney) return;
      if (!confirm('Are you sure you want to revoke this tracking link? Your contacts will no longer be able to view this journey.')) return;

      const formData = new FormData();
      formData.append('journey_id', currentJourney.journey_id);

      try {
        stopJourneyGps();
        await API.post('php/revoke_journey_share.php', formData);
        document.getElementById('share-link-input').value = '[Link Revoked by User]';
        revokeBtn.disabled = true;
        SafeCity.showToast('Share link revoked successfully.', 'warning');
      } catch (e) {
        SafeCity.showToast('Failed to revoke link: ' + e.message, 'error');
      }
    });
  }

  // End journey button
  const endBtn = document.getElementById('btn-end-journey');
  if (endBtn) {
    endBtn.addEventListener('click', async () => {
      if (!currentJourney) return;

      endBtn.disabled = true;
      endBtn.innerHTML = '<span class="spinner" style="width:14px; height:14px;"></span> Ending Journey...';

      const formData = new FormData();
      formData.append('journey_id', currentJourney.journey_id);
      formData.append('status', 'completed');

      try {
        stopJourneyGps();
        await API.post('php/update_journey.php', formData);
        clearInterval(journeyInterval);
        sessionStorage.removeItem('pending_journey');
        
        SafeCity.showToast('Journey marked as safely completed. Great job!', 'success');
        setTimeout(() => {
          window.location.href = 'dashboard.html';
        }, 1500);

      } catch (e) {
        SafeCity.showToast('Failed to complete journey: ' + e.message, 'error');
        endBtn.disabled = false;
        endBtn.innerHTML = '<i class="fa-solid fa-flag-checkered"></i> I Have Arrived (End Journey)';
      }
    });
  }
}

function startJourneyTimer(startTime) {
  const timerDisplay = document.getElementById('journey-timer');
  if (!timerDisplay) return;

  journeyInterval = setInterval(() => {
    const elapsedMs = new Date() - startTime;
    const totalSecs = Math.floor(elapsedMs / 1000);
    const hrs = String(Math.floor(totalSecs / 3600)).padStart(2, '0');
    const mins = String(Math.floor((totalSecs % 3600) / 60)).padStart(2, '0');
    const secs = String(totalSecs % 60).padStart(2, '0');

    timerDisplay.textContent = `${hrs}:${mins}:${secs}`;
  }, 1000);
}

// Initialize Shared Journey View for Trusted Contacts (shared-journey.html)
async function initSharedJourneyView() {
  const urlParams = new URLSearchParams(window.location.search);
  const token = urlParams.get('token');
  const container = document.getElementById('shared-journey-container');

  if (!token) {
    if (container) {
      container.innerHTML = `
        <div class="card" style="text-align: center; padding: 3rem;">
          <div style="font-size: 3rem; color: var(--color-danger); margin-bottom: 1rem;"><i class="fa-solid fa-link-slash"></i></div>
          <h3 data-i18n="shj.invalid_t">${tr('shj.invalid_t', 'Missing or Invalid Link')}</h3>
          <p data-i18n="shj.invalid_d" style="color: var(--text-secondary); margin-top: 0.5rem;">${tr('shj.invalid_d', 'No journey security token provided in this URL.')}</p>
        </div>
      `;
    }
    return;
  }

  try {
    const res = await API.get('php/get_shared_journey.php', { token });
    if (!res || !res.success || !res.data || !res.data.journey_code) {
      throw new Error((res && res.message) || tr('shj.unavail_d', 'This journey link is invalid, revoked or expired.'));
    }
    const j = res.data;

    if (container) {
      const isCompleted = j.status === 'completed';
      const statusBadge = isCompleted
        ? `<span class="badge badge-fixed"><i class="fa-solid fa-circle-check"></i> ${tr('shj.arrived', 'Safely Arrived')}</span>`
        : `<span class="badge badge-progress"><i class="fa-solid fa-person-walking"></i> ${tr('shj.active', 'Journey Active')}</span>`;
      const demoNote = j.is_demo_mode
        ? `<div style="font-size:0.78rem;color:var(--text-muted);margin-top:0.75rem;" data-i18n="jrn.demo_note">${tr('jrn.demo_note', 'Demo mode: live sharing works fully with the PHP backend.')}</div>`
        : '';

      container.innerHTML = `
        <div class="card" style="max-width: 600px; margin: 2rem auto; padding: 2rem;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.5rem; border-bottom: 1px solid var(--border-color); padding-bottom: 1rem;">
            <div>
              <div data-i18n="shj.live_lbl" style="font-size: 0.8rem; color: var(--text-muted); text-transform: uppercase;">${tr('shj.live_lbl', 'Trusted Contact Live View')}</div>
              <h2 style="font-size: 1.5rem; font-weight: 800;">${SafeCity.escape(j.traveler_name || 'Traveler')}</h2>
            </div>
            ${statusBadge}
          </div>

          <div style="display: flex; flex-direction: column; gap: 1rem; margin-bottom: 1.5rem;">
            <div style="display: flex; gap: 0.75rem; align-items: center;">
              <i class="fa-solid fa-circle-dot" style="color: var(--accent-cyan); font-size: 1.25rem;"></i>
              <div>
                <div data-i18n="shj.departed" style="font-size: 0.75rem; color: var(--text-muted);">${tr('shj.departed', 'Departed From')}</div>
                <div style="font-weight: 600;">${SafeCity.escape(j.start_location || 'Origin')}</div>
              </div>
            </div>

            <div style="display: flex; gap: 0.75rem; align-items: center;">
              <i class="fa-solid fa-location-dot" style="color: var(--color-safe); font-size: 1.25rem;"></i>
              <div>
                <div data-i18n="shj.dest" style="font-size: 0.75rem; color: var(--text-muted);">${tr('shj.dest', 'Destination')}</div>
                <div style="font-weight: 600;">${SafeCity.escape(j.destination_location || 'Destination')}</div>
              </div>
            </div>

            <div style="display: flex; gap: 1.5rem; flex-wrap: wrap; background: var(--bg-surface); padding: 1rem; border-radius: var(--radius-md); border: 1px solid var(--border-color); margin-top: 0.5rem;">
              <div>
                <div data-i18n="shj.route" style="font-size: 0.75rem; color: var(--text-muted);">${tr('shj.route', 'Route Taken')}</div>
                <div style="font-weight: 700; color: var(--accent-cyan);">${SafeCity.escape(j.selected_route || 'Route A')}</div>
              </div>
              <div>
                <div data-i18n="shj.score" style="font-size: 0.75rem; color: var(--text-muted);">${tr('shj.score', 'Safety Score')}</div>
                <div style="font-weight: 700; color: var(--color-safe);">${Number(j.route_safety_score || 0).toFixed(1)}/100</div>
              </div>
              <div>
                <div data-i18n="shj.elapsed" style="font-size: 0.75rem; color: var(--text-muted);">${tr('shj.elapsed', 'Elapsed Time')}</div>
                <div style="font-weight: 700;">${Number(j.elapsed_minutes || 0)} ${tr('route.mins', 'mins')}</div>
              </div>
            </div>
          </div>

          <div id="shared-live-map-wrap" style="margin:1rem 0;">
            <div style="font-size:0.75rem;color:var(--text-muted);margin-bottom:0.35rem;font-family:var(--font-mono);" id="shared-last-updated">
              ${j.last_update ? tr('shj.last_upd', 'Last updated:') + ' ' + SafeCity.formatDate(j.last_update) : tr('shj.waiting_gps', 'Waiting for traveller GPS check-in...')}
            </div>
            <div id="shared-journey-map" style="width:100%;height:220px;border-radius:12px;border:1px solid var(--border-color);overflow:hidden;"></div>
          </div>

          <div class="demo-disclaimer-box" style="margin-top: 1rem;">
            <i class="fa-solid fa-shield-halved" style="font-size: 1.25rem; flex-shrink: 0;"></i>
            <div>
              <strong data-i18n="shj.priv_title">${tr('shj.priv_title', 'Privacy-Preserving Tracking:')}</strong>
              ${SafeCity.escape(j.disclaimer || 'Verified journey status milestones only.')}
              ${demoNote}
            </div>
          </div>
        </div>
      `;

      // Initialize small Leaflet live map if Leaflet is loaded
      if (window.L && document.getElementById('shared-journey-map')) {
        const lat = (j.last_lat !== null && j.last_lat !== undefined) ? Number(j.last_lat) : 25.609;
        const lng = (j.last_lng !== null && j.last_lng !== undefined) ? Number(j.last_lng) : 85.1376;
        if (!sharedMap) {
          sharedMap = L.map('shared-journey-map').setView([lat, lng], 14);
          L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { attribution: '&copy; OSM' }).addTo(sharedMap);
        }
        if (j.last_lat !== null && j.last_lng !== null) {
          if (sharedMarker) sharedMarker.setLatLng([lat, lng]);
          else sharedMarker = L.marker([lat, lng]).addTo(sharedMap).bindPopup(`${SafeCity.escape(j.traveler_name || 'Traveler')}'s last check-in`);
          sharedMap.setView([lat, lng], 14);
        }
      }

      // Auto-refresh shared journey every 20 s while active
      if (!sharedPollId && j.status === 'active') {
        sharedPollId = setInterval(() => {
          if (document.hidden) return;
          initSharedJourneyView();
        }, 20000);
      } else if (sharedPollId && j.status !== 'active') {
        clearInterval(sharedPollId);
        sharedPollId = null;
      }
    }

  } catch (err) {
    if (container) {
      container.innerHTML = `
        <div class="card" style="text-align: center; padding: 3rem; max-width: 500px; margin: 2rem auto;">
          <div style="font-size: 3rem; color: var(--color-caution); margin-bottom: 1rem;">
            <i class="fa-solid fa-clock"></i>
          </div>
          <h3 data-i18n="shj.unavail_t">${tr('shj.unavail_t', 'Tracking Link Unavailable')}</h3>
          <p style="color: var(--text-secondary); margin-top: 0.5rem;">
            ${SafeCity.escape(err.message || tr('shj.unavail_d', 'This journey link has either expired or been revoked by the traveler.'))}
          </p>
        </div>
      `;
    }
  }
}

