/**
 * SafeCity AI — Bilingual English / Hindi Toggle (js/i18n.js)
 * Persists preference in localStorage ("safecity_lang"). Never translates user-entered content.
 */
(function () {
  const HI = {
    'Home': 'होम',
    'Report': 'रिपोर्ट',
    'SafeRoute': 'सुरक्षित रास्ता',
    'Heatmap': 'हीटमैप',
    'Places': 'सुरक्षित स्थान',
    'Track': 'ट्रैक करें',
    'How to Use': 'कैसे उपयोग करें',
    'SOS': 'SOS आपातकाल',
    'Log In': 'लॉग इन',
    'Sign Up': 'साइन अप',
    'Dashboard': 'डैशबोर्ड',
    'Admin': 'एडमिन',
    'Compare safe routes': 'सुरक्षित रास्ते की तुलना करें',
    'Report hazard': 'समस्या रिपोर्ट करें',
    'Submit Complaint': 'शिकायत दर्ज करें',
    'Track Status': 'स्थिति ट्रैक करें',
    'Open SOS': 'SOS खोलें',
    'Pending': 'लंबित',
    'In Progress': 'प्रगति पर',
    'Fixed': 'ठीक हो गया',
    'Rejected': 'अस्वीकृत',
    'Lamp on': 'लैंप चालू',
    'Lamp off': 'लैंप बंद',
    'More ▾': 'अधिक ▾',
    'Live demo': 'लाइव डेमो',
    'Smarter Cities.': 'स्मार्ट शहर।',
    'Safer Journeys.': 'सुरक्षित सफ़र।',
    'Emergency SOS': 'आपातकालीन SOS',
    'Need help right now?': 'अभी मदद चाहिए?',
    'One-Tap Emergency Helplines': 'एक-टैप आपातकालीन हेल्पलाइन',
    'A problem on your street.': 'आपकी सड़क पर समस्या।',
    'You get a tracking code.': 'आपको ट्रैकिंग कोड मिलता है।',
    'An officer fixes it, with proof.': 'अधिकारी सबूत के साथ ठीक करता है।',
    'The road becomes safer, automatically.': 'सड़क अपने आप सुरक्षित हो जाती है।',
    'Choose the safest route, not the shortest.': 'सिर्फ छोटा नहीं, सबसे सुरक्षित रास्ता चुनें।',
    'Help, one tap away.': 'मदद बस एक टैप दूर।'
  };

  function getLang() {
    try { return localStorage.getItem('safecity_lang') === 'hi' ? 'hi' : 'en'; }
    catch (e) { return 'en'; }
  }
  function setLang(lang) {
    try { localStorage.setItem('safecity_lang', lang); } catch (e) {}
  }

  function ensureDevanagariFont() {
    if (document.getElementById('sc-devanagari-font')) return;
    const link = document.createElement('link');
    link.id = 'sc-devanagari-font';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap';
    document.head.appendChild(link);
  }

  function applyLang(lang) {
    document.documentElement.setAttribute('lang', lang);
    document.body.classList.toggle('sc-lang-hi', lang === 'hi');
    if (lang === 'hi') {
      ensureDevanagariFont();
      document.body.style.fontFamily = "'Inter', 'Noto Sans Devanagari', sans-serif";
    } else {
      document.body.style.fontFamily = '';
    }

    // Translate UI links, buttons, badges, labels, and headings (skip user content & inputs)
    const nodes = document.querySelectorAll('.nav-link, .sc-more-menu a, .sc-more-btn, #nav-auth-container a, .btn, .htu-heading, .htu-try-link, .sc-emergency-strip h3, .badge, [data-i18n]');
    nodes.forEach((el) => {
      if (el.closest('input, textarea, select, #tracking-results, #officer-complaints-tbody, #citizen-complaints-tbody, #ratings-list')) return;
      if (!el.dataset.origText) {
        const directText = Array.from(el.childNodes).filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ');
        if (directText) el.dataset.origText = directText;
      }
      const orig = el.dataset.origText;
      if (!orig) return;
      const target = lang === 'hi' ? (HI[orig] || orig) : orig;
      const textNodes = Array.from(el.childNodes).filter((n) => n.nodeType === 3 && n.textContent.trim());
      if (textNodes.length === 1) {
        textNodes[0].textContent = ' ' + target + ' ';
      } else if (el.hasAttribute('data-i18n') && HI[orig]) {
        el.textContent = target;
      }
    });

    const toggle = document.getElementById('sc-lang-toggle');
    if (toggle) {
      toggle.textContent = lang === 'hi' ? 'EN' : 'हिंदी';
      toggle.setAttribute('aria-label', lang === 'hi' ? 'Switch to English' : 'हिंदी में बदलें');
    }
  }

  function injectToggle() {
    const actions = document.querySelector('.navbar .nav-actions');
    if (!actions || document.getElementById('sc-lang-toggle')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'sc-lang-toggle';
    btn.className = 'sc-hdr-lamp';
    btn.style.cssText = 'width:auto;padding:0 0.55rem;font-family:var(--font-mono);font-size:0.72rem;font-weight:700;';
    btn.addEventListener('click', () => {
      const next = getLang() === 'hi' ? 'en' : 'hi';
      setLang(next);
      applyLang(next);
    });
    const lampBtn = document.getElementById('sc-hdr-lamp-btn');
    if (lampBtn) actions.insertBefore(btn, lampBtn);
    else actions.insertBefore(btn, actions.firstChild);
  }

  function boot() {
    injectToggle();
    applyLang(getLang());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
