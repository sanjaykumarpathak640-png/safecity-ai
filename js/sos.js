/**
 * SafeCity AI - SOS Emergency Interface
 * - Real continuous sweeping siren (650 Hz <-> 1300 Hz) using a single AudioContext
 * - GPS acquisition with 10 s timeout + localStorage last-known-location fallback
 * - Honest "Send alert" panel with SMS, WhatsApp, Web Share API, and tel: helplines
 */

let countdownTimer = null;
let secondsRemaining = 10;
let userCoords = null;
let coordsSource = 'none'; // 'gps' | 'last_known' | 'none'

// Single shared AudioContext & active siren state
let sharedAudioCtx = null;
let sirenOsc = null;
let sirenGain = null;
let sirenSweepTimer = null;
let isSirenPlaying = false;

function tr(k, fb) {
  return (window.I18N && window.I18N.t) ? window.I18N.t(k) : fb;
}

function renderGpsStatus() {
  const locText = document.getElementById('sos-location-text');
  if (!locText) return;
  if (coordsSource === 'gps' && userCoords) {
    locText.innerHTML = `<i class="fa-solid fa-location-dot" style="color: var(--color-safe);"></i> ${tr('sos.gps_locked', 'Live GPS locked:')} <strong>${userCoords.lat.toFixed(5)}, ${userCoords.lng.toFixed(5)}</strong>`;
  } else if (coordsSource === 'last_known' && userCoords) {
    locText.innerHTML = `<i class="fa-solid fa-clock-rotate-left" style="color: var(--color-caution);"></i> ${tr('sos.gps_fallback', 'Live GPS unavailable — using last known location:')} <strong>${userCoords.lat.toFixed(5)}, ${userCoords.lng.toFixed(5)}</strong>`;
  } else if (coordsSource === 'none') {
    locText.innerHTML = `<i class="fa-solid fa-triangle-exclamation" style="color: var(--color-caution);"></i> ${tr('sos.gps_denied', 'Location access not granted. Allow GPS so your alert link includes live coordinates.')}`;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  initSosFlow();
  tryAcquireLocation();
  renderSavedContactsBanner();

  window.addEventListener('safecity:langchange', () => {
    renderSavedContactsBanner();
    renderGpsStatus();
  });

  // Always stop audio when leaving or hiding the page
  window.addEventListener('beforeunload', stopSiren);
  window.addEventListener('pagehide', stopSiren);
});

function getAudioContext() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function startSiren() {
  if (isSirenPlaying) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    sirenOsc = ctx.createOscillator();
    sirenGain = ctx.createGain();
    sirenOsc.type = 'sawtooth';
    sirenOsc.frequency.setValueAtTime(650, ctx.currentTime);
    sirenGain.gain.setValueAtTime(0.28, ctx.currentTime);

    sirenOsc.connect(sirenGain);
    sirenGain.connect(ctx.destination);
    sirenOsc.start();

    let goingUp = true;
    const sweepStep = () => {
      if (!sirenOsc || !sharedAudioCtx) return;
      const now = sharedAudioCtx.currentTime;
      const targetFreq = goingUp ? 1300 : 650;
      sirenOsc.frequency.cancelScheduledValues(now);
      sirenOsc.frequency.setValueAtTime(sirenOsc.frequency.value, now);
      sirenOsc.frequency.linearRampToValueAtTime(targetFreq, now + 0.65);
      goingUp = !goingUp;
    };

    sweepStep();
    sirenSweepTimer = setInterval(sweepStep, 680);
    isSirenPlaying = true;
    updateStopSirenButtons(true);
  } catch (e) {
    console.warn('Siren playback blocked or unsupported:', e);
  }
}

function stopSiren() {
  if (sirenSweepTimer) {
    clearInterval(sirenSweepTimer);
    sirenSweepTimer = null;
  }
  if (sirenOsc) {
    try {
      sirenOsc.stop();
      sirenOsc.disconnect();
    } catch (e) {}
    sirenOsc = null;
  }
  if (sirenGain) {
    try {
      sirenGain.disconnect();
    } catch (e) {}
    sirenGain = null;
  }
  isSirenPlaying = false;
  updateStopSirenButtons(false);
}

function updateStopSirenButtons(playing) {
  document.querySelectorAll('.btn-stop-siren').forEach(btn => {
    btn.style.display = playing ? 'inline-flex' : 'none';
  });
}

