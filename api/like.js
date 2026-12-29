// Like counter for work pages. GET /api/like?page=x returns { count, liked }, POST adds this visitor's like.
// Needs an Upstash Redis database connected to the Vercel project (it sets the two variables below).
// One like per IP address: only a scrambled (hashed) form of the address is stored, never the address itself.
// The count shown is everything stored: the test likes below plus one entry per real visitor.
// Test entries carry dummy addresses (192.0.2.x is reserved for examples) with the word "test" in them.
// Preview and production keep separate counts, so test likes never show on the live site.
import { createHash } from 'node:crypto';

export const PAGES = { 'positioning-exercise': 14, 'plane-one-campaign': 11 }; // page: how many test likes it starts with
export const testLikes = (page) => Array.from({ length: PAGES[page] }, (_, i) => `test-192.0.2.${i + 1}`);

export default async function handler(req, res) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  const page = new URL(req.url, 'http://x').searchParams.get('page');

  res.setHeader('Cache-Control', 'no-store');
  if (!['GET', 'POST'].includes(req.method)) return res.status(405).json({ error: 'method' });
  if (!Object.hasOwn(PAGES, page)) return res.status(404).json({ error: 'page' });
  if (!url || !token) return res.status(503).json({ error: 'no database' });

  const ip = req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  if (!ip) return res.status(400).json({ error: 'address' });
  const who = createHash('sha256').update(`${token}:${ip}`).digest('hex');
  const key = `likes:${process.env.VERCEL_ENV || 'dev'}:${page}:ips`;

  const db = async (...command) => {
    const r = await fetch(`${url}/${command.join('/')}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) throw new Error('database');
    return Number((await r.json()).result) || 0;
  };

  try {
    // a set holds each address once, so liking again changes nothing
    if (PAGES[page]) await db('sadd', key, ...testLikes(page)); // stores the test likes once; repeats change nothing
    if (req.method === 'POST') await db('sadd', key, who);
    const [likes, mine] = await Promise.all([db('scard', key), db('sismember', key, who)]);
    return res.status(200).json({ count: likes, liked: mine === 1 });
  } catch {
    return res.status(502).json({ error: 'database' });
  }
}
