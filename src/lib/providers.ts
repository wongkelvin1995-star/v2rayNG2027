import dataJson from '../data/providers.json';
import notesJson from '../data/provider-notes.json';
import pagesJson from '../data/provider-pages.json';

export const PROVIDER_BASE = '/subscription/providers/';
/** 推广链接统一使用的 rel */
export const SPONSORED_REL = 'sponsored nofollow noopener noreferrer';

export interface ProviderRaw {
  slug: string;
  sourceRank: number;
  name: string;
  enName: string;
  link: string;
  verifiedAt: string | null;
  founded: string;
  regions: string;
  regionNodes: string | null;
  line: string;
  protocol: string;
  rate: string;
  plans: string[];
  longTerm: string[];
  yearlyPacks: string[];
  dataPacks: string[];
  custom: string[];
  otherLists: Record<string, string[]>;
  devices: string;
  systems: string;
  thirdParty: string;
  subscription: string;
  streaming: string | null;
  ai: string | null;
  coupon: string;
  discount: string;
  couponApplies: string;
  couponExcludes: string | null;
  couponLimit: string | null;
  support: string;
  supportHours: string | null;
  refund: string;
  trial: string;
  payment: string;
  fit: string;
  notFit: string;
}

export interface ProviderNote {
  title: string;
  h1: string;
  description: string;
  verdict: string;
  body: string[];
  tip: string;
  faq: { q: string; a: string }[];
}

export interface Plan {
  name: string;
  gb: number;
  gbText: string;
  monthly: number;
  periods: Record<string, string>;
  limited: boolean;
}

export type Fit = 'full' | 'partial' | 'check';

export interface Provider extends ProviderRaw {
  note: ProviderNote;
  url: string;
  protocols: string[];
  planList: Plan[];
  v2flyFit: Fit;
}

export interface ProviderPageMeta {
  id: string;
  keyword: string;
  navLabel: string;
  title: string;
  h1: string;
  description: string;
  lead: string;
}

const PERIODS = ['月付', '季付', '半年付', '年付', '两年付', '三年付'];
export const PERIOD_ORDER = PERIODS;

function periodsOf(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const p of PERIODS) {
    // 「半年付」里也包含「年付」，所以要求前面不是「半」「两」「三」「二」
    const m = text.match(new RegExp(`(?<![半两二三])${p} ¥([\\d.]+)`));
    if (m) out[p] = m[1];
  }
  return out;
}

function parsePlan(raw: string, longTerm: string[]): Plan {
  const i = raw.lastIndexOf('：');
  const name = raw.slice(0, i);
  const rest = raw.slice(i + 1);
  const size = rest.match(/([\d.]+) (GB|TB)\/月/);
  const price = rest.match(/月付 ¥([\d.]+)/) ?? rest.match(/¥([\d.]+)\/月/);
  if (!size || !price) throw new Error(`无法解析套餐：${raw}`);
  const extra = longTerm.find((l) => l.startsWith(`${name}：`)) ?? '';
  return {
    name,
    gb: Number(size[1]) * (size[2] === 'TB' ? 1000 : 1),
    gbText: `${size[1]} ${size[2]}`,
    monthly: Number(price[1]),
    periods: { ...periodsOf(extra), ...periodsOf(rest), 月付: price[1] },
    limited: /限时开放/.test(rest),
  };
}

function protocolsOf(text: string): string[] {
  return ['Shadowsocks', 'VLESS', 'Trojan', 'Hysteria2', 'REALITY'].filter((p) => text.includes(p));
}

/** 依据 V2Fly 文档：Shadowsocks、Trojan 在列且无弃用标注；VLESS 标注为已弃用；REALITY 不在文档中 */
function v2flyFit(protocols: string[]): Fit {
  const ok = protocols.filter((p) => p === 'Shadowsocks' || p === 'Trojan').length;
  if (ok === 0) return 'check';
  return ok === protocols.length ? 'full' : 'partial';
}

const notes = (notesJson as unknown as { providers: Record<string, ProviderNote> }).providers;
export const PROVIDERS_META = notesJson as unknown as { publishedAt: string; updatedAt: string };
export const PROVIDER_PAGES = (pagesJson as unknown as { pages: ProviderPageMeta[] }).pages;
/** 站长指定的重点推荐，数组顺序即展示顺序 */
export const FEATURED = (pagesJson as unknown as { featured: string[] }).featured;
export const SOURCE_UPDATED = (dataJson as { sourceUpdatedAt: string }).sourceUpdatedAt;

