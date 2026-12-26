import { SITE } from '../data/site';
import { getProject, getReleases } from './releases';

const abs = (p: string) => new URL(p, SITE.url).href;

export interface Crumb {
  name: string;
  path: string;
}

export function websiteSchema() {
  return {
    '@type': 'WebSite',
    '@id': abs('/#website'),
    url: abs('/'),
    name: SITE.name,
    alternateName: SITE.subName,
    description: SITE.description,
    inLanguage: SITE.locale,
    publisher: { '@id': abs('/#publisher') },
  };
}

export function publisherSchema() {
  return {
    '@type': 'Organization',
    '@id': abs('/#publisher'),
    name: SITE.name,
    url: abs('/'),
    description: SITE.independence,
  };
}

export function webPageSchema(opts: {
  path: string;
  title: string;
  description: string;
  updated: Date;
  published?: Date;
  type?: string;
}) {
  return {
    '@type': opts.type ?? 'WebPage',
    '@id': abs(opts.path) + '#webpage',
    url: abs(opts.path),
    name: opts.title,
    description: opts.description,
    inLanguage: SITE.locale,
    isPartOf: { '@id': abs('/#website') },
    datePublished: opts.published?.toISOString(),
    dateModified: opts.updated.toISOString(),
  };
}

export function breadcrumbSchema(crumbs: Crumb[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: abs(c.path),
    })),
  };
}

export function articleSchema(opts: {
  path: string;
  headline: string;
  description: string;
  published: Date;
  updated: Date;
  image?: string;
}) {
  return {
    '@type': 'TechArticle',
    '@id': abs(opts.path) + '#article',
    mainEntityOfPage: { '@id': abs(opts.path) + '#webpage' },
    headline: opts.headline,
    description: opts.description,
    inLanguage: SITE.locale,
    datePublished: opts.published.toISOString(),
    dateModified: opts.updated.toISOString(),
    author: { '@type': 'Organization', name: SITE.author, url: abs('/about/') },
    publisher: { '@id': abs('/#publisher') },
    ...(opts.image ? { image: abs(opts.image) } : {}),
  };
}

export function faqSchema(faq: { q: string; a: string }[]) {
  return {
    '@type': 'FAQPage',
    mainEntity: faq.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: stripMarkup(f.a) },
    })),
  };
}

/** 只使用上游真实字段；作者写上游开发者，本站不署名为软件作者；不输出评分或评论 */
export function softwareSchema(slug: string) {
  const p = getProject(slug);
  const r = getReleases(slug).stable;
  const os = p.platforms
    .map((x) => ({ windows: 'Windows', macos: 'macOS', linux: 'Linux', android: 'Android' })[x])
    .filter(Boolean)
    .join(', ');
  return {
    '@type': 'SoftwareApplication',
    name: p.name,
    applicationCategory: 'NetworkingApplication',
    operatingSystem: os,
    ...(r ? { softwareVersion: r.version, releaseNotes: r.releaseUrl, datePublished: r.publishedAt } : {}),
    license: `https://spdx.org/licenses/${p.license}.html`,
    author: { '@type': 'Person', name: p.developer, url: `https://github.com/${p.repo.split('/')[0]}` },
    url: p.repoUrl,
    downloadUrl: p.releasesUrl,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    isAccessibleForFree: true,
  };
}

export function graph(nodes: Record<string, unknown>[]) {
  return { '@context': 'https://schema.org', '@graph': nodes };
}

export function stripMarkup(s: string): string {
  return s
    .replace(/<[^>]+>/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/`/g, '')
    .trim();
}

/** FAQ 答案里允许的极简标记：`code` 与 [文字](/站内链接/) */
export function renderInline(s: string): string {
  const esc = s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return esc
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\[([^\]]+)\]\((\/[^)\s]*|https:\/\/[^)\s]+)\)/g, (_m, text, href) => {
      const ext = href.startsWith('https://');
      return `<a href="${href}"${ext ? ' rel="noopener noreferrer"' : ''}>${text}</a>`;
    });
}
