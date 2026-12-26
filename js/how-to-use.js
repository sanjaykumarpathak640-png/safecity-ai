/**
 * SafeCity AI — "How to Use" Wooden Desk Story Engine (js/how-to-use.js)
 * GSAP 3 + ScrollTrigger (pinned scene, 100vh/step, scrub + snap). NO Three.js.
 */
(function () {
  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = () => window.innerWidth <= 768;

  function tr(k, fb) {
    return (window.I18N && window.I18N.t) ? window.I18N.t(k) : fb;
  }

  function buildSteps() {
    return [
      {
        num: '01 / 06',
        heading: [tr('htu.s1_h1', 'A problem'), tr('htu.s1_h2', 'on your street.')],
        desc: tr('htu.s1_desc', 'A streetlight goes dark. A pothole opens up. SafeCity AI lets you report it in seconds with a photo, the exact spot and how serious it is.'),
        linkText: tr('htu.s1_link', 'Report a problem →'),
        linkHref: 'report.html',
        glow: 'rgba(245, 158, 11, 0.44)',
        rot: -3,
        app: {
          avatar: 'fa-camera', avBg: '#F59E0B', title: tr('htu.s1_title', 'Report a problem'), sub: 'Patna',
          html: `
            <div class="msg" style="--bd:0ms">📍 <strong>Boring Road Crossing</strong><span class="msg-time">9:12 PM</span></div>
            <div class="msg" style="--bd:120ms">${tr('htu.s1_cat', 'Category:')} <strong>${tr('cat.broken_streetlight', 'Broken streetlight')}</strong><span class="msg-time">9:12 PM</span></div>
            <div class="msg" style="--bd:240ms;padding:7px;"><div class="msg-photo">dark_street_photo.jpg</div></div>
            <div class="msg accent-amber" style="--bd:360ms">${tr('htu.s1_sev', 'Severity:')} <strong>4 / 5</strong> — ${tr('htu.s1_sev_note', 'very dark after 7 PM')}<span class="msg-time">9:13 PM</span></div>
            <div class="msg" style="--bd:480ms;padding:8px;"><div class="msg-submit-btn">${tr('htu.s1_btn', 'Submit Report')}</div></div>`
        }
      },
      {
        num: '02 / 06',
        heading: [tr('htu.s2_h1', 'You get a'), tr('htu.s2_h2', 'tracking code.')],
        desc: tr('htu.s2_desc', 'Every report gets its own code. Anyone can check the status without logging in: Submitted, In progress, Fixed.'),
        linkText: tr('htu.s2_link', 'Track a complaint →'),
        linkHref: 'track.html',
        glow: 'rgba(34, 211, 238, 0.42)',
        rot: 2,
        app: {
          avatar: 'fa-magnifying-glass', avBg: '#0EA5E9', title: tr('htu.s2_title', 'Complaint filed'), sub: tr('htu.s2_sub', 'just now'),
          html: `
            <div class="msg" style="--bd:0ms">${tr('htu.s2_code_lbl', 'Your tracking code:')}<br><strong style="font-family:var(--mono);font-size:17px;color:#67E8F9;letter-spacing:0.04em;">SC-2026-1001</strong><span class="msg-time">9:13 PM</span></div>
            <div class="msg" style="--bd:180ms">
              <div style="font-size:10.5px;color:#94A3B8;margin-bottom:6px;text-transform:uppercase;letter-spacing:0.08em;">${tr('htu.s2_live', 'Live Status')}</div>
              <div class="mini-tl">
                <div class="mini-tl-row"><span class="mini-tl-dot done"></span><strong>${tr('status.submitted', 'Submitted')}</strong></div>
                <div class="mini-tl-row" style="opacity:0.65"><span class="mini-tl-dot"></span><span>${tr('status.in_progress', 'In progress')}</span></div>
                <div class="mini-tl-row" style="opacity:0.45"><span class="mini-tl-dot"></span><span>${tr('status.fixed', 'Fixed')}</span></div>
              </div>
              <span class="msg-time">live</span>
            </div>`
        }
      },
      {
        num: '03 / 06',
        heading: [tr('htu.s3_h1', 'An officer fixes it,'), tr('htu.s3_h2', 'with proof.')],
        desc: tr('htu.s3_desc', 'The municipal officer sends a crew, fixes the problem and uploads an after-repair photo. Nothing is marked fixed without evidence.'),
        linkText: tr('htu.s3_link', 'Officer demo login →'),
        linkHref: 'login.html',
        glow: 'rgba(16, 185, 129, 0.45)',
        rot: -2.5,
        app: {
          avatar: 'fa-user-shield', avBg: '#10B981', title: tr('htu.s3_title', 'Officer console'), sub: tr('dept.electrical', 'Electrical & Public Lighting'),
          html: `
            <div class="msg" style="--bd:0ms">SC-2026-1001 — <strong>${tr('htu.s3_assigned', 'assigned to Crew 3')}</strong><span class="msg-time">9:20 PM</span></div>
            <div class="msg accent-amber" style="--bd:120ms">${tr('track.status_label', 'Status:')} <strong>${tr('status.in_progress', 'In progress')}</strong><span class="msg-time">9:35 PM</span></div>
            <div class="msg" style="--bd:240ms;padding:7px;display:grid;grid-template-columns:1fr 1fr;gap:6px;">
              <div style="background:#1c1216;border:1px solid rgba(239,68,68,0.4);border-radius:9px;padding:18px 4px;text-align:center;font-size:9.5px;color:#FCA5A5;">${tr('htu.s3_before', 'BEFORE · Dark pole')}</div>
              <div style="background:#0d241c;border:1px solid rgba(16,185,129,0.45);border-radius:9px;padding:18px 4px;text-align:center;font-size:9.5px;color:#6EE7B7;">${tr('htu.s3_after', 'AFTER · Repaired')}</div>
            </div>
            <div class="msg accent-green" style="--bd:360ms">${tr('track.status_label', 'Status:')} <strong>${tr('status.fixed', 'Fixed')} ✅</strong> — ${tr('htu.s3_proof', 'photo proof uploaded')}<span class="msg-time">10:02 PM</span></div>`
        }
      },
      {
        num: '04 / 06',
        heading: [tr('htu.s4_h1', 'The road becomes'), tr('htu.s4_h2', 'safer, automatically.')],
        desc: tr('htu.s4_desc', 'This is the repair-to-route loop. When a streetlight is fixed, the safety score of every route on that street goes up on its own.'),
        linkText: tr('htu.s4_link', 'See the formula →'),
        linkHref: 'about.html',
        glow: 'rgba(16, 185, 129, 0.48)',
        rot: 1.5,
        onEnter: () => {
          const val = document.getElementById('htu-s4-val');
          const bar = document.getElementById('htu-s4-bar');
          const pct = document.getElementById('htu-s4-pct');
          if (bar) setTimeout(() => { bar.style.width = '84%'; }, 250);
          if (val && pct) {
            let n = 67, l = 50;
            const id = setInterval(() => {
              n = Math.min(80, n + 1); l = Math.min(84, l + 2.6);
              val.textContent = String(n); pct.textContent = Math.round(l) + '%';
              if (n >= 80) clearInterval(id);
            }, 55);
          }
        },
        app: {
          avatar: 'fa-chart-line', avBg: '#14B8A6', title: tr('htu.s4_title', 'Safety score'), sub: 'live',
          html: `
            <div class="msg accent-green" style="--bd:0ms">
              <div class="ring-card">
                <div style="width:64px;height:64px;border-radius:50%;border:6px solid #10B981;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                  <span id="htu-s4-val" class="ring-val">67</span>
                </div>
                <div><div style="font-size:10px;color:#A7F3D0;">${tr('htu.s4_corridor', 'CORRIDOR SCORE')}</div><strong style="font-size:13px;">67 &rarr; 80</strong><div style="font-size:10px;color:#94A3B8;">${tr('htu.s4_updated', 'Updated automatically')}</div></div>
              </div>
            </div>
            <div class="msg" style="--bd:180ms">
              <div style="display:flex;justify-content:space-between;font-size:11px;"><span>${tr('factor.lighting', 'Lighting Quality')}</span><strong id="htu-s4-pct" style="color:#6EE7B7;">50%</strong></div>
              <div class="mini-bar-track"><div id="htu-s4-bar" class="mini-bar-fill"></div></div>
            </div>
            <div class="msg accent-green" style="--bd:320ms">${tr('htu.s4_note', 'Streetlight fixed — penalty removed')}<span class="msg-time">auto</span></div>`
        }
      },
      {
        num: '05 / 06',
        heading: [tr('htu.s5_h1', 'Choose the safest'), tr('htu.s5_h2', 'route, not the shortest.')],
        desc: tr('htu.s5_desc', 'SafeCity compares two routes with a 7-factor score: lighting, crowd, past incidents, help points, time, road condition and citizen reports. You see why one is safer.'),
        linkText: tr('htu.s5_link', 'Compare routes →'),
        linkHref: 'route.html',
        glow: 'rgba(20, 184, 166, 0.45)',
        rot: -2,
        app: {
          avatar: 'fa-route', avBg: '#14B8A6', title: tr('htu.s5_title', 'SafeRoute'), sub: 'Patna Junction → Gandhi Maidan',
          html: `
            <div class="msg" style="--bd:0ms;padding:6px;">
              <svg viewBox="0 0 240 94" style="width:100%;height:88px;border-radius:10px;background:#0a151b;">
                <path d="M22,74 Q95,78 135,54 T218,22" fill="none" stroke="#F59E0B" stroke-width="4" stroke-dasharray="7 6" class="svg-route-draw"/>
                <path d="M22,74 Q58,28 135,28 T218,22" fill="none" stroke="#10B981" stroke-width="5" stroke-linecap="round" class="svg-route-draw"/>
                <circle cx="22" cy="74" r="5" fill="#fff"/><circle cx="218" cy="22" r="5" fill="#10B981"/>
              </svg>
            </div>
            <div class="msg accent-green" style="--bd:160ms;padding-bottom:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;"><strong>${tr('htu.s5_ra', 'Route A · Safer route')}</strong><strong style="color:#6EE7B7;font-family:var(--mono);">80</strong></div>
              <div class="mini-bar-track"><div style="width:84%;height:100%;background:#10B981;"></div></div>
              <div style="font-size:9.5px;color:#A7F3D0;margin-top:4px;">${tr('htu.s5_ra_note', 'Well-lit • Police 300m away')}</div>
            </div>
            <div class="msg accent-amber" style="--bd:300ms;padding-bottom:10px;">
              <div style="display:flex;justify-content:space-between;align-items:center;"><strong>${tr('htu.s5_rb', 'Route B · Shorter')}</strong><strong style="color:#FDE68A;font-family:var(--mono);">67</strong></div>
              <div class="mini-bar-track"><div style="width:58%;height:100%;background:#F59E0B;"></div></div>
              <div style="font-size:9.5px;color:#FDE68A;margin-top:4px;">${tr('htu.s5_rb_note', '2 darker stretches nearby')}</div>
            </div>`
        }
      },
      {
        num: '06 / 06',
        heading: [tr('htu.s6_h1', 'Help,'), tr('htu.s6_h2', 'one tap away.')],
        desc: tr('htu.s6_desc', 'In an emergency, press SOS. A loud siren starts, your live location is ready to send to family by SMS or WhatsApp, and 112 or 1091 is one tap away.'),
        linkText: tr('htu.s6_link', 'Open SOS →'),
        linkHref: 'sos.html',
        glow: 'rgba(239, 68, 68, 0.65)',
        rot: 0,
        forceDim: true,
        onEnter: () => {
          const cd = document.getElementById('htu-sos-cd');
          if (!cd) return;
          let rem = 10;
          const t = setInterval(() => {
            rem -= 1;
            if (!document.getElementById('htu-sos-cd')) { clearInterval(t); return; }
            cd.textContent = String(Math.max(0, rem));
            if (rem <= 0) rem = 10;
          }, 900);
        },
        app: {
          avatar: 'fa-bell', avBg: '#EF4444', title: 'SOS', sub: tr('htu.s6_sub', 'GPS locked'),
          html: `
            <div style="text-align:center;margin:4px 0;"><div class="sos-circle"><span id="htu-sos-cd">10</span><span style="font-size:9px;letter-spacing:0.12em;">SOS</span></div></div>
            <div class="msg accent-red" style="--bd:140ms;font-size:11px;">📍 ${tr('htu.s6_loc', 'Location ready:')}<br><span style="font-family:var(--mono);font-size:9.5px;color:#FCA5A5;">maps.google.com/?q=25.6022,85.1376</span></div>
            <div class="msg" style="--bd:280ms;padding:8px;display:grid;grid-template-columns:1fr 1fr;gap:6px;text-align:center;font-size:10.5px;font-weight:700;">
              <div style="background:#22D3EE;color:#03131A;padding:7px;border-radius:8px;">SMS</div>
              <div style="background:#10B981;color:#031A12;padding:7px;border-radius:8px;">WhatsApp</div>
              <div style="background:#EF4444;color:#fff;padding:7px;border-radius:8px;">${tr('htu.s6_call112', 'Call 112')}</div>
              <div style="background:#DC2626;color:#fff;padding:7px;border-radius:8px;">${tr('htu.s6_call1091', 'Call 1091')}</div>
            </div>`
        }
      }
    ];
  }

  let STEPS = buildSteps();

  const counterEl = document.getElementById('htu-step-counter');
  const headingEl = document.getElementById('htu-step-heading');
  const descEl = document.getElementById('htu-step-body');
  const linkEl = document.getElementById('htu-step-link');
  const screenEl = document.getElementById('htu-screen-app');
  const phoneTilt = document.getElementById('htu-phone-tilt');
  const glassSheen = document.getElementById('htu-glass-sheen');
  const pillNav = document.getElementById('htu-pill-nav');
  const pills = Array.from(document.querySelectorAll('.htu-pill'));
  const indicator = document.getElementById('htu-pill-indicator');
  const progFill = document.getElementById('htu-progress-fill');
  const lampBtn = document.getElementById('htu-lamp-btn');
  const hdrLamp = document.getElementById('htu-header-lamp');

  let activeIdx = -1;
  let userLampOn = true;

  function applyLamp(on) {
    document.body.setAttribute('data-lamp', on ? 'on' : 'off');
    const key = on ? 'nav.lamp_on' : 'nav.lamp_off';
    if (lampBtn) lampBtn.innerHTML = (on ? '<i class="fa-solid fa-lightbulb"></i> ' : '<i class="fa-solid fa-moon"></i> ') + `<span data-i18n="${key}">${tr(key, on ? 'Lamp on' : 'Lamp off')}</span>`;
    if (hdrLamp) hdrLamp.innerHTML = on ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
  }

  function toggleLamp() {
    userLampOn = !userLampOn;
    applyLamp(userLampOn);
  }
  lampBtn?.addEventListener('click', toggleLamp);
  hdrLamp?.addEventListener('click', toggleLamp);

  function moveIndicator(i) {
    const p = pills[i];
    if (!p || !indicator) return;
    indicator.style.width = p.offsetWidth + 'px';
    indicator.style.transform = `translate3d(${p.offsetLeft}px, 0, 0)`;
    if (isMobile() && p.scrollIntoView) p.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
  }

  function renderHeading(lines) {
    if (!headingEl) return;
    let wi = 0;
    headingEl.innerHTML = lines.map((line) =>
      line.split(' ').map((w) => `<span class="htu-w"><span style="--d:${wi++ * 55}ms">${w}</span></span>`).join(' ')
    ).join('<br>');
  }

  function setStep(idx) {
    if (idx === activeIdx) return;
    activeIdx = idx;
    const s = STEPS[idx];
    document.body.setAttribute('data-step', String(idx));
    document.documentElement.style.setProperty('--phone-glow-color', s.glow);
    if (counterEl) counterEl.textContent = s.num;
    renderHeading(s.heading);
    if (descEl) descEl.textContent = s.desc;
    if (linkEl) { linkEl.textContent = s.linkText; linkEl.href = s.linkHref; }
    if (screenEl) {
      screenEl.innerHTML = `
        <div class="app-hdr">
          <div class="app-avatar" style="background:${s.app.avBg};"><i class="fa-solid ${s.app.avatar}"></i></div>
          <div><div class="app-hdr-title">${s.app.title}</div><div class="app-hdr-sub">${s.app.sub}</div></div>
        </div>
        <div class="app-feed">${s.app.html}</div>`;
    }
    if (phoneTilt && !isMobile()) phoneTilt.style.transform = `rotate(${s.rot}deg)`;
    pills.forEach((p, k) => p.classList.toggle('active', k === idx));
    moveIndicator(idx);
    // Auto-dim lamp on SOS step 06 only; restore user setting elsewhere
    applyLamp(s.forceDim ? false : userLampOn);
    if (s.onEnter) s.onEnter();
  }

  // Re-render current step in real time when the user switches EN <-> हिंदी
  window.addEventListener('safecity:langchange', () => {
    STEPS = buildSteps();
    const cur = Math.max(0, activeIdx);
    activeIdx = -1;
    setStep(cur);
    requestAnimationFrame(() => moveIndicator(cur));
  });

  function jumpToStep(idx) {
    const clamped = Math.max(0, Math.min(STEPS.length - 1, idx));
    if (window.ScrollTrigger && scrollInst) {
      const target = scrollInst.start + (clamped / (STEPS.length)) * (scrollInst.end - scrollInst.start) + 4;
      window.scrollTo({ top: target, behavior: 'smooth' });
    } else {
      setStep(clamped);
    }
  }

  pills.forEach((p, i) => p.addEventListener('click', () => jumpToStep(i)));
  window.addEventListener('resize', () => moveIndicator(Math.max(0, activeIdx)), { passive: true });
  window.addEventListener('keydown', (e) => {
    if (e.target && ['INPUT', 'TEXTAREA'].includes(e.target.tagName)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); jumpToStep(activeIdx + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); jumpToStep(activeIdx - 1); }
  });

  // Subtle desktop 3D tilt (max 4°) + shifting glass sheen
  if (!prefersReduced && !isMobile()) {
    window.addEventListener('pointermove', (e) => {
      if (isMobile()) return;
      const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
      const baseRot = STEPS[Math.max(0, activeIdx)]?.rot || -3;
      if (phoneTilt) {
        phoneTilt.style.transform = `rotate(${baseRot}deg) rotateY(${(nx * 4).toFixed(2)}deg) rotateX(${(-ny * 3.5).toFixed(2)}deg)`;
      }
      if (glassSheen) {
        glassSheen.style.setProperty('--sx', `${(nx * 14).toFixed(1)}px`);
        glassSheen.style.setProperty('--sy', `${(ny * 10).toFixed(1)}px`);
      }
    }, { passive: true });
  }

  // Initial render (re-run after I18N loads so Devanagari renders on first paint when saved)
  setStep(0);
  requestAnimationFrame(() => moveIndicator(0));
  document.addEventListener('DOMContentLoaded', () => {
    STEPS = buildSteps();
    const cur = Math.max(0, activeIdx);
    activeIdx = -1;
    setStep(cur);
    requestAnimationFrame(() => moveIndicator(cur));
  });

  // GSAP ScrollTrigger pinning + scrub + snap (100vh per step + end card)
  let scrollInst = null;
  if (!prefersReduced && window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);
    scrollInst = window.ScrollTrigger.create({
      trigger: '#htu-stage',
      start: 'top top',
      end: () => `+=${Math.round(window.innerHeight * (STEPS.length + 0.85))}`,
      invalidateOnRefresh: true,
      pin: true,
      scrub: 0.4,
      snap: {
        snapTo: 1 / STEPS.length,
        duration: { min: 0.2, max: 0.45 },
        ease: 'power2.out'
      },
      onUpdate: (self) => {
        if (progFill) progFill.style.width = `${(self.progress * 100).toFixed(2)}%`;
        const showEnd = self.progress > 0.91;
        document.body.setAttribute('data-end', showEnd ? 'true' : 'false');
        if (showEnd) { applyLamp(userLampOn); return; }
        const stepIdx = Math.min(STEPS.length - 1, Math.floor((self.progress / 0.91) * STEPS.length));
        setStep(stepIdx);
      }
    });
  }
})();
