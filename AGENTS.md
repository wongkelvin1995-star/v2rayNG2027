# 给协作者与自动化代理的说明

在这个仓库里工作之前，请先读：

1. `README.md` —— 项目结构与命令。
2. `docs/EDITORIAL-GUIDE.md` —— 立场红线、frontmatter、MDX 写法、组件、更新流程。
3. `docs/SOURCE-REGISTER.md` —— 已核验的上游事实与未核验清单。

## 必须遵守

- 本站是独立的第三方指南。不得写成官方站点、官方镜像，不得冒充上游项目。
- 不编造：版本号、文件名、哈希、指纹、菜单路径、截图、测速或连接结果、排名、收录、提交记录、用户评价。
- 版本与下载数据只来自 `npm run update:releases` 生成的 `src/data/releases.json`；正文里不手写下载 URL 与哈希。
- 没有实机测试过的操作要如实标注；`tested: true` 只能用于确实测过并留有记录的页面。
- 示例只用占位值与回环地址；不出现真实的订阅地址、UUID、密码、私钥、IP。
- 不建议无条件放行系统安全提示、关闭安全软件、跳过证书验证或对公网监听。
- 站点 Logo 只来自 `assets/brand/`：站长原图优先，否则用站长要求绘制的 V2 字标 `logo-source.svg`。不借用任何第三方或上游项目图标。
- 与站长其它站点保持独立：不复制它们的文案、结构、标题或模板。
- 未经站长明确授权：不部署生产环境、不修改 DNS 或外部账户、不提交 IndexNow、不购买任何服务。
- 商业内容只放在机场推荐专区 `/subscription/providers/`：
  - 数据只来自站长资料，用 `node scripts/import-providers.mjs "<资料库.md>"` 生成 `src/data/providers.json`，不手改数值；说明文字写在 `src/data/provider-notes.json`。
  - 外部推广链接只能出现在专区内，且带 `rel="sponsored"`；每页保留推广披露。`check:seo` 会检查这两条。
  - 不写没有实测依据的速度、稳定性、解锁结论；改排序规则时同步修改页面上的规则说明。
  - 重点推荐由站长指定，名单在 `src/data/provider-pages.json` 的 `featured`；页面必须写明这是推广排序，v2flyNG 名单不得让它越过协议分组。

## 提交前

```powershell
npm run check
```

内容检查、类型检查、测试、构建、SEO 检查、链接检查全部通过；把实际运行的命令与结果更新到 `docs/QA-REPORT.md`。
