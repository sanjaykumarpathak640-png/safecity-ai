/**
 * SafeCity AI — Full Bilingual English / Hindi Engine (js/i18n.js)
 * Exposes window.I18N = { t, getLang, applyLang }.
 * Saves language in localStorage ("safecity_lang"). Never translates user-entered data.
 */
(function () {
  const HI = {
    // Navbar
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
    'More ▾': 'अधिक ▾',
    'Live demo': 'लाइव डेमो',
    'Lamp on': 'लैंप चालू',
    'Lamp off': 'लैंप बंद',

    // Statuses & Categories
    'Pending': 'लंबित',
    'In Progress': 'प्रगति पर',
    'Fixed': 'ठीक हो गया',
    'Rejected': 'अस्वीकृत',
    'Submitted': 'दर्ज किया गया',
    'Citizen verified': 'नागरिक द्वारा सत्यापित',

    // Home Hero & Sections
    'Smarter Cities.': 'स्मार्ट शहर।',
    'Safer Journeys.': 'सुरक्षित सफ़र।',
    'Compare safe routes': 'सुरक्षित रास्ते देखें',
    'Report hazard': 'समस्या रिपोर्ट करें',
    'Open Full Heatmap': 'पूरा हीटमैप खोलें',
    'Open SOS': 'SOS खोलें',
    'Track Status': 'स्थिति ट्रैक करें',
    'Try the 7-Factor Safety Score': '7-कारक सुरक्षा स्कोर आज़माएँ',
    'Need help right now?': 'अभी मदद चाहिए?',
    'One-Tap Emergency Helplines': 'एक-टैप आपातकालीन हेल्पलाइन',
    'Total Civic Reports': 'कुल नागरिक रिपोर्ट',
    'Active In-Progress': 'प्रगति पर कार्य',
    'Verified Fixed & Safe': 'सत्यापित ठीक किए गए',
    'Verified Help Points': 'सत्यापित सहायता केंद्र',
    'Hazard Reported': 'समस्या रिपोर्ट की गई',
    'Officer Verification': 'अधिकारी सत्यापन',
    'Safety Score Updates': 'सुरक्षा स्कोर अपडेट',

    // Page Titles & Subtitles
    'Report a City Problem': 'शहर की समस्या रिपोर्ट करें',
    'Submit infrastructure hazards with geotagging and photographic evidence to trigger municipal dispatch': 'नगर निगम कार्रवाई के लिए फोटो और स्थान के साथ सड़क या लाइट की समस्या दर्ज करें',
    'Track Complaint Status': 'शिकायत की स्थिति ट्रैक करें',
    'SafeRoute: Two-Route Comparison': 'सुरक्षित रास्ता: दो मार्गों की तुलना',
    'City Safety Heatmap': 'शहर सुरक्षा हीटमैप',
    'Nearby Safe Places': 'पास के सुरक्षित स्थान',
    'Community Road & Area Ratings': 'सड़क और क्षेत्र सुरक्षा रेटिंग',
    'Welcome Back': 'वापसी पर स्वागत है',
    'Create SafeCity Account': 'SafeCity खाता बनाएँ',
    'Officer Account Management': 'अधिकारी खाता प्रबंधन',

    // Buttons & Forms (Report / Login / Signup / Rate / Profile / Track)
    'Issue Information': 'समस्या की जानकारी',
    'Submit Complaint': 'शिकायत दर्ज करें',
    'AI Assistant': 'AI सहायक',
    'Sign In': 'साइन इन करें',
    'Create Account': 'खाता बनाएँ',
    'Submit Civic Rating': 'रेटिंग जमा करें',
    'Email Address': 'ईमेल पता',
    'Password': 'पासवर्ड',
    'Full Name': 'पूरा नाम',
    'Phone Number': 'फ़ोन नंबर',
    'Problem Category *': 'समस्या की श्रेणी *',
    'Issue Title *': 'समस्या का शीर्षक *',
    'Description *': 'विवरण *',
    'Severity Level (1–5) *': 'गंभीरता स्तर (1–5) *',
    'Photo Evidence': 'फ़ोटो प्रमाण',
    'Location on Map': 'मैप पर स्थान',
    'Compare Live Routes': 'रास्तों की तुलना करें',
    'Start Safe Journey': 'सुरक्षित यात्रा शुरू करें',
    'Enter Complaint ID (e.g. SC-2026-1001)': 'शिकायत आईडी दर्ज करें (जैसे SC-2026-1001)',
    'Search any city, neighborhood, or landmark': 'कोई भी शहर या इलाका खोजें',

    // 7 Safety Factors (Route Page & About Page)
    'Lighting Quality': 'रोशनी की गुणवत्ता',
    'Crowd Activity': 'भीड़ की गतिविधि',
    'Incident History': 'घटनाओं का इतिहास',
    'Help Access': 'सहायता केंद्र की दूरी',
    'Time Factor': 'समय कारक',
    'Road Condition': 'सड़क की स्थिति',
    'Community Signal': 'नागरिक प्रतिक्रिया',
    'Safer Route': 'अधिक सुरक्षित रास्ता',
    'Moderate Caution': 'मध्यम सावधानी',
    'High Risk': 'उच्च जोखिम',
    'Safe': 'सुरक्षित',

    // SOS Page
    'Emergency SOS': 'आपातकालीन SOS',
    'TRIGGER SOS': 'SOS दबाएँ',
    'Cancel SOS': 'SOS रद्द करें',
    'Stop siren': 'सायरन बंद करें',
    'Alert ready — tap SMS/WhatsApp to send your live location.': 'अलर्ट तैयार है — लाइव लोकेशन भेजने के लिए SMS/WhatsApp दबाएँ।',
    'Send SMS': 'SMS भेजें',
    'WhatsApp': 'WhatsApp भेजें',
    'Share Location': 'लोकेशन साझा करें',

    // How to Use 6 Steps
    'A problem on your street.': 'आपकी सड़क पर समस्या।',
    'You get a tracking code.': 'आपको ट्रैकिंग कोड मिलता है।',
    'An officer fixes it, with proof.': 'अधिकारी सबूत के साथ ठीक करता है।',
    'The road becomes safer, automatically.': 'सड़क अपने आप सुरक्षित हो जाती है।',
    'Choose the safest route, not the shortest.': 'सिर्फ छोटा नहीं, सबसे सुरक्षित रास्ता चुनें।',
    'Help, one tap away.': 'मदद बस एक टैप दूर।',
    'Report a problem →': 'समस्या रिपोर्ट करें →',
    'Track a complaint →': 'शिकायत ट्रैक करें →',
    'Officer demo login →': 'अधिकारी डेमो लॉग इन →',
    'See the formula →': 'फ़ॉर्मूला देखें →',
    'Compare routes →': 'रास्तों की तुलना करें →',
    'Open SOS →': 'SOS खोलें →'
  };

  function getLang() {
    try { return localStorage.getItem('safecity_lang') === 'hi' ? 'hi' : 'en'; }
    catch (e) { return 'en'; }
  }
  function setLang(l) { try { localStorage.setItem('safecity_lang', l); } catch (e) {} }

  function t(key) {
    if (!key) return '';
    return getLang() === 'hi' ? (HI[key] || key) : key;
  }

  function ensureDevanagariFont() {
    if (document.getElementById('sc-devanagari-font')) return;
    const link = document.createElement('link');
    link.id = 'sc-devanagari-font';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;500;600;700&display=swap';
    document.head.appendChild(link);
  }

  function translateTextNodeHost(el, lang) {
    if (el.closest('textarea, #officer-complaints-tbody, #citizen-complaints-tbody, #ratings-list, #admin-officers-tbody')) return;
    if (el.dataset.i18nKey) {
      const k = el.dataset.i18nKey;
      el.textContent = lang === 'hi' ? (HI[k] || k) : k;
      return;
    }
    const textNodes = Array.from(el.childNodes).filter((n) => n.nodeType === 3 && n.textContent.trim());
    if (textNodes.length !== 1) return;
    const tn = textNodes[0];
    if (!el.dataset.scOrig) el.dataset.scOrig = tn.textContent.trim();
    const orig = el.dataset.scOrig;
    if (HI[orig]) {
      tn.textContent = (el.children.length ? ' ' : '') + (lang === 'hi' ? HI[orig] : orig);
    }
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

    const sel = '.nav-link,.sc-more-menu a,.sc-more-btn,#nav-auth-container a,.btn,.page-title,.page-subtitle,.card-title,.form-label,.stat-label,.htu-heading,.htu-try-link,.badge,.sc-emergency-strip h3,[data-i18n],h1,h2,h3,h4';
    document.querySelectorAll(sel).forEach((el) => {
      if (el.hasAttribute('data-i18n') && !el.dataset.i18nKey) {
        el.dataset.i18nKey = el.getAttribute('data-i18n') || el.textContent.trim();
      }
      translateTextNodeHost(el, lang);
    });

    // Placeholders
    document.querySelectorAll('input[placeholder]').forEach((inp) => {
      if (!inp.dataset.scOrigPh) inp.dataset.scOrigPh = inp.getAttribute('placeholder');
      const op = inp.dataset.scOrigPh;
      if (HI[op]) inp.setAttribute('placeholder', lang === 'hi' ? HI[op] : op);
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

  window.I18N = { t, getLang, applyLang };

  function boot() {
    injectToggle();
    applyLang(getLang());
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
