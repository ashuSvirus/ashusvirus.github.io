// Sitemap at /sitemap.xml, where the old Jekyll site had one.
import type {APIRoute} from 'astro';
import {allPosts, postPath, base} from '../lib/site';

export const GET: APIRoute = async ({site}) => {
  const root = new URL(`${base}/`, site); // ends in a slash, so paths resolve under the base
  const abs = (p: string) => new URL(p.replace(/^\//, ''), root).href;
  const urls = [
    `  <url><loc>${abs('/')}</loc></url>`,
    `  <url><loc>${abs('/about/')}</loc></url>`,
    ...(await allPosts()).map((p) => `  <url><loc>${abs(postPath(p))}</loc><lastmod>${p.data.date.toISOString()}</lastmod></url>`),
  ];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`, {headers: {'Content-Type': 'application/xml; charset=utf-8'}});
};
