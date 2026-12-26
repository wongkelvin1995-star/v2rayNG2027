#!/usr/bin/env node
/**
 * 从站长提供的 Logo 原图生成站点图标与 OG 图。
 *
 * 原则：
 *  - 只使用 assets/brand/ 下的源文件，不用第三方图标顶替。站长原图优先；没有时使用 logo-source.svg（本站原创 V2 字标）。
 *  - 原件保持不动；衍生文件写入 public/。
 *  - 保持原比例与颜色；只裁掉四周的纯色留白，再居中补成正方形。
 *  - 不放大：源图边长不足的尺寸会被跳过并提示需要更高清的原件。
 *  - 找不到原图时不生成任何 Logo 衍生文件，只生成不含 Logo 的 OG 图，并打印素材待办。
 *
 * 用法：npm run brand
 */
import { readdir, writeFile, mkdir, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC_DIR = path.join(root, 'assets', 'brand');
const PUB = path.join(root, 'public');
const PREFERRED = ['image(20261224-090614).webp', 'logo-source.webp', 'logo-source.png', 'logo-source.jpg', 'logo-source.svg'];
const SITE_NAME = 'V2Ray 2027 中文指南';

async function findSource() {
  if (!existsSync(SRC_DIR)) return null;
  const files = await readdir(SRC_DIR);
  for (const name of PREFERRED) if (files.includes(name)) return path.join(SRC_DIR, name);
  const other = files.find((f) => /\.(webp|png|jpe?g|svg)$/i.test(f));
  return other ? path.join(SRC_DIR, other) : null;
}

/** 把若干 PNG 打包成 ICO（PNG-in-ICO，现代浏览器与 Windows 均支持） */
function buildIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const dir = Buffer.alloc(16 * images.length);
  let offset = 6 + dir.length;
  images.forEach(({ size, data }, i) => {
    const o = i * 16;
    dir.writeUInt8(size >= 256 ? 0 : size, o);
    dir.writeUInt8(size >= 256 ? 0 : size, o + 1);
    dir.writeUInt8(0, o + 2);
    dir.writeUInt8(0, o + 3);
    dir.writeUInt16LE(1, o + 4);
    dir.writeUInt16LE(32, o + 6);
    dir.writeUInt32LE(data.length, o + 8);
    dir.writeUInt32LE(offset, o + 12);
    offset += data.length;
  });
  return Buffer.concat([header, dir, ...images.map((i) => i.data)]);
}

function ogSvg(withLogoSlot) {
  const textX = 90;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#08263D"/>
      <stop offset="0.62" stop-color="#086B9C"/>
      <stop offset="1" stop-color="#16A5D5"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)"/>
  <g fill="none" stroke="#DDF3FC" stroke-opacity="0.22">
    <circle cx="1010" cy="170" r="150" stroke-width="2"/>
    <circle cx="1010" cy="170" r="240" stroke-width="1.5" stroke-dasharray="4 12"/>
    <circle cx="1010" cy="170" r="330" stroke-width="1.5"/>
    <path d="M0 520 C 260 420, 480 600, 760 500 S 1080 400, 1200 470" stroke-width="2"/>
    <path d="M0 560 C 280 470, 500 620, 800 540 S 1100 450, 1200 510" stroke-width="1.5" stroke-dasharray="8 10"/>
  </g>
  <text x="${textX}" y="${withLogoSlot ? 250 : 220}" font-family="'Microsoft YaHei','PingFang SC','Noto Sans CJK SC','Source Han Sans SC',sans-serif" font-size="34" font-weight="700" fill="#DDF3FC" letter-spacing="2">${SITE_NAME}</text>
  <text x="${textX}" y="${withLogoSlot ? 340 : 310}" font-family="'Microsoft YaHei','PingFang SC','Noto Sans CJK SC','Source Han Sans SC',sans-serif" font-size="70" font-weight="700" fill="#FFFFFF">V2Ray 下载、客户端</text>
  <text x="${textX}" y="${withLogoSlot ? 430 : 400}" font-family="'Microsoft YaHei','PingFang SC','Noto Sans CJK SC','Source Han Sans SC',sans-serif" font-size="70" font-weight="700" fill="#FFFFFF">与使用指南</text>
  <text x="${textX}" y="${withLogoSlot ? 510 : 480}" font-family="'Microsoft YaHei','PingFang SC','Noto Sans CJK SC','Source Han Sans SC',sans-serif" font-size="30" fill="#DDF3FC">v2rayN · v2rayNG · v2flyNG ｜ 独立中文指南，非上游官方站点</text>
  <text x="${textX}" y="575" font-family="Consolas,'Cascadia Mono',monospace" font-size="24" fill="#DDF3FC" fill-opacity="0.85">v2rayng2027.blog</text>
