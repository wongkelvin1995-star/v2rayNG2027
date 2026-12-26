# 撰稿与维护规范

本站所有正文页面都是 `src/content/docs/` 下的 `.mdx` 文件。**文件路径就是 URL**：
`src/content/docs/guide/tun.mdx` → `https://v2rayng2027.blog/guide/tun/`。

写作前必读：`docs/SOURCE-REGISTER.md`（已核验事实与未核验清单）。

## 1. 立场与红线

- 本站是独立中文指南，**不是**任何上游项目的官方站点。不写"官方镜像""本站官方"。
- 本站自己不提供节点、订阅或代理服务；第三方服务的推广只放在机场推荐专区，规则见 `AGENTS.md`。所有网络示例只适用于读者**自有或已获授权**的服务器与配置。
- 不展示、不索取真实的订阅地址、UUID、密码、私钥、二维码、真实 IP。示例只用：
  `example.com`、`203.0.113.10`（文档保留地址）、UUID `00000000-0000-4000-8000-000000000000`、密码 `REPLACE_WITH_YOUR_PASSWORD`。
- 本地监听示例一律 `127.0.0.1`，不写对公网开放的监听地址。
- 不建议：无条件放行 SmartScreen / Gatekeeper 警告、关闭杀毒或防火墙、跳过证书验证、随意 root、对公网监听。
  需要提到这些时，用警示语境说明风险与前提（例如"仅在已用 GPG 签名确认文件来自上游之后"）。
- 不写无法证实的绝对化表述（最快、最安全、第一、100%）。不夸大匿名性或安全性，不说"所有模式都加密""所有客户端都一样"。
- 不编造：版本号、文件名、哈希、菜单路径、截图、测速或连接结果、使用年限、用户评价。
- 没有实机测试过的操作路径必须写明"以你安装的版本为准"，并给出上游文档链接。frontmatter 里 `tested: false`（默认）会让页面自动显示"依据上游资料整理、未做实机测试"的声明。
- 版本措辞：上游标 Pre-release 的叫"预发布"；只有上游 `releases/latest` 指向的才叫"稳定版"；不随手写"最新版"。
- 2027 是站点命名年份。不得写出晚于当前核验日期的时间、未发布的版本。

## 2. frontmatter 模板

```yaml
---
title: "页面 <title>，8–70 字符，全站唯一，主词靠前，不堆词"
description: "40–170 字符，全站唯一，说清这页能解决什么问题"
h1: "页面唯一 H1，4–60 字符，全站唯一，和 title 不要一字不差"
navLabel: "侧栏短标题，2–24 字符"
keyword: "该页主承载关键词（仅内部记录）"
section: guide            # clients|v2rayn|v2rayng|v2flyng|download|compare|tutorial|guide|config|protocols|versions|troubleshooting|blog|about
priority: P1              # P0|P1|support
template: doc             # hub|doc|download|versions|trouble
lead: "H1 下方的导语，20–260 字符，直接回答这页的核心问题"
published: 2026-12-24
updated: 2026-12-24       # 只有实质修改才改
appliesTo: "v2rayN 7.25.6（稳定版）；8.0.x 预发布的差异已单独标注"
tested: false
testNote: "可选：说明哪些内容来自上游文档、哪些未实测"
sources: [v2rayn-readme, v2rayn-wiki-files]     # 必须已在 sources.json 或 sources-extra/*.json 登记
releaseProjects: [v2rayn]                        # 页面里用了哪些项目的发行数据（影响 lastmod），没用就省略
faq:
  - q: "问题？"
    a: "纯文本答案，可用 `行内代码` 和 [站内链接](/guide/tun/)。2–4 条，必须是本页独有的问题。"
next:
  href: /guide/tun/
  label: "下一课：TUN 模式"
---
```

模板会自动输出：面包屑、H1、导语、更新日期、适用版本、核验声明、左侧课程目录、右侧小目录、FAQ（含 FAQPage 结构化数据）、来源列表、下一课链接。**正文里不要再写 H1、FAQ 小节、"参考资料"小节**。

## 3. 正文写法

- 从 `##` 开始，层级只用 `##` 和 `###`。
- 教程类页面建议的小节（按需取舍，不要为凑结构硬写）：
  `学习目标` → `适用范围与版本` → `开始之前` → 操作步骤 → `预期结果` → `常见错误` → `恢复与回退` → `自测` 。
