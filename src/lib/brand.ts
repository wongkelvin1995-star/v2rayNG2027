import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';

/**
 * 站点 Logo 来自 assets/brand/，经 `npm run brand` 生成衍生文件：站长原图优先，否则用本站原创的 V2 字标（logo-source.svg）。
 * 衍生文件不存在时，站点显示虚线框的临时文字标识，不会用任何自绘图标或第三方图标顶替。
 */
const publicDir = path.resolve(process.cwd(), 'public');

function has(file: string): boolean {
  return existsSync(path.join(publicDir, file));
}

const brandDir = path.resolve(process.cwd(), 'assets/brand');
const hasRaster = existsSync(brandDir) && readdirSync(brandDir).some((f) => /\.(webp|png|jpe?g)$/i.test(f));

export const BRAND = {
  /** V2 字标是圆角方形；站长的圆形原图则裁成圆形 */
  shape: hasRaster ? 'round' : 'square',
  hasLogo: has('brand/logo-96.png'),
  logo: '/brand/logo-96.png',
  logo2x: '/brand/logo-192.png',
  hasLogo2x: has('brand/logo-192.png'),
  hasFaviconIco: has('favicon.ico'),
  hasIcon32: has('icon-32.png'),
  hasAppleTouch: has('apple-touch-icon.png'),
  hasManifest: has('site.webmanifest'),
  hasOg: has('og-default.png'),
  og: '/og-default.png',
};
