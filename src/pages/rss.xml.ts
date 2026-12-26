import type { APIRoute } from 'astro';
import { SITE } from '../data/site';
import { getAllPages } from '../lib/pages';

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');

// 更新订阅：按页面的实质更新时间倒序列出最近 40 个页面。
export const GET: APIRoute = async () => {
  const pages = (await getAllPages())
    .filter((p) => p.section !== 'about' || p.id === 'blog')
    .sort((a, b) => b.updated.getTime() - a.updated.getTime() || a.url.localeCompare(b.url))
    .slice(0, 40);
  const lastBuild = pages[0]?.updated ?? new Date();
  const items = pages
    .map((p) => {
      const link = new URL(p.url, SITE.url).href;
      return `    <item>\n      <title>${esc(p.h1)}</title>\n      <link>${link}</link>\n      <guid isPermaLink="true">${link}</guid>\n      <pubDate>${p.updated.toUTCString()}</pubDate>\n      <description>${esc(p.description)}</description>\n    </item>`;
    })
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>${esc(SITE.name)}</title>\n    <link>${SITE.url}/</link>\n    <atom:link href="${SITE.url}/rss.xml" rel="self" type="application/rss+xml" />\n    <description>${esc(SITE.description)}</description>\n    <language>zh-CN</language>\n    <lastBuildDate>${lastBuild.toUTCString()}</lastBuildDate>\n${items}\n  </channel>\n</rss>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
