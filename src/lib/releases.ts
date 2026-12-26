import releasesJson from '../data/releases.json';
import clientsJson from '../data/clients.json';
import notesJson from '../data/release-notes.json';
import sourcesJson from '../data/sources.json';

export interface Asset {
  assetName: string;
  platform: string;
  architecture: string;
  packageType: string;
  variant: string;
  url: string;
  size: number;
  sha256?: string;
  signatureUrl?: string;
  checksumUrl?: string;
}

export interface Release {
  version: string;
  tag: string;
  releaseChannel: 'stable' | 'prerelease';
  publishedAt: string;
  releaseUrl: string;
  publicKeyUrl?: string;
  assetCount: number;
  assets: Asset[];
}

export interface ProjectReleases {
  slug: string;
  repo: string;
  sourceId: string;
  fetchStatus: 'ok' | 'stale' | 'unavailable';
  verifiedAt?: string;
  dataChangedAt?: string;
  lastFetchError?: string;
  stable: Release | null;
  prerelease: Release | null;
  history: { tag: string; publishedAt: string; releaseChannel: string; releaseUrl: string }[];
}

export interface Project {
  slug: string;
  name: string;
  kind: 'gui' | 'core';
  repo: string;
  repoUrl: string;
  releasesUrl: string;
  wikiUrl?: string | null;
  docsUrl?: string;
  issuesUrl: string;
  releaseSourceId: string;
  license: string;
  developer: string;
  page: string;
  platforms: string[];
  upstreamDescription: string;
  applicationId?: string;
  applicationIdFdroid?: string;
  minimumOS?: Record<string, string>;
  signing: { method: string; fingerprint: string | null; fingerprintSource?: string };
  checkedAt: string;
}

export interface Source {
  id: string;
  project: string;
  title: string;
  url: string;
  version: string;
  checkedAt: string;
  status: 'verified' | 'reference' | 'pending';
  license: string;
  supports: string;
}

export interface ReleaseNote {
  summary: string[];
  bundledCore?: string;
  bundledCoreUrl?: string;
  caution?: string;
}

const releases = releasesJson as unknown as { generatedAt: string; projects: Record<string, ProjectReleases> };
export const PROJECTS = (clientsJson as unknown as { projects: Project[] }).projects;
const extraSourceFiles = import.meta.glob<{ sources?: Source[] }>('../data/sources-extra/*.json', {
  eager: true,
  import: 'default',
});
export const SOURCES: Source[] = [
  ...(sourcesJson as unknown as { sources: Source[] }).sources,
  ...Object.keys(extraSourceFiles)
    .sort()
    .flatMap((k) => extraSourceFiles[k].sources ?? []),
].filter((s, i, all) => all.findIndex((x) => x.id === s.id) === i);
const NOTES = notesJson as unknown as Record<string, Record<string, ReleaseNote>>;

export function getProject(slug: string): Project {
  const p = PROJECTS.find((x) => x.slug === slug);
  if (!p) throw new Error(`未知项目：${slug}`);
  return p;
}

export function getReleases(slug: string): ProjectReleases {
  const r = releases.projects[slug];
  if (!r) throw new Error(`releases.json 中没有项目：${slug}`);
  return r;
}

export function getNote(slug: string, tag: string): ReleaseNote | undefined {
  return NOTES[slug]?.[tag];
}

export function getSource(id: string): Source | undefined {
  return SOURCES.find((s) => s.id === id);
}

export function formatDate(iso?: string): string {
  if (!iso) return '未知';
  return iso.slice(0, 10);
}

export function formatSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—';
  const mb = bytes / (1024 * 1024);
  return mb >= 10 ? `${mb.toFixed(0)} MB` : `${mb.toFixed(1)} MB`;
}

export const PLATFORM_LABEL: Record<string, string> = {
  windows: 'Windows',
  macos: 'macOS',
  linux: 'Linux',
  android: 'Android',
  freebsd: 'FreeBSD',
  openbsd: 'OpenBSD',
  dragonfly: 'DragonFly BSD',
};

export const ARCH_LABEL: Record<string, string> = {
  x64: 'x64（64 位 Intel/AMD）',
  x86: 'x86（32 位）',
  arm64: 'ARM64',
  loong64: 'LoongArch64',
  riscv64: 'RISC-V 64',
  'arm64-v8a': 'arm64-v8a',
  'armeabi-v7a': 'armeabi-v7a',
  x86_64: 'x86_64',
  universal: 'universal（含全部 ABI）',
};

export const VARIANT_LABEL: Record<string, string> = {
  standard: '标准',
  wpf: 'WPF 界面',
  avalonia: 'Avalonia 界面（desktop）',
  'avalonia-aot': 'Avalonia 界面（AOT 编译）',
  aot: 'AOT 编译',
  webapi: 'WebAPI（无界面）',
  'webapi-update': 'WebAPI 升级包',
  fdroid: 'F-Droid 变体（包名不同）',
  pie: 'PIE 构建',
  win7: 'Windows 7 专用',
};

export function archLabel(a: string): string {
  return ARCH_LABEL[a] ?? a;
}

export function variantLabel(v: string): string {
  return VARIANT_LABEL[v] ?? v;
}

/** 页面依赖的发行数据最近一次实质变化日期 */
export function latestDataChange(slugs: string[]): string | undefined {
  const dates = slugs
    .map((s) => releases.projects[s]?.dataChangedAt)
    .filter((d): d is string => Boolean(d))
    .sort();
  return dates.at(-1);
}
