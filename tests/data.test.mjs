import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { classifyAsset } from '../scripts/lib/classify-asset.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const json = async (p) => JSON.parse((await readFile(path.join(root, p), 'utf8')).replace(/^\uFEFF/, ''));

const releases = await json('src/data/releases.json');
const clients = await json('src/data/clients.json');
const sources = await json('src/data/sources.json');
const notes = await json('src/data/release-notes.json');

test('每个项目都有发行数据且仓库一致', () => {
  for (const p of clients.projects) {
    const r = releases.projects[p.slug];
    assert.ok(r, `${p.slug} 缺少发行数据`);
    assert.equal(r.repo, p.repo);
    assert.match(r.verifiedAt ?? '', /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(new Date(r.verifiedAt) <= new Date(), `${p.slug} 的核验日期在未来`);
  }
});

test('稳定版不是预发布，预发布比稳定版新', () => {
  for (const [slug, r] of Object.entries(releases.projects)) {
    if (r.stable) assert.equal(r.stable.releaseChannel, 'stable', `${slug} 的稳定版被标成了预发布`);
    if (r.prerelease) {
      assert.equal(r.prerelease.releaseChannel, 'prerelease');
      if (r.stable) assert.ok(new Date(r.prerelease.publishedAt) > new Date(r.stable.publishedAt), `${slug} 的预发布不比稳定版新`);
    }
    for (const rel of [r.stable, r.prerelease]) {
      if (rel) assert.ok(new Date(rel.publishedAt) <= new Date(), `${slug} ${rel.tag} 的发布日期在未来`);
    }
  }
});

test('资产地址属于本项目本版本的上游发行路径，项目之间不串用', () => {
  const seen = new Map();
  for (const [slug, r] of Object.entries(releases.projects)) {
    for (const rel of [r.stable, r.prerelease]) {
      if (!rel) continue;
      assert.ok(rel.releaseUrl.startsWith(`https://github.com/${r.repo}/releases/tag/`));
      for (const a of rel.assets) {
        const prefix = `https://github.com/${r.repo}/releases/download/${rel.tag}/`;
        assert.ok(a.url.startsWith(prefix), `${slug}: ${a.url}`);
        assert.ok(a.url.endsWith(a.assetName), `${slug}: 地址与文件名不一致 ${a.assetName}`);
        assert.ok(a.size > 0);
        if (a.sha256) assert.match(a.sha256, /^[0-9a-f]{64}$/);
        if (a.signatureUrl) assert.equal(a.signatureUrl, `${a.url}.sig`);
        if (a.checksumUrl) assert.equal(a.checksumUrl, `${a.url}.dgst`);
        assert.ok(!seen.has(a.url), `资产重复出现：${a.url}`);
        seen.set(a.url, slug);
      }
    }
  }
});

test('文件名中的版本号与所属发行一致（安卓 APK）', () => {
  for (const slug of ['v2rayng', 'v2flyng']) {
    const r = releases.projects[slug];
    for (const rel of [r.stable, r.prerelease]) {
      if (!rel) continue;
      for (const a of rel.assets) assert.ok(a.assetName.includes(`_${rel.version}`), `${a.assetName} 不属于 ${rel.tag}`);
    }
  }
});

test('资产分类与文件名相符', () => {
  for (const [slug, r] of Object.entries(releases.projects)) {
    for (const rel of [r.stable, r.prerelease]) {
      if (!rel) continue;
      for (const a of rel.assets) {
        const c = classifyAsset(slug, a.assetName);
        assert.equal(c.role, 'package');
        assert.equal(c.platform, a.platform);
        assert.equal(c.architecture, a.architecture);
        assert.equal(c.packageType, a.packageType);
        assert.equal(c.variant, a.variant);
      }
    }
  }
});

test('classifyAsset：已知命名', () => {
  assert.deepEqual(classifyAsset('v2rayn', 'v2rayN-windows-64-desktop.zip'), { role: 'package', platform: 'windows', architecture: 'x64', packageType: 'zip', variant: 'avalonia' });
  assert.deepEqual(classifyAsset('v2rayn', 'v2rayN-windows-arm64.zip'), { role: 'package', platform: 'windows', architecture: 'arm64', packageType: 'zip', variant: 'wpf' });
  assert.equal(classifyAsset('v2rayn', 'v2rayN-windows-64-desktop-aot.zip').variant, 'avalonia-aot');
  assert.equal(classifyAsset('v2rayn', 'v2rayN-linux-64-WebAPI-update.zip').variant, 'webapi-update');
  assert.equal(classifyAsset('v2rayn', 'v2rayN-linux-rhel-64.rpm').family, 'rhel');
  assert.equal(classifyAsset('v2rayn', 'v2rayN-macos-arm64.dmg').packageType, 'dmg');
  assert.equal(classifyAsset('v2rayng', 'v2rayNG_2.3.15-fdroid_arm64-v8a.apk').variant, 'fdroid');
  assert.equal(classifyAsset('v2rayng', 'v2rayNG_2.3.15_universal.apk').architecture, 'universal');
  assert.equal(classifyAsset('v2flyng', 'v2flyNG_1.10.31_x86_64.apk').architecture, 'x86_64');
  assert.equal(classifyAsset('xray-core', 'Xray-win7-64.zip').variant, 'win7');
  assert.equal(classifyAsset('v2ray-core', 'v2ray-linux-64-pie.zip').variant, 'pie');
});

test('classifyAsset：辅助文件与未知文件不当作安装包', () => {
  assert.equal(classifyAsset('v2rayn', 'v2rayN-windows-64.zip.sig').role, 'auxiliary');
  assert.equal(classifyAsset('v2rayn', 'v2rayN-public-key.asc').role, 'auxiliary');
  assert.equal(classifyAsset('v2ray-core', 'v2ray-linux-64.zip.dgst').role, 'auxiliary');
  assert.equal(classifyAsset('v2ray-core', 'Release').role, 'auxiliary');
  assert.equal(classifyAsset('v2rayn', 'WebAPI-update.json').role, 'auxiliary');
  assert.equal(classifyAsset('v2rayn', 'something-else.exe').role, 'other');
  assert.equal(classifyAsset('v2rayng', 'v2rayN-windows-64.zip').role, 'other');
});

test('v2flyNG 没有签名文件；v2rayN / v2rayNG 的每个文件都有', () => {
  for (const a of releases.projects.v2flyng.stable.assets) assert.equal(a.signatureUrl, undefined);
  for (const slug of ['v2rayn', 'v2rayng']) {
    for (const a of releases.projects[slug].stable.assets) assert.ok(a.signatureUrl, `${a.assetName} 缺少签名地址`);
  }
});

test('发行说明概括只对应存在的版本', () => {
  for (const [slug, byTag] of Object.entries(notes)) {
    const r = releases.projects[slug];
    assert.ok(r, `release-notes 中的项目 ${slug} 不存在`);
    const tags = new Set([r.stable?.tag, r.prerelease?.tag, ...r.history.map((h) => h.tag)]);
    for (const tag of Object.keys(byTag)) assert.ok(tags.has(tag), `${slug} 没有版本 ${tag}`);
  }
});

test('来源登记字段完整、id 唯一、均为 https', async () => {
  const all = [...sources.sources];
  const extraDir = path.join(root, 'src/data/sources-extra');
  if (existsSync(extraDir)) {
    for (const f of await readdir(extraDir)) if (f.endsWith('.json')) all.push(...((await json(`src/data/sources-extra/${f}`)).sources ?? []));
  }
  const ids = new Set();
  for (const s of all) {
    for (const k of ['id', 'project', 'title', 'url', 'version', 'checkedAt', 'status', 'license', 'supports']) assert.ok(s[k], `${s.id} 缺少 ${k}`);
    assert.ok(s.url.startsWith('https://'), `${s.id} 不是 https`);
    assert.ok(['verified', 'reference', 'pending'].includes(s.status));
    assert.ok(new Date(s.checkedAt) <= new Date(), `${s.id} 的核验日期在未来`);
    assert.ok(!ids.has(s.id), `来源 id 重复：${s.id}`);
    ids.add(s.id);
  }
  for (const p of clients.projects) assert.ok(ids.has(p.releaseSourceId), `${p.slug} 的 releaseSourceId 未登记`);
});
