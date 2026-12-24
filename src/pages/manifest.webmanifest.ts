import type { APIRoute } from 'astro';
import { siteName, url } from '../lib/site';

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify({
      name: `${siteName} 생활 계산기와 온라인 도구`,
      short_name: siteName,
      lang: 'ko',
      start_url: url('/'),
      scope: url('/'),
      display: 'standalone',
      background_color: '#f5f7fb',
      theme_color: '#174bc7',
      icons: [192, 512].map((size) => ({ src: url(`/icon-${size}.png`), sizes: `${size}x${size}`, type: 'image/png', purpose: 'any maskable' })),
    }),
    { headers: { 'Content-Type': 'application/manifest+json' } },
  );
