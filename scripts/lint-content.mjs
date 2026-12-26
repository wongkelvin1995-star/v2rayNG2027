#!/usr/bin/env node
/**
 * 内容静态检查（不需要构建）：
 *  - frontmatter 必填字段与长度
 *  - 站内链接必须指向已存在的页面
 *  - sources 必须在 sources.json / sources-extra 中登记
 *  - MDX 易错写法（正文里的裸 < { }）
 *  - 禁用表述（无条件绕过系统安全、虚假承诺、冒充官方等）
 *  - 疑似真实凭据（UUID、长 token）
 *
 * 用法：node scripts/lint-content.mjs [文件或目录 ...]   默认检查 src/content/docs
 */
import { readFile, readdir } from 'node:fs/promises';
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOCS = path.join(root, 'src', 'content', 'docs');

/** 不在内容集合中的静态路由 */
const STATIC_ROUTES = ['/', '/lab/', '/lab/package-selector/', '/site-map/', '/rss.xml', '/sitemap.xml'];
const ALLOWED_UUID = new Set(['00000000-0000-4000-8000-000000000000', '11111111-1111-4111-8111-111111111111']);
const COMPONENTS = ['Callout', 'ReleaseTable', 'AssetFilter', 'ReleaseSnapshot', 'ReleaseHistory', 'LinkCards', 'ReleaseNotes', 'SourceTable', 'ContactChannels', 'ProviderPicks'];
const SECTIONS = ['clients', 'v2rayn', 'v2rayng', 'v2flyng', 'download', 'compare', 'tutorial', 'guide', 'config', 'protocols', 'versions', 'troubleshooting', 'blog', 'about'];

const BANNED = [
  [/关闭(杀毒|防火墙|安全软件|Defender|SmartScreen|Gatekeeper)/i, '不得建议关闭系统安全软件'],
  [/(仍要运行|直接放行|无视|忽略)[^。]{0,12}(警告|提示)/, '不得建议无条件放行系统安全警告'],
  [/"allowInsecure"\s*:\s*true/, '示例不得跳过证书验证'],
  [/(最快|最安全|最稳定|排名第一|第一名|100%|百分百|绝对安全|永久免费)/, '不得使用无法证实的绝对化表述'],
  [/(官方镜像|官方下载站|本站官方)/, '本站不是官方站点，不得自称官方镜像'],
  [/免费(节点|订阅|机场)/, '不提供或推荐免费节点/订阅'],
  [/0\.0\.0\.0/, '示例不得监听 0.0.0.0（除非在明确的风险说明里，需人工确认）'],
];

async function walk(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await walk(full)));
    else if (entry.name.endsWith('.mdx')) out.push(full);
  }
  return out;
}

function idOf(file) {
  return path.relative(DOCS, file).replace(/\\/g, '/').replace(/\.mdx$/, '');
}

