import { defineConfig } from 'astro/config';
import { PAGES, testLikes } from './api/like.js';

// On Vercel, api/like.js answers /api/like. `npm run dev` has no Vercel, so this stands in for it:
// same answers, likes kept in memory (restarting the server resets them), nothing touches the real counts.
const localLikes = {
  name: 'local-likes',
  apply: 'serve',
  configureServer(server) {
    const likes = {};
    server.middlewares.use('/api/like', (req, res) => {
      const page = new URL(req.url, 'http://x').searchParams.get('page');
      if (!Object.hasOwn(PAGES, page)) return res.writeHead(404).end();
      const ips = (likes[page] ??= new Set(testLikes(page))), ip = req.socket.remoteAddress;
      if (req.method === 'POST') ips.add(ip);
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ count: ips.size, liked: ips.has(ip) }));
    });
  }
};

// Redirects go here, e.g. redirects: { '/old-page': '/new-page' }
// "/" is the one-time intro, "/home" is the desk (src/pages/home.astro). Addresses that no longer exist (/home-redo, /work-redo, /home-revamp, /lets-talk) are not redirected: they show the 404 page.
export default defineConfig({
  site: 'https://www.kritikal.work',
  output: 'static',
  vite: { plugins: [localLikes] },
  redirects: {
    // Nexus case study taken down: its old addresses and /work/who-nexus-is-for now show the 404 page.
    // To bring it back, uncomment these and the route in src/data/cases/index.ts.
    // '/icp-nexus': '/work/who-nexus-is-for',
    // '/work/icp-positioning-messaging-nexus': '/work/who-nexus-is-for',
    // the old projects page now opens the work page
    '/jobs': '/work',
    // the revamp's pages moved to their final routes
    '/journey': '/roadmap',
    '/coffee': '/recommendations',
    '/substacks': '/substack'
  }
});
