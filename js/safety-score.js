/**
 * SafeCity AI - Explainable Safety Score Engine (Shared by SafeRoute & Heatmap)
 * Implements the transparent 7-factor weighted formula, unbiased live route scoring,
 * and visual factor breakdown rendering so every page shows identical scores.
 */

const SafetyScore = {
  weights: {
    lighting: 0.20,
    crowd: 0.15,
    incident_history: 0.25,
    help_access: 0.15,
    time_factor: 0.10,
    road_condition: 0.10,
    community_signal: 0.05
  },

  clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  },

  roundNum(num, dec = 1) {
    const f = Math.pow(10, dec);
    return Math.round(num * f) / f;
  },

  calculate(factors) {
    const score = (factors.lighting * this.weights.lighting) +
                  (factors.crowd * this.weights.crowd) +
                  (factors.incident_history * this.weights.incident_history) +
                  (factors.help_access * this.weights.help_access) +
                  (factors.time_factor * this.weights.time_factor) +
                  (factors.road_condition * this.weights.road_condition) +
                  (factors.community_signal * this.weights.community_signal);
    return Math.max(0, Math.min(100, Math.round(score * 10) / 10));
  },

  /**
   * Unbiased 7-Factor Live Route Scoring Engine
   * Shared by js/route.js and js/heatmap.js so both pages ALWAYS show the exact same score.
   */
  async scoreRoutesUnbiased(candidates) {
    if (!Array.isArray(candidates) || candidates.length === 0) return [];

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

    const tr = (k, fb, vars) => (window.I18N && window.I18N.t) ? window.I18N.t(k, vars) : fb;
    // Time factor is IDENTICAL for all routes
    const hour = new Date().getHours();
    const isNight = (hour >= 20 || hour < 5);
    const sharedTimeScore = isNight ? 55 : 85;
    const sharedTimeDesc = isNight
      ? tr('reason.night', `Nighttime window (${String(hour).padStart(2, '0')}:00) — lower visibility adjustment applied equally to all routes.`, { hour: String(hour).padStart(2, '0') })
      : tr('reason.day', `Daytime/evening window (${String(hour).padStart(2, '0')}:00) — applied equally to all routes.`, { hour: String(hour).padStart(2, '0') });

    const scored = candidates.map(cand => {
      const coords = cand.coordinates || [];

      // 1. Gather active & fixed complaints within ~300 m of this route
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
        lightReportScore -= (10 + sev * 3);
      });
      lightReportScore = this.clamp(lightReportScore, 10, 100);

      const lightRatings = nearbyRatings.map(r => Number(r.lighting_rating)).filter(v => v >= 1 && v <= 5);
      let lightingScore = lightReportScore;
      const lightReasonParts = [];
      if (lightIssues.length > 0) {
        lightReasonParts.push(tr('reason.light_issues', `${lightIssues.length} broken streetlight(s) reported on this route.`, { n: lightIssues.length }));
      } else {
        lightReasonParts.push(tr('reason.light_clear', 'No active streetlight outages reported within 300 m.'));
      }
      if (lightRatings.length > 0) {
        const avgLight = lightRatings.reduce((a, b) => a + b, 0) / lightRatings.length;
        const ratingScore = avgLight * 20;
        lightingScore = this.roundNum(lightReportScore * 0.7 + ratingScore * 0.3, 1);
        lightReasonParts.push(tr('reason.light_rating', `Lighting rating ${this.roundNum(avgLight, 1)}/5 (${lightRatings.length} review(s)).`, { avg: this.roundNum(avgLight, 1), n: lightRatings.length }));
      }

      // --- Factor: Road Condition (10%) ---
      const roadIssues = nearbyActive.filter(c => ['pothole', 'damaged_footpath', 'waterlogging'].includes(c.category));
      let roadReportScore = 85;
      roadIssues.forEach(c => {
        const sev = Number(c.severity) || 3;
        roadReportScore -= (9 + sev * 3);
      });
      roadReportScore = this.clamp(roadReportScore, 10, 100);

      const pavementRatings = nearbyRatings.map(r => Number(r.pavement_rating)).filter(v => v >= 1 && v <= 5);
      let roadScore = roadReportScore;
      const roadReasonParts = [];
      if (roadIssues.length > 0) {
        roadReasonParts.push(tr('reason.road_issues', `${roadIssues.length} pothole/footpath/waterlogging report(s) within 300 m.`, { n: roadIssues.length }));
      } else {
        roadReasonParts.push(tr('reason.road_clear', 'No active road surface defects reported within 300 m.'));
      }
      if (pavementRatings.length > 0) {
        const avgPav = pavementRatings.reduce((a, b) => a + b, 0) / pavementRatings.length;
        const pavScore = avgPav * 20;
        roadScore = this.roundNum(roadReportScore * 0.7 + pavScore * 0.3, 1);
        roadReasonParts.push(tr('reason.pav_rating', `Pavement rating ${this.roundNum(avgPav, 1)}/5.`, { avg: this.roundNum(avgPav, 1) }));
      }

      // --- Factor: Incident History (25%) ---
      let incidentScore = 90;
      let totalSev = 0;
      nearbyActive.forEach(c => {
        const sev = Number(c.severity) || 3;
        totalSev += sev;
        incidentScore -= (4 + sev * 3.5);
      });
      incidentScore = this.roundNum(this.clamp(incidentScore, 10, 100), 1);
      const incidentDesc = nearbyActive.length > 0
        ? tr('reason.inc_issues', `${nearbyActive.length} active complaint(s) (avg severity ${this.roundNum(totalSev / nearbyActive.length, 1)}/5) within 300 m.`, { n: nearbyActive.length, avg: this.roundNum(totalSev / nearbyActive.length, 1) })
        : tr('reason.inc_clear', 'No active civic complaints reported within 300 m of this route.');

      // --- Factor: Help Access (15%) ---
      let helpScore = 45;
      let helpDesc = tr('reason.help_none', 'No verified safe places found nearby.');
      if (nearestPlace) {
        const distMeters = Math.round(nearestDist);
        const distScore = distMeters <= 200 ? 85 : distMeters <= 500 ? 75 : distMeters <= 1000 ? 60 : distMeters <= 2000 ? 45 : 30;
        helpScore = this.clamp(Math.max(distScore, 45) + nearbyHelp.length * 8, 25, 100);
        if (nearbyHelp.length > 0) {
          helpDesc = tr('reason.help_near', `${nearestPlace.name} ${distMeters} m away (${nearbyHelp.length} verified help point(s) within 500 m).`, { name: nearestPlace.name, dist: distMeters, n: nearbyHelp.length });
        } else {
          helpDesc = tr('reason.help_closest', `Nearest verified help point: ${nearestPlace.name} (${distMeters} m away).`, { name: nearestPlace.name, dist: distMeters });
        }
      }

      // --- Factor: Crowd Activity (15%) — neutral 60 when no footfall ratings exist ---
      const footfallRatings = nearbyRatings.map(r => Number(r.footfall_rating || r.crowd_rating)).filter(v => v >= 1 && v <= 5);
      let crowdScore = 60;
      let crowdDesc = tr('reason.crowd_neutral', 'Neutral baseline (60/100) — no footfall ratings near this route yet.');
      if (footfallRatings.length > 0) {
        const avgFootfall = footfallRatings.reduce((a, b) => a + b, 0) / footfallRatings.length;
        crowdScore = this.roundNum(avgFootfall * 20, 1);
        crowdDesc = tr('reason.crowd_rated', `Footfall rating ${this.roundNum(avgFootfall, 1)}/5 from ${footfallRatings.length} nearby rating(s).`, { avg: this.roundNum(avgFootfall, 1), n: footfallRatings.length });
      }

      // --- Factor: Community Signal (5%) — neutral 60 when no ratings exist ---
      const starRatings = nearbyRatings.map(r => Number(r.rating)).filter(v => v >= 1 && v <= 5);
      let commScore = 60;
      let commDesc = tr('reason.comm_neutral', 'Neutral baseline (60/100) — no community star ratings near this route yet.');
      if (starRatings.length > 0) {
        const avgStar = starRatings.reduce((a, b) => a + b, 0) / starRatings.length;
        commScore = this.roundNum(avgStar * 20, 1);
        commDesc = tr('reason.comm_rated', `Average ${this.roundNum(avgStar, 1)}/5 stars from ${starRatings.length} nearby citizen rating(s).`, { avg: this.roundNum(avgStar, 1), n: starRatings.length });
      }

      // Exact 7-factor weighted sum
      const safetyScore = this.roundNum(this.clamp(
        (lightingScore * this.weights.lighting) +
        (crowdScore * this.weights.crowd) +
        (incidentScore * this.weights.incident_history) +
        (helpScore * this.weights.help_access) +
        (sharedTimeScore * this.weights.time_factor) +
        (roadScore * this.weights.road_condition) +
        (commScore * this.weights.community_signal),
        0, 100
      ), 1);

      // Build repair notices strictly from live nearby fixed complaints (within 300 m of THIS route)
      const notices = [];
      const seenNoticeCodes = new Set();
      nearbyFixed.forEach(fc => {
        if (fc.recalculated_at && !seenNoticeCodes.has(fc.complaint_code)) {
          seenNoticeCodes.add(fc.complaint_code);
          notices.push({
            complaint_code: fc.complaint_code,
            reason: tr('reason.fixed_notice', `Complaint ${fc.complaint_code} (${fc.category.replace(/_/g, ' ')}) was verified Fixed on this route — its penalty was removed.`, { code: fc.complaint_code, cat: SafeCity.getCategoryLabel(fc.category) })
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
          lighting: { name: tr('factor.lighting', 'Lighting Quality'), score: this.roundNum(lightingScore, 1), weight: '20%', desc: lightReasonParts.join(' ') },
          crowd: { name: tr('factor.crowd', 'Crowd Activity'), score: this.roundNum(crowdScore, 1), weight: '15%', desc: crowdDesc },
          incident_history: { name: tr('factor.incident_history', 'Incident History'), score: incidentScore, weight: '25%', desc: incidentDesc },
          help_access: { name: tr('factor.help_access', 'Help Access'), score: this.roundNum(helpScore, 1), weight: '15%', desc: helpDesc },
          time_factor: { name: tr('factor.time_factor', 'Time Factor'), score: sharedTimeScore, weight: '10%', desc: sharedTimeDesc },
          road_condition: { name: tr('factor.road_condition', 'Road Condition'), score: this.roundNum(roadScore, 1), weight: '10%', desc: roadReasonParts.join(' ') },
          community_signal: { name: tr('factor.community_signal', 'Community Signal'), score: this.roundNum(commScore, 1), weight: '5%', desc: commDesc }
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
  },

  getScoreClassification(score) {
    if (score >= 80) {
      return {
        label: 'Optimal Reported Safety Signals',
        badgeClass: 'safe',
        color: 'var(--color-safe)',
        icon: 'fa-shield-heart',
        description: 'Corridor displays favorable municipal lighting, verified active businesses, and dense proximity to emergency help points.'
      };
    } else if (score >= 60) {
      return {
        label: 'Moderate Reported Safety Signals',
        badgeClass: 'caution',
        color: 'var(--color-caution)',
        icon: 'fa-triangle-exclamation',
        description: 'Corridor features intermittent lighting or active civic maintenance notices. Exercise standard caution.'
      };
    } else {
      return {
        label: 'Multiple Infrastructure Concerns',
        badgeClass: 'warning',
        color: 'var(--color-danger)',
        icon: 'fa-circle-exclamation',
        description: 'Corridor includes documented dark stretches, reported road defects, or isolated backroads. An alternate well-lit route is recommended.'
      };
    }
  },

  renderFactorBreakdown(containerId, factors) {
    const container = document.getElementById(containerId);
    if (!container || !factors) return;

    const tr = (k, fb) => (window.I18N && window.I18N.t) ? window.I18N.t(k) : fb;
    const factorNames = {
      lighting: tr('factor.lighting', 'Lighting Quality'),
      crowd: tr('factor.crowd', 'Crowd Activity'),
      incident_history: tr('factor.incident_history', 'Incident History'),
      help_access: tr('factor.help_access', 'Help Access'),
      time_factor: tr('factor.time_factor', 'Time Factor'),
      road_condition: tr('factor.road_condition', 'Road Condition'),
      community_signal: tr('factor.community_signal', 'Community Signal')
    };

    const factorDescs = {
      lighting: 'Real-time illumination fixtures and absence of active blackout reports.',
      crowd: 'Pedestrian flow and commercial store presence.',
      incident_history: 'Civic safety buffer and historical reports.',
      help_access: 'Access to verified police stations and emergency hospitals.',
      time_factor: 'Current hour safety variance (daylight vs night).',
      road_condition: 'Pavement smoothness and absence of deep potholes.',
      community_signal: 'Citizen star ratings and community feedback.'
    };

    let html = '<div class="factors-grid" style="display: flex; flex-direction: column; gap: 0.85rem;">';

    for (const [key, item] of Object.entries(factors)) {
      if (!item) continue;
      const score = typeof item.score === 'number' ? item.score : 70;
      const weight = item.weight || '15%';
      const name = item.name || factorNames[key] || key;
      const desc = item.desc || factorDescs[key] || 'Factor assessed by SafeCity AI engine.';

      let barColor = 'var(--color-safe)';
      if (score < 55) barColor = 'var(--color-danger)';
      else if (score < 75) barColor = 'var(--color-caution)';

      html += `
        <div class="factor-row">
          <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.25rem;">
            <div style="font-size: 0.875rem; font-weight: 600;">
              ${name}
              <span style="font-size: 0.725rem; color: var(--text-muted); font-weight: 500; margin-left: 0.25rem;">(${weight} ${tr('route.weight_lbl', 'weight')})</span>
            </div>
            <div style="font-family: var(--font-mono); font-size: 0.9rem; font-weight: 700; color: ${barColor};">
              ${score} / 100
            </div>
          </div>
          <div style="height: 8px; background: var(--bg-surface); border-radius: var(--radius-full); overflow: hidden; border: 1px solid var(--border-color);">
            <div style="width: ${Math.min(100, Math.max(0, score))}%; height: 100%; background: ${barColor}; border-radius: var(--radius-full); transition: width 0.6s cubic-bezier(0.4, 0, 0.2, 1);"></div>
          </div>
          <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 0.2rem;">
            ${desc}
          </div>
        </div>
      `;
    }

    html += '</div>';
    container.innerHTML = html;
  }
};

// Shared top-level alias so callers can use either SafetyScore.scoreRoutesUnbiased or scoreRoutesUnbiased
function scoreRoutesUnbiased(candidates) {
  return SafetyScore.scoreRoutesUnbiased(candidates);
}
