#!/usr/bin/env node
/**
 * IndexNow 辅助脚本（https://www.indexnow.org/documentation）
 *
 *   node scripts/indexnow.mjs --init
 *       在本地生成一个随机 key，并写入 public/<key>.txt（内容即 key 本身）。
 *       key 文件需要随站点一起部署，部署后应能通过 https://v2rayng2027.blog/<key>.txt 访问。
 *
 *   node scripts/indexnow.mjs --submit [--since=YYYY-MM-DD] [--urls=a,b,c] [--dry-run]
 *       只提交新增或实质更新的 URL：默认读取 dist/sitemap.xml 中 lastmod 不早于 --since 的条目
 *       （不给 --since 时取 reports/indexnow-log.json 中上次成功提交的日期；首次运行必须显式给出）。
 *       提交前会先请求 key 文件确认线上可访问；结果追加到 reports/indexnow-log.json。
 *
 * 注意：
 *  - 本脚本不会自动运行。站点尚未部署、或你没有该域名的控制权时不要提交。
 *  - HTTP 200 / 202 只表示搜索引擎"已接收"，不代表已抓取或已收录。
 *  - 不要重复提交没有变化的 URL。
 */
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = 'v2rayng2027.blog';
const ORIGIN = `https://${HOST}`;
const PUB = path.join(root, 'public');
const LOG = path.join(root, 'reports', 'indexnow-log.json');
const args = process.argv.slice(2);
const opt = (name) => args.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];

async function findKey() {
  if (process.env.INDEXNOW_KEY) return process.env.INDEXNOW_KEY;
  if (!existsSync(PUB)) return null;
  for (const f of await readdir(PUB)) {
    const m = f.match(/^([a-f0-9]{32})\.txt$/);
    if (m && (await readFile(path.join(PUB, f), 'utf8')).trim() === m[1]) return m[1];
  }
  return null;
}

if (args.includes('--init')) {
  const existing = await findKey();
  if (existing) {
    console.log(`已存在 key 文件 public/${existing}.txt，未重新生成。`);
  } else {
    const key = randomBytes(16).toString('hex');
    await mkdir(PUB, { recursive: true });
    await writeFile(path.join(PUB, `${key}.txt`), key, 'utf8');
    console.log(`已生成 public/${key}.txt`);
    console.log(`部署后请确认 ${ORIGIN}/${key}.txt 可以访问，再运行 --submit。`);
  }
  process.exit(0);
}

if (!args.includes('--submit')) {
  console.log('用法：node scripts/indexnow.mjs --init | --submit [--since=YYYY-MM-DD] [--urls=…] [--dry-run]');
  process.exit(0);
}

const key = await findKey();
if (!key) {
  console.error('没有找到 IndexNow key。请先运行 npm run indexnow:init 并部署 key 文件。');
  process.exit(1);
}

const log = existsSync(LOG) ? JSON.parse(await readFile(LOG, 'utf8')) : { submissions: [] };
let urlList;
if (opt('urls')) {
  urlList = opt('urls').split(',').map((u) => (u.startsWith('http') ? u : ORIGIN + u));
} else {
  const since = opt('since') ?? log.submissions.filter((s) => s.accepted).at(-1)?.date;
  if (!since) {
    console.error('首次提交请显式指定 --since=YYYY-MM-DD 或 --urls=…，避免把全站当作"更新"批量提交。');
    process.exit(1);
  }
  const sitemap = path.join(root, 'dist', 'sitemap.xml');
  if (!existsSync(sitemap)) {
    console.error('找不到 dist/sitemap.xml，请先构建。');
    process.exit(1);
  }
  const xml = await readFile(sitemap, 'utf8');
  urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)<\/lastmod>/g)].filter((m) => m[2] >= since).map((m) => m[1]);
}
urlList = [...new Set(urlList)].filter((u) => u.startsWith(ORIGIN + '/'));
if (urlList.length === 0) {
  console.log('没有需要提交的 URL。');
  process.exit(0);
}

const payload = { host: HOST, key, keyLocation: `${ORIGIN}/${key}.txt`, urlList };
console.log(`待提交 ${urlList.length} 个 URL：`);
urlList.forEach((u) => console.log(`  ${u}`));
if (args.includes('--dry-run')) {
  console.log('\n--dry-run：未发送请求。');
  process.exit(0);
}

// 提交前确认 key 文件线上可访问
try {
  const res = await fetch(payload.keyLocation, { signal: AbortSignal.timeout(15000) });
  const body = (await res.text()).trim();
  if (!res.ok || body !== key) throw new Error(`HTTP ${res.status}，内容${body === key ? '一致' : '不一致'}`);
} catch (e) {
  console.error(`key 文件无法从线上访问（${e.message}）。请先部署站点，或手动在 Bing Webmaster Tools 提交 URL。`);
  process.exit(1);
}

const entry = { date: new Date().toISOString().slice(0, 10), at: new Date().toISOString(), count: urlList.length, urls: urlList };
for (let attempt = 1; attempt <= 3; attempt++) {
  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(30000),
    });
    entry.status = res.status;
    entry.attempts = attempt;
    entry.accepted = res.status === 200 || res.status === 202;
    if (entry.accepted || (res.status >= 400 && res.status < 500 && res.status !== 429)) break;
  } catch (e) {
    entry.error = e.message;
    entry.attempts = attempt;
  }
  await new Promise((r) => setTimeout(r, attempt * 5000));
}
log.submissions.push(entry);
await mkdir(path.dirname(LOG), { recursive: true });
await writeFile(LOG, JSON.stringify(log, null, 2) + '\n', 'utf8');
console.log(
  entry.accepted
    ? `\n已接收（HTTP ${entry.status}）。这只表示请求被接受，不代表已抓取或收录。`
    : `\n提交未被接受（${entry.status ?? entry.error}）。已记录到 reports/indexnow-log.json，可稍后重试。`,
);
process.exit(entry.accepted ? 0 : 2);
