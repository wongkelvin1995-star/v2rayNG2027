import { getCollection, type CollectionEntry } from 'astro:content';
import { latestDataChange } from './releases';
import { PROVIDERS, PROVIDERS_META, PROVIDER_PAGES } from './providers';

export type DocEntry = CollectionEntry<'docs'>;

export interface PageInfo {
  id: string;
  url: string;
  title: string;
  h1: string;
  navLabel: string;
  description: string;
  section: string;
  priority: string;
  keyword: string;
  published: Date;
  updated: Date;
}

export function urlOf(id: string): string {
  return id === '' ? '/' : `/${id}/`;
}

/** 页面的有效更新时间：正文更新日期与所依赖发行数据的实质变化日期取较新者 */
export function effectiveUpdated(entry: DocEntry): Date {
  const base = entry.data.updated;
  const dataChange = latestDataChange(entry.data.releaseProjects);
  if (!dataChange) return base;
  const d = new Date(`${dataChange}T00:00:00Z`);
  return d > base ? d : base;
}

export async function getDocs(): Promise<DocEntry[]> {
  const all = await getCollection('docs');
  return all.filter((e) => !e.data.draft).sort((a, b) => a.id.localeCompare(b.id));
}

/** 不在内容集合里的 .astro 页面 */
const STATIC: PageInfo[] = [
  {
    id: '',
    url: '/',
    title: 'V2Ray 下载与使用教程 2027｜V2Ray 中文指南',
    h1: 'V2Ray 下载、客户端与使用指南',
    navLabel: '首页',
    description:
      '了解 V2Ray、V2Fly 与 Xray 内核，按设备查找 v2rayN、v2rayNG、v2flyNG 的上游下载来源、安装配置课程和常见问题。',
    section: 'home',
    priority: 'P0',
    keyword: 'V2Ray',
    published: new Date('2026-12-24T00:00:00Z'),
    updated: new Date('2026-12-26T00:00:00Z'),
  },
  {
    id: 'lab',
    url: '/lab/',
    title: 'V2Ray 配置检查工具｜本地 JSON 语法校验',
    h1: 'V2Ray 配置检查工具（本地运行）',
    navLabel: '配置检查工具',
    description:
      '在浏览器本地检查 V2Ray / Xray JSON 配置的语法与常见结构问题：不上传、不保存、不联网，也不代替内核对配置语义的真实校验。',
    section: 'lab',
    priority: 'P1',
    keyword: 'V2Ray 配置检查工具',
    published: new Date('2026-12-24T00:00:00Z'),
    updated: new Date('2026-12-24T00:00:00Z'),
  },
  {
    id: 'lab/package-selector',
    url: '/lab/package-selector/',
    title: 'V2Ray 安装包选择器｜按系统与架构匹配发行文件',
    h1: 'V2Ray 安装包选择器',
    navLabel: '安装包选择器',
    description:
      '手动选择系统、CPU 架构与包类型，从已核验的上游发行元数据中匹配 v2rayN、v2rayNG、v2flyNG 的真实安装包文件名与下载地址。',
    section: 'lab',
    priority: 'P1',
    keyword: 'V2Ray 安装包选择器',
    published: new Date('2026-12-24T00:00:00Z'),
    updated: new Date('2026-12-24T00:00:00Z'),
  },
  {
    id: 'site-map',
    url: '/site-map/',
    title: '站点地图｜V2Ray 2027 中文指南全部页面',
    h1: '站点地图',
    navLabel: '站点地图',
    description: '按栏目列出 V2Ray 2027 中文指南的全部页面：客户端专题、下载中心、使用教程、协议与配置、版本更新与故障排查。',
    section: 'about',
    priority: 'support',
    keyword: '站点地图',
    published: new Date('2026-12-24T00:00:00Z'),
    updated: new Date('2026-12-24T00:00:00Z'),
  },
];

export async function getAllPages(): Promise<PageInfo[]> {
  const docs = await getDocs();
  const fromDocs: PageInfo[] = docs.map((e) => ({
    id: e.id,
    url: urlOf(e.id),
    title: e.data.title,
    h1: e.data.h1,
    navLabel: e.data.navLabel,
    description: e.data.description,
    section: e.data.section,
    priority: e.data.priority,
    keyword: e.data.keyword,
    published: e.data.published,
    updated: effectiveUpdated(e),
  }));
  const published = new Date(`${PROVIDERS_META.publishedAt}T00:00:00Z`);
  const updated = new Date(`${PROVIDERS_META.updatedAt}T00:00:00Z`);
  const fromProviders: PageInfo[] = [
    ...PROVIDER_PAGES.map((p) => ({ ...p, url: urlOf(p.id) })),
    ...PROVIDERS.map((p) => ({
      id: p.url.slice(1, -1),
      url: p.url,
      title: p.note.title,
      h1: p.note.h1,
      navLabel: p.name,
      description: p.note.description,
      keyword: `${p.name}机场`,
    })),
  ].map((p) => ({ ...p, section: 'providers', priority: 'P2', published, updated }));
  const pages = [...STATIC, ...fromDocs, ...fromProviders];
  // lab 的选择器页依赖发行数据
  const sel = pages.find((p) => p.id === 'lab/package-selector');
  const change = latestDataChange(['v2rayn', 'v2rayng', 'v2flyng']);
  if (sel && change) {
    const d = new Date(`${change}T00:00:00Z`);
    if (d > sel.updated) sel.updated = d;
  }
  return pages;
}

export function staticPage(id: string): PageInfo {
  const p = STATIC.find((s) => s.id === id);
  if (!p) throw new Error(`未登记的静态页面：${id}`);
  return p;
}

export function isoDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}
