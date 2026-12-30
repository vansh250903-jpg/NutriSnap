// OPTIONAL backend starting point (Vercel serverless function). Not used until you set it up:
//   1. Move this file to api/analyze.js
//   2. Add your provider key as a server environment variable (never in frontend code)
//   3. Implement recognise() and set AI_CONFIG.endpoint = '/api/analyze' in ai.js
// Before going public, add authentication or rate limiting so strangers cannot spend your API credit.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const { image } = req.body || {};
  if (typeof image !== 'string' || !image.startsWith('data:image/') || image.length > 4_000_000) {
    return res.status(400).json({ error: 'Send a JPEG/PNG data URL under 4 MB.' });
  }
  if (!process.env.AI_API_KEY) return res.status(501).json({ error: 'AI is not configured.' });
  try {
    return res.status(200).json({ items: await recognise(image, process.env.AI_API_KEY) });
  } catch {
    return res.status(502).json({ error: 'Analysis failed.' });
  }
}

// Return [{ name, grams, calories, protein, carbs, fat }] for every food in the image.
async function recognise(image, apiKey) {
  throw new Error('Connect your vision provider here.');
}
