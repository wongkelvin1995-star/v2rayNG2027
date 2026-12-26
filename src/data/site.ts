export const SITE = {
  name: 'V2Ray 2027 中文指南',
  subName: 'V2Ray Client Guide',
  url: 'https://v2rayng2027.blog',
  locale: 'zh-CN',
  author: 'V2Ray 2027 中文指南编辑组',
  description:
    '独立的中文软件指南：整理 V2Ray、V2Fly 与 Xray 内核，以及 v2rayN、v2rayNG、v2flyNG 三款客户端的上游下载来源、安装配置课程与排错方法。',
  independence:
    '本站是独立的中文软件指南，不是 V2Fly、Project X（Xray）或 2dust 的官方网站，不提供节点、订阅或任何代理服务。',
  /** 纠错与反馈渠道：站长提供真实联系方式后填写；为空时页面只展示上游 issue 入口与说明 */
  feedbackEmail: '',
  feedbackRepo: '',
  /** Bing 站点验证 token：拿到真实值后填入，留空则不输出 meta */
  bingVerification: '',
} as const;

export interface NavItem {
  label: string;
  href: string;
  match: string[];
}

export const MAIN_NAV: NavItem[] = [
  { label: '首页', href: '/', match: [] },
  { label: '客户端', href: '/clients/', match: ['clients', 'v2rayn', 'v2rayng', 'v2flyng', 'compare'] },
  { label: '下载', href: '/download/', match: ['download'] },
  { label: '使用教程', href: '/tutorial/', match: ['tutorial', 'guide'] },
  { label: '协议与配置', href: '/config/', match: ['config', 'protocols'] },
  { label: '版本更新', href: '/versions/', match: ['versions'] },
  { label: '故障排查', href: '/troubleshooting/', match: ['troubleshooting'] },
  { label: '机场推荐', href: '/subscription/providers/', match: ['providers'] },
];

export interface SidebarGroup {
  label: string;
  items: string[];
}

export interface Sidebar {
  title: string;
  groups: SidebarGroup[];
}

/**
 * 左侧课程目录。items 是内容集合里的 id（即 URL 路径去掉首尾斜杠）。
 * 渲染时只显示已发布的页面，未发布的条目自动跳过，不会产生死链。
 */
const CLIENT_SIDEBAR: Sidebar = {
  title: '客户端中心',
  groups: [
    { label: '选型', items: ['clients', 'compare', 'compare/v2rayng-v2flyng', 'compare/v2ray-xray', 'compare/v2ray-clash'] },
    {
      label: 'v2rayN（电脑）',
      items: [
        'v2rayn',
        'v2rayn/tutorial',
        'v2rayn/tutorial/windows',
        'v2rayn/tutorial/macos',
        'v2rayn/tutorial/linux',
        'v2rayn/subscription',
      ],
    },
    { label: 'v2rayNG（安卓）', items: ['v2rayng', 'v2rayng/tutorial', 'v2rayng/subscription'] },
    { label: 'v2flyNG（安卓）', items: ['v2flyng', 'v2flyng/tutorial', 'v2flyng/subscription'] },
  ],
};

const TUTORIAL_SIDEBAR: Sidebar = {
  title: '使用教程',
  groups: [
    {
      label: '入门总课',
      items: ['tutorial', 'guide/what-is-v2ray', 'guide/first-connection', 'guide/verify-download'],
    },
    {
      label: 'v2rayN 桌面课',
      items: [
        'v2rayn/tutorial',
        'v2rayn/tutorial/windows',
        'v2rayn/tutorial/macos',
        'v2rayn/tutorial/linux',
        'v2rayn/subscription',
        'guide/system-proxy',
        'guide/tun',
      ],
    },
    {
      label: 'v2rayNG 安卓课',
      items: ['guide/android-apk', 'v2rayng/tutorial', 'v2rayng/subscription', 'guide/android-vpn'],
    },
    { label: 'v2flyNG 安卓课', items: ['v2flyng/tutorial', 'v2flyng/subscription'] },
    { label: '维护', items: ['guide/backup-migration', 'guide/ios'] },
  ],
};

