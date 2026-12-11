import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../src/app.js';
import { env } from '../src/config/env.js';
import { buildSitemap } from '../src/utils/sitemap.js';
import { createEvent, daysFromNow } from './helpers/factories.js';

const site = env.CLIENT_URL.replace(/\/+$/, '');
const locations = (xml) => [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((match) => match[1]);

describe('GET /api/sitemap.xml', () => {
  it('is an XML sitemap of the public pages on the frontend site', async () => {
    const response = await request(app).get('/api/sitemap.xml');

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/^application\/xml/);
    expect(response.text.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(response.text).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
    expect(locations(response.text)).toEqual(
      expect.arrayContaining([
        `${site}/`,
        `${site}/events`,
        `${site}/about`,
        `${site}/contact`,
        `${site}/terms`,
        `${site}/privacy`,
      ]),
    );
  });

  it('lists every upcoming event with the time it last changed', async () => {
    const soon = await createEvent({ date: daysFromNow(2) });
    const later = await createEvent({ date: daysFromNow(30) });

    const response = await request(app).get('/api/sitemap.xml');

    for (const event of [soon, later]) {
      expect(response.text).toContain(
        `<url><loc>${site}/events/${event.id}</loc><lastmod>${event.updatedAt.toISOString()}</lastmod></url>`,
      );
    }
  });

  it('leaves out events that have already started', async () => {
    const past = await createEvent({ date: daysFromNow(-1) });

    const response = await request(app).get('/api/sitemap.xml');

    expect(response.text).not.toContain(past.id);
  });

  it('never lists sign-in, account, booking or admin pages', async () => {
    await createEvent();

    const response = await request(app).get('/api/sitemap.xml');

    for (const location of locations(response.text)) {
      expect(location).not.toMatch(/\/(login|register|my-bookings|bookings|profile|admin)(\/|$)/);
      expect(location).not.toContain('/api/');
    }
  });

  it('can be cached for a short time, since it only changes when events do', async () => {
    const response = await request(app).get('/api/sitemap.xml');

    expect(response.headers['cache-control']).toBe('public, max-age=3600');
  });
});

describe('buildSitemap', () => {
  it('escapes characters that are special in XML', () => {
    const xml = buildSitemap([{ loc: 'https://gather.example/events?category=Art & Culture&x=<1>' }]);

    expect(xml).toContain('<loc>https://gather.example/events?category=Art &amp; Culture&amp;x=&lt;1&gt;</loc>');
  });

  it('leaves out lastmod when an entry has no date', () => {
    const xml = buildSitemap([{ loc: 'https://gather.example/' }]);

    expect(xml).toContain('<url><loc>https://gather.example/</loc></url>');
  });
});
