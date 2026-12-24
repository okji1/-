import type { APIRoute, GetStaticPaths } from 'astro';

// 본인 계정에서 발급된 값을 ADS_TXT로 넣었을 때만 /ads.txt를 만든다.
const content = process.env.ADS_TXT?.trim() ?? '';
export const getStaticPaths = (() => (content ? [{ params: { ads: 'ads' } }] : [])) satisfies GetStaticPaths;
export const GET: APIRoute = () => new Response(`${content}\n`);