export const PROVIDERS: Provider[] = (dataJson as unknown as { providers: ProviderRaw[] }).providers.map((p) => {
  const note = notes[p.slug];
  if (!note) throw new Error(`provider-notes.json 缺少 ${p.slug}`);
  const protocols = protocolsOf(p.protocol);
  return {
    ...p,
    yearlyPacks: [...p.yearlyPacks, ...(p.otherLists['年付轻量版'] ?? [])],
    custom: [...p.custom, ...(p.otherLists['独享专线'] ?? [])],
    note,
    url: `${PROVIDER_BASE}${p.slug}/`,
    protocols,
    planList: p.plans.map((x) => parsePlan(x, p.longTerm)),
    v2flyFit: v2flyFit(protocols),
  };
});

export const protocolText = (p: Provider) =>
  p.protocols.filter((x) => x !== 'REALITY').join('、') + (p.protocols.includes('REALITY') ? '（配合 REALITY）' : '');

export const FIT_LABEL: Record<Fit, string> = { full: '协议匹配', partial: '部分节点匹配', check: '建议用 v2rayNG' };

export const money = (n: number) => `¥${n}`;
export const perGb = (plan: Plan) => `约 ¥${(plan.monthly / plan.gb).toFixed(2)}`;

export interface Ranked {
  provider: Provider;
  plan: Plan;
}

const byPrice = (a: Ranked, b: Ranked) =>
  a.plan.monthly - b.plan.monthly || b.plan.gb - a.plan.gb || a.provider.sourceRank - b.provider.sourceRank;

function cheapest(p: Provider, minGb = 0): Plan | undefined {
  return p.planList
    .filter((x) => !x.limited && x.gb >= minGb)
    .sort((a, b) => a.monthly - b.monthly || b.gb - a.gb)[0];
}

const rankCheapest = (minGb: number): Ranked[] =>
  PROVIDERS.map((provider) => ({ provider, plan: cheapest(provider, minGb) }))
    .filter((x): x is Ranked => Boolean(x.plan))
    .sort(byPrice);

const FIT_ORDER: Record<Fit, number> = { full: 0, partial: 1, check: 2 };
/** 重点推荐的名次；其它机场返回相同的大数，交给后续规则比较 */
const featuredIndex = (p: Provider) => {
  const i = FEATURED.indexOf(p.slug);
  return i < 0 ? FEATURED.length : i;
};
export const isFeatured = (p: Provider) => FEATURED.includes(p.slug);
for (const s of FEATURED) if (!PROVIDERS.some((p) => p.slug === s)) throw new Error(`重点推荐中的 ${s} 不存在`);

/** 纯价格排序，用于"月付最低"之类的事实陈述 */
export const PRICE_V2RAYN = rankCheapest(300);
export const PRICE_V2RAYNG = rankCheapest(0);

/** 名单：重点推荐按站长顺序在前，其余按价格 */
const featuredFirst = (list: Ranked[]) =>
  [...list].sort((a, b) => featuredIndex(a.provider) - featuredIndex(b.provider) || byPrice(a, b));
export const RANK_V2RAYN = featuredFirst(PRICE_V2RAYN);
export const RANK_V2RAYNG = featuredFirst(PRICE_V2RAYNG);
/** v2flyNG 只有 V2Fly 内核：协议匹配程度始终优先，重点推荐只在同组内置前 */
export const RANK_V2FLYNG: Ranked[] = [...RANK_V2RAYNG].sort(
  (a, b) => FIT_ORDER[a.provider.v2flyFit] - FIT_ORDER[b.provider.v2flyFit],
);
/** 综合页：重点推荐在前，其余先看协议兼容面，再沿用站长资料顺序 */
export const RANK_ALL: Provider[] = [...PROVIDERS].sort(
  (a, b) =>
    featuredIndex(a) - featuredIndex(b) || FIT_ORDER[a.v2flyFit] - FIT_ORDER[b.v2flyFit] || a.sourceRank - b.sourceRank,
);

export const entryPlan = (p: Provider): Plan => cheapest(p) as Plan;

export function rankFor(client: 'v2rayn' | 'v2rayng' | 'v2flyng'): Ranked[] {
  return { v2rayn: RANK_V2RAYN, v2rayng: RANK_V2RAYNG, v2flyng: RANK_V2FLYNG }[client];
}

export function pageMeta(id: string): ProviderPageMeta {
  const m = PROVIDER_PAGES.find((x) => x.id === id);
  if (!m) throw new Error(`provider-pages.json 缺少 ${id}`);
  return m;
}
