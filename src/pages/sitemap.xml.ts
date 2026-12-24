import type { APIRoute } from 'astro';
import { activeCategories, tools } from '../data/tools';
import { guides } from '../data/guides';
import { config, url } from '../lib/site';

const pages = ['/', '/tools/', ...activeCategories.map((c) => c.path), ...tools.map((t) => t.path), '/guide/', ...guides.map((g) => g.path), '/about/', '/privacy/', '/terms/'];

export const GET: APIRoute = ({ site }) => {
  const reviewed = new Map([...tools.map((t) => [t.path, t.reviewed] as const), ...guides.map((g) => [g.path, g.data.reviewed] as const)].map(([path, date]) => [path, date.toISOString().slice(0, 10)]));
  const entries = (config.indexable ? pages : []).map((path) => {
    const lastmod = reviewed.get(path);
    return `  <url><loc>${new URL(url(path), site).href}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`;
  });
  return new Response(
    ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">', ...entries, '</urlset>', ''].join('\n'),
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
