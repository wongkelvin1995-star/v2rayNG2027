# V2Ray 2027 中文指南（v2rayng2027.blog）

独立的中文软件指南：整理 V2Ray Core、Xray-core 两个内核，以及 v2rayN、v2rayNG、v2flyNG 三款图形客户端的上游下载来源、安装配置课程与排错方法。

**本站不是 V2Fly、Project X 或 2dust 的官方网站，不托管安装包，不提供节点或订阅。**

- 生产域名：`https://v2rayng2027.blog/`（尚未部署）
- 技术栈：Astro 7 + TypeScript + Content Collections + MDX，纯静态输出
- 设计：Cross-Platform Software Hub 框架 / Azure Velocity 视觉

## 常用命令

```powershell
npm install
npm run dev                  # 本地开发
npm run build                # 构建到 dist/
npm run preview              # 预览构建结果
npm run check                # lint + typecheck + test + build + check:seo + check:links
npm run update:releases      # 从 GitHub 读取上游发行元数据
npm run check:links:external # 额外请求外链（较慢）
npm run brand                # 从 assets/brand/ 的 Logo 原图生成 favicon 等衍生文件
```

## 目录

| 路径 | 内容 |
| --- | --- |
| `src/content/docs/**/*.mdx` | 全部正文页面，文件路径即 URL |
| `src/pages/` | 首页、文档模板、两个本地工具、站点地图、sitemap / RSS / 搜索索引 |
| `src/components/` | 页头页脚、发行表、筛选器、版本卡片等组件 |
| `src/data/releases.json` | 上游发行元数据快照（脚本生成） |
| `src/data/release-notes.json` | 本站对发行说明的概括（人工撰写） |
| `src/data/clients.json` | 五个上游项目的项目级事实 |
| `src/data/sources.json`、`sources-extra/` | 资料来源登记 |
| `src/data/providers.json` | 机场推荐专区数据（由 `scripts/import-providers.mjs` 从站长资料生成） |
| `src/data/provider-notes.json`、`provider-pages.json` | 机场推荐专区的本站原创说明与列表页文案 |
| `src/data/site.ts` | 站点信息、导航、侧栏、反馈渠道、Bing 验证码 |
| `scripts/` | 更新发行数据、内容检查、SEO 检查、链接检查、品牌资产、IndexNow |
| `tests/` | 数据一致性与本地 JSON 检查工具的测试 |
| `assets/brand/` | 站点 Logo 源文件（V2 字标），说明见其中的 README |
| `docs/` | 计划、调研、来源、课程、上线与验收文档 |

## 文档

| 文件 | 内容 |
| --- | --- |
| `docs/SEO-PLAN.md` | SEO 策略与技术规范 |
| `docs/KEYWORD-MAP.md` | 五个核心词分工与全部页面清单 |
| `docs/COMPETITOR-RESEARCH.md` | Bing 快照与参考站分析 |
| `docs/SOURCE-REGISTER.md` | 上游事实底稿与核验规则 |
| `docs/COURSE-MAP.md` | 课程结构 |
| `docs/EDITORIAL-GUIDE.md` | 撰稿规范、组件用法、更新流程 |
| `docs/BING-LAUNCH.md` | Bing 验证、提交与 90 天迭代 |
| `docs/DEPLOY.md` | Cloudflare Pages 部署 |
| `docs/QA-REPORT.md` | 实际执行的检查、结果与未解决问题 |

## 待站长处理

1. （可选）想换 Logo 时，把图片放入 `assets/brand/` 并运行 `npm run brand`。
2. 在 `src/data/site.ts` 填写真实的反馈渠道。
3. 按 `docs/DEPLOY.md` 部署，再按 `docs/BING-LAUNCH.md` 验证与提交。
4. 有实机条件时，按 `docs/QA-REPORT.md` 第 7 节逐项核对教程。
