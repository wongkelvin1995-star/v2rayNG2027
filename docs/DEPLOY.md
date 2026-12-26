# 部署说明（Cloudflare Pages）

> 状态（2026-12-24）：**尚未部署。** 本项目没有被授权部署生产环境、修改 DNS 或操作外部账户，以下是给站长的操作手册。

## 构建参数

| 项目 | 值 |
| --- | --- |
| 框架预设 | Astro |
| 安装命令 | `npm ci` |
| 构建命令 | `npm run build` |
| 输出目录 | `dist` |
| Node 版本 | 22 或更高（Astro 7 要求 ≥ 22.23；在 Pages 的环境变量里设 `NODE_VERSION=22`，或在仓库根目录放 `.nvmrc`） |
| 根目录 | 仓库根目录 |

本地：

```powershell
npm install
npm run dev        # 开发预览
npm run build      # 生成 dist/
npm run preview    # 本地预览构建结果
npm run check      # 内容检查 + 类型检查 + 测试 + 构建 + SEO 检查 + 链接检查
```

## 环境变量

| 变量 | 用途 | 是否必需 |
| --- | --- | --- |
| `NODE_VERSION` | 指定构建用的 Node 版本 | 建议设置 |
| `GITHUB_TOKEN` | 仅供 `update-releases` 脚本提高 GitHub API 限额（GitHub Actions 自动提供） | 否 |
| `INDEXNOW_KEY` | 不想把 key 文件名写进脚本查找逻辑时可用环境变量指定 | 否 |

站点构建本身不需要任何密钥。**不要把任何 token 写进仓库**；`.gitignore` 已忽略 `.env*`。

## 部署步骤

1. 把仓库推送到站长自己的 Git 托管（GitHub / GitLab）。
2. Cloudflare 控制台 → Workers & Pages → 创建 Pages 项目 → 连接仓库，按上表填写构建参数。
3. 首次构建成功后，在项目的 Custom domains 里添加 `v2rayng2027.blog`，按提示完成 DNS 记录。
4. 开启 Always Use HTTPS；添加一条重定向规则把 `www.v2rayng2027.blog/*` 301 到 `https://v2rayng2027.blog/$1`。
5. 部署完成后，按 `BING-LAUNCH.md` 做验证与提交。

也可以不连接仓库，直接上传构建产物：

```powershell
npm run build
npx wrangler pages deploy dist --project-name <项目名>
```

这会用到站长本人的 Cloudflare 登录，请站长自行执行。

## 随站点发布的配置文件

| 文件 | 作用 |
| --- | --- |
| `public/_headers` | 安全响应头（CSP、HSTS、nosniff、Referrer-Policy 等）、静态资源缓存、预览域名 noindex |
| `public/_redirects` | 少量确有必要的 301（如 `/index.html` → `/`、大小写目录名） |
| `public/robots.txt` | 允许抓取并声明 sitemap |
| `dist/404.html` | Pages 会对不存在的路径返回它并使用 404 状态码 |

CSP 说明：站点没有第三方资源，`default-src 'self'`。Astro 会把小脚本与主题初始化脚本内联进页面，所以 `script-src` 与 `style-src` 允许 `'unsafe-inline'`；如果将来想去掉它，需要改为外链脚本并使用哈希或 nonce。

## 部署后核对

```powershell
curl.exe -sI https://v2rayng2027.blog/ | Select-String "HTTP|content-security|strict-transport"
curl.exe -sI https://v2rayng2027.blog/not-exist/ | Select-String "HTTP"
curl.exe -sI http://v2rayng2027.blog/ | Select-String "HTTP|location"
curl.exe -sI https://www.v2rayng2027.blog/ | Select-String "HTTP|location"
curl.exe -s https://v2rayng2027.blog/robots.txt
```

预期：首页 200 且带安全头；不存在的路径 404；http 与 www 都 301 到 `https://v2rayng2027.blog/`。

## 预览环境

- 每个分支 / PR 会得到一个 `*.pages.dev` 预览地址，已通过 `_headers` 标记 `X-Robots-Tag: noindex`。
- 需要更严格时，在 Cloudflare Access 里给预览域名加登录保护。
- 不要把预览地址提交给搜索引擎，也不要绑定第二个正式域名形成镜像。

## 自动更新发行数据

`.github/workflows/update-releases.yml` 每天读取一次上游公开的发行元数据：

- 只读取 tag、文件名、大小、摘要等信息，不下载、不执行发行文件；
- 有实质变化时开一个 Pull Request，由人工补写变更概括、检查受影响的教程后再合并；
- 读取失败（限速、仓库迁移等）时保留旧快照并在数据里记录原因。

该工作流只在仓库托管于 GitHub 时生效；使用其它托管时，可定期在本地运行 `npm run update:releases`。
