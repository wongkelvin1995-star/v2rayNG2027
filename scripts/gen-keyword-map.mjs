#!/usr/bin/env node
/**
 * 根据内容 frontmatter 与构建产物生成 docs/KEYWORD-MAP.md 中的页面清单，避免文档与实际页面脱节。
 * 用法：npm run build && node scripts/gen-keyword-map.mjs
 */
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOCS = path.join(root, 'src/content/docs');
const DIST = path.join(root, 'dist');
const OUT = path.join(root, 'docs/KEYWORD-MAP.md');

async function walk(dir, ext) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(full, ext)));
    else if (e.name.endsWith(ext)) out.push(full);
  }
  return out;
}

const INTENT = {
  hub: '导航 / 选型',
  download: '下载',
  doc: '教程 / 信息',
  trouble: '排错',
  versions: '版本',
};

const pages = [];
for (const file of await walk(DOCS, '.mdx')) {
  const raw = (await readFile(file, 'utf8')).replace(/^\uFEFF/, '');
  const fm = YAML.parse(raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)[1]);
  if (fm.draft) continue;
  const id = path.relative(DOCS, file).replace(/\\/g, '/').replace(/\.mdx$/, '');
  pages.push({
    url: `/${id}/`,
    keyword: fm.keyword,
    priority: fm.priority,
    title: fm.title,
    h1: fm.h1,
    description: fm.description,
    intent: INTENT[fm.template ?? 'doc'],
    published: String(fm.published).slice(0, 10),
  });
}
// 不在内容集合中的静态页面（与 src/lib/pages.ts 保持一致）
pages.push(
  { url: '/', keyword: 'V2Ray', priority: 'P0', title: 'V2Ray 下载与使用教程 2027｜V2Ray 中文指南', h1: 'V2Ray 下载、客户端与使用指南', description: '了解 V2Ray、V2Fly 与 Xray 内核，按设备查找 v2rayN、v2rayNG、v2flyNG 的上游下载来源、安装配置课程和常见问题。', intent: '综合入口', published: '2026-12-24' },
  { url: '/lab/', keyword: 'V2Ray 配置检查工具', priority: 'P1', title: 'V2Ray 配置检查工具｜本地 JSON 语法校验', h1: 'V2Ray 配置检查工具（本地运行）', description: '在浏览器本地检查 V2Ray / Xray JSON 配置的语法与常见结构问题。', intent: '工具', published: '2026-12-24' },
  { url: '/lab/package-selector/', keyword: 'V2Ray 安装包选择器', priority: 'P1', title: 'V2Ray 安装包选择器｜按系统与架构匹配发行文件', h1: 'V2Ray 安装包选择器', description: '手动选择系统、CPU 架构与包类型，匹配上游发行文件。', intent: '工具', published: '2026-12-24' },
  { url: '/site-map/', keyword: '站点地图', priority: 'support', title: '站点地图｜V2Ray 2027 中文指南全部页面', h1: '站点地图', description: '按栏目列出全部页面。', intent: '导航', published: '2026-12-24' },
);

// 机场推荐专区（数据驱动页面）
const pagesMeta = JSON.parse(await readFile(path.join(root, 'src/data/provider-pages.json'), 'utf8')).pages;
const noteData = JSON.parse(await readFile(path.join(root, 'src/data/provider-notes.json'), 'utf8'));
const providerData = JSON.parse(await readFile(path.join(root, 'src/data/providers.json'), 'utf8')).providers;
for (const m of pagesMeta) pages.push({ url: `/${m.id}/`, keyword: m.keyword, priority: 'P2', title: m.title, h1: m.h1, description: m.description, intent: '选购（推广）', published: noteData.publishedAt });
for (const p of providerData) {
  const m = noteData.providers[p.slug];
  pages.push({ url: `/subscription/providers/${p.slug}/`, keyword: `${p.name}机场`, priority: 'P2', title: m.title, h1: m.h1, description: m.description, intent: '选购（推广）', published: noteData.publishedAt });
}

// 入链数：统计 dist 中其它页面正文（<main>）里指向该页的链接所在页面数
const inbound = new Map(pages.map((p) => [p.url, new Set()]));
if (existsSync(DIST)) {
  for (const file of await walk(DIST, '.html')) {
    const rel = '/' + path.relative(DIST, file).replace(/\\/g, '/');
    const from = rel === '/index.html' ? '/' : rel.replace(/index\.html$/, '');
    const html = await readFile(file, 'utf8');
    const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? '';
    for (const m of main.matchAll(/href="(\/[^"#]*)/g)) if (inbound.has(m[1]) && m[1] !== from) inbound.get(m[1]).add(from);
  }
}

const order = { P0: 0, P1: 1, P2: 2, support: 3 };
pages.sort((a, b) => order[a.priority] - order[b.priority] || a.url.localeCompare(b.url));
const cell = (s) => String(s).replace(/\|/g, '\\|');
const table = [
  '| 优先级 | URL | 主关键词 | 意图 | Title | H1 | 正文入链页数 | 上线日期 |',
  '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ...pages.map((p) => `| ${p.priority} | \`${p.url}\` | ${cell(p.keyword)} | ${p.intent} | ${cell(p.title)} | ${cell(p.h1)} | ${inbound.get(p.url).size} | ${p.published} |`),
].join('\n');
const descTable = ['| URL | Description |', '| --- | --- |', ...pages.map((p) => `| \`${p.url}\` | ${cell(p.description)} |`)].join('\n');

const START = '<!-- AUTO:PAGES:START -->';
const END = '<!-- AUTO:PAGES:END -->';
const block = `${START}\n\n共 ${pages.length} 个已发布页面（P0 ${pages.filter((p) => p.priority === 'P0').length}，P1 ${pages.filter((p) => p.priority === 'P1').length}，P2 ${pages.filter((p) => p.priority === 'P2').length}，支撑 ${pages.filter((p) => p.priority === 'support').length}）。canonical 均为 \`https://v2rayng2027.blog\` + URL（自引用）。本节由 \`scripts/gen-keyword-map.mjs\` 生成，请勿手改。\n\n${table}\n\n### Description 一览\n\n${descTable}\n\n${END}`;

if (!existsSync(OUT)) {
  console.error('docs/KEYWORD-MAP.md 不存在，请先创建带有 AUTO:PAGES 标记的文件');
  process.exit(1);
}
const doc = await readFile(OUT, 'utf8');
if (!doc.includes(START) || !doc.includes(END)) {
  console.error('docs/KEYWORD-MAP.md 中缺少 AUTO:PAGES 标记');
  process.exit(1);
}
await writeFile(OUT, doc.slice(0, doc.indexOf(START)) + block + doc.slice(doc.indexOf(END) + END.length), 'utf8');
console.log(`已更新 docs/KEYWORD-MAP.md：${pages.length} 个页面`);
