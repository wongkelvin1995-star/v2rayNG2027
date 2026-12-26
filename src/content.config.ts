import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const SECTIONS = [
  'clients',
  'v2rayn',
  'v2rayng',
  'v2flyng',
  'download',
  'compare',
  'tutorial',
  'guide',
  'config',
  'protocols',
  'versions',
  'troubleshooting',
  'blog',
  'about',
] as const;

const docs = defineCollection({
  loader: glob({ pattern: '**/*.mdx', base: './src/content/docs' }),
  schema: z.object({
    /** <title>，不含站名后缀之外的重复词 */
    title: z.string().min(8).max(70),
    description: z.string().min(40).max(170),
    h1: z.string().min(4).max(60),
    /** 侧栏 / 面包屑 / 卡片上的短标题 */
    navLabel: z.string().min(2).max(24),
    /** 该页主承载关键词（只做内部记录，不输出 meta keywords） */
    keyword: z.string(),
    section: z.enum(SECTIONS),
    priority: z.enum(['P0', 'P1', 'support']),
    template: z.enum(['hub', 'doc', 'download', 'versions', 'trouble']).default('doc'),
    /** 首屏导语，显示在 H1 下方 */
    lead: z.string().min(20).max(260),
    published: z.coerce.date(),
    updated: z.coerce.date(),
    /** 本页适用的客户端 / 内核版本范围说明 */
    appliesTo: z.string().optional(),
    /** 是否做过实机操作测试；false 时页面显示"依据上游资料整理"的声明 */
    tested: z.boolean().default(false),
    testNote: z.string().optional(),
    /** sources.json 中的 id */
    sources: z.array(z.string()).default([]),
    /** 页面数据依赖的发行项目，用于 lastmod */
    releaseProjects: z.array(z.string()).default([]),
    /** 输出 SoftwareApplication 结构化数据的项目 slug */
    software: z.string().optional(),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    next: z.object({ href: z.string(), label: z.string() }).optional(),
    related: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { docs };
