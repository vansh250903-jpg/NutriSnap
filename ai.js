// AI food recognition adapter. The browser only ever talks to YOUR backend; API keys stay on the server.
// Leave endpoint empty until a backend exists. Example: endpoint: '/api/analyze'
export const AI_CONFIG = { endpoint: '', timeoutMs: 30000 };

export const aiAvailable = () => Boolean(AI_CONFIG.endpoint) && navigator.onLine;

/**
 * Request:  POST endpoint  { "image": "data:image/jpeg;base64,..." }
 * Response: { "items": [ { "name", "grams", "calories", "protein", "carbs", "fat" } ] }
 *           Nutrient values are totals for the estimated grams.
 */
export async function analyzeImage(image) {
  if (!aiAvailable()) throw new Error('AI analysis is not available.');
  const res = await fetch(AI_CONFIG.endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ image }),
    signal: AbortSignal.timeout(AI_CONFIG.timeoutMs),
  });
  if (!res.ok) throw new Error(`The analysis server returned an error (${res.status}).`);
  const data = await res.json();
  const n = v => (Number.isFinite(+v) && +v >= 0 ? +v : 0);
  const items = (Array.isArray(data?.items) ? data.items : []).filter(i => i?.name).map(i => ({
    name: String(i.name).slice(0, 80),
    grams: n(i.grams) || 100,
    per: { cal: n(i.calories), p: n(i.protein), c: n(i.carbs), f: n(i.fat) },
  }));
  if (!items.length) throw new Error('No food was recognised in this photo.');
  return items;
}