const CONFIG_SIDEBAR: Sidebar = {
  title: '协议与配置',
  groups: [
    {
      label: '配置原理',
      items: ['config', 'config/json', 'config/inbounds-outbounds', 'config/routing', 'config/dns', 'config/transports'],
    },
    {
      label: '协议百科',
      items: ['protocols', 'protocols/vmess', 'protocols/vless', 'protocols/trojan', 'protocols/shadowsocks'],
    },
  ],
};

const DOWNLOAD_SIDEBAR: Sidebar = {
  title: '下载中心',
  groups: [
    {
      label: '按系统',
      items: ['download', 'download/windows', 'download/macos', 'download/linux', 'download/android', 'download/core'],
    },
    { label: '核对来源', items: ['official-links', 'guide/verify-download', 'guide/android-apk'] },
  ],
};

const VERSIONS_SIDEBAR: Sidebar = {
  title: '版本更新',
  groups: [{ label: '发行记录', items: ['versions', 'versions/v2rayn', 'versions/v2rayng', 'versions/v2flyng'] }],
};

const TROUBLE_SIDEBAR: Sidebar = {
  title: '故障排查',
  groups: [
    {
      label: '连接问题',
      items: [
        'troubleshooting',
        'troubleshooting/v2rayn-no-connection',
        'troubleshooting/v2rayng-no-connection',
        'troubleshooting/v2flyng-no-connection',
      ],
    },
    {
      label: '专项',
      items: [
        'troubleshooting/subscription-update',
        'troubleshooting/install-failed',
        'troubleshooting/dns',
        'troubleshooting/slow-speed',
        'troubleshooting/port-conflict',
      ],
    },
  ],
};

const ABOUT_SIDEBAR: Sidebar = {
  title: '关于与来源',
  groups: [{ label: '本站', items: ['about', 'sources', 'official-links', 'privacy', 'contact', 'blog'] }],
};

export const SIDEBARS: Record<string, Sidebar> = {
  clients: CLIENT_SIDEBAR,
  v2rayn: CLIENT_SIDEBAR,
  v2rayng: CLIENT_SIDEBAR,
  v2flyng: CLIENT_SIDEBAR,
  compare: CLIENT_SIDEBAR,
  tutorial: TUTORIAL_SIDEBAR,
  guide: TUTORIAL_SIDEBAR,
  config: CONFIG_SIDEBAR,
  protocols: CONFIG_SIDEBAR,
  download: DOWNLOAD_SIDEBAR,
  versions: VERSIONS_SIDEBAR,
  troubleshooting: TROUBLE_SIDEBAR,
  about: ABOUT_SIDEBAR,
  blog: ABOUT_SIDEBAR,
};

/** 某些页面的 URL 前缀与所属栏目不一致时，在这里指定应使用的侧栏 */
export const SIDEBAR_OVERRIDE: Record<string, string> = {
  'v2rayn/tutorial': 'tutorial',
  'v2rayn/tutorial/windows': 'tutorial',
  'v2rayn/tutorial/macos': 'tutorial',
  'v2rayn/tutorial/linux': 'tutorial',
  'v2rayn/subscription': 'tutorial',
  'v2rayng/tutorial': 'tutorial',
  'v2rayng/subscription': 'tutorial',
  'v2flyng/tutorial': 'tutorial',
  'v2flyng/subscription': 'tutorial',
  'official-links': 'download',
};

export const SECTION_LABEL: Record<string, { label: string; href: string }> = {
  clients: { label: '客户端', href: '/clients/' },
  v2rayn: { label: '客户端', href: '/clients/' },
  v2rayng: { label: '客户端', href: '/clients/' },
  v2flyng: { label: '客户端', href: '/clients/' },
  compare: { label: '客户端', href: '/clients/' },
  download: { label: '下载', href: '/download/' },
  tutorial: { label: '使用教程', href: '/tutorial/' },
  guide: { label: '使用教程', href: '/tutorial/' },
  config: { label: '协议与配置', href: '/config/' },
  protocols: { label: '协议与配置', href: '/config/' },
  versions: { label: '版本更新', href: '/versions/' },
  troubleshooting: { label: '故障排查', href: '/troubleshooting/' },
  blog: { label: '技术文章', href: '/blog/' },
  about: { label: '关于本站', href: '/about/' },
};
