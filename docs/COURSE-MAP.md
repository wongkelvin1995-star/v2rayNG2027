# 课程地图（COURSE-MAP）

全部课程页面都在 `src/content/docs/` 下，由 MDX 撰写。每一课包含：学习目标、适用范围与版本、前置准备、步骤、预期结果、常见错误、恢复与回退、自测（按内容需要取舍），以及页面底部自动输出的 FAQ、来源与核验方式、下一课链接。

**核验状态说明**：截至 2026-12-24，所有课程的 `tested` 均为 `false`——内容依据上游发行元数据、README、Wiki、构建配置与官方文档整理，**没有做过实机安装、连接或测速测试**，页面底部都有相应声明。各课仍需实机核对的事项见 `QA-REPORT.md` 第 7 节。

## A. 入门总课

| 顺序 | 页面 | 讲什么 | 下一课 |
| --- | --- | --- | --- |
| A0 | `/tutorial/` | 教学路径总入口：按设备与水平选路线 | A2 |
| A1 | `/guide/what-is-v2ray/` | V2Ray / V2Fly / Xray、内核、协议、传输、客户端、订阅的区别 | A2 |
| A2 | `/guide/first-connection/` | 与客户端无关的五步通用流程 | A3 |
| A3 | `/guide/verify-download/` | SHA-256 与 GPG 签名校验 | 按设备进入 B / C / D |

## B. v2rayN 桌面课

| 顺序 | 页面 | 讲什么 |
| --- | --- | --- |
| B1 | `/v2rayn/tutorial/` | 三个系统共通的首次使用流程与界面定位 |
| B2 | `/v2rayn/tutorial/windows/` | Windows：WPF 与 Avalonia 选包、便携版、SmartScreen 出现时的处理顺序、恢复 |
| B3 | `/v2rayn/tutorial/macos/` | macOS：芯片判断、dmg 与 zip、未签名安装包的校验顺序 |
| B4 | `/v2rayn/tutorial/linux/` | Linux：deb / rpm / zip、安装命令、架构变化 |
| B5 | `/v2rayn/subscription/` | 管理自有或授权订阅 |
| B6 | `/guide/system-proxy/` | 系统代理：含义、状态、恢复 |
| B7 | `/guide/tun/` | TUN 模式：原理、权限、恢复 |

配套排错：`/troubleshooting/v2rayn-no-connection/`、`/troubleshooting/port-conflict/`。

## C. v2rayNG 安卓课

| 顺序 | 页面 | 讲什么 |
| --- | --- | --- |
| C1 | `/guide/android-apk/` | ABI、标准版与 F-Droid 变体、最低系统、选包决策 |
| C2 | `/v2rayng/tutorial/` | 安装、权限、导入、VPN 授权、核对、断开 |
| C3 | `/v2rayng/subscription/` | 订阅分组、更新后的组合任务、自定义请求头 |
| C4 | `/guide/android-vpn/` | VpnService、授权弹窗、后台限制、按应用代理 |

配套排错：`/troubleshooting/v2rayng-no-connection/`。

## D. v2flyNG 安卓课

| 顺序 | 页面 | 讲什么 |
| --- | --- | --- |
| D1 | `/compare/v2rayng-v2flyng/` | 两款安卓客户端的逐项差别与选择 |
| D2 | `/v2flyng/tutorial/` | 针对 1.10.31：选 ABI、比对 SHA-256、安装、导入、核对 |
| D3 | `/v2flyng/subscription/` | V2Fly 内核下导入前要核对什么 |

配套排错：`/troubleshooting/v2flyng-no-connection/`。本课不复用 v2rayNG 2.x 的界面路径。

## E. 配置原理课

| 顺序 | 页面 | 讲什么 |
| --- | --- | --- |
| E0 | `/config/` | JSON、内核与图形客户端的关系 |
| E1 | `/config/json/` | 顶层结构、语法、用内核校验配置 |
| E2 | `/config/inbounds-outbounds/` | 入站、出站、本地监听与数据流 |
| E3 | `/config/routing/` | 路由规则与匹配顺序 |
| E4 | `/config/dns/` | 内核 DNS 的角色与配置 |
| E5 | `/config/transports/` | 传输方式与各内核的支持范围 |

配套工具：`/lab/`（本地 JSON 语法检查）。示例一律使用回环地址与占位凭据。

## F. 协议百科课

| 顺序 | 页面 | 讲什么 |
| --- | --- | --- |
| F0 | `/protocols/` | 协议、传输、TLS、内核、客户端五层关系 |
| F1 | `/protocols/vmess/` | VMess |
| F2 | `/protocols/vless/` | VLESS |
| F3 | `/protocols/trojan/` | Trojan |
| F4 | `/protocols/shadowsocks/` | Shadowsocks |

## G. 排错与维护

| 页面 | 讲什么 |
| --- | --- |
| `/troubleshooting/` | 按现象分诊的总入口、通用原则、日志脱敏 |
| `/troubleshooting/install-failed/` | 安装包不匹配、系统版本、签名冲突 |
| `/troubleshooting/subscription-update/` | 订阅更新失败的四层原因 |
| `/troubleshooting/dns/` | DNS 故障的分阶段定位 |
| `/troubleshooting/slow-speed/` | 延迟、吞吐与稳定性的区分 |
| `/troubleshooting/port-conflict/` | 端口占用的识别与安全处理 |
| `/guide/backup-migration/` | 备份、跨设备与跨客户端迁移、回滚 |
| `/guide/ios/` | iOS 平台限制与甄别方法 |

## H. 版本知识

| 页面 | 讲什么 |
| --- | --- |
| `/versions/` | 稳定版与预发布、数据来源、升级前准备 |
| `/versions/v2rayn/`、`/versions/v2rayng/`、`/versions/v2flyng/` | 各客户端的发行记录与变更概括 |
| `/compare/v2ray-xray/` | 两个内核项目的客观对照 |
| `/compare/v2ray-clash/` | 两套生态的配置方式差异 |

## 新增或修改课程时

1. 先在 `SOURCE-REGISTER.md` 确认事实依据；读了新的上游页面就登记到 `src/data/sources-extra/`。
2. 按 `EDITORIAL-GUIDE.md` 的 frontmatter 模板撰写，并在 `src/data/site.ts` 的侧栏里加入页面 id。
3. 做过实机测试的课：在正文里记录日期、系统、设备、客户端与内核版本、测试范围与结果（包括失败），把 `tested` 设为 `true` 并填写 `testNote`。
4. 截图只用自有或许可明确的真实界面图；概念图必须在图注里标明。
5. `npm run check` 通过后再发布。
