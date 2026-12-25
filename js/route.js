/**
 * SafeCity AI - Live Navigation, Real Geocoding & Unbiased SafeRoute Engine
 * Connects OpenStreetMap Nominatim, OSRM (Open Source Routing Machine),
 * and transparent 7-factor scoring using real nearby complaints, safe places,
 * and road ratings — with ZERO bias toward route order.
 */

let routeMap = null;
let polylineRouteA = null;
let polylineRouteB = null;
let startMarker = null;
let endMarker = null;
let complaintMarkers = [];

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

// Default coordinates state: Patna, Bihar
let originCoords = { lat: 25.6022, lng: 85.1376, label: 'Patna Junction' };
let destCoords = { lat: 25.6196, lng: 85.1446, label: 'Gandhi Maidan, Patna' };
let isMapPickMode = null; // 'origin' or 'destination'

document.addEventListener('DOMContentLoaded', () => {
  // Check URL parameters for direct routing to safe places or custom destinations
  const urlParams = new URLSearchParams(window.location.search);
  const destLat = parseFloat(urlParams.get('dest_lat'));
  const destLng = parseFloat(urlParams.get('dest_lng'));
  const destName = urlParams.get('dest');

  const originLat = parseFloat(urlParams.get('origin_lat'));
  const originLng = parseFloat(urlParams.get('origin_lng'));
  const originName = urlParams.get('origin');

  if (!isNaN(destLat) && !isNaN(destLng)) {
    destCoords = {
      lat: destLat,
      lng: destLng,
      label: destName || 'Selected Safe Destination'
    };
    const destInput = document.getElementById('route-destination');
    if (destInput) destInput.value = destCoords.label;

    if (!isNaN(originLat) && !isNaN(originLng)) {
      originCoords = {
        lat: originLat,
        lng: originLng,
        label: originName || 'Starting Location'
      };
      const origInput = document.getElementById('route-origin');
      if (origInput) origInput.value = originCoords.label;
    } else {
      originCoords = {
        lat: destLat - 0.012,
        lng: destLng - 0.014,
        label: 'Current Commuter Origin'
      };
      const origInput = document.getElementById('route-origin');
      if (origInput) origInput.value = originCoords.label;
    }
  }

  initRouteMap();
  initAutocomplete('route-origin', 'origin-autocomplete', (item) => {
    originCoords = { lat: parseFloat(item.lat), lng: parseFloat(item.lon), label: item.display_name };
    document.getElementById('route-origin').value = item.display_name;
    updateWaypointsOnMap();
  });

  initAutocomplete('route-destination', 'dest-autocomplete', (item) => {
    destCoords = { lat: parseFloat(item.lat), lng: parseFloat(item.lon), label: item.display_name };
    document.getElementById('route-destination').value = item.display_name;
    updateWaypointsOnMap();
  });

  initFormEvents();
  fetchAndCompareRoutes();
});

function initRouteMap() {
  const mapEl = document.getElementById('route-map');
  if (!mapEl) return;

  routeMap = SafeMap.create('route-map', [25.6109, 85.1340], 13);

  routeMap.on('click', async (e) => {
    if (isMapPickMode === 'origin') {
      originCoords = { lat: e.latlng.lat, lng: e.latlng.lng, label: `${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)}` };
      document.getElementById('route-origin').value = `GPS: ${originCoords.lat.toFixed(4)}, ${originCoords.lng.toFixed(4)}`;
      reverseGeocode(originCoords.lat, originCoords.lng, 'route-origin');
      isMapPickMode = null;
      document.body.style.cursor = 'default';
      SafeCity.showToast('Starting location set from map.', 'info');
      updateWaypointsOnMap();
    } else if (isMapPickMode === 'destination') {
      destCoords = { lat: e.latlng.lat, lng: e.latlng.lng, label: `${e.latlng.lat.toFixed(5)}, ${e.latlng.lng.toFixed(5)}` };
      document.getElementById('route-destination').value = `GPS: ${destCoords.lat.toFixed(4)}, ${destCoords.lng.toFixed(4)}`;
      reverseGeocode(destCoords.lat, destCoords.lng, 'route-destination');
      isMapPickMode = null;
      document.body.style.cursor = 'default';
      SafeCity.showToast('Destination point set from map.', 'info');
      updateWaypointsOnMap();
    }
  });

  updateWaypointsOnMap();
}

