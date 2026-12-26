import type { APIRoute } from 'astro';
import { render } from 'astro:content';
import { getAllPages, getDocs } from '../lib/pages';

// 站内搜索索引：标题、描述、主关键词与二三级标题。体积小，首次打开搜索框时才加载。
export const GET: APIRoute = async () => {
  const pages = await getAllPages();
  const docs = await getDocs();
  const headingMap = new Map<string, string[]>();
  for (const entry of docs) {
    const { headings } = await render(entry);
    headingMap.set(
      entry.id,
      headings.filter((h) => h.depth <= 3).map((h) => h.text),
    );
  }
  const index = pages.map((p) => ({
    u: p.url,
    t: p.h1,
    d: p.description,
    k: `${p.keyword} ${p.navLabel}`,
    h: headingMap.get(p.id) ?? [],
  }));
  return new Response(JSON.stringify(index), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
