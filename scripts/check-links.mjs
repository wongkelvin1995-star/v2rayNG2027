#!/usr/bin/env node
/**
 * 链接检查（读取 dist/）：
 *  - 站内链接：目标页面 / 文件必须存在；锚点必须能在目标页找到；必须带尾斜杠
 *  - 重点页面不能是孤立页（至少被一个其它页面的正文链接到）
 *  - 外链：必须是 https；加 --external 时逐个发起 HEAD/GET 请求
 *      · 2xx/3xx 记为通过
 *      · 超时、限速（403/429）、网络错误单独列出，**不算通过**
 *      · 下载链接必须落在 github.com 的上游仓库下，并与 releases.json 逐条对账
 *
 * 用法：
 *   npm run check:links              # 只查站内与对账
 *   npm run check:links:external     # 额外请求外链（较慢，受 GitHub 限速影响）
 */
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIST = path.join(root, 'dist');
const ORIGIN = 'https://v2rayng2027.blog';
const external = process.argv.includes('--external');
const limitArg = process.argv.find((a) => a.startsWith('--limit='));
const limit = limitArg ? Number(limitArg.split('=')[1]) : Infinity;

if (!existsSync(DIST)) {
  console.error('找不到 dist/，请先运行 npm run build');
  process.exit(1);
}

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(full)));
    else out.push(full);
  }
  return out;
}

const decode = (s) => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'");
const allFiles = (await walk(DIST)).map((f) => '/' + path.relative(DIST, f).replace(/\\/g, '/'));
const fileSet = new Set(allFiles);
const htmlFiles = allFiles.filter((f) => f.endsWith('.html'));
const urlOfFile = (f) => (f === '/index.html' ? '/' : f.endsWith('/index.html') ? f.slice(0, -'index.html'.length) : f);

const pages = new Map();
for (const f of htmlFiles) {
  const html = await readFile(path.join(DIST, f), 'utf8');
  const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => decode(m[1])));
  const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i)?.[1] ?? '';
  pages.set(urlOfFile(f), { html, ids, main });
}

const errors = [];
const inbound = new Map([...pages.keys()].map((u) => [u, new Set()]));
const externalLinks = new Map();

for (const [url, page] of pages) {
  for (const m of page.html.matchAll(/<a\b[^>]*\shref="([^"]*)"[^>]*>/gi)) {
    const href = decode(m[1]);
    const inMain = page.main.includes(m[0]);
    if (href.startsWith('mailto:')) continue;
    if (href.startsWith('http://')) {
      errors.push(`${url}  外链不是 https：${href}`);
      continue;
    }
    if (href.startsWith('https://')) {
      if (href.startsWith(ORIGIN)) errors.push(`${url}  站内链接写成了绝对地址：${href}`);
      else externalLinks.set(href, [...(externalLinks.get(href) ?? []), url]);
      continue;
    }
    if (href.startsWith('#')) {
      const id = decodeURIComponent(href.slice(1));
      if (id && !page.ids.has(id)) errors.push(`${url}  页内锚点不存在：${href}`);
      continue;
    }
    if (!href.startsWith('/')) {
      errors.push(`${url}  相对链接应写成以 / 开头的绝对路径：${href}`);
      continue;
    }
    const [pathname, hash] = href.split('#');
    if (pages.has(pathname)) {
      if (hash && !pages.get(pathname).ids.has(decodeURIComponent(hash))) errors.push(`${url}  目标页没有锚点 #${hash}：${href}`);
      if (inMain && pathname !== url) inbound.get(pathname).add(url);
    } else if (fileSet.has(pathname)) {
      /* 静态文件，如 /rss.xml */
    } else if (pages.has(pathname + '/')) {
      errors.push(`${url}  站内链接缺少尾斜杠：${href}`);
    } else {
      errors.push(`${url}  站内链接指向不存在的地址：${href}`);
    }
  }
  for (const m of page.html.matchAll(/<(?:img|script|link)\b[^>]*\s(?:src|href)="(\/[^"]*)"/gi)) {
    const p = decode(m[1]).split('?')[0];
    if (!fileSet.has(p) && !pages.has(p)) errors.push(`${url}  引用的资源不存在：${p}`);
  }
}