function updateWaypointsOnMap() {
  if (!routeMap) return;

  if (startMarker) startMarker.remove();
  if (endMarker) endMarker.remove();

  if (originCoords) {
    const iconStart = SafeMap.createMarkerIcon('#10b981', 'fa-location-crosshairs');
    startMarker = L.marker([originCoords.lat, originCoords.lng], { icon: iconStart, draggable: true })
      .addTo(routeMap)
      .bindPopup(`<strong>Starting Point:</strong><br>${safeEscape(originCoords.label)}`);

    startMarker.on('dragend', (e) => {
      const pos = e.target.getLatLng();
      originCoords.lat = pos.lat;
      originCoords.lng = pos.lng;
      reverseGeocode(pos.lat, pos.lng, 'route-origin');
    });
  }

  if (destCoords) {
    const iconEnd = SafeMap.createMarkerIcon('#06b6d4', 'fa-flag-checkered');
    endMarker = L.marker([destCoords.lat, destCoords.lng], { icon: iconEnd, draggable: true })
      .addTo(routeMap)
      .bindPopup(`<strong>Destination:</strong><br>${safeEscape(destCoords.label)}`);

    endMarker.on('dragend', (e) => {
      const pos = e.target.getLatLng();
      destCoords.lat = pos.lat;
      destCoords.lng = pos.lng;
      reverseGeocode(pos.lat, pos.lng, 'route-destination');
    });
  }
}

