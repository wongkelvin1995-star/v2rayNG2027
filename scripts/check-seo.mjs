#!/usr/bin/env node
/**
 * 构建产物 SEO 检查（读取 dist/）：
 *  - 每页恰好一个 <h1>；title / description / canonical 存在、唯一、长度合理
 *  - canonical 为 https、小写主机、尾斜杠、自引用
 *  - html lang=zh-CN；标题层级不跳级
 *  - JSON-LD 可解析，且不含 aggregateRating / review
 *  - 图片有 alt；没有 meta keywords
 *  - sitemap.xml 与实际页面一致、不含 noindex 页；robots.txt 指向 sitemap
 *  - 五个主词页面的 Title / H1 与规划一致
 *  - Logo 衍生文件存在性与引用一致性
 *  - 正文相似度（发现大段重复）
 *
 * 用法：npm run build && npm run check:seo
 */
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(root, 'dist');
const ORIGIN = 'https://v2rayng2027.blog';

const CORE = {
  '/': { title: 'V2Ray 下载与使用教程 2027｜V2Ray 中文指南', h1: 'V2Ray 下载、客户端与使用指南' },
  '/clients/': { title: 'V2Ray 客户端选择指南｜电脑与安卓客户端对比', h1: 'V2Ray 客户端有哪些？按设备选择适合的软件' },
  '/v2rayn/': { title: 'v2rayN 下载与使用指南｜Windows、Mac、Linux', h1: 'v2rayN 客户端：桌面版安装、配置与更新' },
  '/v2rayng/': { title: 'v2rayNG 安卓下载与使用教程 2027｜APK 版本指南', h1: 'v2rayNG 安卓客户端：下载、导入与设置' },
  '/v2flyng/': { title: 'v2flyNG 安卓客户端｜V2Fly 内核下载与使用', h1: 'v2flyNG 下载、安装与配置说明' },
};

const SPONSORED_LINKS = new Set(JSON.parse(await readFile(path.join(root, 'src/data/providers.json'), 'utf8')).providers.map((p) => p.link));

if (!existsSync(DIST)) {
  console.error('找不到 dist/，请先运行 npm run build');
  process.exit(1);
}

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(full)));
    else if (e.name.endsWith('.html')) out.push(full);
  }
  return out;
}

