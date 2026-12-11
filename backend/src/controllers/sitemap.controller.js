import { env } from '../config/env.js';
import { listSitemapEvents } from '../services/event.service.js';
import { buildSitemap } from '../utils/sitemap.js';

// Public pages of the frontend that search engines may index. Sign-in, account, booking
// and admin pages are left out on purpose; robots.txt on the frontend disallows them too.
const PUBLIC_PATHS = ['/', '/events', '/about', '/contact', '/terms', '/privacy'];

// GET /api/sitemap.xml: generated on each request, so new and removed events show up
// at once. URLs point at the frontend (CLIENT_URL), not at the API.
export async function getSitemap(req, res) {
  const site = env.CLIENT_URL.replace(/\/+$/, '');
  const events = await listSitemapEvents();
  const entries = [
    ...PUBLIC_PATHS.map((path) => ({ loc: `${site}${path}` })),
    ...events.map((event) => ({ loc: `${site}/events/${event.id}`, lastmod: event.updatedAt })),
  ];
  res.set('Cache-Control', 'public, max-age=3600').type('application/xml').send(buildSitemap(entries));
}