function getEmergencyContacts() {
  const result = [];
  // 1. Dedicated emergency contacts saved via Profile page
  try {
    const saved = JSON.parse(localStorage.getItem('safecity_emergency_contacts') || 'null');
    if (saved) {
      if (saved.primary_phone && saved.primary_phone.trim()) {
        result.push({ name: saved.primary_name || 'Primary Contact', phone: saved.primary_phone.trim() });
      }
      if (saved.secondary_phone && saved.secondary_phone.trim()) {
        result.push({ name: saved.secondary_name || 'Secondary Contact', phone: saved.secondary_phone.trim() });
      }
    }
  } catch (e) {}

  // 2. Logged-in user profile fallback
  if (result.length === 0) {
    try {
      const user = (typeof Auth !== 'undefined' && Auth.user)
        ? Auth.user
        : JSON.parse(localStorage.getItem('safecity_current_user') || 'null');
      if (user && user.emergency_contact_phone && user.emergency_contact_phone.trim()) {
        result.push({
          name: user.emergency_contact_name || 'Emergency Contact',
          phone: user.emergency_contact_phone.trim()
        });
      }
    } catch (e) {}
  }

  return result;
}

function renderSavedContactsBanner() {
  const box = document.getElementById('sos-contacts-status');
  if (!box) return;
  const contacts = getEmergencyContacts();
  if (contacts.length > 0) {
    const listText = contacts.map(c => `${SafeCity.escape(c.name)} (${SafeCity.escape(c.phone)})`).join(', ');
    box.innerHTML = `<i class="fa-solid fa-user-check" style="color: var(--color-safe);"></i> ${tr('sos.contacts_saved', 'Saved contacts:')} <strong>${listText}</strong> &middot; <a href="profile.html" style="color: var(--accent-cyan);">${tr('sos.contacts_edit', 'Edit')}</a>`;
  } else {
    box.innerHTML = `<i class="fa-solid fa-triangle-exclamation" style="color: var(--color-caution);"></i> ${tr('sos.contacts_none', 'No emergency contact saved yet.')} <a href="profile.html" style="color: var(--accent-cyan); font-weight: 600; text-decoration: underline;">${tr('sos.contacts_add_link', 'Add contacts on Profile page →')}</a>`;
  }
}

function getLastKnownLocation() {
  try {
    const raw = localStorage.getItem('safecity_last_location');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.lat === 'number' && typeof parsed.lng === 'number') {
      return parsed;
    }
  } catch (e) {}
  return null;
}

async function tryAcquireLocation() {
  const locText = document.getElementById('sos-location-text');
  try {
    const coords = await new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation not supported.'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        pos => {
          const data = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: pos.coords.accuracy,
            timestamp: Date.now()
          };
          try { localStorage.setItem('safecity_last_location', JSON.stringify(data)); } catch (e) {}
          resolve(data);
        },
        err => reject(err),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });

    userCoords = coords;
    coordsSource = 'gps';
    renderGpsStatus();
  } catch (e) {
    const last = getLastKnownLocation();
    if (last) {
      userCoords = last;
      coordsSource = 'last_known';
      renderGpsStatus();
    } else {
      userCoords = null;
      coordsSource = 'none';
      renderGpsStatus();
    }
  }
}

function buildSosMessage() {
  if (userCoords && typeof userCoords.lat === 'number' && typeof userCoords.lng === 'number') {
    const link = `https://maps.google.com/?q=${userCoords.lat.toFixed(6)},${userCoords.lng.toFixed(6)}`;
    return `SOS! I need help. My location: ${link}\nआपातकाल! मुझे तुरंत मदद चाहिए। मेरी लोकेशन: ${link}`;
  }
  return 'SOS! I need help. Please call me immediately (GPS unavailable).\nआपातकाल! मुझे मदद चाहिए, कृपया तुरंत कॉल करें।';
}

function initSosFlow() {
  const giantBtn = document.getElementById('sos-trigger-btn');
  const cancelBtn = document.getElementById('sos-cancel-btn');

  if (giantBtn) {
    giantBtn.addEventListener('click', () => {
      // Unlock & resume the single AudioContext inside user gesture, then start continuous siren
      getAudioContext();
      startCountdown();
    });
  }

  if (cancelBtn) {
    cancelBtn.addEventListener('click', () => {
      cancelSos();
    });
  }

  document.querySelectorAll('.btn-stop-siren').forEach(btn => {
    btn.addEventListener('click', () => {
      stopSiren();
      SafeCity.showToast(tr('sos.toast_siren_stopped', 'Siren stopped.'), 'info');
    });
  });
}

function startCountdown() {
  const initialView = document.getElementById('sos-initial-view');
  const countdownView = document.getElementById('sos-countdown-view');
  const display = document.getElementById('countdown-number');

  if (initialView) initialView.style.display = 'none';
  if (countdownView) countdownView.style.display = 'flex';

  secondsRemaining = 10;
  if (display) display.textContent = secondsRemaining;

  // Start real continuous sweeping siren immediately and keep playing until stopped/cancelled
  startSiren();

  countdownTimer = setInterval(() => {
    secondsRemaining--;
    if (display) display.textContent = secondsRemaining;

    if (secondsRemaining <= 0) {
      clearInterval(countdownTimer);
      countdownTimer = null;
      submitSosAlert();
    }
  }, 1000);
}

