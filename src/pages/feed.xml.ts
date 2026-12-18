// Atom feed at /feed.xml, the address the old Jekyll site used, so existing subscribers keep getting posts.
import type {APIRoute} from 'astro';
import {allPosts, postPath, base} from '../lib/site';
import {person} from '../data/profile';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const GET: APIRoute = async ({site}) => {
  const root = new URL(`${base}/`, site); // ends in a slash, so paths resolve under the base
  const abs = (p: string) => new URL(p.replace(/^\//, ''), root).href;
  const posts = await allPosts();
  const entries = posts.map((p) => `  <entry>
    <title>${esc(p.data.title)}</title>
    <link href="${abs(postPath(p))}" rel="alternate" type="text/html"/>
    <id>${abs(postPath(p))}</id>
    <published>${p.data.date.toISOString()}</published>
    <updated>${p.data.date.toISOString()}</updated>
    <summary>${esc(p.data.description)}</summary>
    <content type="html">${esc(p.rendered?.html ?? '')}</content>
  </entry>`).join('\n');
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${esc(person.name)}</title>
  <link href="${abs('/feed.xml')}" rel="self" type="application/atom+xml"/>
  <link href="${root.href}" rel="alternate" type="text/html"/>
  <id>${abs('/feed.xml')}</id>
  <updated>${(posts[0]?.data.date ?? new Date()).toISOString()}</updated>
  <author><name>${esc(person.name)}</name></author>
${entries}
</feed>
`;
  return new Response(xml, {headers: {'Content-Type': 'application/atom+xml; charset=utf-8'}});
};
