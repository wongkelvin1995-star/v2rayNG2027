#!/usr/bin/env node
/**
 * 把站长提供的「机场资料库（读者版）」Markdown 解析成 src/data/providers.json。
 *
 * 只提取「- 字段：值」形式的事实字段，数值原样保留，不改写、不换算、不补全。
 * 说明性段落不导入：页面文案由本站在 src/data/provider-notes.json 里另行撰写。
 * 缺少必需字段时直接报错退出，不写出半成品。
 *
 * 用法：node scripts/import-providers.mjs "<资料库.md 的路径>"
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const input = process.argv[2];
if (!input) {
  console.error('用法：node scripts/import-providers.mjs "<资料库.md>"');
  process.exit(1);
}

const SLUG = {
  灵动云: 'lingdongyun', 暮光加速: 'twilight', 微风网络: 'breezenet', 飞猫云: 'flycat', 大佬云: 'dalaoyun',
  飞V: 'flyv', 浪网: 'wavenet', 隐形人: 'invisible', 梯子云: 'laddercloud', 无忧连接: 'wuyoulink',
  Firefly: 'firefly', 全球云: 'quanqiu', 唯兔云: 'onlyrabbit', 灵猫网络: 'civetnet', 跨界云: 'kuajie',
  闪跃: 'flashleap', Sogo云: 'sogocloud', 星岛梦: 'stardream', 光速云: 'lightspeed', 神行加速: 'shenxing',
};

const lines = (await readFile(input, 'utf8')).replace(/^\uFEFF/, '').split(/\r?\n/);
const updated = lines.find((l) => l.startsWith('更新日期：'))?.slice(5).trim();

// 排名总表
const ranking = [];
for (const l of lines) {
  const m = l.match(/^\|\s*(\d{2})\s*\|\s*([^|]+?)\s*\|\s*([^|]+?)\s*\|\s*(https:\/\/[^|\s]+)\s*\|$/);
  if (m) ranking.push({ rank: Number(m[1]), name: m[2], enName: m[3], link: m[4] });
}

// 按 ===== 切分成各家全文
const heads = lines.map((l, i) => (/^={10,}$/.test(l) ? i - 1 : -1)).filter((i) => i > 0);
const blocks = heads.map((h, k) => lines.slice(h, heads[k + 1] ?? lines.length));

function parse(block) {
  const single = {};
  const lists = {};
  let current = null;
  for (const raw of block) {
    const sub = raw.match(/^ {2,}- (.+)$/);
    if (sub && current) {
      lists[current].push(sub[1].trim());
      continue;
    }
    const m = raw.match(/^- ([^：]{2,24})：\s*(.*)$/);
    if (!m) {
      if (raw.trim() !== '') current = null;
      continue;
    }
    const key = m[1].replace(/（.*?）/g, '').trim();
    if (m[2]) {
      // 同名字段（如正文段落里的「退款：」与字段区的「退款：」）以后出现的字段区为准
      single[key] = m[2].trim();
      current = null;
    } else {
      current = key;
      lists[key] = [];
    }
  }
  return { single, lists };
}

const problems = [];
const providers = ranking.map((r) => {
  const block = blocks.find((b) => b.some((l) => l.trim() === `- 中文名：${r.name}` || l.startsWith(`- 中文名：${r.name}（`)));
  if (!block) {
    problems.push(`${r.name}：找不到正文`);
    return null;
  }
  const { single: s, lists } = parse(block);
  const need = (k, ...alts) => {
    const v = [k, ...alts].map((x) => s[x]).find(Boolean);
    if (!v) problems.push(`${r.name}：缺少字段「${k}」`);
    return v ?? null;
  };
  if (s['推广链接'] !== r.link) problems.push(`${r.name}：正文与排名表的推广链接不一致`);
  if (!SLUG[r.name]) problems.push(`${r.name}：没有配置 slug`);
  if (!lists['周期套餐']?.length) problems.push(`${r.name}：没有解析到周期套餐`);
  const verified = block.find((l) => l.startsWith('资料核实：'))?.match(/(\d{4}-\d{2}-\d{2}) 核对/)?.[1] ?? null;
  return {
    slug: SLUG[r.name],
    sourceRank: r.rank,
    name: r.name,
    enName: r.enName,
    link: r.link,
    verifiedAt: verified,
    founded: need('成立时间'),
    regions: need('节点地区'),
    regionNodes: s['各地区节点数'] ?? null,
    line: lists['线路类型']?.join('；') || lists['各地区线路类型']?.join('；') || need('线路类型', '线路特点'),
    protocol: need('协议', '线路特点'),
    rate: need('倍率'),
    plans: lists['周期套餐'] ?? [],
    longTerm: lists['长周期'] ?? (s['长周期'] ? [s['长周期']] : []),
    yearlyPacks: lists['年付小包'] ?? (s['年付小包'] ? [s['年付小包']] : []),
    dataPacks: lists['不限时流量包'] ?? (s['不限时流量包'] ? [s['不限时流量包']] : []),
    custom: lists['独享 / 定制线路'] ?? (s['独享 / 定制线路'] ? [s['独享 / 定制线路']] : []),
    otherLists: Object.fromEntries(Object.entries(lists).filter(([k]) => !['周期套餐', '长周期', '年付小包', '不限时流量包', '独享 / 定制线路', '线路类型', '各地区线路类型'].includes(k))),
    devices: need('设备数'),
    systems: need('支持系统'),
    thirdParty: need('第三方客户端'),
    subscription: need('订阅链接获取'),
    streaming: s['流媒体'] ?? null,
    ai: s['AI 工具'] ?? null,
    coupon: need('优惠码'),
    discount: need('折扣'),
    couponApplies: need('适用套餐'),
    couponExcludes: s['不适用'] ?? null,
    couponLimit: s['使用限制'] ?? null,
    support: need('客服渠道'),
    supportHours: s['客服时间'] ?? null,
    refund: need('退款'),
    trial: need('试用'),
    payment: need('付款方式'),
    fit: need('适合谁'),
    notFit: need('不太适合谁'),
  };
});

if (ranking.length !== 20) problems.push(`排名表解析到 ${ranking.length} 家，预期 20 家`);
if (problems.length) {
  console.error(`资料不完整，未写入：\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
const out = {
  schema: 1,
  note: '由 scripts/import-providers.mjs 从站长提供的资料库生成，请勿手改。数据由站长核对，本站未购买、未实测。sourceRank 是资料库里的原始顺序，不是本站页面的排序。',
  sourceUpdatedAt: updated,
  providers,
};
await writeFile(path.join(root, 'src/data/providers.json'), JSON.stringify(out, null, 2) + '\n', 'utf8');
console.log(`已写入 src/data/providers.json：${providers.length} 家，资料更新日期 ${updated}`);
