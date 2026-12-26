import type { APIRoute } from 'astro';
import { SITE } from '../data/site';
import { getAllPages, isoDate } from '../lib/pages';

// 只收录可索引的 canonical 页面；lastmod 取正文更新日期与所依赖发行数据实质变化日期中的较新者。
export const GET: APIRoute = async () => {
  const pages = await getAllPages();
  const urls = pages
    .sort((a, b) => a.url.localeCompare(b.url))
    .map((p) => `  <url>\n    <loc>${new URL(p.url, SITE.url).href}</loc>\n    <lastmod>${isoDate(p.updated)}</lastmod>\n  </url>`)
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
