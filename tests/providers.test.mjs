import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const json = async (p) => JSON.parse(await readFile(path.join(root, p), 'utf8'));
const { providers } = await json('src/data/providers.json');
const notes = (await json('src/data/provider-notes.json')).providers;
const { featured } = await json('src/data/provider-pages.json');

test('20 家资料完整，slug、链接、优惠码不重复', () => {
  assert.equal(providers.length, 20);
  for (const k of ['slug', 'link', 'coupon', 'name']) assert.equal(new Set(providers.map((p) => p[k])).size, 20, `${k} 有重复`);
  for (const p of providers) {
    assert.match(p.link, /^https:\/\/[^/]+\/#\/\?code=[A-Za-z0-9]+$/, `${p.name} 推广链接格式异常`);
    assert.match(p.verifiedAt, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(p.plans.length >= 2, `${p.name} 套餐过少`);
  }
});

test('每家都有本站撰写的说明，且长度合规、互不相同', () => {
  assert.deepEqual(Object.keys(notes).sort(), providers.map((p) => p.slug).sort());
  const all = Object.values(notes);
  for (const k of ['title', 'h1', 'description', 'verdict', 'tip']) assert.equal(new Set(all.map((n) => n[k])).size, 20, `${k} 有重复`);
  for (const [slug, n] of Object.entries(notes)) {
    assert.ok([...n.title].length <= 70, `${slug} title 过长`);
    const d = [...n.description].length;
    assert.ok(d >= 40 && d <= 170, `${slug} description 长度 ${d}`);
    assert.ok(n.faq.length >= 3 && n.body.length >= 2);
  }
});

test('说明里出现的价格、优惠码都能在资料中找到', () => {
  // 由资料换算出来的数值，逐条列明算式，防止误写
  const derived = {
    twilight: [], flycat: [], civetnet: [295 / 12], kuajie: [130 / 1800], stardream: [600 / 1000],
    lightspeed: [94 / 6, 179 / 12], sogocloud: [120 * 2], wavenet: [30 - 25],
    // 闪跃一段把自家价格与名单中常见的 ¥25、¥45、¥85 作比较
    flashleap: [25, 45, 85],
  };
  for (const p of providers) {
    const src = JSON.stringify(p);
    const n = notes[p.slug];
    const text = [n.title, n.h1, n.description, n.verdict, ...n.body, n.tip, ...n.faq.flatMap((f) => [f.q, f.a])].join('\n');
    const known = new Set([...src.matchAll(/¥([\d.]+)/g)].map((m) => Number(m[1])));
    for (const m of text.matchAll(/¥(\d+(?:\.\d+)?)/g)) {
      const v = Number(m[1]);
      const digits = (m[1].split('.')[1] ?? '').length;
      const ok = known.has(v) || (derived[p.slug] ?? []).some((x) => Number(x.toFixed(digits)) === v) || (p.slug === 'onlyrabbit' && v === 20);
      assert.ok(ok, `${p.name} 说明中的 ¥${m[1]} 在资料里找不到`);
    }
    for (const other of providers) {
      if (other.slug !== p.slug && other.coupon.length > 4) assert.ok(!text.includes(other.coupon), `${p.name} 的说明误写了 ${other.name} 的优惠码`);
    }
    assert.ok(text.includes(p.coupon), `${p.name} 的说明没有提到自己的优惠码`);
  }
});

test('协议判断与说明文字一致', () => {
  for (const p of providers) {
    const hasV2flyOk = /Shadowsocks|Trojan/.test(p.protocol);
    const text = JSON.stringify(notes[p.slug]);
    if (!hasV2flyOk) assert.match(text, /VLESS/, `${p.name} 应说明 VLESS`);
    if (p.protocol === 'Shadowsocks') assert.match(text, /Shadowsocks/);
  }
});

test('构建后的名单顺序符合页面写明的规则', { skip: !existsSync(path.join(root, 'dist/subscription/providers/v2rayn/index.html')) }, async () => {
  const rows = async (page) => {
    const html = await readFile(path.join(root, `dist/subscription/providers/${page}index.html`), 'utf8');
    return [...html.matchAll(/<table class="provider-table"[\s\S]*?<\/table>/g)].flatMap((t) =>
      [...t[0].matchAll(/<tr[^>]*>\s*<td[^>]*>(\d+)<\/td>\s*<th[^>]*>\s*<a href="\/subscription\/providers\/([a-z]+)\/"[\s\S]*?<\/th>\s*<td[^>]*>([\d.]+) (GB|TB)\/月<\/td>\s*<td[^>]*>¥([\d.]+)/g)].map((m) => ({
        n: Number(m[1]), slug: m[2], gb: Number(m[3]) * (m[4] === 'TB' ? 1000 : 1), price: Number(m[5]),
      })),
    );
  };
  for (const page of ['', 'v2rayn/', 'v2rayng/', 'v2flyng/']) {
    const list = await rows(page);
    assert.equal(list.length, 20, `${page || '综合'} 名单应有 20 家`);
    assert.deepEqual(list.map((x) => x.n), Array.from({ length: 20 }, (_, i) => i + 1));
  }
  for (const page of ['', 'v2rayn/', 'v2rayng/']) {
    assert.deepEqual((await rows(page)).slice(0, featured.length).map((x) => x.slug), featured, `${page || '综合'} 的重点推荐顺序错误`);
  }
  // v2flyNG：协议分组优先，重点推荐只在组内置前
  const fit = (slug) => {
    const protocol = providers.find((p) => p.slug === slug).protocol;
    const ok = /Shadowsocks|Trojan/.test(protocol);
    return !ok ? 2 : /VLESS|Hysteria2/.test(protocol) ? 1 : 0;
  };
  const fly = (await rows('v2flyng/')).map((x) => x.slug);
  for (let i = 1; i < fly.length; i++) {
    const [a, b] = [fly[i - 1], fly[i]];
    assert.ok(fit(a) <= fit(b), `v2flyNG 名单分组错误：${a} → ${b}`);
    if (fit(a) === fit(b)) assert.ok(featured.includes(a) || !featured.includes(b), `v2flyNG 组内重点推荐应在前：${a} → ${b}`);
  }
  for (const page of ['v2rayn/', 'v2rayng/']) {
    const list = (await rows(page)).slice(featured.length);
    for (let i = 1; i < list.length; i++) {
      const [a, b] = [list[i - 1], list[i]];
      assert.ok(a.price < b.price || (a.price === b.price && a.gb >= b.gb), `${page} 第 ${i + 1} 位顺序错误`);
    }
  }
  assert.ok((await rows('v2rayn/')).every((x) => x.gb >= 300));
});