</svg>`;
}

await mkdir(PUB, { recursive: true });
const src = await findSource();
const report = [];

if (!src) {
  console.log('! 未找到 Logo 原图。');
  console.log(`  请把站长指定的原文件（image(20261224-090614).webp）放到 ${path.relative(root, SRC_DIR)}/ 后重新运行 npm run brand。`);
  console.log('  在此之前站点使用虚线框的临时文字标识，不生成 favicon 等 Logo 衍生文件。');
  for (const f of ['favicon.ico', 'icon-32.png', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png', 'site.webmanifest']) {
    if (existsSync(path.join(PUB, f))) await rm(path.join(PUB, f));
  }
  if (existsSync(path.join(PUB, 'brand'))) await rm(path.join(PUB, 'brand'), { recursive: true });
  await sharp(Buffer.from(ogSvg(false))).png({ compressionLevel: 9 }).toFile(path.join(PUB, 'og-default.png'));
  console.log('✓ 已生成不含 Logo 的 public/og-default.png（1200×630）');
  process.exit(0);
}

console.log(`Logo 原图：${path.relative(root, src)}`);
const meta = await sharp(src).metadata();
console.log(`  尺寸 ${meta.width}×${meta.height}，格式 ${meta.format}${meta.hasAlpha ? '，含透明通道' : ''}`);

// 裁掉四周纯色留白，居中补成正方形（透明底），不拉伸
const trimmed = await sharp(src).trim({ threshold: 8 }).toBuffer({ resolveWithObject: true });
const side = Math.max(trimmed.info.width, trimmed.info.height);
const square = await sharp(trimmed.data)
  .resize({ width: side, height: side, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toBuffer();
console.log(`  裁切留白后内容区 ${trimmed.info.width}×${trimmed.info.height}，补成 ${side}×${side}`);

async function derive(size, file, { flatten = false } = {}) {
  if (side < size) {
    report.push(`跳过 ${file}：需要 ${size}px，源图内容区只有 ${side}px（不放大，请提供更高清的原件）`);
    return null;
  }
  let img = sharp(square).resize(size, size, { kernel: 'lanczos3' });
  if (flatten) img = img.flatten({ background: src.endsWith('.svg') ? '#086b9c' : '#ffffff' });
  const out = path.join(PUB, file);
  await mkdir(path.dirname(out), { recursive: true });
  const data = await img.png({ compressionLevel: 9 }).toBuffer();
  await writeFile(out, data);
  report.push(`生成 ${file}（${size}×${size}）`);
  return data;
}

await derive(96, 'brand/logo-96.png');
await derive(192, 'brand/logo-192.png');
const i16 = await derive(16, 'brand/icon-16.png');
const i32 = await derive(32, 'icon-32.png');
const i48 = await derive(48, 'brand/icon-48.png');
await derive(180, 'apple-touch-icon.png', { flatten: true });
const i192 = await derive(192, 'icon-192.png');
const i512 = await derive(512, 'icon-512.png');

const icoParts = [
  [16, i16],
  [32, i32],
  [48, i48],
].filter(([, d]) => d);
if (icoParts.length > 0) {
  await writeFile(path.join(PUB, 'favicon.ico'), buildIco(icoParts.map(([size, data]) => ({ size, data }))));
  report.push(`生成 favicon.ico（${icoParts.map(([s]) => s).join('/')}）`);
}

const icons = [];
if (i192) icons.push({ src: '/icon-192.png', sizes: '192x192', type: 'image/png' });
if (i512) icons.push({ src: '/icon-512.png', sizes: '512x512', type: 'image/png' });
if (icons.length > 0) {
  await writeFile(
    path.join(PUB, 'site.webmanifest'),
    JSON.stringify(
      { name: SITE_NAME, short_name: 'V2Ray 指南', lang: 'zh-CN', start_url: '/', display: 'browser', background_color: '#f8fafc', theme_color: '#086b9c', icons },
      null,
      2,
    ) + '\n',
  );
  report.push('生成 site.webmanifest');
}

// OG：单独设计的 1200×630，Logo 只作为小品牌元素（不超过源图清晰度）
const logoSize = Math.min(120, side);
const logoPng = await sharp(square).resize(logoSize, logoSize).png().toBuffer();
await sharp(Buffer.from(ogSvg(true)))
  .composite([{ input: logoPng, left: 90, top: 70 }])
  .png({ compressionLevel: 9 })
  .toFile(path.join(PUB, 'og-default.png'));
report.push(`生成 og-default.png（1200×630，含 ${logoSize}px Logo）`);

report.forEach((line) => console.log(`${line.startsWith('跳过') ? '!' : '✓'} ${line}`));
console.log('\n完成。原图保持不变；请重新构建站点以让页头、页脚、favicon 引用新文件。');