// Live Nominatim Address Autocomplete
function initAutocomplete(inputId, dropdownId, onSelect) {
  const input = document.getElementById(inputId);
  const dropdown = document.getElementById(dropdownId);
  if (!input || !dropdown) return;

  let debounceTimer = null;

  input.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    const query = input.value.trim();

    if (query.length < 3) {
      dropdown.style.display = 'none';
      return;
    }

    debounceTimer = setTimeout(async () => {
      try {
        const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5&addressdetails=1`;
        const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
        if (!res.ok) throw new Error('Geocoding rate limit');
        const items = await res.json();

        if (items.length === 0) {
          dropdown.innerHTML = '<div style="padding: 0.75rem 1rem; color: var(--text-muted); font-size: 0.85rem;">No matching city addresses found</div>';
          dropdown.style.display = 'block';
          return;
        }

        dropdown.innerHTML = items.map(item => `
          <div class="autocomplete-item" data-lat="${item.lat}" data-lon="${item.lon}">
            <i class="fa-solid fa-map-pin" style="color: var(--accent-cyan); font-size: 0.9rem;"></i>
            <span style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">${safeEscape(item.display_name)}</span>
          </div>
        `).join('');

        dropdown.style.display = 'block';

        dropdown.querySelectorAll('.autocomplete-item').forEach((el, idx) => {
          el.addEventListener('click', () => {
            onSelect(items[idx]);
            dropdown.style.display = 'none';
          });
        });

      } catch (e) {
        dropdown.style.display = 'none';
      }
    }, 350);
  });

  document.addEventListener('click', (e) => {
    if (!input.contains(e.target) && !dropdown.contains(e.target)) {
      dropdown.style.display = 'none';
    }
  });
}

async function reverseGeocode(lat, lng, targetInputId) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;
    const res = await fetch(url);
    if (!res.ok) return;
    const data = await res.json();
    if (data && data.display_name) {
      const input = document.getElementById(targetInputId);
      if (input) input.value = data.display_name;
    }
  } catch (e) {}
}

function initFormEvents() {
  const form = document.getElementById('route-search-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      fetchAndCompareRoutes();
    });
  }

  const locBtn = document.getElementById('btn-route-curr-loc');
  if (locBtn) {
    locBtn.addEventListener('click', async () => {
      locBtn.disabled = true;
      locBtn.innerHTML = '<span class="spinner" style="width:12px; height:12px;"></span> Locating...';
      try {
        const pos = await SafeMap.getUserLocation();
        originCoords = { lat: pos.lat, lng: pos.lng, label: 'Your Current Location' };
        document.getElementById('route-origin').value = 'Current Location';
        reverseGeocode(pos.lat, pos.lng, 'route-origin');
        updateWaypointsOnMap();
        routeMap.setView([pos.lat, pos.lng], 14);
        SafeCity.showToast('Current GPS coordinates acquired!', 'success');
      } catch (err) {
        SafeCity.showToast(err.message || 'GPS permission not granted.', 'error');
      } finally {
        locBtn.disabled = false;
        locBtn.innerHTML = '<i class="fa-solid fa-location-crosshairs"></i> GPS';
      }
    });
  }

  const pickOriginBtn = document.getElementById('btn-pick-origin-map');
  if (pickOriginBtn) {
    pickOriginBtn.addEventListener('click', () => {
      isMapPickMode = 'origin';
      document.body.style.cursor = 'crosshair';
      SafeCity.showToast('Click anywhere on the map to set starting point.', 'info');
    });
  }

  const pickDestBtn = document.getElementById('btn-pick-dest-map');
  if (pickDestBtn) {
    pickDestBtn.addEventListener('click', () => {
      isMapPickMode = 'destination';
      document.body.style.cursor = 'crosshair';
      SafeCity.showToast('Click anywhere on the map to set destination.', 'info');
    });
  }
}

// Fetch live OSRM routes (with fallback to Patna seed corridors) and score them WITHOUT bias
async function fetchAndCompareRoutes() {
  const compareBtn = document.getElementById('btn-compare');
  const statusBadge = document.getElementById('routing-status-badge');

  if (compareBtn) {
    compareBtn.disabled = true;
    compareBtn.innerHTML = '<span class="spinner" style="width:16px; height:16px;"></span> Evaluating Live Routes...';
  }

  let liveRoutes = null;

  if (originCoords && destCoords && typeof fetch !== 'undefined') {
    try {
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${originCoords.lng},${originCoords.lat};${destCoords.lng},${destCoords.lat}?overview=full&geometries=geojson&alternatives=true&steps=true`;
      const osrmRes = await fetch(osrmUrl, { signal: AbortSignal.timeout(5000) });
      if (osrmRes.ok) {
        const osrmData = await osrmRes.json();
        if (osrmData.routes && osrmData.routes.length > 0) {
          liveRoutes = await processOsrmRoutes(osrmData.routes);
          if (statusBadge) {
            statusBadge.innerHTML = '<span class="pulse-dot"></span> Live OSRM Routing Active';
            statusBadge.style.color = '#34d399';
          }
        }
      }
    } catch (e) {
      console.info('Live OSRM query unavailable, scoring Patna local corridors:', e);
    }
  }

  try {
    if (liveRoutes && liveRoutes.length > 0) {
      renderRouteMap(liveRoutes);
      renderComparisonCards(liveRoutes);
      return;
    }

    // Fallback: score Patna stored corridors with the exact same unbiased engine
    if (statusBadge) {
      statusBadge.innerHTML = '<i class="fa-solid fa-shield-halved"></i> Patna Demonstration Corridors Active';
      statusBadge.style.color = 'var(--accent-cyan-light)';
    }

    const res = await API.get('php/get_routes.php', {
      origin: originCoords ? originCoords.label : 'Patna Junction',
      destination: destCoords ? destCoords.label : 'Gandhi Maidan, Patna'
    });
    const storedRoutes = res.data.routes || [];
    const scoredRoutes = await scoreRoutesUnbiased(storedRoutes.map((r, i) => ({
      route_name: r.route_name || (i === 0 ? 'Route A' : 'Route B'),
      title: r.title || r.route_name,
      summary: r.summary || 'Monitored Patna corridor',
      distance_km: r.distance_km,
      duration_minutes: r.duration_minutes,
      coordinates: r.coordinates,
      recalculation_notices: r.recalculation_notices || []
    })));

    renderRouteMap(scoredRoutes);
    renderComparisonCards(scoredRoutes);

  } catch (err) {
    console.error('Route evaluation error:', err);
    SafeCity.showToast('Route evaluation error: ' + err.message, 'error');
  } finally {
    if (compareBtn) {
      compareBtn.disabled = false;
      compareBtn.innerHTML = '<i class="fa-solid fa-code-compare"></i> Compare Route Safety';
    }
  }
}

// Convert OSRM GeoJSON routes into unbiased 7-factor SafeCity routes.
// If OSRM returns only 1 route, request a real road alternative via a perpendicular via-point
// (~650 m to each side of the midpoint). Never fabricate synthetic coordinates.
async function processOsrmRoutes(osrmRoutes) {
  const candidates = osrmRoutes.slice(0, 2).map((r, idx) => ({
    route_name: idx === 0 ? 'Route A' : 'Route B',
    title: idx === 0 ? 'Corridor A (OSRM Live Path)' : 'Corridor B (Alternate Live Path)',
    summary: `Live road path (${roundNum(r.distance / 1000, 2)} km, ~${Math.ceil(r.duration / 60)} mins)`,
    distance_km: roundNum(r.distance / 1000, 2),
    duration_minutes: Math.ceil(r.duration / 60),
    coordinates: r.geometry.coordinates.map(pt => [pt[1], pt[0]])
  }));

  if (candidates.length === 1 && originCoords && destCoords) {
    const base = candidates[0];
    const alt = await fetchRealOsrmViaAlternative(base, originCoords, destCoords);
    if (alt) {
      candidates.push(alt);
    }
  }

  return scoreRoutesUnbiased(candidates);
}

// Compute a perpendicular point ~offsetMeters away from midpoint of a route segment
function computePerpendicularVia(p1, p2, offsetMeters) {
  const midLat = (p1.lat + p2.lat) / 2;
  const midLng = (p1.lng + p2.lng) / 2;
  const cosLat = Math.cos((midLat * Math.PI) / 180);
  const dx = (p2.lng - p1.lng) * cosLat * 111320;
  const dy = (p2.lat - p1.lat) * 110540;
  const len = Math.hypot(dx, dy);
  if (len < 10) return null;

  // Unit perpendicular vector (-dy, dx) / len
  const px = (-dy / len) * offsetMeters;
  const py = (dx / len) * offsetMeters;
  return {
    lat: midLat + py / 110540,
    lng: midLng + px / (cosLat * 111320)
  };
}

// Determine whether two real OSRM routes are meaningfully distinct road paths
function isDistinctRoute(candidateCoords, baseCoords, candidateDistKm, baseDistKm) {
  if (!Array.isArray(candidateCoords) || candidateCoords.length < 3) return false;
  // Sample midpoint and quartiles against the primary polyline
  const probes = [0.25, 0.5, 0.75].map(frac => candidateCoords[Math.floor((candidateCoords.length - 1) * frac)]);
  const maxSeparation = Math.max(...probes.map(pt => API.pointToPolylineMeters(pt[0], pt[1], baseCoords)));
  if (maxSeparation >= 120) return true;
  return Math.abs(candidateDistKm - baseDistKm) > 0.25;
}

// Request a genuine alternative road route via OSRM using side via-points (~650 m left/right)
async function fetchRealOsrmViaAlternative(baseCandidate, origin, dest) {
  const coords = baseCandidate.coordinates;
  const midPt = coords.length >= 3
    ? { lat: coords[Math.floor(coords.length / 2)][0], lng: coords[Math.floor(coords.length / 2)][1] }
    : { lat: (origin.lat + dest.lat) / 2, lng: (origin.lng + dest.lng) / 2 };

  // Offset perpendicular to origin->dest centered around the route midpoint
  const baseOffset = computePerpendicularVia(origin, dest, 650);
  if (!baseOffset) return null;
  const deltaLat = baseOffset.lat - (origin.lat + dest.lat) / 2;
  const deltaLng = baseOffset.lng - (origin.lng + dest.lng) / 2;

  const viaCandidates = [
    { lat: midPt.lat + deltaLat, lng: midPt.lng + deltaLng },
    { lat: midPt.lat - deltaLat, lng: midPt.lng - deltaLng }
  ];

  for (const via of viaCandidates) {
    try {
      const viaUrl = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${via.lng},${via.lat};${dest.lng},${dest.lat}?overview=full&geometries=geojson&steps=true`;
      const res = await fetch(viaUrl, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) continue;
      const data = await res.json();
      if (!data.routes || !data.routes.length) continue;

      const r = data.routes[0];
      const altCoords = r.geometry.coordinates.map(pt => [pt[1], pt[0]]);
      const altDist = roundNum(r.distance / 1000, 2);
      const altDur = Math.ceil(r.duration / 60);

      // Avoid absurd detours (> 2.5x primary distance) and near-duplicate paths
      if (altDist <= Math.max(baseCandidate.distance_km * 2.5, baseCandidate.distance_km + 3) &&
          isDistinctRoute(altCoords, baseCandidate.coordinates, altDist, baseCandidate.distance_km)) {
        return {
          route_name: 'Route B',
          title: 'Corridor B (OSRM Alternate Path)',
          summary: `Live alternate road path (${altDist} km, ~${altDur} mins)`,
          distance_km: altDist,
          duration_minutes: altDur,
          coordinates: altCoords
        };
      }
    } catch (e) {
      // Try the opposite side or gracefully report single route
    }
  }
  return null;
}

/**
 * Unbiased 7-Factor Scoring Engine
 * Identical formula and neutral defaults for EVERY route regardless of order.
 */
async function scoreRoutesUnbiased(candidates) {
  let complaints = [];
  let places = [];
  let ratings = [];

  try {
    const [compRes, placeRes, rateRes] = await Promise.all([
      API.get('php/get_complaints.php', { limit: 200 }).catch(() => ({ data: { complaints: [] } })),
      API.get('php/get_places.php', { type: 'all' }).catch(() => ({ data: { places: [] } })),
      API.get('php/get_ratings.php', { limit: 100 }).catch(() => ({ data: { reviews: [] } }))
    ]);
    complaints = (compRes.data && compRes.data.complaints) || [];
    places = (placeRes.data && placeRes.data.places) || [];
    ratings = (rateRes.data && rateRes.data.reviews) || [];
  } catch (e) {}

  // Time factor is IDENTICAL for all routes
  const hour = new Date().getHours();
  const isNight = (hour >= 20 || hour < 5);
  const sharedTimeScore = isNight ? 55 : 85;
  const sharedTimeDesc = isNight
    ? `Nighttime window (${String(hour).padStart(2, '0')}:00) — lower visibility adjustment applied equally to all routes.`
    : `Daytime/evening window (${String(hour).padStart(2, '0')}:00) — applied equally to all routes.`;

  const scored = candidates.map(cand => {
    const coords = cand.coordinates || [];

    // 1. Gather active complaints within ~300 m of this route
    const nearbyActive = [];
    const nearbyFixed = [];
    complaints.forEach(c => {
      if (c.latitude === undefined || c.longitude === undefined) return;
      const dist = API.pointToPolylineMeters(Number(c.latitude), Number(c.longitude), coords);
      if (dist <= 300) {
        if (c.status === 'fixed') {
          nearbyFixed.push(c);
        } else if (c.status !== 'rejected') {
          nearbyActive.push(c);
        }
      }
    });

    // 2. Gather nearby road ratings within ~300 m
    const nearbyRatings = ratings.filter(r => {
      if (r.latitude === undefined || r.longitude === undefined) return false;
      return API.pointToPolylineMeters(Number(r.latitude), Number(r.longitude), coords) <= 300;
    });

    // 3. Gather verified safe places within ~500 m, and find nearest safe place overall
    const validHelpTypes = ['police', 'hospital', 'women_help', 'emergency_kiosk', 'metro'];
    const helpPlaces = places.filter(p => p.latitude !== undefined && p.longitude !== undefined && validHelpTypes.includes(p.type));
    const nearbyHelp = [];
    let nearestPlace = null;
    let nearestDist = Infinity;

    helpPlaces.forEach(p => {
      const d = API.pointToPolylineMeters(Number(p.latitude), Number(p.longitude), coords);
      if (d < nearestDist) {
        nearestDist = d;
        nearestPlace = p;
      }
      if (d <= 500) {
        nearbyHelp.push({ place: p, dist: Math.round(d) });
      }
    });

    // --- Factor: Lighting (20%) ---
    const lightIssues = nearbyActive.filter(c => c.category === 'broken_streetlight' || c.category === 'poor_lighting');
    let lightReportScore = 85;
    lightIssues.forEach(c => {
      const sev = Number(c.severity) || 3;
      lightReportScore -= (10 + sev * 3); // 13..25 penalty per active outage
    });
    lightReportScore = clamp(lightReportScore, 10, 100);

    const lightRatings = nearbyRatings.map(r => Number(r.lighting_rating)).filter(v => v >= 1 && v <= 5);
    let lightingScore = lightReportScore;
    let lightReasonParts = [];
    if (lightIssues.length > 0) {
      lightReasonParts.push(`${lightIssues.length} broken streetlight${lightIssues.length > 1 ? 's' : ''} reported on this route`);
    } else {
      lightReasonParts.push('No active streetlight outages reported within 300 m');
    }
    if (lightRatings.length > 0) {
      const avgLight = lightRatings.reduce((a, b) => a + b, 0) / lightRatings.length;
      const ratingScore = avgLight * 20;
      lightingScore = roundNum(lightReportScore * 0.7 + ratingScore * 0.3, 1);
      lightReasonParts.push(`Lighting rating ${roundNum(avgLight, 1)}/5 (${lightRatings.length} review${lightRatings.length > 1 ? 's' : ''})`);
    }

    // --- Factor: Road Condition (10%) ---
    const roadIssues = nearbyActive.filter(c => ['pothole', 'damaged_footpath', 'waterlogging'].includes(c.category));
    let roadReportScore = 85;
    roadIssues.forEach(c => {
      const sev = Number(c.severity) || 3;
      roadReportScore -= (9 + sev * 3);
    });
    roadReportScore = clamp(roadReportScore, 10, 100);

    const pavementRatings = nearbyRatings.map(r => Number(r.pavement_rating)).filter(v => v >= 1 && v <= 5);
    let roadScore = roadReportScore;
    let roadReasonParts = [];
    if (roadIssues.length > 0) {
      roadReasonParts.push(`${roadIssues.length} pothole/footpath/waterlogging report${roadIssues.length > 1 ? 's' : ''} within 300 m`);
    } else {
      roadReasonParts.push('No active road surface defects reported within 300 m');
    }
    if (pavementRatings.length > 0) {
      const avgPav = pavementRatings.reduce((a, b) => a + b, 0) / pavementRatings.length;
      const pavScore = avgPav * 20;
      roadScore = roundNum(roadReportScore * 0.7 + pavScore * 0.3, 1);
      roadReasonParts.push(`Pavement rating ${roundNum(avgPav, 1)}/5`);
    }

    // --- Factor: Incident History (25%) ---
    let incidentScore = 90;
    let totalSev = 0;
    nearbyActive.forEach(c => {
      const sev = Number(c.severity) || 3;
      totalSev += sev;
      incidentScore -= (4 + sev * 3.5);
    });
    incidentScore = roundNum(clamp(incidentScore, 10, 100), 1);
    const incidentDesc = nearbyActive.length > 0
      ? `${nearbyActive.length} active complaint${nearbyActive.length > 1 ? 's' : ''} (avg severity ${roundNum(totalSev / nearbyActive.length, 1)}/5) within 300 m.`
      : 'No active civic complaints reported within 300 m of this route.';

    // --- Factor: Help Access (15%) ---
    let helpScore = 45;
    let helpDesc = 'No verified safe places found nearby.';
    if (nearestPlace) {
      const distMeters = Math.round(nearestDist);
      const distScore = distMeters <= 200 ? 85 : distMeters <= 500 ? 75 : distMeters <= 1000 ? 60 : distMeters <= 2000 ? 45 : 30;
      helpScore = clamp(Math.max(distScore, 45) + nearbyHelp.length * 8, 25, 100);
      if (nearbyHelp.length > 0) {
        helpDesc = `${nearestPlace.name} ${distMeters} m away (${nearbyHelp.length} verified help point${nearbyHelp.length > 1 ? 's' : ''} within 500 m).`;
      } else {
        helpDesc = `Nearest verified help point: ${nearestPlace.name} (${distMeters} m away).`;
      }
    }

    // --- Factor: Crowd Activity (15%) — neutral 60 when no footfall ratings exist ---
    const footfallRatings = nearbyRatings.map(r => Number(r.footfall_rating || r.crowd_rating)).filter(v => v >= 1 && v <= 5);
    let crowdScore = 60;
    let crowdDesc = 'Neutral baseline (60/100) — no footfall ratings near this route yet.';
    if (footfallRatings.length > 0) {
      const avgFootfall = footfallRatings.reduce((a, b) => a + b, 0) / footfallRatings.length;
      crowdScore = roundNum(avgFootfall * 20, 1);
      crowdDesc = `Footfall rating ${roundNum(avgFootfall, 1)}/5 from ${footfallRatings.length} nearby rating${footfallRatings.length > 1 ? 's' : ''}.`;
    }

    // --- Factor: Community Signal (5%) — neutral 60 when no ratings exist ---
    const starRatings = nearbyRatings.map(r => Number(r.rating)).filter(v => v >= 1 && v <= 5);
    let commScore = 60;
    let commDesc = 'Neutral baseline (60/100) — no community star ratings near this route yet.';
    if (starRatings.length > 0) {
      const avgStar = starRatings.reduce((a, b) => a + b, 0) / starRatings.length;
      commScore = roundNum(avgStar * 20, 1);
      commDesc = `Average ${roundNum(avgStar, 1)}/5 stars from ${starRatings.length} nearby citizen rating${starRatings.length > 1 ? 's' : ''}.`;
    }

    // Exact 7-factor weighted sum
    const safetyScore = roundNum(clamp(
      (lightingScore * 0.20) +
      (crowdScore * 0.15) +
      (incidentScore * 0.25) +
      (helpScore * 0.15) +
      (sharedTimeScore * 0.10) +
      (roadScore * 0.10) +
      (commScore * 0.05),
      0, 100
    ), 1);

    // Build repair notices strictly from live nearby fixed complaints (within 300 m of THIS route).
    // Uses simple wording without stored numbers so notices never contradict live-computed scores.
    const notices = [];
    const seenNoticeCodes = new Set();
    nearbyFixed.forEach(fc => {
      if (fc.recalculated_at && !seenNoticeCodes.has(fc.complaint_code)) {
        seenNoticeCodes.add(fc.complaint_code);
        notices.push({
          complaint_code: fc.complaint_code,
          reason: `Complaint ${fc.complaint_code} (${fc.category.replace(/_/g, ' ')}) was verified Fixed on this route — its penalty was removed.`
        });
      }
    });

    return {
      route_name: cand.route_name,
      title: cand.title,
      summary: cand.summary,
      distance_km: cand.distance_km,
      duration_minutes: cand.duration_minutes,
      safety_score: safetyScore,
      rating_label: safetyScore >= 75 ? 'Favorable Signals' : (safetyScore >= 55 ? 'Moderate Caution' : 'Multiple Active Concerns'),
      rating_badge: safetyScore >= 75 ? 'safe' : (safetyScore >= 55 ? 'caution' : 'warning'),
      coordinates: coords,
      complaints: nearbyActive,
      recalculation_notices: notices,
      is_safer: false,
      factors: {
        lighting: { name: 'Lighting Quality', score: roundNum(lightingScore, 1), weight: '20%', desc: lightReasonParts.join('. ') + '.' },
        crowd: { name: 'Crowd Activity', score: roundNum(crowdScore, 1), weight: '15%', desc: crowdDesc },
        incident_history: { name: 'Incident-History Signal', score: incidentScore, weight: '25%', desc: incidentDesc },
        help_access: { name: 'Proximity to Help Points', score: roundNum(helpScore, 1), weight: '15%', desc: helpDesc },
        time_factor: { name: 'Time-Related Factor', score: sharedTimeScore, weight: '10%', desc: sharedTimeDesc },
        road_condition: { name: 'Road Condition', score: roundNum(roadScore, 1), weight: '10%', desc: roadReasonParts.join('. ') + '.' },
        community_signal: { name: 'Approved Community Reports', score: roundNum(commScore, 1), weight: '5%', desc: commDesc }
      }
    };
  });

  // Mark whichever route genuinely achieved the HIGHEST score as "Safer Route"
  if (scored.length > 0) {
    let bestIdx = 0;
    for (let i = 1; i < scored.length; i++) {
      if (scored[i].safety_score > scored[bestIdx].safety_score) {
        bestIdx = i;
      }
    }
    scored[bestIdx].is_safer = true;
    scored[bestIdx].rating_label = 'Safer Route';
  }

  return scored;
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function roundNum(num, dec) {
  const f = Math.pow(10, dec);
  return Math.round(num * f) / f;
}

function renderRouteMap(routes) {
  if (!routeMap) return;

  if (polylineRouteA) polylineRouteA.remove();
  if (polylineRouteB) polylineRouteB.remove();
  complaintMarkers.forEach(m => m.remove());
  complaintMarkers = [];

  const routeA = routes.find(r => r.route_name === 'Route A') || routes[0];
  const routeB = routes.find(r => r.route_name === 'Route B') || routes[1];

  const bounds = L.latLngBounds();

  // Style dynamically: the genuinely safer route gets bold cyan solid line
  if (routeA && routeA.coordinates && routeA.coordinates.length) {
    polylineRouteA = L.polyline(routeA.coordinates, {
      color: routeA.is_safer ? '#06b6d4' : '#f59e0b',
      weight: routeA.is_safer ? 6 : 5,
      opacity: routeA.is_safer ? 0.95 : 0.85,
      dashArray: routeA.is_safer ? null : '8, 8',
      lineCap: 'round',
      lineJoin: 'round'
    }).addTo(routeMap);

    polylineRouteA.bindPopup(`
      <div style="font-family: var(--font-sans); font-size: 13px;">
        <strong style="color: ${routeA.is_safer ? '#06b6d4' : '#f59e0b'};">${safeEscape(routeA.route_name)}: ${routeA.is_safer ? 'Safer Route' : 'Alternate'}</strong><br>
        Safety Score: <strong>${routeA.safety_score}/100</strong><br>
        Distance: ${routeA.distance_km} km &bull; Est. ${routeA.duration_minutes} mins
      </div>
    `);

    routeA.coordinates.forEach(c => bounds.extend(c));

    if (routeA.complaints) {
      routeA.complaints.forEach(c => {
        const icon = SafeMap.createMarkerIcon(SafeMap.getCategoryColor(c.category), SafeMap.getCategoryIcon(c.category));
        const m = L.marker([c.latitude, c.longitude], { icon })
          .addTo(routeMap)
          .bindPopup(`<strong>${safeEscape(c.title)}</strong><br>Severity: ${c.severity}/5 &bull; Status: ${safeEscape(c.status)}`);
        complaintMarkers.push(m);
      });
    }
  }

  if (routeB && routeB.coordinates && routeB.coordinates.length) {
    polylineRouteB = L.polyline(routeB.coordinates, {
      color: routeB.is_safer ? '#06b6d4' : '#f59e0b',
      weight: routeB.is_safer ? 6 : 5,
      opacity: routeB.is_safer ? 0.95 : 0.85,
      dashArray: routeB.is_safer ? null : '8, 8',
      lineCap: 'round'
    }).addTo(routeMap);

    polylineRouteB.bindPopup(`
      <div style="font-family: var(--font-sans); font-size: 13px;">
        <strong style="color: ${routeB.is_safer ? '#06b6d4' : '#f59e0b'};">${safeEscape(routeB.route_name)}: ${routeB.is_safer ? 'Safer Route' : 'Alternate'}</strong><br>
        Safety Score: <strong>${routeB.safety_score}/100</strong><br>
        Distance: ${routeB.distance_km} km &bull; Est. ${routeB.duration_minutes} mins
      </div>
    `);

    routeB.coordinates.forEach(c => bounds.extend(c));

    if (routeB.complaints) {
      routeB.complaints.forEach(c => {
        const icon = SafeMap.createMarkerIcon(SafeMap.getCategoryColor(c.category), SafeMap.getCategoryIcon(c.category));
        const m = L.marker([c.latitude, c.longitude], { icon })
          .addTo(routeMap)
          .bindPopup(`<strong>${safeEscape(c.title)}</strong><br>Severity: ${c.severity}/5 &bull; Status: ${safeEscape(c.status)}`);
        complaintMarkers.push(m);
      });
    }
  }

  if (bounds.isValid()) {
    routeMap.fitBounds(bounds, { padding: [50, 50] });
  }

  updateWaypointsOnMap();
}

function renderComparisonCards(routes) {
  const container = document.getElementById('route-comparison-cards');
  if (!container) return;

  let html = '';

  if (routes.length === 1) {
    html += `
      <div class="card" style="grid-column: 1 / -1; padding: 0.9rem 1.25rem; border-color: rgba(6, 182, 212, 0.35); background: rgba(6, 182, 212, 0.08); font-size: 0.875rem; color: var(--text-secondary);">
        <i class="fa-solid fa-circle-info" style="color: var(--accent-cyan);"></i>
        <strong>Only one road route found for this trip.</strong> Showing its full 7-factor safety breakdown below.
      </div>
    `;
  }

  routes.forEach(r => {
    const isSafer = !!r.is_safer;
    const scoreClass = r.safety_score >= 75 ? 'safe' : (r.safety_score >= 55 ? 'caution' : 'warning');

    let noticeHtml = '';
    if (r.recalculation_notices && r.recalculation_notices.length > 0) {
      noticeHtml = `
        <div style="background: rgba(16, 185, 129, 0.14); border: 1px solid var(--color-safe); padding: 0.85rem 1.1rem; border-radius: var(--radius-md); font-size: 0.85rem; color: #a7f3d0; margin-bottom: 1.25rem;">
          <i class="fa-solid fa-bolt-lightning" style="color: var(--color-safe); margin-right: 0.4rem;"></i>
          <strong>Road condition data updated following an officer-reviewed repair record:</strong><br>
          ${safeEscape(r.recalculation_notices[0].reason)}
        </div>
      `;
    }

    html += `
      <div class="card" style="border: 1px solid ${isSafer ? 'var(--border-highlight)' : 'var(--border-color)'};">
        ${noticeHtml}
        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; margin-bottom: 1.25rem;">
          <div>
            <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
              <span class="badge ${isSafer ? 'badge-fixed' : 'badge-progress'}">${safeEscape(r.route_name)}</span>
              ${isSafer ? '<span class="badge badge-fixed"><i class="fa-solid fa-shield-heart"></i> Safer Route</span>' : '<span class="badge badge-medium">Alternate</span>'}
            </div>
            <h3 style="font-size: 1.3rem; font-weight: 700; margin-top: 0.4rem;">${safeEscape(r.title)}</h3>
            <p style="font-size: 0.875rem; color: var(--text-secondary); margin-top: 0.2rem;">${safeEscape(r.summary)}</p>
          </div>
          
          <div class="score-circle ${scoreClass}">
            <div style="font-size: 1.75rem; line-height: 1;">${r.safety_score}</div>
            <div style="font-size: 0.65rem; text-transform: uppercase; font-weight: 700; opacity: 0.85;">Score</div>
          </div>
        </div>

        <div style="display: flex; gap: 1.5rem; padding: 0.95rem 0; border-top: 1px solid var(--border-color); border-bottom: 1px solid var(--border-color); margin-bottom: 1.35rem; font-size: 0.925rem; flex-wrap: wrap;">
          <div><i class="fa-solid fa-road" style="color: var(--accent-cyan-light);"></i> Distance: <strong>${r.distance_km} km</strong></div>
          <div><i class="fa-solid fa-clock" style="color: var(--accent-cyan-light);"></i> Duration: <strong>~${r.duration_minutes} mins</strong></div>
          <div><i class="fa-solid fa-triangle-exclamation" style="color: var(--color-caution);"></i> Active Issues (300 m): <strong>${r.complaints ? r.complaints.length : 0}</strong></div>
        </div>

        <h4 style="font-size: 0.95rem; margin-bottom: 0.85rem; color: var(--text-primary); display: flex; align-items: center; gap: 0.45rem;">
          <i class="fa-solid fa-sliders" style="color: var(--accent-cyan);"></i> Explainable 7-Factor Breakdown
        </h4>
        <div id="factors-${r.route_name.replace(/\s+/g, '-')}"></div>

        <div style="margin-top: 1.5rem;">
          <button onclick="startJourneyWithRoute('${safeEscape(r.route_name)}', ${r.safety_score})" class="btn ${isSafer ? 'btn-primary' : 'btn-secondary'}" style="width: 100%;">
            <i class="fa-solid fa-paper-plane"></i> Start Safe Journey on ${safeEscape(r.route_name)}
          </button>
        </div>
      </div>
    `;
  });

  container.innerHTML = html;

  routes.forEach(r => {
    const factorId = `factors-${r.route_name.replace(/\s+/g, '-')}`;
    SafetyScore.renderFactorBreakdown(factorId, r.factors);
  });
}

function startJourneyWithRoute(routeName, score) {
  const origin = document.getElementById('route-origin')?.value.trim() || 'Patna Junction';
  const dest = document.getElementById('route-destination')?.value.trim() || 'Gandhi Maidan, Patna';
  
  sessionStorage.setItem('pending_journey', JSON.stringify({
    route: routeName,
    score: score,
    origin: origin,
    destination: dest
  }));

  window.location.href = `journey.html?route=${encodeURIComponent(routeName)}&score=${score}`;
}