const decode = (s) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#x27;/g, "'");
const text = (html) => decode(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const attr = (tag, name) => {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
  return m ? decode(m[2] ?? m[3]) : null;
};
const len = (s) => [...s].length;

const errors = [];
const warnings = [];
const err = (page, msg) => errors.push(`${page}  ${msg}`);
const warn = (page, msg) => warnings.push(`${page}  ${msg}`);

const files = await walk(DIST);
const pages = [];

for (const file of files) {
  const rel = path.relative(DIST, file).replace(/\\/g, '/');
  const url = rel === 'index.html' ? '/' : rel.endsWith('/index.html') ? `/${rel.slice(0, -'index.html'.length)}` : `/${rel}`;
  const html = await readFile(file, 'utf8');
  const head = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i)?.[1] ?? '';
  const body = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? '';
  const metas = [...head.matchAll(/<meta\b[^>]*>/gi)].map((m) => m[0]);
  const meta = (key, val) => {
    const tag = metas.find((t) => attr(t, key) === val);
    return tag ? attr(tag, 'content') : null;
  };
  const noindex = /noindex/.test(meta('name', 'robots') ?? '');
  const title = text(head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '');
  const description = meta('name', 'description') ?? '';
  const canonicalTag = [...head.matchAll(/<link\b[^>]*>/gi)].map((m) => m[0]).find((t) => attr(t, 'rel') === 'canonical');
  const canonical = canonicalTag ? attr(canonicalTag, 'href') : null;
  const h1s = [...body.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => text(m[1]));
  const main = body.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? body;
  const headings = [...main.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map((m) => ({ level: Number(m[1]), text: text(m[2]) }));
  const page = { url, file: rel, title, description, canonical, h1s, noindex, html, main };
  pages.push(page);

  if (!/<html[^>]*\slang="zh-CN"/i.test(html)) err(url, 'html 缺少 lang="zh-CN"');
  if (!title) err(url, '缺少 <title>');
  else if (len(title) > 70) warn(url, `title 偏长（${len(title)} 字符）`);
  if (!description) err(url, '缺少 meta description');
  else if (len(description) < 40 || len(description) > 170) warn(url, `description 长度 ${len(description)}，建议 40–170`);
  if (h1s.length !== 1) err(url, `<h1> 数量为 ${h1s.length}，应恰好 1 个`);
  if (metas.some((t) => attr(t, 'name') === 'keywords')) err(url, '不应输出 meta keywords');

  if (!noindex) {
    const expected = ORIGIN + url;
    if (!canonical) err(url, '缺少 canonical');
    else if (canonical !== expected) err(url, `canonical 应为 ${expected}，实际 ${canonical}`);
    if (canonical && canonical !== canonical.toLowerCase()) err(url, 'canonical 含大写字母');
    if (!url.endsWith('/')) err(url, '可索引页面的 URL 应以 / 结尾');
  }

  // 标题层级不跳级
  let prev = 0;
  for (const h of headings) {
    if (prev && h.level > prev + 1) warn(url, `标题层级从 h${prev} 跳到 h${h.level}：「${h.text.slice(0, 24)}」`);
    prev = h.level;
  }

  // 图片 alt
  for (const m of body.matchAll(/<img\b[^>]*>/gi)) {
    if (attr(m[0], 'alt') === null) err(url, `图片缺少 alt：${m[0].slice(0, 80)}`);
    if (!attr(m[0], 'width') || !attr(m[0], 'height')) warn(url, `图片缺少 width/height：${m[0].slice(0, 80)}`);
  }

  // JSON-LD
  for (const m of html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const data = JSON.parse(m[1]);
      const flat = JSON.stringify(data);
      if (/aggregateRating|"review"|"Review"/.test(flat)) err(url, 'JSON-LD 含评分或评论字段');
      const nodes = data['@graph'] ?? [data];
      const types = nodes.map((n) => n['@type']);
      if (!noindex && !types.includes('WebPage')) warn(url, 'JSON-LD 缺少 WebPage');
      const faq = nodes.find((n) => n['@type'] === 'FAQPage');
      if (faq) {
        const visible = text(main);
        for (const q of faq.mainEntity ?? []) {
          if (!visible.includes(q.name.replace(/\s+/g, ' ').trim())) err(url, `FAQPage 中的问题在页面上不可见：${q.name}`);
        }
      }
    } catch (e) {
      err(url, `JSON-LD 解析失败：${e.message}`);
    }
  }

  // OG
  if (!noindex) {
    for (const p of ['og:title', 'og:description', 'og:url', 'og:type']) if (!meta('property', p)) err(url, `缺少 ${p}`);
    const ogImage = meta('property', 'og:image');
    if (!ogImage) warn(url, '没有 og:image');
    else if (!existsSync(path.join(DIST, new URL(ogImage).pathname))) err(url, `og:image 指向的文件不存在：${ogImage}`);
  }

  // 推广链接：必须带 rel=sponsored，且只能出现在机场推荐专区；专区页面必须有披露
  for (const m of body.matchAll(/<a\b[^>]*>/gi)) {
    const href = attr(m[0], 'href') ?? '';
    if (!SPONSORED_LINKS.has(href)) continue;
    if (!url.startsWith('/subscription/providers/')) err(url, `推广链接出现在专区之外：${href}`);
    if (!/\bsponsored\b/.test(attr(m[0], 'rel') ?? '')) err(url, `推广链接缺少 rel="sponsored"：${href}`);
  }
  if (url.startsWith('/subscription/providers/') && !/站长可能获得佣金/.test(text(main))) err(url, '机场推荐页面缺少推广披露');

  // 不实表述
  const visible = text(main);
  for (const re of [/百分百安全/, /永久免费/, /排名第一/, /全网最快/, /官方镜像站?提供/]) {
    if (re.test(visible)) err(url, `出现禁用表述：${re}`);
  }
}

// 唯一性
const indexable = pages.filter((p) => !p.noindex);
for (const key of ['title', 'description']) {
  const map = new Map();
  for (const p of indexable) map.set(p[key], [...(map.get(p[key]) ?? []), p.url]);
  for (const [value, urls] of map) if (urls.length > 1) err(urls.join(' , '), `${key} 重复：「${value.slice(0, 40)}」`);
}
{
  const map = new Map();
  for (const p of indexable) map.set(p.h1s[0], [...(map.get(p.h1s[0]) ?? []), p.url]);
  for (const [value, urls] of map) if (urls.length > 1) err(urls.join(' , '), `H1 重复：「${value}」`);
}

// 五个主词页面
for (const [url, want] of Object.entries(CORE)) {
  const p = pages.find((x) => x.url === url);
  if (!p) {
    err(url, '主词承载页不存在');
    continue;
  }
  if (p.title !== want.title) err(url, `Title 与规划不一致：${p.title}`);
  if (p.h1s[0] !== want.h1) err(url, `H1 与规划不一致：${p.h1s[0]}`);
}

// sitemap / robots
const sitemapFile = path.join(DIST, 'sitemap.xml');
if (!existsSync(sitemapFile)) err('/sitemap.xml', '不存在');
else {
  const xml = await readFile(sitemapFile, 'utf8');
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const lastmods = [...xml.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1]);
  const today = new Date().toISOString().slice(0, 10);
  for (const d of lastmods) if (d > today) err('/sitemap.xml', `lastmod 是未来日期：${d}`);
  const set = new Set(locs);
  for (const loc of locs) {
    if (!loc.startsWith(ORIGIN + '/')) err('/sitemap.xml', `非本站 URL：${loc}`);
    const p = pages.find((x) => ORIGIN + x.url === loc);
    if (!p) err('/sitemap.xml', `收录了不存在的页面：${loc}`);
    else if (p.noindex) err('/sitemap.xml', `收录了 noindex 页面：${loc}`);
  }
  for (const p of indexable) if (!set.has(ORIGIN + p.url)) err('/sitemap.xml', `缺少可索引页面：${p.url}`);
  if (locs.length !== set.size) err('/sitemap.xml', '存在重复 URL');
}
const robotsFile = path.join(DIST, 'robots.txt');
if (!existsSync(robotsFile)) err('/robots.txt', '不存在');
else {
  const robots = await readFile(robotsFile, 'utf8');
  if (!robots.includes(`Sitemap: ${ORIGIN}/sitemap.xml`)) err('/robots.txt', '缺少 Sitemap 指向');
  if (/Disallow:\s*\/\s*$/m.test(robots)) err('/robots.txt', '屏蔽了全站');
}
for (const f of ['rss.xml', 'search-index.json', '404.html']) if (!existsSync(path.join(DIST, f))) err(`/${f}`, '不存在');

