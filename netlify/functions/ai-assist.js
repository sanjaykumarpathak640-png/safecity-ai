/**
 * SafeCity AI — Netlify Serverless Gemini Proxy (netlify/functions/ai-assist.js)
 * Reads GEMINI_API_KEY strictly from environment variable (never exposed to browser).
 */
const VALID_CATS = ['broken_streetlight', 'pothole', 'drainage', 'waterlogging', 'damaged_footpath', 'garbage', 'other'];

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json'
  };
  if (event.httpMethod === 'OPTIONS') return { statusCode: 204, headers, body: '' };
  if (event.httpMethod !== 'POST') return { statusCode: 405, headers, body: JSON.stringify({ success: false }) };

  const key = process.env.GEMINI_API_KEY;
  if (!key) return { statusCode: 503, headers, body: JSON.stringify({ success: false, message: 'GEMINI_API_KEY not set' }) };

  try {
    const body = JSON.parse(event.body || '{}');
    const description = String(body.description || '').slice(0, 1200);
    const parts = [{ text: `Return ONLY strict JSON: {"category":"${VALID_CATS.join('|')}","severity":1-5,"title":"max 60 chars","improved_description":"...","reason":"..."}\nDescription: ${description}` }];
    if (body.photo_base64 && ['image/jpeg', 'image/png', 'image/webp'].includes(body.mime_type)) {
      parts.push({ inline_data: { mime_type: body.mime_type, data: body.photo_base64 } });
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(key)}`, {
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
          engine: 'gemini-1.5-flash',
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
