/**
 * SafeCity AI — Vercel Serverless Gemini Proxy (api/ai-assist.js)
 * Reads GEMINI_API_KEY strictly from environment variable (never exposed to browser).
 */
const VALID_CATS = ['broken_streetlight', 'pothole', 'drainage', 'waterlogging', 'damaged_footpath', 'garbage', 'other'];

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ success: false, message: 'Method not allowed' });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(503).json({ success: false, message: 'GEMINI_API_KEY not configured' });

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const description = String(body.description || '').slice(0, 1200);
    const photoBase64 = body.photo_base64 || null;
    const mimeType = body.mime_type || 'image/jpeg';

    const prompt = `You are SafeCity AI civic triage assistant for Patna, India. Return ONLY strict JSON:\n{"category":"one of: ${VALID_CATS.join(', ')}","severity":1-5 integer,"title":"max 60 chars","improved_description":"clear 2-sentence description","reason":"short 1-sentence reason"}\nDescription: ${description || '(inspect photo)'}`;
    const parts = [{ text: prompt }];
    if (photoBase64 && ['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) {
      parts.push({ inline_data: { mime_type: mimeType, data: photoBase64 } });
    }

    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.2 }
      }),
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
        engine: 'gemini-1.5-flash',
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
