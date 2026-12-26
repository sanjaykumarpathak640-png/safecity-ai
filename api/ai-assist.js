/**
 * SafeCity AI — Vercel Serverless Gemini Proxy (api/ai-assist.js)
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

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', ALLOWED_ORIGIN);
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Vary', 'Origin');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ success: false, message: 'Method not allowed' });

  const ip = (req.headers['x-forwarded-for'] || 'unknown').split(',')[0].trim();
  if (!checkRate(ip)) return res.status(429).json({ success: false, message: 'Rate limit exceeded (20 requests/hour).' });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ success: false, message: 'GEMINI_API_KEY not configured' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const description = String(body.description || '').slice(0, 1000);
    const photoBase64 = body.photo_base64 || null;
    const mimeType = body.mime_type || 'image/jpeg';

    const prompt = `You are SafeCity AI civic triage assistant for Patna, India. Return ONLY strict JSON:\n{"category":"one of: ${VALID_CATS.join(', ')}","severity":1-5 integer,"title":"max 60 chars","improved_description":"clear 2-sentence description","reason":"short 1-sentence reason"}\nDescription: ${description || '(inspect photo)'}`;
    const parts = [{ text: prompt }];
    if (photoBase64 && photoBase64.length <= 1400000 && ['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
      parts.push({ inline_data: { mime_type: mimeType, data: photoBase64 } });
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
    if (!r.ok) return res.status(502).json({ success: false, message: 'Upstream AI error' });
    const outer = await r.json();
    const raw = (outer.candidates?.[0]?.content?.parts?.[0]?.text || '').replace(/^```json\s*|\s*```$/gi, '').trim();
    const p = JSON.parse(raw);

    return res.status(200).json({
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
    });
  } catch (e) {
    return res.status(500).json({ success: false, message: 'Gemini proxy failed' });
  }
}
