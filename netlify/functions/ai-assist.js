/**
 * SafeCity AI — Netlify Serverless Gemini Proxy (netlify/functions/ai-assist.js)
 * Env vars: GEMINI_API_KEY (required), GEMINI_MODEL (optional, default gemini-3.5-flash-lite).
 * CORS restricted to https://ayushpathak.cv; rate limit 20 req/IP/hour; max 1,000 chars / 1 MB image.
 */
const VALID_CATS = ['broken_streetlight', 'pothole', 'drainage', 'waterlogging', 'damaged_footpath', 'garbage', 'other'];
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const ALLOWED_ORIGIN = 'https://ayushpathak.cv';
const ipBuckets = new Map();

function checkRate(ip) {
  const now = Date.now(), win = 3600 * 1000;
  const entry = ipBuckets.get(ip) || { count: 0, start: now };
  if (now - entry.start > win) { entry.count = 0; entry.start = now; }
  entry.count += 1;
  ipBuckets.set(ip, entry);
  return entry.count <= 20;
}

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
    'Content-Type': 'application/json'
  };
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers, body: JSON.stringify({ success: false }) };

  const ip = (event.headers['x-nf-client-connection-ip'] || event.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
  if (!checkRate(ip)) return { statusCode: 429, headers, body: JSON.stringify({ success: false, message: 'Rate limit exceeded (20 requests/hour).' }) };

  const key = process.env.GEMINI_API_KEY;
  if (!key) return { statusCode: 503, headers, body: JSON.stringify({ success: false, message: 'GEMINI_API_KEY not set' }) };

  try {
    const body = JSON.parse(event.body || '{}');
    const description = String(body.description || '').slice(0, 1000);
    const parts = [{ text: `Return ONLY strict JSON: {"category":"${VALID_CATS.join('|')}","severity":1-5,"title":"max 60 chars","improved_description":"...","reason":"..."}\nDescription: ${description}` }];
    if (body.photo_base64 && body.photo_base64.length <= 1400000 && ['image/jpeg', 'image/png', 'image/webp'].includes(body.mime_type)) {
      parts.push({ inline_data: { mime_type: body.mime_type, data: body.photo_base64 } });
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0.2 } }),
      signal: ctrl.signal
    });
    clearTimeout(timer);
    if (!r.ok) return { statusCode: 502, headers, body: JSON.stringify({ success: false }) };
    const outer = await r.json();
    const p = JSON.parse((outer.candidates?.[0]?.content?.parts?.[0]?.text || '').replace(/^```json\s*|\s*```$/gi, '').trim());
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        data: {
          is_ai_model: true,
          engine: GEMINI_MODEL,
          suggested_category: VALID_CATS.includes(p.category) ? p.category : 'other',
          suggested_severity: Math.max(1, Math.min(5, parseInt(p.severity, 10) || 3)),
          suggested_title: String(p.title || 'Civic Issue').slice(0, 60),
          refined_description: String(p.improved_description || description),
          explanation: String(p.reason || 'Classified by Gemini AI.')
        }
      })
    };
  } catch (e) {
    return { statusCode: 500, headers, body: JSON.stringify({ success: false }) };
  }
};
