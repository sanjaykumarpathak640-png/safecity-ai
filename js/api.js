/**
 * SafeCity AI - Central API Client with Full Session & Standalone Adapter
 * Standardized Fetch API wrapper with credentials: 'include', CSRF injection,
 * and dual-mode persistence:
 *   Mode (A): PHP + MySQL/SQLite backend
 *   Mode (B): Static GitHub Pages fallback with localStorage + single source of truth
 */

const API = {
  DATA_VERSION: '2026-12-26-patna-v4',
  DEMO_MODE: true, // Mirrors php/config.php DEMO_MODE. Set false to hide demo buttons & enforce official domains.
  ALLOWED_OFFICER_DOMAINS: ['pmc.bihar.gov.in', 'bihar.gov.in'],
  // Optional Netlify/Vercel proxy URL (e.g. 'https://safecity-ai-proxy.netlify.app/.netlify/functions/ai-assist'). Key NEVER goes in frontend!
  AI_PROXY_URL: '',
  csrfToken: 'safecity_static_csrf_token',

  // Local time stamp "YYYY-MM-DD HH:mm:ss" (delegates to SafeCity.nowStamp when loaded)
  localNowStamp(date = new Date()) {
    if (typeof SafeCity !== 'undefined' && typeof SafeCity.nowStamp === 'function') {
      return SafeCity.nowStamp(date);
    }
    const pad = n => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} `
         + `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  },

  WEIGHTS: {
    lighting: 0.20,
    crowd: 0.15,
    incident_history: 0.25,
    help_access: 0.15,
    time_factor: 0.10,
    road_condition: 0.10,
    community_signal: 0.05
  },

  // Pre-loaded seed data for standalone / GitHub Pages hosting (Patna, Bihar)
  // Passwords are stored strictly as SHA-256 hex digests (never plain text).
  seed: {
    demoUsers: [
      {
        id: 1,
        name: 'Priya Sharma (Demo Citizen)',
        email: 'citizen@safecity.org',
        password_hash: 'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f',
        role: 'citizen',
        phone: '+91 98765 43210',
        emergency_contact_name: '',
        emergency_contact_phone: '',
        created_at: '2026-10-01 09:00:00'
      },
      {
        id: 2,
        name: 'Inspector Rajesh Varma (Demo Officer)',
        email: 'officer@safecity.org',
        password_hash: 'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f',
        role: 'officer',
        department: 'Electrical & Public Lighting',
        employee_id: 'PMC-EL-101',
        is_active: true,
        phone: '+91 98765 43211',
        emergency_contact_name: 'Control Room',
        emergency_contact_phone: '112',
        created_at: '2026-10-01 09:00:00'
      },
      {
        id: 3,
        name: 'Municipal Admin (Demo)',
        email: 'admin@safecity.org',
        password_hash: 'ef92b778bafe771e89245b89ecbc08a44a4e166c06659911881f383d4473e94f',
        role: 'admin',
        department: 'All Departments',
        employee_id: 'PMC-ADM-001',
        is_active: true,
        phone: '+91 98765 43299',
        emergency_contact_name: '',
        emergency_contact_phone: '',
        created_at: '2026-10-01 09:00:00'
      }
    ],
    complaints: [
      {
        id: 1,
        complaint_code: 'SC-2026-1001',
        category: 'pothole',
        title: 'Deep asphalt pothole near Boring Road Crossing',
        description: 'Large pothole across the left lane approximately 1.5 feet wide and 5 inches deep near Sri Krishna Puri turn. Skid risk for two-wheelers at night.',
        latitude: 25.6119,
        longitude: 85.1190,
        address: 'Boring Road Crossing, Patna',
        severity: 4,
        priority_score: 85,
        priority_level: 'High',
        photo_path: 'assets/demo_pothole.jpg',
        status: 'in_progress',
        department: 'Roads & Infrastructure',
        assigned_officer: 'Inspector Rajesh Varma',
        reporter_name: 'Priya Sharma (Demo Citizen)',
        reporter_email: 'citizen@safecity.org',
        associated_segment_id: 5,
        route_name: 'Route B',
        segment_name: 'Bailey Road - Boring Road Crossing',
        created_at: '2026-10-23 18:26:53',
        updated_at: '2026-10-24 09:15:00',
        timeline: [
          { from_status: 'submitted', to_status: 'pending', note: 'Complaint submitted via citizen portal with geotagged photo.', timestamp: '2026-10-23 18:26:53' },
          { from_status: 'pending', to_status: 'in_progress', note: 'Road repair gang dispatched for cold-mix bitumen patching at Boring Road.', timestamp: '2026-10-24 09:15:00' }
        ]
      },
      {
        id: 2,
        complaint_code: 'SC-2026-1002',
        category: 'broken_streetlight',
        title: 'Consecutive streetlights non-functional on Bailey Road',
        description: 'Three continuous municipal streetlights are dead near Income Tax Golambar creating a dark 200m stretch after 7:30 PM.',
        latitude: 25.6068,
        longitude: 85.1258,
        address: 'Bailey Road near Income Tax Golambar, Patna',
        severity: 4,
        priority_score: 82,
        priority_level: 'High',
        photo_path: 'assets/demo_streetlight.jpg',
        status: 'pending',
        department: 'Electrical & Public Lighting',
        assigned_officer: 'Inspector Rajesh Varma',
        reporter_name: 'Priya Sharma (Demo Citizen)',
        reporter_email: 'citizen@safecity.org',
        associated_segment_id: 4,
        route_name: 'Route B',
        segment_name: 'Patna Junction - Income Tax Golambar (Bailey Rd)',
        created_at: '2026-10-23 19:30:10',
        updated_at: '2026-10-23 19:30:10',
        timeline: [
          { from_status: 'submitted', to_status: 'pending', note: 'Complaint submitted via citizen portal.', timestamp: '2026-10-23 19:30:10' }
        ]
      },
      {
        id: 3,
        complaint_code: 'SC-2026-1003',
        category: 'waterlogging',
        title: 'Severe waterlogging near Dakbunglow Crossing',
        description: 'Drainage grate blocked by debris causing ankle-deep waterlogging along the edge of Dakbunglow Crossing after showers.',
        latitude: 25.6090,
        longitude: 85.1394,
        address: 'Dakbunglow Crossing, Fraser Road, Patna',
        severity: 3,
        priority_score: 65,
        priority_level: 'Medium',
        photo_path: 'assets/demo_waterlogging.jpg',
        status: 'in_progress',
        department: 'Stormwater & Drainage',
        assigned_officer: 'Inspector Rajesh Varma',
        reporter_name: 'Priya Sharma (Demo Citizen)',
        reporter_email: 'citizen@safecity.org',
        associated_segment_id: 2,
        route_name: 'Route A',
        segment_name: 'Dakbunglow - Fraser Road',
        created_at: '2026-10-23 20:12:00',
        updated_at: '2026-10-24 08:30:00',
        timeline: [
          { from_status: 'submitted', to_status: 'pending', note: 'Reported by commuter.', timestamp: '2026-10-23 20:12:00' },
          { from_status: 'pending', to_status: 'in_progress', note: 'Assigned to Stormwater Maintenance Crew #4 for de-silting at Dakbunglow.', timestamp: '2026-10-24 08:30:00' }
        ]
      },
      {
        id: 4,
        complaint_code: 'SC-2026-1004',
        category: 'garbage',
        title: 'Garbage accumulation near Patna Junction North Plaza',
        description: 'Overflowing community waste container spilling onto the pedestrian walking path near Patna Junction North Market.',
        latitude: 25.6032,
        longitude: 85.1380,
        address: 'Patna Junction North Market Square, Patna',
        severity: 2,
        priority_score: 45,
        priority_level: 'Low',
        photo_path: 'assets/demo_garbage.jpg',
        repair_evidence_photo: 'assets/demo_repair_pothole.jpg',
        repair_notes: 'Sanitation team cleared waste and sanitized the walkway. Verified by Ward Inspector.',
        status: 'fixed',
        department: 'Solid Waste Management',
        assigned_officer: 'Inspector Rajesh Varma',
        reporter_name: 'Priya Sharma (Demo Citizen)',
        reporter_email: 'citizen@safecity.org',
        associated_segment_id: 1,
        route_name: 'Route A',
        segment_name: 'Patna Junction - Dakbunglow Crossing',
        created_at: '2026-10-23 14:10:00',
        updated_at: '2026-10-23 17:30:00',
        timeline: [
          { from_status: 'submitted', to_status: 'pending', note: 'Citizen submission.', timestamp: '2026-10-23 14:10:00' },
          { from_status: 'pending', to_status: 'in_progress', note: 'Waste clearing truck dispatched to Patna Junction North Market.', timestamp: '2026-10-23 15:00:00' },
          { from_status: 'in_progress', to_status: 'fixed', note: 'Sanitation team cleared waste and sanitized the walkway. Verified by Ward Inspector.', evidence_photo: 'assets/demo_repair_pothole.jpg', timestamp: '2026-10-23 17:30:00' }
        ]
      },
      {
        id: 5,
        complaint_code: 'SC-2026-1005',
        category: 'damaged_footpath',
        title: 'Broken paver blocks on Kankarbagh Main Road',
        description: 'Dislodged curb stones and broken tiles posing trip risk to pedestrians and elderly commuters.',
        latitude: 25.5960,
        longitude: 85.1580,
        address: 'Kankarbagh Main Road, Patna',
        severity: 3,
        priority_score: 60,
        priority_level: 'Medium',
        photo_path: 'assets/demo_footpath.jpg',
        status: 'in_progress',
        department: 'Roads & Infrastructure',
        assigned_officer: 'Inspector Rajesh Varma',
        reporter_name: 'Priya Sharma (Demo Citizen)',
        reporter_email: 'citizen@safecity.org',
        created_at: '2026-10-23 16:45:00',
        updated_at: '2026-10-24 10:00:00',
        timeline: [
          { from_status: 'submitted', to_status: 'pending', note: 'Issue logged.', timestamp: '2026-10-23 16:45:00' },
          { from_status: 'pending', to_status: 'in_progress', note: 'Paver replacement work scheduled in Kankarbagh ward.', timestamp: '2026-10-24 10:00:00' }
        ]
      },
      {
        id: 6,
        complaint_code: 'SC-2026-1006',
        category: 'drainage',
        title: 'Missing stormwater chamber cover in Rajendra Nagar',
        description: 'Open chamber dangerous for night commuters and pedestrians near Rajendra Nagar Terminal Road. Urgent cover replacement needed.',
        latitude: 25.6010,
        longitude: 85.1620,
        address: 'Rajendra Nagar Terminal Road, Patna',
        severity: 5,
        priority_score: 95,
        priority_level: 'Critical',
        photo_path: 'assets/demo_drainage.jpg',
        status: 'pending',
        department: 'Stormwater & Drainage',
        assigned_officer: 'Unassigned',
        reporter_name: 'Priya Sharma (Demo Citizen)',
        reporter_email: 'citizen@safecity.org',
        created_at: '2026-10-23 21:00:00',
        updated_at: '2026-10-23 21:00:00',
        timeline: [
          { from_status: 'submitted', to_status: 'pending', note: 'Critical severity flagged due to open stormwater chamber in Rajendra Nagar.', timestamp: '2026-10-23 21:00:00' }
        ]
      },
      {
        id: 7,
        complaint_code: 'SC-2026-1007',
        category: 'broken_streetlight',
        title: 'Unlit stretch on IIT Patna approach road',
        description: 'Two solar streetlights not working along the main Bihta approach road connecting to IIT Patna campus gate.',
        latitude: 25.5352,
        longitude: 84.8514,
        address: 'IIT Patna Approach Road, Bihta, Patna',
        severity: 4,
        priority_score: 80,
        priority_level: 'High',
        photo_path: 'assets/demo_streetlight.jpg',
        status: 'pending',
        department: 'Electrical & Public Lighting',
        assigned_officer: 'Unassigned',
        reporter_name: 'Priya Sharma (Demo Citizen)',
        reporter_email: 'citizen@safecity.org',
        created_at: '2026-10-24 19:20:00',
        updated_at: '2026-10-24 19:20:00',
        timeline: [
          { from_status: 'submitted', to_status: 'pending', note: 'Reported along IIT Patna Bihta campus approach road.', timestamp: '2026-10-24 19:20:00' }
        ]
      }
    ],
    places: [
      { id: 1, name: 'Gandhi Maidan Police Station', type: 'police', latitude: 25.6188, longitude: 85.1452, address: 'Fraser Road, Near Gandhi Maidan, Patna', phone: '0612-2219222', open_hours: '24/7', verified: true },
      { id: 2, name: 'PMCH — Patna Medical College & Hospital', type: 'hospital', latitude: 25.6208, longitude: 85.1605, address: 'Ashok Rajpath, Patna', phone: '0612-2300343', open_hours: '24/7', verified: true },
      { id: 3, name: 'Kotwali Police Station', type: 'police', latitude: 25.6095, longitude: 85.1380, address: 'Dakbunglow Crossing, Patna', phone: '0612-2221122', open_hours: '24/7', verified: true },
      { id: 4, name: 'Women Safety Kiosk & Pink Police Help Desk', type: 'women_help', latitude: 25.6135, longitude: 85.1408, address: 'Fraser Road, Near Maurya Lok, Patna', phone: '1091 / 181', open_hours: '24/7', verified: true },
      { id: 5, name: 'Patna Junction Emergency Help Desk', type: 'emergency_kiosk', latitude: 25.6024, longitude: 85.1379, address: 'Patna Junction Platform 1 Concourse, Patna', phone: '139 / 112', open_hours: '24/7', verified: true },
      { id: 6, name: 'AIIMS Patna', type: 'hospital', latitude: 25.5612, longitude: 85.0414, address: 'Phulwari Sharif, Patna', phone: '0612-2451070', open_hours: '24/7', verified: true },
      { id: 7, name: 'Lodipur Fire Station', type: 'fire_station', latitude: 25.6140, longitude: 85.1310, address: 'Lodipur, Patna', phone: '101 / 0612-2222223', open_hours: '24/7', verified: true }
    ],
    ratings: [
      { id: 1, road_name: 'Fraser Road / Gandhi Maidan', latitude: 25.6145, longitude: 85.1415, rating: 4, lighting_rating: 4, pavement_rating: 4, footfall_rating: 4, review: 'Well-lit stretch with active shops and police patrol near Maurya Lok and Gandhi Maidan.', reviewer_name: 'Priya Sharma', created_at: '2026-10-22 19:00:00' },
      { id: 2, road_name: 'Bailey Road / Income Tax Golambar', latitude: 25.6065, longitude: 85.1255, rating: 3, lighting_rating: 2, pavement_rating: 3, footfall_rating: 3, review: 'Busy road during the day, but some streetlights near the golambar stay dim at night.', reviewer_name: 'Ankit Kumar', created_at: '2026-10-22 20:15:00' },
      { id: 3, road_name: 'Boring Road Crossing', latitude: 25.6119, longitude: 85.1190, rating: 2, lighting_rating: 2, pavement_rating: 2, footfall_rating: 4, review: 'Heavy footfall, but potholes near the crossing slow down two-wheelers after dark.', reviewer_name: 'Sneha Verma', created_at: '2026-10-23 18:40:00' },
      { id: 4, road_name: 'Patna Junction Plaza', latitude: 25.6022, longitude: 85.1376, rating: 4, lighting_rating: 4, pavement_rating: 3, footfall_rating: 5, review: 'High crowd presence and railway help desk available round the clock.', reviewer_name: 'Rahul Singh', created_at: '2026-10-23 21:00:00' },
      { id: 5, road_name: 'IIT Patna Campus Road, Bihta', latitude: 25.5352, longitude: 84.8514, rating: 4, lighting_rating: 3, pavement_rating: 4, footfall_rating: 3, review: 'Good pavement condition; additional solar lamps near the outer gate will help late-night commuters.', reviewer_name: 'Riya Mishra', created_at: '2026-10-24 18:10:00' }
    ],
    routes: [
      {
        route_name: 'Route A',
        title: 'Fraser Road Corridor (Patna Junction → Gandhi Maidan)',
        summary: 'Via Dakbunglow Crossing, Kotwali Thana & Maurya Lok',
        distance_km: 2.1,
        duration_minutes: 8,
        safety_score: 83.2,
        rating_label: 'Safer Route',
        rating_badge: 'safe',
        recalculation_notices: [],
        factors: {
          lighting: { name: 'Lighting Quality', score: 84, weight: '20%', desc: 'Well-lit commercial corridor with no active streetlight outages.' },
          crowd: { name: 'Crowd Activity', score: 80, weight: '15%', desc: 'Active footfall from nearby ratings.' },
          incident_history: { name: 'Incident-History Signal', score: 83, weight: '25%', desc: '1 active issue (waterlogging, severity 3/5) within 300 m.' },
          help_access: { name: 'Proximity to Help Points', score: 90, weight: '15%', desc: 'Kotwali Police Station & Women Safety Kiosk within 500 m.' },
          time_factor: { name: 'Time-Related Factor', score: 85, weight: '10%', desc: 'Temporal adjustment based on current hour.' },
          road_condition: { name: 'Road Condition', score: 74, weight: '10%', desc: '1 active waterlogging report near Dakbunglow Crossing.' },
          community_signal: { name: 'Approved Community Reports', score: 80, weight: '5%', desc: 'Average rating 4.0/5 from nearby citizens.' }
        },
        coordinates: [
          [25.6022, 85.1376],
          [25.6085, 85.1392],
          [25.6145, 85.1415],
          [25.6196, 85.1446]
        ]
      },
      {
        route_name: 'Route B',
        title: 'Bailey Road / Boring Road Link (Patna Junction → Gandhi Maidan)',
        summary: 'Via Income Tax Golambar & Boring Road Crossing',
        distance_km: 4.9,
        duration_minutes: 15,
        safety_score: 65.5,
        rating_label: 'Moderate Caution',
        rating_badge: 'caution',
        recalculation_notices: [],
        factors: {
          lighting: { name: 'Lighting Quality', score: 62, weight: '20%', desc: '1 broken streetlight reported near Income Tax Golambar.' },
          crowd: { name: 'Crowd Activity', score: 70, weight: '15%', desc: 'Moderate footfall from nearby ratings.' },
          incident_history: { name: 'Incident-History Signal', score: 64, weight: '25%', desc: '2 active issues (avg severity 4.0/5) within 300 m.' },
          help_access: { name: 'Proximity to Help Points', score: 70, weight: '15%', desc: 'Gandhi Maidan Police Station near destination.' },
          time_factor: { name: 'Time-Related Factor', score: 85, weight: '10%', desc: 'Temporal adjustment based on current hour.' },
          road_condition: { name: 'Road Condition', score: 60, weight: '10%', desc: '1 pothole reported near Boring Road Crossing.' },
          community_signal: { name: 'Approved Community Reports', score: 50, weight: '5%', desc: 'Average rating 2.5/5 from nearby citizens.' }
        },
        coordinates: [
          [25.6022, 85.1376],
          [25.6065, 85.1255],
          [25.6119, 85.1190],
          [25.6196, 85.1446]
        ]
      }
    ]
  },

  // Check data version on load; wipe old safecity_ keys when seed schema changes
  initVersionCheck() {
    try {
      const storedVer = localStorage.getItem('safecity_data_version');
      if (storedVer !== this.DATA_VERSION) {
        this.clearAllLocalKeys();
        localStorage.setItem('safecity_data_version', this.DATA_VERSION);
      }
    } catch (e) {
      console.warn('localStorage unavailable:', e);
    }
  },

  clearAllLocalKeys() {
    try {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('safecity_')) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach(k => localStorage.removeItem(k));
    } catch (e) {}
  },

  resetDemoData() {
    this.clearAllLocalKeys();
    try {
      sessionStorage.removeItem('pending_journey');
      localStorage.setItem('safecity_data_version', this.DATA_VERSION);
    } catch (e) {}
    window.location.reload();
  },

  getStored(key, defaultVal) {
    try {
      const v = localStorage.getItem(`safecity_${key}`);
      if (v === null || v === undefined) return this.clone(defaultVal);
      return JSON.parse(v);
    } catch (e) {
      return this.clone(defaultVal);
    }
  },

  setStored(key, val) {
    try {
      if (val === null || val === undefined) {
        localStorage.removeItem(`safecity_${key}`);
      } else {
        localStorage.setItem(`safecity_${key}`, JSON.stringify(val));
      }
      return true;
    } catch (e) {
      if (e && (e.name === 'QuotaExceededError' || e.code === 22 || e.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
        if (typeof SafeCity !== 'undefined' && SafeCity.showToast) {
          SafeCity.showToast('Browser storage is full. Please upload a smaller photo or click "Reset demo data" in the footer.', 'error', 6000);
        }
      }
      console.warn('Failed to persist safecity_' + key, e);
      return false;
    }
  },

  clone(obj) {
    if (obj === null || obj === undefined || typeof obj !== 'object') return obj;
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch (e) {
      return obj;
    }
  },

  categoryDemoPhoto(category) {
    const map = {
      broken_streetlight: 'assets/demo_streetlight.jpg',
      poor_lighting: 'assets/demo_streetlight.jpg',
      waterlogging: 'assets/demo_waterlogging.jpg',
      garbage: 'assets/demo_garbage.jpg',
      damaged_footpath: 'assets/demo_footpath.jpg',
      drainage: 'assets/demo_drainage.jpg',
      pothole: 'assets/demo_pothole.jpg'
    };
    return map[category] || 'assets/demo_pothole.jpg';
  },

  categoryRepairPhoto(category) {
    if (category === 'broken_streetlight' || category === 'poor_lighting') {
      return 'assets/demo_repair_streetlight.jpg';
    }
    return 'assets/demo_repair_pothole.jpg';
  },

  categoryDepartment(category) {
    const map = {
      pothole: 'Roads & Infrastructure',
      damaged_footpath: 'Roads & Infrastructure',
      broken_streetlight: 'Electrical & Public Lighting',
      garbage: 'Solid Waste Management',
      waterlogging: 'Stormwater & Drainage',
      drainage: 'Stormwater & Drainage',
      other: 'Civic Administration'
    };
    return map[category] || 'Civic Administration';
  },

  // Compute priority from severity + category
  computePriority(severity, category) {
    const sev = Math.max(1, Math.min(5, parseInt(severity, 10) || 3));
    const bonus = (category === 'drainage' || category === 'broken_streetlight') ? 10 : (category === 'pothole' ? 6 : 2);
    const score = Math.min(100, Math.max(15, sev * 17 + bonus));
    let level = 'Low';
    if (score >= 88 || sev === 5) level = 'Critical';
    else if (score >= 70 || sev === 4) level = 'High';
    else if (score >= 50) level = 'Medium';
    return { score, level };
  },

  // Resize image file to JPEG data URL (maxWidth=800, quality=0.7) for safe localStorage persistence
  resizeImageToDataUrl(file, maxWidth = 800, quality = 0.7) {
    return new Promise((resolve, reject) => {
      if (!file || !(file instanceof File || file instanceof Blob)) {
        resolve(null);
        return;
      }
      if (!file.type || !file.type.startsWith('image/')) {
        resolve(null);
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read uploaded photo.'));
      reader.onload = (e) => {
        const img = new Image();
        img.onerror = () => resolve(e.target.result);
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxWidth) {
            h = Math.round((h * maxWidth) / w);
            w = maxWidth;
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          try {
            const dataUrl = canvas.toDataURL('image/jpeg', quality);
            resolve(dataUrl);
          } catch (err) {
            resolve(e.target.result);
          }
        };
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  },

  // SHA-256 hex digest using Web Crypto API (never stores plain passwords)
  async hashPassword(password) {
    const text = String(password || '');
    if (window.crypto && window.crypto.subtle) {
      const encoder = new TextEncoder();
      const data = encoder.encode(text);
      const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
      const hashArray = Array.from(new Uint8Array(hashBuffer));
      return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    }
    throw new Error('Secure hashing (Web Crypto) is unavailable in this browser context.');
  },

  // Haversine distance in meters
  haversineMeters(lat1, lng1, lat2, lng2) {
    const R = 6371000;
    const toRad = d => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 +
              Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  },

  // Shortest distance in meters from a point to a polyline (vertex-to-segment projection)
  pointToPolylineMeters(lat, lng, coords) {
    if (!Array.isArray(coords) || coords.length === 0) return Infinity;
    let minD = Infinity;
    const cosLat = Math.cos((lat * Math.PI) / 180);
    for (let i = 0; i < coords.length - 1; i++) {
      const ax = coords[i][1] * cosLat * 111320;
      const ay = coords[i][0] * 110540;
      const bx = coords[i + 1][1] * cosLat * 111320;
      const by = coords[i + 1][0] * 110540;
      const px = lng * cosLat * 111320;
      const py = lat * 110540;

      const dx = bx - ax;
      const dy = by - ay;
      const lenSq = dx * dx + dy * dy;
      let t = lenSq > 0 ? ((px - ax) * dx + (py - ay) * dy) / lenSq : 0;
      t = Math.max(0, Math.min(1, t));
      const d = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
      if (d < minD) minD = d;
    }
    if (coords.length === 1) {
      return this.haversineMeters(lat, lng, coords[0][0], coords[0][1]);
    }
    return minD;
  },

  // Single source of truth for complaints in static mode
  getComplaintsStore() {
    return this.getStored('complaints', this.seed.complaints);
  },

  getNextComplaintId(list) {
    const maxId = list.reduce((max, item) => Math.max(max, parseInt(item.id, 10) || 0), 0);
    return maxId + 1;
  },

  async parseRequestBody(body) {
    if (!body) return {};
    if (body instanceof FormData) {
      const obj = {};
      for (const [k, v] of body.entries()) {
        obj[k] = v;
      }
      return obj;
    }
    if (typeof body === 'string') {
      try { return JSON.parse(body); } catch (e) { return {}; }
    }
    if (typeof body === 'object') return body;
    return {};
  },

  getWeightedScore(factors) {
    const getVal = f => (typeof f === 'object' && f !== null ? Number(f.score) : Number(f)) || 0;
    const raw = (getVal(factors.lighting) * this.WEIGHTS.lighting)
              + (getVal(factors.crowd) * this.WEIGHTS.crowd)
              + (getVal(factors.incident_history) * this.WEIGHTS.incident_history)
              + (getVal(factors.help_access) * this.WEIGHTS.help_access)
              + (getVal(factors.time_factor) * this.WEIGHTS.time_factor)
              + (getVal(factors.road_condition) * this.WEIGHTS.road_condition)
              + (getVal(factors.community_signal) * this.WEIGHTS.community_signal);
    return Math.round(Math.max(0, Math.min(100, raw)) * 10) / 10;
  },

  sanitizeUser(u) {
    if (!u) return null;
    const { password_hash, password, ...safe } = u;
    return safe;
  },

  getAllStaticUsers() {
    const customUsers = this.getStored('users', []);
    return [...this.seed.demoUsers, ...customUsers];
  },

  async request(endpoint, options = {}) {
    const url = endpoint.startsWith('php/') ? endpoint : `php/${endpoint}`;
    const headers = { ...(options.headers || {}) };

    if (!(options.body instanceof FormData)) {
      headers['Content-Type'] = 'application/json';
    }

    const fetchOptions = {
      ...options,
      headers,
      credentials: 'include'
    };

    // Mode (A): Attempt real PHP backend fetch first
    try {
      const response = await fetch(url, fetchOptions);
      if (response.ok) {
        const text = await response.text();
        try {
          const data = JSON.parse(text);
          if (data && typeof data === 'object') {
            if (endpoint.includes('save_complaint.php') && data.success && data.data) {
              await this.mirrorComplaintLocally(options.body, data.data);
            }
            return data;
          }
        } catch (jsonErr) {
          // Non-JSON response (e.g., static HTML page returned for PHP file on GitHub Pages)
        }
      } else if (response.status !== 404 && response.status !== 405 && response.status !== 501) {
        // Real PHP backend error (e.g. 401/403/409/422) — preserve data & duplicate flag!
        try {
          const errData = await response.json();
          if (errData && errData.message) {
            const err = new Error(errData.message);
            err.status = response.status;
            if (errData.data !== undefined) err.data = errData.data;
            if (errData.duplicate !== undefined) err.duplicate = errData.duplicate;
            throw err;
          }
        } catch (e) {
          if (e.status) throw e;
        }
      } else if (response.status === 404) {
        // Distinguish real PHP JSON 404 (e.g. get_status.php complaint not found) from GitHub Pages missing PHP file
        try {
          const ct = response.headers.get('content-type') || '';
          if (ct.includes('application/json')) {
            const errData = await response.json();
            if (errData && errData.message) {
              const err = new Error(errData.message);
              err.status = 404;
              throw err;
            }
          }
        } catch (e) {
          if (e.status === 404) throw e;
        }
      }
    } catch (netErr) {
      if (netErr.status && netErr.status !== 405 && netErr.status !== 501) {
        throw netErr;
      }
    }

    // Mode (B): Static GitHub Pages fallback adapter
    const result = await this.fallbackHandler(endpoint, options);
    if (result && result.success === false) {
      const err = new Error(result.message || 'Request failed.');
      err.status = result.status || 400;
      if (result.data !== undefined) err.data = result.data;
      if (result.duplicate !== undefined) err.duplicate = result.duplicate;
      throw err;
    }
    return result;
  },

  // Keeps single localStorage complaint store synced by complaint_code (never duplicate IDs)
  async mirrorComplaintLocally(body, serverData) {
    try {
      const b = await this.parseRequestBody(body);
      const code = (serverData.complaint_code || '').trim();
      if (!code) return;

      const list = this.getComplaintsStore();
      if (list.some(item => (item.complaint_code || '').trim().toUpperCase() === code.toUpperCase())) {
        return;
      }

      const category = b.category || serverData.category || 'pothole';
      let photoPath = serverData.photo_path || b.photo_data_url || null;
      if (!photoPath && b.photo instanceof File && b.photo.size > 0) {
        photoPath = await this.resizeImageToDataUrl(b.photo, 800, 0.7);
      }
      if (!photoPath) {
        photoPath = this.categoryDemoPhoto(category);
      }

      const currentUser = this.getStored('current_user', null);
      const newId = this.getNextComplaintId(list);
      const now = this.localNowStamp();

      list.unshift({
        id: newId,
        complaint_code: code,
        category,
        title: b.title || 'Reported Civic Issue',
        description: b.description || 'Observed infrastructure issue.',
        latitude: parseFloat(b.latitude) || 25.5941,
        longitude: parseFloat(b.longitude) || 85.1376,
        address: b.address || 'Patna, Bihar',
        severity: parseInt(b.severity, 10) || 3,
        priority_score: serverData.priority_score || 60,
        priority_level: serverData.priority_level || 'Medium',
        photo_path: photoPath,
        status: 'pending',
        department: serverData.department || this.categoryDepartment(category),
        reporter_name: currentUser ? currentUser.name : 'Guest Reporter',
        reporter_email: currentUser ? currentUser.email.toLowerCase() : '',
        created_at: now,
        updated_at: now,
        timeline: [
          { from_status: 'submitted', to_status: 'pending', note: 'Complaint filed by citizen.', timestamp: now }
        ]
      });
      this.setStored('complaints', list);
    } catch (e) {}
  },

  async fallbackHandler(endpoint, options = {}) {
    const cleanEp = endpoint.replace(/^php\//, '').split('?')[0];
    const urlParams = new URLSearchParams(endpoint.includes('?') ? endpoint.split('?')[1] : '');

    // 1. Session / Current User (never auto-logs in)
    if (cleanEp === 'me.php') {
      const user = this.getStored('current_user', null);
      if (user && user.is_active === false) {
        return { success: true, data: { authenticated: false, user: null, demo_mode: !!this.DEMO_MODE, allowed_officer_domains: this.ALLOWED_OFFICER_DOMAINS, csrf_token: this.csrfToken } };
      }
      return {
        success: true,
        data: {
          authenticated: !!user,
          user: this.sanitizeUser(user),
          demo_mode: !!this.DEMO_MODE,
          allowed_officer_domains: this.ALLOWED_OFFICER_DOMAINS,
          csrf_token: this.csrfToken
        }
      };
    }

    // 2. Login (strict SHA-256 + DEMO_MODE + deactivated check + 5-attempt/15-min lockout)
    if (cleanEp === 'login.php') {
      const b = await this.parseRequestBody(options.body);
      const email = String(b.email || '').trim().toLowerCase();
      const password = String(b.password || '');

      if (!email || !password) {
        return { success: false, status: 422, message: 'Invalid email or password.' };
      }
      if (!this.DEMO_MODE && (email === 'officer@safecity.org' || email === 'admin@safecity.org')) {
        return { success: false, status: 403, message: 'Demo officer and admin logins are disabled in production mode.' };
      }

      const attempts = this.getStored('login_attempts', {});
      const rec = attempts[email];
      if (rec && rec.locked_until && Date.now() < rec.locked_until) {
        const minsLeft = Math.max(1, Math.ceil((rec.locked_until - Date.now()) / 60000));
        return { success: false, status: 429, message: `Too many failed login attempts. Account locked for ${minsLeft} minute(s).` };
      }

      const pwdHash = await this.hashPassword(password);
      const matched = this.getAllStaticUsers().find(
        u => u.email.toLowerCase() === email && u.password_hash === pwdHash
      );

      if (!matched) {
        let count = (rec && (!rec.locked_until || Date.now() >= rec.locked_until)) ? (rec.count || 0) + 1 : 1;
        if (rec && rec.locked_until && Date.now() >= rec.locked_until) count = 1;
        const lockedUntil = count >= 5 ? Date.now() + 15 * 60 * 1000 : null;
        attempts[email] = { count, locked_until: lockedUntil };
        this.setStored('login_attempts', attempts);
        if (lockedUntil) {
          return { success: false, status: 429, message: 'Too many failed login attempts. Account locked for 15 minutes.' };
        }
        return { success: false, status: 401, message: `Invalid email or password. (${5 - count} attempt(s) left before 15-minute lock.)` };
      }

      if (matched.is_active === false) {
        return { success: false, status: 403, message: 'This officer account has been deactivated by an administrator.' };
      }

      if (attempts[email]) {
        delete attempts[email];
        this.setStored('login_attempts', attempts);
      }

      const safeUser = this.sanitizeUser(matched);
      if (matched.department) safeUser.department = matched.department;
      if (matched.employee_id) safeUser.employee_id = matched.employee_id;
      const savedEC = this.getStored('emergency_contacts', null);
      if (savedEC && savedEC.primary_phone) {
        safeUser.emergency_contact_name = savedEC.primary_name || safeUser.emergency_contact_name;
        safeUser.emergency_contact_phone = savedEC.primary_phone;
      }

      this.setStored('current_user', safeUser);
      return {
        success: true,
        message: 'Sign in successful. Welcome back, ' + safeUser.name + '!',
        data: { user: safeUser, demo_mode: !!this.DEMO_MODE, csrf_token: this.csrfToken }
      };
    }

    // 2b. Admin Officer Management (static mode)
    if (cleanEp === 'admin_officers.php') {
      const currentUser = this.getStored('current_user', null);
      if (!currentUser || currentUser.role !== 'admin') {
        return { success: false, status: 403, message: 'Access denied: Administrator privileges required.' };
      }
      const VALID_DEPTS = [
        'Roads & Infrastructure',
        'Electrical & Public Lighting',
        'Solid Waste Management',
        'Stormwater & Drainage',
        'Civic Administration'
      ];
      const method = (options.method || 'GET').toUpperCase();
      if (method === 'GET') {
        const officers = this.getAllStaticUsers()
          .filter(u => u.role === 'officer')
          .map(u => ({
            id: u.id,
            name: u.name,
            email: u.email,
            role: 'officer',
            department: u.department || 'Civic Administration',
            employee_id: u.employee_id || '',
            is_active: u.is_active !== false,
            created_at: u.created_at || ''
          }));
        return {
          success: true,
          data: {
            officers,
            departments: VALID_DEPTS,
            demo_mode: !!this.DEMO_MODE,
            allowed_officer_domains: this.ALLOWED_OFFICER_DOMAINS
          }
        };
      }

      const b = await this.parseRequestBody(options.body);
      const customUsers = this.getStored('users', []);
      if (b.action === 'toggle') {
        const oid = parseInt(b.officer_id, 10);
        const active = !!b.is_active;
        const cIdx = customUsers.findIndex(u => Number(u.id) === oid);
        if (cIdx !== -1) {
          customUsers[cIdx].is_active = active;
          this.setStored('users', customUsers);
        } else {
          const seedOff = this.seed.demoUsers.find(u => Number(u.id) === oid && u.role === 'officer');
          if (!seedOff) return { success: false, status: 404, message: 'Officer account not found.' };
          seedOff.is_active = active;
          customUsers.push(Object.assign({}, seedOff, { is_active: active }));
          this.setStored('users', customUsers);
        }
        return { success: true, message: active ? 'Officer account reactivated.' : 'Officer account deactivated.', data: { officer_id: oid, is_active: active } };
      }

      const name = String(b.name || '').trim();
      const email = String(b.email || '').trim().toLowerCase();
      const employeeId = String(b.employee_id || '').trim();
      const department = String(b.department || '').trim();
      const password = String(b.password || '');
      if (name.length < 2) return { success: false, status: 422, message: 'Officer full name must be at least 2 characters.' };
      if (!email || !email.includes('@')) return { success: false, status: 422, message: 'Valid official email is required.' };
      if (employeeId.length < 2) return { success: false, status: 422, message: 'Employee ID is required.' };
      if (!VALID_DEPTS.includes(department)) return { success: false, status: 422, message: 'Please select a valid municipal department.' };
      if (password.length < 8) return { success: false, status: 422, message: 'Temporary password must be at least 8 characters.' };
      if (!this.DEMO_MODE) {
        const domain = (email.split('@')[1] || '').toLowerCase();
        if (!this.ALLOWED_OFFICER_DOMAINS.some(d => d.toLowerCase() === domain)) {
          return { success: false, status: 422, message: 'Officer email must end with an allowed official domain: @' + this.ALLOWED_OFFICER_DOMAINS.join(', @') };
        }
      }
      if (this.getAllStaticUsers().some(u => u.email.toLowerCase() === email)) {
        return { success: false, status: 409, message: 'An account with this email already exists.' };
      }
      const nextId = this.getAllStaticUsers().reduce((m, u) => Math.max(m, Number(u.id) || 0), 0) + 1;
      const newOfficer = {
        id: nextId,
        name,
        email,
        password_hash: await this.hashPassword(password),
        role: 'officer',
        department,
        employee_id: employeeId,
        is_active: true,
        phone: '',
        created_at: this.localNowStamp()
      };
      customUsers.push(newOfficer);
      this.setStored('users', customUsers);
      return {
        success: true,
        message: `Officer account created for ${name} (${department}).`,
        data: { officer: { id: newOfficer.id, name, email, role: 'officer', department, employee_id: employeeId, is_active: true, created_at: newOfficer.created_at } }
      };
    }

    // 3. Signup (stores SHA-256 hash only)
    if (cleanEp === 'signup.php') {
      const b = await this.parseRequestBody(options.body);
      const name = String(b.name || '').trim();
      const email = String(b.email || '').trim().toLowerCase();
      const password = String(b.password || '');
      // Public signup MUST always create a citizen account (ignore any supplied role)
      const role = 'citizen';

      if (name.length < 2) {
        return { success: false, status: 422, message: 'Full name must be at least 2 characters.' };
      }
      if (!email || !email.includes('@')) {
        return { success: false, status: 422, message: 'Please enter a valid email address.' };
      }
      if (password.length < 6) {
        return { success: false, status: 422, message: 'Password must be at least 6 characters.' };
      }

      if (this.getAllStaticUsers().some(u => u.email.toLowerCase() === email)) {
        return { success: false, status: 409, message: 'This email address is already registered. Please sign in instead.' };
      }

      const customUsers = this.getStored('users', []);
      const pwdHash = await this.hashPassword(password);
      const nextId = this.getAllStaticUsers().reduce((m, u) => Math.max(m, u.id || 0), 0) + 1;

      const newUser = {
        id: nextId,
        name,
        email,
        password_hash: pwdHash,
        role,
        phone: String(b.phone || '').trim(),
        emergency_contact_name: String(b.emergency_contact_name || '').trim(),
        emergency_contact_phone: String(b.emergency_contact_phone || '').trim(),
        created_at: this.localNowStamp()
      };

      customUsers.push(newUser);
      this.setStored('users', customUsers);

      if (newUser.emergency_contact_phone) {
        this.setStored('emergency_contacts', {
          primary_name: newUser.emergency_contact_name || 'Emergency Contact',
          primary_phone: newUser.emergency_contact_phone,
          secondary_name: '',
          secondary_phone: ''
        });
      }

      const safeUser = this.sanitizeUser(newUser);
      this.setStored('current_user', safeUser);
      return {
        success: true,
        message: 'Account created! Welcome to SafeCity, ' + safeUser.name + '!',
        data: { user: safeUser, csrf_token: this.csrfToken }
      };
    }

    // 4. Logout
    if (cleanEp === 'logout.php') {
      this.setStored('current_user', null);
      return { success: true, message: 'Logged out successfully.' };
    }

    // 5. Dashboard Stats
    if (cleanEp === 'get_dashboard_stats.php') {
      const complaints = this.getComplaintsStore();
      const total = complaints.length;
      const pending = complaints.filter(c => c.status === 'pending').length;
      const inProg = complaints.filter(c => c.status === 'in_progress').length;
      const fixed = complaints.filter(c => c.status === 'fixed').length;

      return {
        success: true,
        data: {
          metrics: {
            total_complaints: total,
            pending_complaints: pending,
            in_progress: inProg,
            fixed_complaints: fixed,
            high_severity: complaints.filter(c => c.severity >= 4).length,
            resolution_rate: total > 0 ? Math.round((fixed / total) * 100) : 0,
            active_sos_alerts: this.getStored('sos_alerts', []).filter(a => a.status === 'triggered').length,
            safe_places_count: this.seed.places.length
          },
          categories: [
            { key: 'pothole', label: 'Potholes / Road Damage', count: complaints.filter(c => c.category === 'pothole').length },
            { key: 'broken_streetlight', label: 'Broken Streetlights', count: complaints.filter(c => c.category === 'broken_streetlight').length },
            { key: 'waterlogging', label: 'Waterlogging', count: complaints.filter(c => c.category === 'waterlogging').length },
            { key: 'garbage', label: 'Garbage Accumulation', count: complaints.filter(c => c.category === 'garbage').length },
            { key: 'damaged_footpath', label: 'Damaged Footpaths', count: complaints.filter(c => c.category === 'damaged_footpath').length },
            { key: 'drainage', label: 'Drainage Issues', count: complaints.filter(c => c.category === 'drainage').length }
          ],
          recent_complaints: complaints.slice(0, 5)
        }
      };
    }

    // 6. Get Routes
    if (cleanEp === 'get_routes.php') {
      const storedRoutes = this.getStored('routes', this.seed.routes);
      return {
        success: true,
        data: {
          routes: storedRoutes,
          weights: this.WEIGHTS
        }
      };
    }

    // 7. Get Complaints (single source of truth with real filtering)
    if (cleanEp === 'get_complaints.php') {
      const userOnly = urlParams.get('user_only') === '1';
      const status = urlParams.get('status') || '';
      const category = urlParams.get('category') || '';
      const severity = urlParams.get('severity') ? parseInt(urlParams.get('severity'), 10) : null;
      const limit = parseInt(urlParams.get('limit') || '100', 10);

      let list = this.getComplaintsStore();
      const currentUser = this.getStored('current_user', null);

      if (userOnly) {
        if (!currentUser || !currentUser.email) {
          list = [];
        } else {
          const meEmail = currentUser.email.trim().toLowerCase();
          list = list.filter(c => (c.reporter_email || '').trim().toLowerCase() === meEmail);
        }
      } else if (urlParams.get('officer_scope') === '1' && currentUser && currentUser.role === 'officer' && currentUser.department) {
        const deptParam = urlParams.get('department') || '';
        if (!(this.DEMO_MODE && deptParam === 'all')) {
          const targetDept = (this.DEMO_MODE && deptParam) ? deptParam : currentUser.department;
          list = list.filter(c => c.department === targetDept);
        }
      } else if (urlParams.get('department') && urlParams.get('department') !== 'all') {
        list = list.filter(c => c.department === urlParams.get('department'));
      }
      if (status) list = list.filter(c => c.status === status);
      if (category) list = list.filter(c => c.category === category);
      if (severity) list = list.filter(c => Number(c.severity) === severity);

      return {
        success: true,
        data: { complaints: list.slice(0, limit), total: list.length }
      };
    }

    // 8. Get Single Complaint (Officer Inspection Modal)
    if (cleanEp === 'get_complaint.php') {
      const id = urlParams.get('id') ? parseInt(urlParams.get('id'), 10) : null;
      const code = (urlParams.get('code') || '').trim().toUpperCase();
      const list = this.getComplaintsStore();
      const c = list.find(item => (code && (item.complaint_code || '').toUpperCase() === code) || (id && Number(item.id) === id));

      if (!c) {
        return { success: false, status: 404, message: 'No complaint found with this tracking code.' };
      }

      return {
        success: true,
        data: {
          complaint: c,
          history: c.timeline || []
        }
      };
    }

    // 9. Get Status / Public Tracking (strict match, never returns [0] on invalid code)
    if (cleanEp === 'get_status.php') {
      const rawCode = (urlParams.get('code') || '').trim();
      if (!rawCode) {
        return { success: false, status: 400, message: 'Please enter a valid complaint tracking code.' };
      }
      const normalized = rawCode.toUpperCase();
      const list = this.getComplaintsStore();
      const c = list.find(item => (item.complaint_code || '').trim().toUpperCase() === normalized);

      if (!c) {
        return { success: false, status: 404, message: 'No complaint found with this tracking code.' };
      }

      const curUser = this.getStored('current_user', null);
      const isReporter = !!(curUser && curUser.email && (c.reporter_email || '').toLowerCase() === curUser.email.toLowerCase());

      return {
        success: true,
        data: {
          complaint_code: c.complaint_code,
          category: c.category,
          title: c.title,
          description: c.description,
          location: { latitude: c.latitude, longitude: c.longitude, address: c.address },
          severity: c.severity,
          priority_score: c.priority_score || 60,
          priority_level: c.priority_level || 'Medium',
          photo_path: c.photo_path || this.categoryDemoPhoto(c.category),
          status: c.status,
          department: c.department || this.categoryDepartment(c.category),
          supporters_count: Number(c.supporters_count || 0),
          citizen_verified: !!c.citizen_verified,
          is_reporter: isReporter,
          associated_route: c.segment_name ? `${c.route_name} (${c.segment_name})` : (c.route_name || null),
          repair_evidence_photo: c.repair_evidence_photo || null,
          repair_notes: c.repair_notes || null,
          recalculated_at: c.recalculated_at || null,
          timeline: c.timeline || [
            { from_status: 'submitted', to_status: c.status, note: 'Status recorded in city ledger.', timestamp: c.created_at }
          ],
          created_at: c.created_at,
          updated_at: c.updated_at || c.created_at
        }
      };
    }

    // 10. Save Complaint (50 m duplicate check + photo resize + single store)
    if (cleanEp === 'save_complaint.php') {
      const b = await this.parseRequestBody(options.body);
      const list = this.getComplaintsStore();
      const category = b.category || 'pothole';
      const latCheck = parseFloat(b.latitude) || 25.5941;
      const lngCheck = parseFloat(b.longitude) || 85.1376;

      if (!b.force_submit || b.force_submit === '0') {
        const dup = list.find(item => {
          if (item.category !== category || item.status === 'fixed' || item.status === 'rejected') return false;
          const R = 6371000, dLat = (item.latitude - latCheck) * Math.PI / 180, dLng = (item.longitude - lngCheck) * Math.PI / 180;
          const a = Math.sin(dLat / 2) ** 2 + Math.cos(latCheck * Math.PI / 180) * Math.cos(item.latitude * Math.PI / 180) * Math.sin(dLng / 2) ** 2;
          return (R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))) <= 50;
        });
        if (dup) {
          return {
            success: false,
            status: 409,
            duplicate: true,
            message: `This looks already reported: ${dup.complaint_code} (${dup.status}). Add your support instead?`,
            data: {
              existing_code: dup.complaint_code,
              existing_title: dup.title,
              existing_status: dup.status,
              supporters_count: Number(dup.supporters_count || 0)
            }
          };
        }
      }
      const severity = Math.max(1, Math.min(5, parseInt(b.severity, 10) || 3));
      const priority = this.computePriority(severity, category);

      // Generate unique complaint code
      let randomCode = '';
      do {
        randomCode = 'SC-2026-' + Math.floor(1000 + Math.random() * 9000);
      } while (list.some(item => (item.complaint_code || '').toUpperCase() === randomCode));

      // Handle uploaded photo (resized data URL preferred)
      let photoPath = null;
      if (b.photo_data_url && String(b.photo_data_url).startsWith('data:image/')) {
        photoPath = b.photo_data_url;
      } else if (b.photo instanceof File && b.photo.size > 0) {
        try {
          photoPath = await this.resizeImageToDataUrl(b.photo, 800, 0.7);
        } catch (err) {
          photoPath = null;
        }
      }
      if (!photoPath) {
        photoPath = this.categoryDemoPhoto(category);
      }

      const lat = parseFloat(b.latitude) || 25.5941;
      const lng = parseFloat(b.longitude) || 85.1376;

      // Detect closest route corridor (within ~500 m) for linkage info
      const routes = this.getStored('routes', this.seed.routes);
      let linkedRouteName = null;
      let minDist = Infinity;
      routes.forEach(r => {
        const d = this.pointToPolylineMeters(lat, lng, r.coordinates);
        if (d < 500 && d < minDist) {
          minDist = d;
          linkedRouteName = r.route_name;
        }
      });

      const currentUser = this.getStored('current_user', null);
      const now = this.localNowStamp();
      const newC = {
        id: this.getNextComplaintId(list),
        complaint_code: randomCode,
        category,
        title: String(b.title || 'Reported Civic Issue').trim(),
        description: String(b.description || 'Observed hazard affecting commute.').trim(),
        latitude: lat,
        longitude: lng,
        address: String(b.address || 'Patna, Bihar').trim(),
        severity,
        priority_score: priority.score,
        priority_level: priority.level,
        status: 'pending',
        department: this.categoryDepartment(category),
        photo_path: photoPath,
        assigned_officer: 'Unassigned',
        reporter_name: currentUser ? currentUser.name : 'Guest Reporter',
        reporter_email: currentUser ? currentUser.email.trim().toLowerCase() : '',
        route_name: linkedRouteName,
        segment_name: linkedRouteName ? `${linkedRouteName} Corridor` : null,
        created_at: now,
        updated_at: now,
        timeline: [
          { from_status: 'submitted', to_status: 'pending', note: 'Complaint logged via citizen portal.', timestamp: now }
        ]
      };

      list.unshift(newC);
      const saved = this.setStored('complaints', list);
      if (!saved && photoPath.startsWith('data:image/')) {
        // Retry without oversized image so complaint itself is never lost
        newC.photo_path = this.categoryDemoPhoto(category);
        this.setStored('complaints', list);
      }

      return {
        success: true,
        message: 'Complaint successfully registered! Tracking ID: ' + randomCode,
        data: {
          complaint_id: newC.id,
          complaint_code: randomCode,
          category,
          severity,
          priority_score: priority.score,
          priority_level: priority.level,
          department: newC.department,
          photo_path: newC.photo_path
        }
      };
    }

    // 11. Update Status (Officer Console: single source of truth + category-specific recalculation ONLY on 'fixed')
    if (cleanEp === 'update_status.php') {
      const b = await this.parseRequestBody(options.body);
      const cId = b.complaint_id ? parseInt(b.complaint_id, 10) : null;
      const cCode = String(b.complaint_code || '').trim().toUpperCase();
      const newStatus = String(b.status || '').trim();
      const note = String(b.note || 'Status updated by municipal verification officer.').trim();

      const validStatuses = ['pending', 'in_progress', 'fixed', 'rejected'];
      if (!validStatuses.includes(newStatus)) {
        return { success: false, status: 422, message: 'Invalid status selected.' };
      }

      const list = this.getComplaintsStore();
      const c = list.find(item => (cCode && (item.complaint_code || '').toUpperCase() === cCode) || (cId && Number(item.id) === cId));

      if (!c) {
        return { success: false, status: 404, message: 'Complaint record not found.' };
      }

      const currentUser = this.getStored('current_user', null);
      const isDemoOfficerAll = this.DEMO_MODE && currentUser && (currentUser.email || '').toLowerCase() === 'officer@safecity.org' && (b.demo_all_departments === '1' || b.demo_all_departments === true);
      if (currentUser && currentUser.role === 'officer' && !isDemoOfficerAll && currentUser.department && c.department !== currentUser.department) {
        return { success: false, status: 403, message: `Access denied: You can only update complaints in your own department (${currentUser.department}). This complaint belongs to ${c.department}.` };
      }

      const oldStatus = c.status;
      const now = this.localNowStamp();

      // Resize repair evidence photo if uploaded
      let repairPhoto = null;
      if (b.repair_evidence_photo instanceof File && b.repair_evidence_photo.size > 0) {
        try {
          repairPhoto = await this.resizeImageToDataUrl(b.repair_evidence_photo, 800, 0.7);
        } catch (err) {
          repairPhoto = null;
        }
      } else if (typeof b.repair_evidence_photo === 'string' && b.repair_evidence_photo.startsWith('data:image/')) {
        repairPhoto = b.repair_evidence_photo;
      }

      if (!repairPhoto && newStatus === 'fixed' && !c.repair_evidence_photo) {
        repairPhoto = this.categoryRepairPhoto(c.category);
      }

      c.status = newStatus;
      c.repair_notes = note;
      c.updated_at = now;
      if (repairPhoto) {
        c.repair_evidence_photo = repairPhoto;
      }
      if (!Array.isArray(c.timeline)) c.timeline = [];
      c.timeline.push({
        from_status: oldStatus,
        to_status: newStatus,
        note,
        officer_name: (currentUser && currentUser.name) ? currentUser.name : 'Municipal Officer',
        updated_by: (currentUser && currentUser.name) ? currentUser.name : 'Municipal Officer',
        evidence_photo: repairPhoto || undefined,
        timestamp: now
      });

      // Default: no recalculation unless status transitions INTO or OUT OF 'fixed'
      let recalcResult = {
        recalculated: false,
        message: 'Route scores recalculate only when a complaint changes into or out of Fixed.'
      };

      const routes = this.getStored('routes', this.seed.routes);
      const catLabel = c.category.replace(/_/g, ' ');
      const factorKey = (c.category === 'broken_streetlight' || c.category === 'poor_lighting')
        ? 'lighting'
        : (['pothole', 'damaged_footpath', 'waterlogging'].includes(c.category) ? 'road_condition' : 'incident_history');

      // Case A: Transition INTO 'fixed' (ignore saving 'fixed' again when already 'fixed')
      if (oldStatus !== 'fixed' && newStatus === 'fixed') {
        const boost = 10 + (Number(c.severity) || 3) * 3;
        const simpleReason = `Complaint ${c.complaint_code} (${catLabel}) was verified Fixed on this route — its penalty was removed.`;
        let affectedRoutes = [];

        routes.forEach(r => {
          const distMeters = this.pointToPolylineMeters(Number(c.latitude), Number(c.longitude), r.coordinates);
          if (distMeters <= 300 && r.factors && r.factors[factorKey]) {
            const oldFactor = Number(r.factors[factorKey].score) || 60;
            const newFactor = Math.min(95, Math.round((oldFactor + boost) * 10) / 10);
            const appliedDelta = Math.round((newFactor - oldFactor) * 10) / 10;

            if (!Array.isArray(r.recalculation_notices)) r.recalculation_notices = [];
            // Remove any prior notice for the same complaint before adding fresh one
            r.recalculation_notices = r.recalculation_notices.filter(n => n.complaint_code !== c.complaint_code);

            if (appliedDelta > 0) {
              r.factors[factorKey].score = newFactor;
              r.safety_score = this.getWeightedScore(r.factors);
              r.factors[factorKey].desc = simpleReason;
            }

            r.recalculation_notices.unshift({
              complaint_code: c.complaint_code,
              factor: factorKey,
              applied_delta: appliedDelta,
              timestamp: now,
              reason: simpleReason
            });

            affectedRoutes.push({ route_name: r.route_name, factor: factorKey, reason: simpleReason });
          }
        });

        c.recalculated_at = now;
        this.setStored('routes', routes);
        recalcResult = {
          recalculated: true,
          affected_routes: affectedRoutes,
          reason: simpleReason
        };
      } else if (oldStatus === 'fixed' && newStatus !== 'fixed') {
        // Case B: Reopened from 'fixed' back to pending/in_progress/rejected — undo notice & score boost
        let changedAny = false;
        routes.forEach(r => {
          if (!Array.isArray(r.recalculation_notices)) return;
          const idx = r.recalculation_notices.findIndex(n => n.complaint_code === c.complaint_code);
          if (idx !== -1) {
            const notice = r.recalculation_notices[idx];
            const delta = Number(notice.applied_delta) || 0;
            if (delta > 0 && r.factors && r.factors[notice.factor]) {
              r.factors[notice.factor].score = Math.max(10, Math.round((Number(r.factors[notice.factor].score) - delta) * 10) / 10);
              r.safety_score = this.getWeightedScore(r.factors);
            }
            r.recalculation_notices.splice(idx, 1);
            changedAny = true;
          }
        });
        c.recalculated_at = null;
        if (changedAny) {
          this.setStored('routes', routes);
        }
        recalcResult = {
          recalculated: false,
          message: `Complaint ${c.complaint_code} reopened — repair notice removed and live route penalty restored.`
        };
      }

      const saved = this.setStored('complaints', list);
      if (!saved && repairPhoto && repairPhoto.startsWith('data:image/')) {
        c.repair_evidence_photo = this.categoryRepairPhoto(c.category);
        this.setStored('complaints', list);
      }

      return {
        success: true,
        message: newStatus === 'fixed'
          ? `Complaint ${c.complaint_code} marked as Fixed!`
          : `Complaint ${c.complaint_code} updated to ${newStatus.replace('_', ' ')}.`,
        data: {
          complaint_id: c.id,
          complaint_code: c.complaint_code,
          old_status: oldStatus,
          new_status: newStatus,
          repair_evidence_photo: c.repair_evidence_photo || null,
          recalculation: recalcResult
        }
      };
    }

    // 12. Safe Places (Patna seed directory)
    if (cleanEp === 'get_places.php') {
      const type = urlParams.get('type') || 'all';
      let places = this.clone(this.seed.places);
      if (type && type !== 'all') {
        places = places.filter(p => p.type === type);
      }
      return { success: true, data: { places, total: places.length } };
    }

    // 13. Road Ratings (read + save in localStorage for static mode route scoring!)
    if (cleanEp === 'get_ratings.php') {
      const reviews = this.getStored('ratings', this.seed.ratings);
      const total = reviews.length;
      const avg = key => total > 0
        ? Math.round((reviews.reduce((sum, r) => sum + (Number(r[key]) || 0), 0) / total) * 10) / 10
        : 0;
      return {
        success: true,
        data: {
          stats: {
            total_reviews: total,
            avg_rating: avg('rating'),
            avg_lighting: avg('lighting_rating'),
            avg_pavement: avg('pavement_rating')
          },
          reviews
        }
      };
    }

    if (cleanEp === 'save_rating.php') {
      const b = await this.parseRequestBody(options.body);
      const currentUser = this.getStored('current_user', null);
      const reviews = this.getStored('ratings', this.seed.ratings);
      const lighting = parseInt(b.lighting_rating, 10);
      const pavement = parseInt(b.pavement_rating, 10);
      const footfall = parseInt(b.footfall_rating, 10);
      const overall = parseInt(b.rating, 10);
      if (!(overall >= 1 && overall <= 5)) {
        return { success: false, message: 'Please select an overall rating (1–5 stars).' };
      }
      if (!(lighting >= 1 && lighting <= 5) || !(pavement >= 1 && pavement <= 5) || !(footfall >= 1 && footfall <= 5)) {
        return { success: false, message: 'Please rate Lighting, Pavement, and Crowd / footfall (1–5).' };
      }
      const nextId = reviews.reduce((m, r) => Math.max(m, r.id || 0), 0) + 1;
      const newRating = {
        id: nextId,
        road_name: String(b.road_name || 'Rated Corridor').trim(),
        latitude: parseFloat(b.latitude) || 25.5941,
        longitude: parseFloat(b.longitude) || 85.1376,
        rating: overall,
        lighting_rating: lighting,
        pavement_rating: pavement,
        footfall_rating: footfall,
        review: String(b.review || '').trim(),
        reviewer_name: currentUser ? currentUser.name : 'Citizen Reviewer',
        created_at: this.localNowStamp()
      };
      reviews.unshift(newRating);
      this.setStored('ratings', reviews);
      return {
        success: true,
        message: `Thank you! Your rating for "${newRating.road_name}" has been added to safety scoring.`,
        data: { id: nextId, footfall_rating: footfall }
      };
    }

    // 13b. Safe Journey Companion (static localStorage fallback: safecity_journeys)
    if (cleanEp === 'save_journey.php') {
      const b = await this.parseRequestBody(options.body);
      const currentUser = this.getStored('current_user', null);
      const journeys = this.getStored('journeys', []);
      const nextId = journeys.reduce((m, j) => Math.max(m, Number(j.id) || 0), 0) + 1;

      const bytes = new Uint8Array(16);
      if (window.crypto && window.crypto.getRandomValues) {
        window.crypto.getRandomValues(bytes);
      } else {
        for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
      }
      const shareToken = Array.from(bytes).map(x => x.toString(16).padStart(2, '0')).join('');

      let journeyCode = '';
      do {
        const rand = Math.floor(1000 + Math.random() * 9000);
        const cand = `JR-2026-${rand}`;
        if (!journeys.some(j => j.journey_code === cand)) journeyCode = cand;
      } while (!journeyCode);

      const nowDate = new Date();
      const pad = n => String(n).padStart(2, '0');
      const toStamp = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
      const startedAt = toStamp(nowDate);
      const expiresAt = toStamp(new Date(nowDate.getTime() + 6 * 3600 * 1000));

      const travelerName = currentUser && currentUser.name ? String(currentUser.name).split(' ')[0] : 'Traveler';
      const rec = {
        id: nextId,
        journey_code: journeyCode,
        share_token: shareToken,
        share_url: `shared-journey.html?token=${shareToken}`,
        traveler_name: travelerName,
        start_location: String(b.start_location || 'Current Location').trim(),
        destination_location: String(b.destination_location || 'Destination Point').trim(),
        selected_route: String(b.selected_route || 'Route A').trim(),
        route_safety_score: Number(parseFloat(b.route_safety_score) || 80),
        status: 'active',
        started_at: startedAt,
        expires_at: expiresAt,
        ended_at: null,
        revoked: false
      };
      journeys.unshift(rec);
      this.setStored('journeys', journeys);

      return {
        success: true,
        message: 'Safe Journey monitoring started successfully.',
        data: {
          journey_id: rec.id,
          journey_code: rec.journey_code,
          traveler_name: rec.traveler_name,
          start_location: rec.start_location,
          destination: rec.destination_location,
          destination_location: rec.destination_location,
          selected_route: rec.selected_route,
          route_score: rec.route_safety_score,
          route_safety_score: rec.route_safety_score,
          share_token: rec.share_token,
          share_url: rec.share_url,
          expires_at: rec.expires_at,
          started_at: rec.started_at,
          is_demo_mode: true
        }
      };
    }

    if (cleanEp === 'get_shared_journey.php') {
      const q = endpoint.includes('?') ? new URLSearchParams(endpoint.split('?')[1]) : new URLSearchParams();
      const token = String(q.get('token') || '').trim();
      const journeys = this.getStored('journeys', []);
      const j = journeys.find(item => item.share_token === token);
      if (!j || j.revoked) {
        return { success: false, message: 'This journey link is invalid, revoked or expired.' };
      }
      const parseLocal = s => {
        const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/);
        if (!m) return null;
        return new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
      };
      const exp = parseLocal(j.expires_at);
      if (exp && Date.now() > exp.getTime()) {
        return { success: false, message: 'This journey link is invalid, revoked or expired.' };
      }
      const startDt = parseLocal(j.started_at) || new Date();
      const endDt = j.ended_at ? (parseLocal(j.ended_at) || new Date()) : new Date();
      const elapsedMinutes = Math.max(0, Math.round((endDt.getTime() - startDt.getTime()) / 60000));
      return {
        success: true,
        message: 'Journey status verified.',
        data: {
          journey_code: j.journey_code,
          traveler_name: j.traveler_name || 'Traveler',
          start_location: j.start_location || 'Origin',
          destination_location: j.destination_location || 'Destination',
          selected_route: j.selected_route || 'Route A',
          route_safety_score: Number(j.route_safety_score) || 0,
          status: j.status || 'active',
          started_at: j.started_at,
          ended_at: j.ended_at || null,
          elapsed_minutes: elapsedMinutes,
          expires_at: j.expires_at,
          last_lat: j.last_lat !== undefined ? j.last_lat : null,
          last_lng: j.last_lng !== undefined ? j.last_lng : null,
          last_update: j.last_update || null,
          is_demo_mode: true,
          disclaimer: 'Demo mode: live sharing across devices works with the PHP backend.'
        }
      };
    }

    if (cleanEp === 'update_journey.php') {
      const b = await this.parseRequestBody(options.body);
      const jid = parseInt(b.journey_id, 10);
      const journeys = this.getStored('journeys', []);
      const idx = journeys.findIndex(item => Number(item.id) === jid);
      if (idx === -1) return { success: false, message: 'Journey record not found.' };
      const now = this.localNowStamp();
      if (b.last_lat !== undefined && b.last_lng !== undefined && (!b.status || b.status === 'active')) {
        journeys[idx].last_lat = parseFloat(b.last_lat);
        journeys[idx].last_lng = parseFloat(b.last_lng);
        journeys[idx].last_update = now;
        this.setStored('journeys', journeys);
        return { success: true, message: 'Location updated.', data: { journey_id: jid, last_lat: journeys[idx].last_lat, last_lng: journeys[idx].last_lng, last_update: now } };
      }
      const status = String(b.status || 'completed');
      const endedAt = (status === 'completed' || status === 'cancelled') ? now : null;
      journeys[idx].status = status;
      journeys[idx].ended_at = endedAt;
      this.setStored('journeys', journeys);
      return {
        success: true,
        message: `Journey marked as ${status}. Travel safe!`,
        data: { journey_id: jid, status, ended_at: endedAt }
      };
    }

    // 13c. Support Existing Duplicate Complaint (max 1 per user email)
    if (cleanEp === 'support_complaint.php') {
      const b = await this.parseRequestBody(options.body);
      const curUser = this.getStored('current_user', null);
      if (!curUser || !curUser.email) return { success: false, status: 401, message: 'Please log in to support a complaint.' };
      const code = String(b.complaint_code || '').trim().toUpperCase();
      const list = this.getComplaintsStore();
      const c = list.find(item => (item.complaint_code || '').toUpperCase() === code);
      if (!c) return { success: false, status: 404, message: 'Complaint not found.' };
      if (!Array.isArray(c.supporters)) c.supporters = [];
      const em = curUser.email.toLowerCase();
      if (c.supporters.includes(em)) return { success: false, status: 409, message: 'You have already supported this complaint.' };
      c.supporters.push(em);
      c.supporters_count = Number(c.supporters_count || 0) + 1;
      c.priority_score = Math.min(100, Number(c.priority_score || 50) + 1);
      this.setStored('complaints', list);
      return { success: true, message: `Added your support to ${c.complaint_code} (${c.supporters_count} supporters).`, data: { complaint_code: c.complaint_code, supporters_count: c.supporters_count, priority_score: c.priority_score } };
    }

    // 13d. Citizen Confirmation of Fix (only original reporter matched by email)
    if (cleanEp === 'confirm_fix.php') {
      const b = await this.parseRequestBody(options.body);
      const curUser = this.getStored('current_user', null);
      if (!curUser || !curUser.email) return { success: false, status: 401, message: 'Please log in to confirm a fix.' };
      const code = String(b.complaint_code || '').trim().toUpperCase();
      const confirmed = b.confirmed === true || b.confirmed === 'true' || b.confirmed === '1';
      const list = this.getComplaintsStore();
      const c = list.find(item => (item.complaint_code || '').toUpperCase() === code);
      if (!c) return { success: false, status: 404, message: 'Complaint not found.' };
      if ((c.reporter_email || '').toLowerCase() !== curUser.email.toLowerCase()) {
        return { success: false, status: 403, message: 'Only the original reporter can confirm or reopen this fix.' };
      }
      const now = this.localNowStamp();
      if (!Array.isArray(c.timeline)) c.timeline = [];
      if (confirmed) {
        c.citizen_verified = true;
        c.updated_at = now;
        c.timeline.push({ from_status: 'fixed', to_status: 'fixed', note: 'Fix confirmed by original reporter (Citizen verified).', updated_by: curUser.name, timestamp: now });
        this.setStored('complaints', list);
        return { success: true, message: 'Thank you! Marked as Citizen verified.', data: { status: 'fixed', citizen_verified: true } };
      }
      c.status = 'in_progress';
      c.citizen_verified = false;
      c.updated_at = now;
      c.timeline.push({ from_status: 'fixed', to_status: 'in_progress', note: 'Reopened by citizen — issue still not fixed.', updated_by: curUser.name, timestamp: now });
      this.setStored('complaints', list);
      return { success: true, message: 'Complaint reopened to In Progress and route penalty restored.', data: { status: 'in_progress', citizen_verified: false } };
    }

    if (cleanEp === 'revoke_journey_share.php') {
      const b = await this.parseRequestBody(options.body);
      const jid = parseInt(b.journey_id, 10);
      const journeys = this.getStored('journeys', []);
      const idx = journeys.findIndex(item => Number(item.id) === jid);
      if (idx === -1) return { success: false, message: 'Journey record not found.' };
      journeys[idx].revoked = true;
      this.setStored('journeys', journeys);
      return { success: true, message: 'Public journey sharing link has been permanently revoked.', data: {} };
    }

    // 14. SOS Alert Logging
    if (cleanEp === 'save_sos.php') {
      const b = await this.parseRequestBody(options.body);
      const alerts = this.getStored('sos_alerts', []);
      const alertId = alerts.length + 1;
      const now = this.localNowStamp();
      alerts.unshift({
        alert_id: alertId,
        status: b.status || 'triggered',
        latitude: b.latitude || null,
        longitude: b.longitude || null,
        timestamp: now
      });
      this.setStored('sos_alerts', alerts.slice(0, 20));
      return {
        success: true,
        message: b.status === 'cancelled'
          ? 'SOS alert cancelled.'
          : 'Alert ready — tap SMS/WhatsApp to send your live location.',
        data: { alert_id: alertId, timestamp: now }
      };
    }

    // 15. AI Assist (calls optional serverless AI_PROXY_URL if set; else offline rule engine)
    if (cleanEp === 'ai_assist.php') {
      const b = await this.parseRequestBody(options.body);
      if (this.AI_PROXY_URL) {
        try {
          const payload = { description: String(b.description || '') };
          if (b.photo instanceof File && b.photo.size <= 3 * 1024 * 1024) {
            const dataUrl = await this.resizeImageToDataUrl(b.photo, 800, 0.72);
            const m = dataUrl.match(/^data:(image\/[^;]+);base64,(.+)$/);
            if (m) { payload.mime_type = m[1]; payload.photo_base64 = m[2]; }
          }
          const pr = await fetch(this.AI_PROXY_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
          });
          if (pr.ok) {
            const pj = await pr.json();
            if (pj && pj.success && pj.data) return pj;
          }
        } catch (proxyErr) {
          console.warn('AI proxy fallback to rule engine:', proxyErr);
        }
      }
      const text = String(b.description || '').toLowerCase();
      let category = 'other';
      let severity = 3;
      let title = 'Civic infrastructure issue requiring attention';

      if (text.includes('light') || text.includes('dark') || text.includes('lamp')) {
        category = 'broken_streetlight';
        severity = 4;
        title = 'Non-functional streetlight causing dark stretch';
      } else if (text.includes('pothole') || text.includes('crater') || text.includes('road')) {
        category = 'pothole';
        severity = 4;
        title = 'Hazardous pothole damaging roadway surface';
      } else if (text.includes('drain') || text.includes('manhole') || text.includes('open')) {
        category = 'drainage';
        severity = 5;
        title = 'Open drainage chamber / manhole safety hazard';
      } else if (text.includes('water') || text.includes('flood')) {
        category = 'waterlogging';
        severity = 3;
        title = 'Waterlogging obstructing road movement';
      } else if (text.includes('garbage') || text.includes('trash') || text.includes('waste')) {
        category = 'garbage';
        severity = 2;
        title = 'Garbage accumulation obstructing pedestrian path';
      } else if (text.includes('footpath') || text.includes('sidewalk') || text.includes('paver')) {
        category = 'damaged_footpath';
        severity = 3;
        title = 'Damaged footpath posing pedestrian trip risk';
      }

      return {
        success: true,
        data: {
          is_ai_model: false,
          suggested_category: category,
          suggested_severity: severity,
          suggested_title: title,
          refined_description: b.description || 'Infrastructure defect reported by citizen for municipal review.',
          explanation: 'Analyzed locally using SafeCity rule-based civic keyword heuristics (no external AI API configured).'
        }
      };
    }

    return { success: true, message: 'Operation successful', data: {} };
  },

  // Backward-compatibility alias
  getAllComplaintsMerged() {
    return this.getComplaintsStore();
  },

  get(endpoint, params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const fullUrl = queryString ? `${endpoint}?${queryString}` : endpoint;
    return this.request(fullUrl, { method: 'GET' });
  },

  post(endpoint, body = {}) {
    return this.request(endpoint, {
      method: 'POST',
      body: (body instanceof FormData) ? body : JSON.stringify(body)
    });
  }
};

// Auto-check DATA_VERSION on script load so stale demo state resets cleanly
API.initVersionCheck();