function stripCode(body) {
  // 去掉围栏代码与行内代码，保留行号
  return body
    .replace(/```[\s\S]*?```/g, (m) => m.replace(/[^\n]/g, ''))
    .replace(/`[^`\n]*`/g, (m) => ' '.repeat(m.length));
}

async function loadSourceIds() {
  const ids = new Set();
  const main = JSON.parse(await readFile(path.join(root, 'src/data/sources.json'), 'utf8'));
  main.sources.forEach((s) => ids.add(s.id));
  const extraDir = path.join(root, 'src/data/sources-extra');
  if (existsSync(extraDir)) {
    for (const f of await readdir(extraDir)) {
      if (!f.endsWith('.json')) continue;
      try {
        const extra = JSON.parse((await readFile(path.join(extraDir, f), 'utf8')).replace(/^\uFEFF/, ''));
        for (const s of extra.sources ?? []) {
          for (const k of ['id', 'project', 'title', 'url', 'version', 'checkedAt', 'status', 'license', 'supports']) {
            if (typeof s[k] !== 'string' || !s[k]) console.log(`✗ sources-extra/${f}: 条目 ${s.id ?? '?'} 缺少字段 ${k}`), (process.exitCode = 1);
          }
          if (!/^https:\/\//.test(s.url ?? '')) console.log(`✗ sources-extra/${f}: ${s.id} 的 url 必须是 https`), (process.exitCode = 1);
          ids.add(s.id);
        }
      } catch (err) {
        console.log(`✗ sources-extra/${f}: JSON 解析失败 ${err.message}`);
        process.exitCode = 1;
      }
    }
  }
  return ids;
}

const allFiles = existsSync(DOCS) ? await walk(DOCS) : [];
const planned = JSON.parse(await readFile(path.join(root, 'src/data/planned-routes.json'), 'utf8')).routes;
const routes = new Set([...STATIC_ROUTES, ...planned, ...allFiles.map((f) => `/${idOf(f)}/`)]);
const sourceIds = await loadSourceIds();

const targets = process.argv.slice(2);
let files = allFiles;
if (targets.length) {
  files = [];
  for (const t of targets) {
    const full = path.resolve(t);
    if (!existsSync(full)) {
      console.log(`✗ 找不到 ${t}`);
      process.exitCode = 1;
    } else if (statSync(full).isDirectory()) files.push(...(await walk(full)));
    else files.push(full);
  }
}

let errors = 0;
let warnings = 0;
const seen = { title: new Map(), description: new Map(), h1: new Map() };

for (const file of allFiles) {
  // 唯一性检查总是覆盖全集
  const raw = (await readFile(file, 'utf8')).replace(/^\uFEFF/, '');
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) continue;
  try {
    const fm = YAML.parse(m[1]);
    for (const k of ['title', 'description', 'h1']) {
      if (!fm?.[k]) continue;
      const list = seen[k].get(fm[k]) ?? [];
      list.push(idOf(file));
      seen[k].set(fm[k], list);
    }
  } catch {
    /* 下面逐文件检查时报告 */
  }
}

for (const file of files) {
  const id = idOf(file);
  const rel = path.relative(root, file).replace(/\\/g, '/');
  const problems = [];
  const warn = [];
  const raw = (await readFile(file, 'utf8')).replace(/^\uFEFF/, '');
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!m) {
    console.log(`✗ ${rel}\n    缺少 frontmatter`);
    errors += 1;
    continue;
  }
  let fm;
  try {
    fm = YAML.parse(m[1]);
  } catch (err) {
    console.log(`✗ ${rel}\n    frontmatter YAML 解析失败：${err.message}`);
    errors += 1;
    continue;
  }
  const body = raw.slice(m[0].length);
  const fmLines = m[0].split('\n').length - 1;

  const len = (s) => [...String(s ?? '')].length;
  const need = (k, min, max) => {
    if (typeof fm[k] !== 'string' || !fm[k].trim()) return problems.push(`缺少字段 ${k}`);
    const n = len(fm[k]);
    if (n < min || n > max) problems.push(`${k} 长度 ${n}，应在 ${min}–${max} 字符`);
  };
  need('title', 8, 70);
  need('description', 40, 170);
  need('h1', 4, 60);
  need('navLabel', 2, 24);
  need('lead', 20, 260);
  if (typeof fm.keyword !== 'string') problems.push('缺少字段 keyword');
  if (!SECTIONS.includes(fm.section)) problems.push(`section 无效：${fm.section}`);
  if (!['P0', 'P1', 'support'].includes(fm.priority)) problems.push(`priority 无效：${fm.priority}`);
  for (const k of ['published', 'updated']) {
    const d = new Date(fm[k]);
    if (!fm[k] || Number.isNaN(d.getTime())) problems.push(`${k} 不是有效日期`);
    else if (d.getTime() > Date.now() + 86400000) problems.push(`${k} 是未来日期`);
  }
  for (const k of ['title', 'description', 'h1']) {
    const dup = seen[k].get(fm[k]);
    if (dup && dup.length > 1) problems.push(`${k} 与其它页面重复：${dup.filter((x) => x !== id).join(', ')}`);
  }
  for (const s of fm.sources ?? []) if (!sourceIds.has(s)) problems.push(`sources 中的 "${s}" 未在 sources.json / sources-extra 登记`);
  if (!(fm.sources ?? []).length && fm.section !== 'about') warn.push('没有列出任何 sources');
  for (const f of fm.faq ?? []) {
    if (typeof f?.q !== 'string' || typeof f?.a !== 'string') problems.push('faq 条目必须包含字符串 q 与 a');
  }
  for (const k of ['next']) {
    if (fm[k] && !routes.has(fm[k].href)) problems.push(`next.href 指向不存在的页面：${fm[k].href}`);
  }
  for (const r of fm.related ?? []) if (!routes.has(r)) problems.push(`related 指向不存在的页面：${r}`);

  if (/^#\s/m.test(stripCode(body))) problems.push('正文不能出现一级标题（# ），H1 由模板根据 frontmatter.h1 输出');
  if (/^import\s|^export\s/m.test(stripCode(body))) problems.push('正文不要写 import / export，组件已全局提供');
  if (/<!--/.test(stripCode(body))) problems.push('MDX 不支持 HTML 注释 <!-- -->');

  const plain = stripCode(body);
  plain.split('\n').forEach((line, i) => {
    const ln = i + 1 + fmLines;
    // 允许的 JSX：已登记组件及少量 HTML 标签
    const withoutTags = line
      .replace(new RegExp(`</?(?:${COMPONENTS.join('|')})\\b[^>]*>?`, 'g'), '')
      .replace(/<\/?(?:kbd|br|sub|sup|details|summary|abbr|span|div|figure|figcaption|strong|em|a|ul|ol|li|p|table|thead|tbody|tr|th|td|caption)\b[^>]*>/g, '')
      .replace(/^\s*[\w-]+=(?:"[^"]*"|\{.*\})\s*\/?>?\s*$/, '')
      .replace(/^\s*\/>\s*$/, '');
    if (/</.test(withoutTags)) problems.push(`第 ${ln} 行：正文里有裸 "<"，请改成中文表述、放进行内代码，或写成 &lt;`);
    if (/[{}]/.test(withoutTags) && !/^\s*(items|projects|keys|variants|architectures)=/.test(line) && !/=\{/.test(line) && !/^\s*[\]{}[,]/.test(line) && !/^\s*\{?\s*(href|title|desc)\s*:/.test(line)) {
      problems.push(`第 ${ln} 行：正文里有裸 "{" 或 "}"，MDX 会当作表达式，请放进代码块或行内代码`);
    }
  });

  const text = body;
  for (const [re, msg] of BANNED) {
    const hit = text.match(re);
    if (hit) warn.push(`疑似禁用表述「${hit[0]}」：${msg}（如属否定/警示语境可保留，需人工确认）`);
  }
  for (const u of text.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi) ?? []) {
    if (!ALLOWED_UUID.has(u.toLowerCase())) problems.push(`出现非占位 UUID ${u}，示例只能用 00000000-0000-4000-8000-000000000000`);
  }
  const secretHit = text.match(/(?:token|password|passwd|密码)["']?\s*[:=]\s*["']([A-Za-z0-9+/_-]{16,})["']/i);
  if (secretHit && !/REPLACE|PLACEHOLDER|EXAMPLE|YOUR_/i.test(secretHit[1])) {
    problems.push('疑似真实 token / 密码，示例请使用明显的占位值');
  }

  // 站内链接
  const linkRe = /\]\((\/[^)\s#]*)(#[^)\s]*)?\)|href[=:]\s*["'](\/[^"'#]*)(#[^"']*)?["']/g;
  let lm;
  while ((lm = linkRe.exec(raw))) {
    const href = lm[1] ?? lm[3];
    if (!routes.has(href)) problems.push(`站内链接指向不存在的页面：${href}`);
  }
  if (/\]\((?!https:\/\/|\/|#|mailto:)[^)]+\)/.test(stripCode(body))) problems.push('存在非 https 或相对路径链接，请使用 /path/ 或 https://');
  if (/\]\(http:\/\//.test(body)) problems.push('外链必须使用 https');

  const cjk = (stripCode(body).match(/[\u4e00-\u9fff]/g) ?? []).length;
  if (cjk < 500 && fm.template !== 'versions' && fm.section !== 'about') warn.push(`正文仅约 ${cjk} 个汉字，可能偏薄`);

  if (problems.length || warn.length) {
    console.log(`${problems.length ? '✗' : '!'} ${rel}`);
    problems.forEach((p) => console.log(`    错误：${p}`));
    warn.forEach((w) => console.log(`    提示：${w}`));
  }
  errors += problems.length;
  warnings += warn.length;
}

console.log(`\n内容检查：${files.length} 个文件，错误 ${errors}，提示 ${warnings}`);
if (errors > 0) process.exitCode = 1;