- 每页至少有一个**原创的决策表 / 对照表 / 排查表**（Markdown 表格），不要只有流水账步骤。
- 常见篇幅 1000–1800 个汉字，按问题需要增减；不凑字数、不同义改写、不同页面之间不复用段落。
- 关键事实后用括号标来源，例如"（来源：上游 Wiki《发布文件介绍》）"，并保证该来源在 `sources` 里。
- 站内链接写绝对路径并带尾斜杠：`[v2rayNG 专题](/v2rayng/)`。只链接 `src/data/planned-routes.json` 里的路由。
  精确品牌词优先链接到它的主承载页：v2rayN→`/v2rayn/`、v2rayNG→`/v2rayng/`、v2flyNG→`/v2flyng/`、V2Ray 客户端→`/clients/`。
- 外链只用 `https://`，优先上游仓库 / 文档。

### MDX 注意事项（会导致构建失败）

- 正文里不要出现裸的 `<`、`{`、`}`。需要时放进行内代码或代码块，或改成中文表述（"小于""大于"）。
- 不要写 HTML 注释 `<!-- -->`，不要写 `import` / `export`。
- JSON、命令一律放在围栏代码块里并标注语言（```json、```bash、```powershell、```text）。
- 表格单元格里需要竖线时写 `\|`。

## 4. 可直接使用的组件（无需 import）

```mdx
<Callout type="warn" title="先核对再执行">
正文支持 **Markdown**。type 可选 note（默认）/ warn / danger / ok。标签与正文之间要空一行。
</Callout>

<ReleaseTable project="v2rayn" platform="windows" />
<ReleaseTable project="v2rayn" channel="prerelease" platform="windows" variants={['wpf', 'avalonia']} />
<ReleaseTable project="v2rayng" architectures={['arm64-v8a', 'universal']} showHash={false} />

<AssetFilter projects={['v2rayng', 'v2flyng']} keys={['client', 'channel', 'arch', 'variant']} />

<ReleaseSnapshot projects={['v2rayn', 'v2rayng', 'v2flyng']} />
<ReleaseHistory project="v2rayng" />

<LinkCards items={[
  { href: '/guide/tun/', title: 'TUN 模式', desc: '一句话说明' },
  { href: '/guide/system-proxy/', title: '系统代理', desc: '一句话说明' },
]} />
```

- `project`：`v2rayn` | `v2rayng` | `v2flyng` | `v2ray-core` | `xray-core`
- `channel`：`stable`（默认）| `prerelease`
- `platform`：`windows` | `macos` | `linux` | `android` | `freebsd` | `openbsd`
- `variants`（v2rayN）：`wpf` | `avalonia` | `avalonia-aot` | `aot` | `webapi` | `webapi-update` | `standard`；（安卓）`standard` | `fdroid`
- 版本号、文件名、大小、哈希**一律用组件从数据里取**，正文里不要手抄哈希或下载 URL。正文可以写版本号，但要与 `SOURCE-REGISTER.md` 第 2 节一致。

## 5. 新增资料来源

读了新的上游页面并据此写了事实 → 在 `src/data/sources-extra/<批次名>.json` 登记：

```json
{
  "sources": [
    {
      "id": "v2rayn-wiki-system-proxy",
      "project": "v2rayN",
      "title": "v2rayN Wiki：系统代理和路由说明",
      "url": "https://github.com/2dust/v2rayN/wiki/Description-of-system-proxy-routing",
      "version": "Wiki 当前页",
      "checkedAt": "2026-12-24",
      "status": "verified",
      "license": "引用事实并链接",
      "supports": "用一两句话写清这个来源支撑了哪些结论"
    }
  ]
}
```

`status`：`verified`＝确实读过并核对；`reference`＝只作为延伸阅读链接。没读到的页面不要登记为 verified。

## 6. 自检

```powershell
node scripts/lint-content.mjs src/content/docs/guide/tun.mdx
```

错误必须清零；"提示"逐条人工确认（禁用词出现在警示语境里可以保留）。全量检查用 `npm run lint`，完整流程用 `npm run check`。

## 7. 更新流程

1. `npm run update:releases` 拉取上游发行元数据（失败会保留旧快照并记录原因）。
2. 有新版本 → 阅读上游发行说明 → 在 `src/data/release-notes.json` 用自己的话写 3–5 条概括。
3. 受影响的教程只在内容确实变化时修改 `updated`。
4. `npm run check` 全部通过后再部署；部署后按 `docs/BING-LAUNCH.md` 提交变更的 URL。
