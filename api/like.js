// Like counter for case study pages. GET /api/like?page=x returns { count }, POST adds one.
// Needs an Upstash Redis database connected to the Vercel project (it sets the two variables below).
// Preview and production keep separate counts, so test likes never show on the live site.
const PAGES = ['positioning-exercise'];

export default async function handler(req, res) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  const page = new URL(req.url, 'http://x').searchParams.get('page');

  res.setHeader('Cache-Control', 'no-store');
  if (!['GET', 'POST'].includes(req.method)) return res.status(405).json({ error: 'method' });
  if (!PAGES.includes(page)) return res.status(404).json({ error: 'page' });
  if (!url || !token) return res.status(503).json({ error: 'no database' });

  const command = req.method === 'POST' ? 'incr' : 'get';
  const r = await fetch(`${url}/${command}/likes:${process.env.VERCEL_ENV || 'dev'}:${page}`, {
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!r.ok) return res.status(502).json({ error: 'database' });
  const { result } = await r.json();
  return res.status(200).json({ count: Number(result) || 0 });
}