function cancelSos() {
  if (countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
  stopSiren();

  const initialView = document.getElementById('sos-initial-view');
  const countdownView = document.getElementById('sos-countdown-view');
  const completedView = document.getElementById('sos-completed-view');

  if (countdownView) countdownView.style.display = 'none';
  if (completedView) completedView.style.display = 'none';
  if (initialView) initialView.style.display = 'flex';

  SafeCity.showToast(tr('sos.toast_cancelled', 'SOS cancelled and siren stopped.'), 'info');

  const formData = new FormData();
  formData.append('status', 'cancelled');
  if (userCoords) {
    formData.append('latitude', userCoords.lat);
    formData.append('longitude', userCoords.lng);
  }
  API.post('php/save_sos.php', formData).catch(e => console.warn('Cancel log notice:', e));
}

function isIosDevice() {
  const ua = navigator.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  // iPadOS reports "Macintosh" with touch support
  if (/Macintosh/i.test(ua) && navigator.maxTouchPoints && navigator.maxTouchPoints > 1) return true;
  return false;
}

// Clean phone number and ensure 10-digit Indian numbers include +91 country code
function formatIndianSmsNumber(raw) {
  let cleaned = String(raw || '').replace(/[^0-9+]/g, '');
  if (/^[6-9]\d{9}$/.test(cleaned) || /^\d{10}$/.test(cleaned)) {
    cleaned = '+91' + cleaned;
  } else if (/^91\d{10}$/.test(cleaned)) {
    cleaned = '+' + cleaned;
  }
  return cleaned;
}

function populateSendAlertPanel() {
  const message = buildSosMessage();
  const encodedMsg = encodeURIComponent(message);
  const contacts = getEmergencyContacts();
  const numbersRaw = contacts.map(c => formatIndianSmsNumber(c.phone)).filter(Boolean).join(',');

  const msgPreview = document.getElementById('sos-message-preview');
  if (msgPreview) msgPreview.textContent = message;

  // iOS/iPadOS requires "&body=", Android & others require "?body="
  const smsSep = isIosDevice() ? '&body=' : '?body=';
  const smsBtn = document.getElementById('btn-sos-sms');
  if (smsBtn) {
    smsBtn.href = numbersRaw ? `sms:${numbersRaw}${smsSep}${encodedMsg}` : `sms:${smsSep}${encodedMsg}`;
  }

  const waBtn = document.getElementById('btn-sos-whatsapp');
  if (waBtn) {
    waBtn.href = `https://wa.me/?text=${encodedMsg}`;
  }

  const shareBtn = document.getElementById('btn-sos-share');
  if (shareBtn) {
    shareBtn.onclick = async () => {
      if (navigator.share) {
        try {
          await navigator.share({
            title: 'Emergency SOS Alert',
            text: message
          });
        } catch (err) {
          // User closed share sheet
        }
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(message);
        SafeCity.showToast(tr('sos.toast_copied', 'Alert message copied to clipboard — paste it anywhere to share!'), 'success');
      }
    };
  }

  const noContactNotice = document.getElementById('sos-no-contact-notice');
  if (noContactNotice) {
    noContactNotice.style.display = contacts.length === 0 ? 'block' : 'none';
  }
}

async function submitSosAlert() {
  const countdownView = document.getElementById('sos-countdown-view');
  const completedView = document.getElementById('sos-completed-view');

  if (countdownView) countdownView.style.display = 'none';
  if (completedView) completedView.style.display = 'block';

  // Ensure the siren button stays visible if siren is still playing
  updateStopSirenButtons(isSirenPlaying);

  // Build SMS / WhatsApp / Share links immediately with current or last known location
  populateSendAlertPanel();

  const formData = new FormData();
  formData.append('status', 'triggered');
  formData.append('demo_mode', '1');
  if (userCoords) {
    formData.append('latitude', userCoords.lat);
    formData.append('longitude', userCoords.lng);
  }

  try {
    const res = await API.post('php/save_sos.php', formData);
    const data = res.data || {};

    const alertIdEl = document.getElementById('sos-alert-id');
    const timeEl = document.getElementById('sos-timestamp');
    if (alertIdEl) alertIdEl.textContent = `ALERT #${data.alert_id || 1}`;
    if (timeEl) timeEl.textContent = new Date().toLocaleTimeString();

    SafeCity.showToast(tr('sos.toast_ready', 'Alert ready — tap SMS/WhatsApp to send your live location.'), 'warning', 7000);
  } catch (err) {
    SafeCity.showToast(tr('sos.toast_ready', 'Alert ready — tap SMS/WhatsApp to send your live location.'), 'warning', 7000);
  }
}
