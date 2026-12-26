/**
 * 根据上游真实资产文件名解析平台 / 架构 / 包类型 / 变体。
 * 规则只描述已观察到的命名；解析不了的文件归为 other，不做猜测。
 */

const ARCH_LABEL = {
  '64': 'x64',
  '86': 'x86',
  '32': 'x86',
  amd64: 'x64',
  arm64: 'arm64',
  'arm64-v8a': 'arm64',
  loong64: 'loong64',
  riscv64: 'riscv64',
};

function isAuxiliary(name) {
  return /\.(sig|dgst|asc)$/i.test(name) || /^Release(\.unsigned)?$/.test(name) || /\.json$/i.test(name);
}

function v2rayN(name) {
  const m = name.match(
    /^v2rayN-(windows|linux|macos)-(rhel-)?(64|86|arm64|loong64|riscv64)(-desktop)?(-aot)?(-WebAPI(-update)?)?\.(zip|deb|rpm|dmg)$/,
  );
  if (!m) return null;
  const [, platform, rhel, arch, desktop, aot, webapi, webapiUpdate, ext] = m;
  let variant = 'standard';
  if (webapi) variant = webapiUpdate ? 'webapi-update' : 'webapi';
  else if (platform === 'windows') variant = desktop ? (aot ? 'avalonia-aot' : 'avalonia') : 'wpf';
  else if (aot) variant = 'aot';
  return {
    role: 'package',
    platform,
    architecture: ARCH_LABEL[arch],
    packageType: ext,
    variant,
    family: rhel ? 'rhel' : platform === 'linux' && ext === 'deb' ? 'debian' : undefined,
  };
}

function androidApk(prefix, name) {
  const m = name.match(new RegExp(`^${prefix}_([0-9.]+)(-fdroid)?_(arm64-v8a|armeabi-v7a|x86_64|x86|universal)\\.apk$`));
  if (!m) return null;
  return {
    role: 'package',
    platform: 'android',
    architecture: m[3],
    packageType: 'apk',
    variant: m[2] ? 'fdroid' : 'standard',
  };
}

function coreZip(prefix, name) {
  const m = name.match(new RegExp(`^${prefix}-([a-z0-9]+)-(.+)\\.zip$`));
  if (!m) return null;
  let [, os, arch] = m;
  let variant = 'standard';
  if (arch.endsWith('-pie')) {
    arch = arch.slice(0, -4);
    variant = 'pie';
  }
  if (os === 'win7') {
    os = 'windows';
    variant = 'win7';
  }
  return {
    role: 'package',
    platform: os,
    architecture: ARCH_LABEL[arch] ?? arch,
    packageType: 'zip',
    variant,
  };
}

export function classifyAsset(projectSlug, name) {
  if (isAuxiliary(name)) return { role: 'auxiliary' };
  let hit = null;
  if (projectSlug === 'v2rayn') hit = v2rayN(name);
  else if (projectSlug === 'v2rayng') hit = androidApk('v2rayNG', name);
  else if (projectSlug === 'v2flyng') hit = androidApk('v2flyNG', name);
  else if (projectSlug === 'v2ray-core') hit = coreZip('v2ray', name);
  else if (projectSlug === 'xray-core') hit = coreZip('Xray', name);
  if (!hit) return { role: 'other' };
  if (hit.family === undefined) delete hit.family;
  return hit;
}