// Logo
const logoSource = existsSync(path.join(root, 'assets', 'brand')) ? (await readdir(path.join(root, 'assets', 'brand'))).filter((f) => /\.(webp|png|jpe?g|svg)$/i.test(f)) : [];
const home = pages.find((p) => p.url === '/');
const usesLogoImg = /class="brand__logo"/.test(home?.html ?? '');
if (logoSource.length === 0) {
  warn('Logo', '素材待办：assets/brand/ 下没有站长的 Logo 原图，站点显示临时文字标识，未生成 favicon（见 assets/brand/README.md）');
  if (usesLogoImg) err('Logo', '没有原图却输出了 Logo 图片标签');
} else {
  for (const f of ['brand/logo-192.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png']) {
    if (!existsSync(path.join(DIST, f))) warn('Logo', `缺少 ${f}：原图清晰度不足时会跳过，建议提供更高清的原件`);
  }
  for (const f of ['brand/logo-96.png', 'favicon.ico', 'icon-32.png']) {
    if (!existsSync(path.join(DIST, f))) err('Logo', `有原图但缺少衍生文件 ${f}，请运行 npm run brand 后重新构建`);
  }
  if (!usesLogoImg) err('Logo', '有原图但页面仍在使用临时文字标识');
  for (const p of pages) {
    const count = (p.html.match(/class="brand__logo"/g) ?? []).length;
    if (count < 3) err(p.url, `Logo 图片应出现在页头、移动端菜单与页脚（实际 ${count} 处）`);
  }
}

// 正文相似度：以 12 字滑窗的 Jaccard 粗查大段重复
function shingles(s) {
  const clean = s.replace(/[\s，。、；：！？""''（）()《》\-—·|/\\`*#>\[\]]/g, '');
  const set = new Set();
  for (let i = 0; i + 12 <= clean.length; i += 4) set.add(clean.slice(i, i + 12));
  return set;
}
const bodies = indexable
  .map((p) => {
    const article = p.main.match(/<article[^>]*>([\s\S]*?)<\/article>/i)?.[1];
    if (!article) return null;
    const stripped = article
      .replace(/<table[\s\S]*?<\/table>/gi, '')
      // 由发行数据生成的版本卡片与发行说明概括属于数据部件，不计入正文相似度
      .replace(/<article class="card snapshot"[\s\S]*?<\/article>/gi, '')
      .replace(/<aside class="card" aria-label="发行说明概括"[\s\S]*?<\/aside>/gi, '')
      .replace(/<p class="release-meta"[\s\S]*?<\/p>/gi, '')
      // 机场资料页共用的固定说明与推广入口卡片
      .replace(/<p class="provider-(?:note|cta)[^"]*"[\s\S]*?<\/p>/gi, '')
      .replace(/<aside class="card provider-picks"[\s\S]*?<\/aside>/gi, '')
      .replace(/<section aria-labelledby="page-sources"[\s\S]*?<\/section>/i, '')
      .replace(/<pre[\s\S]*?<\/pre>/gi, '');
    return { url: p.url, set: shingles(text(stripped)) };
  })
  .filter((x) => x && x.set.size > 40);
for (let i = 0; i < bodies.length; i++) {
  for (let j = i + 1; j < bodies.length; j++) {
    const a = bodies[i];
    const b = bodies[j];
    let inter = 0;
    for (const s of a.set) if (b.set.has(s)) inter += 1;
    const ratio = inter / Math.min(a.set.size, b.set.size);
    if (ratio > 0.3) err(`${a.url} ~ ${b.url}`, `正文重复度 ${(ratio * 100).toFixed(0)}%`);
    else if (ratio > 0.15) warn(`${a.url} ~ ${b.url}`, `正文重复度 ${(ratio * 100).toFixed(0)}%，请人工看一下`);
  }
}

console.log(`检查了 ${pages.length} 个 HTML 页面（可索引 ${indexable.length}）`);
if (warnings.length) {
  console.log(`\n提示 ${warnings.length} 条：`);
  warnings.forEach((w) => console.log(`  ! ${w}`));
}
if (errors.length) {
  console.log(`\n错误 ${errors.length} 条：`);
  errors.forEach((e) => console.log(`  ✗ ${e}`));
  process.exit(1);
}
console.log('\n✓ SEO 检查通过');
