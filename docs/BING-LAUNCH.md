# Bing 上线与 90 天迭代（BING-LAUNCH）

> 状态（2026-12-24）：**站点尚未部署，以下步骤均未执行。** 没有域名解析、Cloudflare 或 Bing Webmaster Tools 的操作权限时，本文件只是操作手册。
> 任何"已提交""已收录""排名第几"的说法，都必须来自实际执行后的记录；本项目没有、也不会预先填写这类内容。

依据：Bing Webmaster Guidelines、Bing URL Submission 说明、IndexNow 官方文档（链接见 `SOURCE-REGISTER.md`）。

## 0. 上线前自查

```powershell
npm run check
```

依次运行内容检查、类型检查、测试、构建、SEO 检查、链接检查，全部通过再部署。另外确认：

- [ ] 改过 Logo 的话，已运行 `npm run brand`（当前使用 V2 字标）。
- [ ] `src/data/site.ts` 中的 `feedbackEmail` 或 `feedbackRepo` 已填写真实渠道（否则反馈页显示"渠道尚未开通"）。
- [ ] 隐私页"托管服务"一段已补写实际使用的服务商。

## 1. 站点验证

1. 站长登录 Bing Webmaster Tools，添加 `https://v2rayng2027.blog/`。
2. 选择验证方式：
   - **DNS CNAME / TXT**（推荐，不需要改代码）；或
   - **meta 标签**：把 Bing 给出的 content 值填入 `src/data/site.ts` 的 `bingVerification`，重新构建部署。页面会输出 `<meta name="msvalidate.01" content="…">`。留空时不输出任何验证标签。
3. 不要使用本文件或任何示例里的占位值——验证码只能来自 Bing 后台。

## 2. 提交 sitemap

在 Bing Webmaster Tools 的 Sitemaps 中提交：

```
https://v2rayng2027.blog/sitemap.xml
```

`robots.txt` 已声明同一地址。提交后记录后台显示的"已发现 URL 数"与日期。

## 3. URL 检查的优先顺序

用 URL Inspection 逐个检查并记录结果：

1. `/`
2. `/clients/`
3. `/v2rayn/`
4. `/v2rayng/`
5. `/v2flyng/`
6. `/download/`
7. `/tutorial/`
8. `/download/android/`、`/download/windows/`
9. `/official-links/`、`/compare/`

| 日期 | URL | 抓取状态 | 索引状态 | 发现的问题 | 处理 |
| --- | --- | --- | --- | --- | --- |
| | | | | | |

## 4. IndexNow

IndexNow 的 key 是站点自己生成的一串字符，用来证明提交者控制该域名。

1. **生成 key 文件**（站长执行，一次即可）：

   ```powershell
   npm run indexnow:init
   ```

   会在 `public/` 下生成 `<key>.txt`，内容就是 key 本身。提交到仓库并随站点部署。
2. **确认线上可访问**：浏览器打开 `https://v2rayng2027.blog/<key>.txt`，应显示 key。
3. **提交**：只提交新增、实质更新或删除的 URL。

   ```powershell
   npm run build
   node scripts/indexnow.mjs --submit --since=2026-12-24 --dry-run
   ```

   去掉 `--dry-run` 才会真正发送。请求体符合官方规范：`host`、`key`、`keyLocation`、`urlList`。脚本会先请求 key 文件确认线上可访问，最多重试 3 次，并把每次的响应码记入 `reports/indexnow-log.json`。
4. **如何理解响应**：HTTP 200 / 202 只表示请求被接收，**不等于已抓取或已收录**。400 / 403 / 422 表示格式或 key 有问题；429 表示过于频繁。
5. **不要做的事**：不要每次构建都提交全站；不要重复提交没有变化的 URL。
6. **没有脚本运行条件时的人工方式**：在 Bing Webmaster Tools 的 URL Submission 中手动粘贴变更的 URL。

## 5. 域名与跳转（需要 Cloudflare 权限）

- `http://` → `https://`：在 Cloudflare 开启 Always Use HTTPS。
- `www.v2rayng2027.blog` → `v2rayng2027.blog`：用重定向规则做 301（跨主机跳转不能写在 `_redirects` 里）。
- 域名大小写不影响解析；canonical 一律小写。
- 预览域名 `*.pages.dev` 已通过 `_headers` 标记 noindex；也可以在 Cloudflare Access 中给预览环境加访问保护。

部署细节见 `DEPLOY.md`。

## 6. 90 天迭代计划

### 第 1–14 天：发布与诊断

- 部署、验证、提交 sitemap、提交核心 URL。
- 每 2–3 天看一次索引报告：处理 404、canonical 不一致、被误标 noindex 的页面。
- 运行 `npm run check:links:external`，确认下载链接仍指向存在的上游文件。
- 运行 `npm run update:releases`，上游有新版本时按 `EDITORIAL-GUIDE.md` 第 7 节更新。
- 这一阶段不修改核心页的 Title 与 H1。

### 第 15–30 天：建立基线

- 每周记录一次五个核心词与长尾词的 impressions、clicks、CTR、average position、实际落地页，以及地域 / 设备（后台提供时）。填入 `KEYWORD-MAP.md` 第 6 节。
- 找出"有曝光但落地页不对"的查询与"有需求但没有页面"的缺口。
- 高曝光低 CTR 的页面：在保持准确的前提下调整 Title / Description，一次只改一个页面，并在 6.3 表中留档。**不每天改核心 H1。**

### 第 31–60 天：按真实问题补内容

- 围绕真实搜索词补充教程与排错内容；优先补强三个客户端专题与对应教程。
- 保持版本数据新鲜：稳定版变化当天或次日更新发行数据与变更概括。
- 对每一次页面修改，记录 7 天与 28 天后的趋势。
- 有实机条件时，为教程补上真实测试（记录日期、系统、设备、客户端与内核版本、范围与结果，包括失败），并把对应页面的 `tested` 改为 `true`。

### 第 61–90 天：校准

- 检查五个核心词是否由预期 URL 承接；存在错位时调整两页侧重与内链，仍不变再考虑合并。
- 检查索引覆盖、关键词冲突、来源是否过期（`sources.json` 的 `checkedAt`）、页面速度、是否有真实的外部引用。
- 合并确实重复的页面并做 301；修正过时内容。
- 不因单周波动重做全站。

### 记录纪律

- 五个核心词分别记录，不用其中一个词的表现代表整体。
- 没有 Bing 报表或实际查询截图支持的排名，不写进任何文档或页面。
- 站点验收看的是代码与内容是否合格；排名是之后持续运营的结果。
