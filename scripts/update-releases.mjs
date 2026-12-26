#!/usr/bin/env node
/**
 * 从 GitHub 公开 Releases API 拉取五个上游项目的发行元数据，写入 src/data/releases.json。
 *
 * 原则：
 *  - 只读取公开元数据（tag、发布时间、资产名、大小、下载地址、GitHub 给出的 sha256 摘要），
 *    不下载、不执行任何发行文件。
 *  - 请求失败 / 被限速时保留上一次已验证快照，只记录 lastFetchError，不伪造更新。
 *  - 只有 tag 或资产发生实质变化才更新 dataChangedAt（页面 lastmod 依赖它）。
 *  - 草稿不采用；预发布与稳定版分开保存，绝不混称"最新版"。
 *
 * 用法：
 *   node scripts/update-releases.mjs                 # 在线拉取（可设 GITHUB_TOKEN 提高限额）
 *   node scripts/update-releases.mjs --from-cache <目录>   # 用已保存的 API 响应离线生成
 *   node scripts/update-releases.mjs --dry-run       # 只打印差异，不写文件
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyAsset } from './lib/classify-asset.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(root, 'src', 'data', 'releases.json');
const CLIENTS = path.join(root, 'src', 'data', 'clients.json');

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const cacheIdx = args.indexOf('--from-cache');
const cacheDir = cacheIdx >= 0 ? args[cacheIdx + 1] : null;
const today = new Date().toISOString().slice(0, 10);

const HISTORY_LIMIT = 8;

async function readJson(file, fallback) {
  if (!existsSync(file)) return fallback;
  return JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
}

async function fetchJson(url) {
  const headers = {
    'User-Agent': 'release-metadata-check',
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(30000) });
  if (res.status === 403 || res.status === 429) {
    const reset = res.headers.get('x-ratelimit-reset');
    const when = reset ? new Date(Number(reset) * 1000).toISOString() : '未知';
    throw new Error(`GitHub API 限速或拒绝（HTTP ${res.status}），限额重置时间 ${when}`);
  }
  if (res.status === 404) throw new Error(`HTTP 404：仓库或发行不存在（可能已迁移/删除）：${url}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}：${url}`);
  return res.json();
}

async function loadReleases(repo) {
  if (cacheDir) {
    const base = repo.replace('/', '__');
    const list = await readJson(path.join(cacheDir, `${base}.json`), null);
    const latest = await readJson(path.join(cacheDir, `${base}__latest.json`), null);
    if (!list) throw new Error(`缓存缺少 ${base}.json`);
    return { list, latest };
  }
  const list = await fetchJson(`https://api.github.com/repos/${repo}/releases?per_page=30`);
  let latest = null;
  if (!list.some((r) => !r.draft && !r.prerelease)) {
    // 最近 30 个全是预发布时，再向 /releases/latest 询问最近的稳定版
    try {
      latest = await fetchJson(`https://api.github.com/repos/${repo}/releases/latest`);
    } catch (err) {
      console.warn(`  ! ${repo} 无法获取 latest：${err.message}`);
    }
  }
  return { list, latest };
}

function toRelease(project, raw) {
  if (!raw) return null;
  const byName = new Map(raw.assets.map((a) => [a.name, a]));
  const assets = [];
  for (const a of raw.assets) {
    const c = classifyAsset(project.slug, a.name);
    if (c.role !== 'package') continue;
    if (!a.browser_download_url?.startsWith('https://github.com/')) continue;
    const sig = byName.get(`${a.name}.sig`);
    const dgst = byName.get(`${a.name}.dgst`);
    const entry = {
      assetName: a.name,
      platform: c.platform,
      architecture: c.architecture,
      packageType: c.packageType,
      variant: c.variant,
      url: a.browser_download_url,
      size: a.size,
    };
    if (typeof a.digest === 'string' && a.digest.startsWith('sha256:')) {
      entry.sha256 = a.digest.slice(7);
    }
    if (sig) entry.signatureUrl = sig.browser_download_url;
    if (dgst) entry.checksumUrl = dgst.browser_download_url;
    assets.push(entry);
  }
  const key = [...byName.keys()].find((n) => /public-key\.asc$/.test(n));
  return {
    version: raw.tag_name.replace(/^v/, ''),
    tag: raw.tag_name,
    releaseChannel: raw.prerelease ? 'prerelease' : 'stable',
    publishedAt: raw.published_at,
    releaseUrl: raw.html_url,
    publicKeyUrl: key ? byName.get(key).browser_download_url : undefined,
    assetCount: raw.assets.length,
    assets,
  };
}

function fingerprint(p) {
  const pick = (r) => (r ? [r.tag, r.publishedAt, ...r.assets.map((a) => `${a.assetName}:${a.size}:${a.sha256 ?? ''}`)] : []);
  return JSON.stringify([pick(p.stable), pick(p.prerelease)]);
}

const clients = await readJson(CLIENTS, null);
if (!clients) throw new Error('缺少 src/data/clients.json');
const previous = await readJson(OUT, { schema: 1, projects: {} });
const next = { schema: 1, generatedAt: new Date().toISOString(), projects: {} };
let changed = 0;
let failed = 0;

for (const project of clients.projects) {
  const prev = previous.projects?.[project.slug];
  process.stdout.write(`${project.repo} … `);
  try {
    const { list, latest } = await loadReleases(project.repo);
    const visible = list.filter((r) => !r.draft);
    const stableRaw = visible.find((r) => !r.prerelease) ?? (latest && !latest.draft && !latest.prerelease ? latest : null);
    const newestRaw = visible[0] ?? null;
    // 只有当最新的发行是预发布、且比稳定版更新时，才单独保留预发布快照
    const preRaw =
      newestRaw && newestRaw.prerelease && (!stableRaw || new Date(newestRaw.published_at) > new Date(stableRaw.published_at))
        ? newestRaw
        : null;
    const entry = {
      slug: project.slug,
      repo: project.repo,
      sourceId: project.releaseSourceId,
      fetchStatus: 'ok',
      verifiedAt: today,
      stable: toRelease(project, stableRaw),
      prerelease: toRelease(project, preRaw),
      history: visible.slice(0, HISTORY_LIMIT).map((r) => ({
        tag: r.tag_name,
        publishedAt: r.published_at,
        releaseChannel: r.prerelease ? 'prerelease' : 'stable',
        releaseUrl: r.html_url,
      })),
    };
    if (stableRaw && !entry.history.some((h) => h.tag === stableRaw.tag_name)) {
      entry.history.push({
        tag: stableRaw.tag_name,
        publishedAt: stableRaw.published_at,
        releaseChannel: 'stable',
        releaseUrl: stableRaw.html_url,
      });
    }
    const isChanged = !prev || fingerprint(prev) !== fingerprint(entry);
    entry.dataChangedAt = isChanged ? today : prev.dataChangedAt;
    if (isChanged) changed += 1;
    next.projects[project.slug] = entry;
    console.log(
      `ok  稳定版 ${entry.stable?.tag ?? '无'}${entry.prerelease ? `，预发布 ${entry.prerelease.tag}` : ''}${isChanged ? '  [有变化]' : ''}`,
    );
  } catch (err) {
    failed += 1;
    console.log(`失败：${err.message}`);
    if (prev) {
      next.projects[project.slug] = { ...prev, fetchStatus: 'stale', lastFetchError: `${today} ${err.message}` };
    } else {
      next.projects[project.slug] = {
        slug: project.slug,
        repo: project.repo,
        sourceId: project.releaseSourceId,
        fetchStatus: 'unavailable',
        lastFetchError: `${today} ${err.message}`,
        stable: null,
        prerelease: null,
        history: [],
      };
    }
  }
}

console.log(`\n项目 ${clients.projects.length} 个：有变化 ${changed}，失败 ${failed}`);
if (dryRun) {
  console.log('--dry-run：未写入文件');
} else if (changed === 0 && failed === 0 && existsSync(OUT)) {
  // 无实质变化时只刷新核验日期，不改动 dataChangedAt
  await writeFile(OUT, JSON.stringify(next, null, 2) + '\n', 'utf8');
  console.log('无实质变化：仅刷新 verifiedAt');
} else {
  await mkdir(path.dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify(next, null, 2) + '\n', 'utf8');
  console.log(`已写入 ${path.relative(root, OUT)}`);
}
if (failed > 0) process.exitCode = 2;
