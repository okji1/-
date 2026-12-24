import type { APIRoute } from 'astro';
import { config, url } from '../lib/site';

// 색인을 막은 배포도 수집은 허용한다. 그래야 검색 로봇이 noindex 표시를 읽는다.
export const GET: APIRoute = ({ site }) =>
  new Response(`User-agent: *\nAllow: /\n${config.indexable ? `\nSitemap: ${new URL(url('/sitemap.xml'), site).href}\n` : ''}`);