// 孤立页
const orphans = [...inbound].filter(([u, set]) => set.size === 0 && u !== '/' && u !== '/404.html').map(([u]) => u);
orphans.forEach((u) => errors.push(`${u}  孤立页面：没有任何其它页面的正文链接到它`));

// 下载链接与 releases.json 对账
const releases = JSON.parse(await readFile(path.join(root, 'src/data/releases.json'), 'utf8'));
const known = new Set();
const repos = new Set();
for (const p of Object.values(releases.projects)) {
  repos.add(p.repo);
  for (const rel of [p.stable, p.prerelease]) {
    if (!rel) continue;
    for (const a of rel.assets) {
      known.add(a.url);
      if (a.signatureUrl) known.add(a.signatureUrl);
      if (a.checksumUrl) known.add(a.checksumUrl);
      const expectedPrefix = `https://github.com/${p.repo}/releases/download/${rel.tag}/`;
      if (!a.url.startsWith(expectedPrefix)) errors.push(`releases.json  ${p.slug} 的资产地址不在本项目本版本的发行路径下：${a.url}`);
      if (!a.url.endsWith('/' + encodeURIComponent(a.assetName)) && !a.url.endsWith('/' + a.assetName)) errors.push(`releases.json  资产地址与文件名不一致：${a.assetName}`);
    }
  }
}
let downloadCount = 0;
for (const [href, from] of externalLinks) {
  if (!/\/releases\/download\//.test(href)) continue;
  downloadCount += 1;
  if (!known.has(href)) errors.push(`${from[0]}  下载链接不在 releases.json 的已核验资产中：${href}`);
}

console.log(`页面 ${pages.size} 个，站内文件 ${allFiles.length} 个，外链 ${externalLinks.size} 个（其中下载/校验文件链接 ${downloadCount} 个，已与 releases.json 逐条对账）`);

// 外链在线检查
const unresolved = [];
if (external) {
  const targets = [...externalLinks.keys()].slice(0, limit);
  console.log(`\n开始请求 ${targets.length} 个外链…`);
  let ok = 0;
  const queue = [...targets];
  async function probe(href) {
    for (const method of ['HEAD', 'GET']) {
      try {
        const res = await fetch(href, {
          method,
          redirect: 'follow',
          signal: AbortSignal.timeout(20000),
          headers: { 'User-Agent': 'link-check', ...(method === 'GET' ? { Range: 'bytes=0-0' } : {}) },
        });
        await res.body?.cancel();
        if (res.ok || res.status === 206) return { state: 'ok', status: res.status };
        if (res.status === 403 || res.status === 429) return { state: 'limited', status: res.status };
        if (method === 'HEAD' && (res.status === 405 || res.status === 404 || res.status >= 500)) continue;
        return { state: 'broken', status: res.status };
      } catch (e) {
        if (method === 'GET') return { state: e.name === 'TimeoutError' ? 'timeout' : 'network', status: e.message };
      }
    }
    return { state: 'broken', status: '无响应' };
  }
  async function worker() {
    while (queue.length) {
      const href = queue.shift();
      const r = await probe(href);
      if (r.state === 'ok') ok += 1;
      else if (r.state === 'broken') errors.push(`${externalLinks.get(href)[0]}  外链失效（${r.status}）：${href}`);
      else unresolved.push(`${r.state}（${r.status}）：${href}`);
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  console.log(`外链：通过 ${ok}，失效 ${errors.filter((e) => e.includes('外链失效')).length}，未能确认 ${unresolved.length}`);
  if (unresolved.length) {
    console.log('\n未能确认（超时 / 限速 / 网络错误，不计为通过，需人工复查）：');
    unresolved.forEach((u) => console.log(`  ? ${u}`));
  }
} else {
  console.log('（未请求外链；需要时运行 npm run check:links:external）');
}

if (errors.length) {
  console.log(`\n错误 ${errors.length} 条：`);
  errors.forEach((e) => console.log(`  ✗ ${e}`));
  process.exit(1);
}
if (unresolved.length) {
  console.log('\n站内链接通过；外链有未能确认的条目。');
  process.exit(2);
}
console.log('\n✓ 链接检查通过');
