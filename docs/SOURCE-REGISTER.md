# 上游资料登记与已核验事实

> 机器可读版本：`src/data/sources.json`（主表）与 `src/data/sources-extra/*.json`（各批教程补充）。
> 发行数据：`src/data/releases.json`（由 `npm run update:releases` 生成）。
> 本文件是给编辑看的事实底稿：写作时**只能**把这里和上游原文能支撑的内容写成确定句，其它一律标注"以你安装的版本为准 / 本站未实测"。

核验日期：**2026-12-24**。核验方式：GitHub 公开 Releases API、仓库 README、Wiki 原文、构建配置文件。未做任何实机安装、连接或测速。

## 1. 核验规则

1. 来源优先级：项目 Release / README / Wiki / 源码与官方文档 → 其次才是可靠第三方。
2. 项目总说明不能替代某个版本的事实。写"某版本支持某功能"前必须在该版本的发行说明或对应文档里找到依据。
3. 稳定版、预发布、历史版分开写。上游标了 Pre-release 的版本，本站一律称"预发布"，不称"最新版"。
4. 文档站（v2fly.org、xtls.github.io）可能对应最新分支；引用字段时写明"以所用内核版本的文档为准"。
5. 每条登记包含：来源 URL、项目、版本或 commit、checkedAt、能支撑的结论、素材许可、验证状态。
6. 发现上游变化 → 改 `sources.json` 的 version / checkedAt / supports，并在本文件第 6 节追加变更记录。

## 2. 发行快照（2026-12-24 核验）

| 项目 | 稳定版 | 稳定版发布日 | 预发布 | 预发布发布日 | 资产与校验 |
| --- | --- | --- | --- | --- | --- |
| v2rayN（2dust/v2rayN） | 7.25.6 | 2026-10-11 | 8.0.6 | 2026-12-17 | 每个文件配 `.sig`；附 `v2rayN-public-key.asc`；API 给出 sha256 |
| v2rayNG（2dust/v2rayNG） | 2.3.15 | 2026-11-01 | 2.4.8 | 2026-12-23 | 10 个 APK（标准 5 + fdroid 5），每个配 `.apk.sig`；附公钥；API 给出 sha256 |
| v2flyNG（2dust/v2flyNG） | 1.10.31 | 2025-12-12 | 无 | — | 4 个 APK；**无** `.sig`、**无**公钥文件、**无** universal 包；API 给出 sha256 |
| V2Ray Core（v2fly/v2ray-core） | v5.53.0 | 2026-08-02 | v5.57.2 | 2026-11-30 | 每个 zip 配 `.dgst`；另有 `Release` / `Release.unsigned` 清单 |
| Xray-core（XTLS/Xray-core） | v26.12.22 | 2026-12-22 | 无更新的预发布 | — | 每个 zip 配 `.dgst`；Windows 另有 `win7` 专用包 |

注意：

- v2rayN 最近 7 个发行（8.0.0–8.0.6）全部是预发布；v2rayNG 2.4.1–2.4.8 全部是预发布。
- v2flyNG 最近一次发行距核验日已超过一年；仓库元数据 `pushed_at` 也是 2025-12-12。
- v2rayNG 与 v2rayN 发行附带的 `v2rayN-public-key.asc` 的 sha256 摘要相同（`e61a5be0…7cd922`），即同一把公钥。
- 上游 README 给出的 GPG 公钥指纹：`7694 5E9F 3E9A 168F 8070 F195 805D 661C 134D FAF6 8903 C199 463C 31E5 AE90 3AE0`（来源：v2rayN README）。本站不自行生成任何指纹或哈希。

## 3. 各项目已核验事实

### v2rayN

- 上游自述：Windows、Linux、macOS 的 GUI 客户端，支持 Xray、sing-box 等内核（README）。
- README 平台表：Windows x64 / x86 / arm64；Linux x64 / arm64；macOS x64 / arm64。
- README 明确：v2rayN 是电脑版，手机版请访问 v2rayNG。
- Wiki《发布文件介绍 (v8.x)》：
  - 发布包自带部分内核（Xray、sing-box、mihomo），其它内核需自行下载放入 `bin`。
  - `zip` 是便携版，解压即可运行，数据存在本文件夹，可复制多份互相独立。
  - Windows 最低 Windows 10+；`v2rayN-windows-64.zip` 是 WPF 界面，`-desktop.zip` 是 Avalonia 界面，`-desktop-aot.zip` 是 Avalonia + AOT 编译。
  - Linux：非 zip 为安装版；deb 适用 Debian/Ubuntu，rpm 适用 Fedora/Redhat；支持 Debian 12+、Ubuntu 24.04+、Fedora 36+、Redhat 9+。zip 用法：`chmod +x v2rayN` 后以普通用户运行 `./v2rayN`；deb：`sudo apt install -y ./v2rayN-linux-64.deb`；rpm：`sudo dnf install -y ./<rpm 文件名>`。
  - macOS 最低 13.6+；dmg 为安装版。上游原文说明：安装包没有签名，系统会提示应用已损坏，安装后需要运行 `xattr -cr /Applications/v2rayN.app`。**本站写法**：这是上游文档给出的步骤，只应在已用 GPG 签名确认文件确实来自上游之后执行；不要把它写成"遇到警告就绕过"。
  - Wiki 里 rpm 文件名写作 `v2rayN-linux-rhel-x64.rpm`，而 7.25.6 与 8.0.6 的实际资产名是 `v2rayN-linux-rhel-64.rpm`——以发行页实际文件名为准。
- 该 Wiki 页标注针对 v8.x。稳定版 7.25.6 的资产与 8.0.6 不同：
  - 7.25.6：Windows 有 `windows-64/86/arm64` 的 WPF 包和 `-desktop` 包（无 aot、无 WebAPI）；Linux 有 x64 / arm64 / loong64 / riscv64 的安装包：x64 / arm64 有 deb、zip 与 rhel rpm，loong64 / riscv64 有 deb 与 rhel rpm 但没有 zip；macOS 有 x64 / arm64 的 dmg 与 zip。
  - 8.0.6：新增 `-aot` 与 `-WebAPI` 系列；Linux 只剩 x64、arm64（上游称"精简 Linux 发布架构"）；Windows x86 没有 aot 包。
- Wiki《支持的核心列表》：Xray、v2fly、mihomo、sing-box、hysteria2、naiveproxy、tuic、juicity、brook、overtls、shadowquic。
- Wiki 目录还有：重要界面功能介绍、前置代理和落地代理说明、系统代理和路由说明、自定义路由规则说明、常见问题、VMess / VLESS 分享链接说明、订阅功能说明（撰写相关教程前请先读对应页，并登记到 sources-extra）。
- 7.25.6 发行说明要点见 `src/data/release-notes.json`；说明中引用 Xray-core v26.10.10。
- 许可证 GPL-3.0。

### v2rayNG

- 上游自述：Android 的 V2Ray 客户端，支持 Xray core 与 v2fly core（README）。
- README：API 24+ 徽章；geoip.dat / geosite.dat 位于 `Android/data/com.v2ray.ang/files/assets`（部分设备路径不同）；可在 Android 模拟器运行；WSA 需用 `appops set [package name] ACTIVATE_VPN allow` 授予 VPN 权限。
- 构建配置（master，versionName 2.4.8）：`applicationId = com.v2ray.ang`；fdroid 变体后缀 `.fdroid`；`minSdk = 24`；`targetSdk = 37`。2.3.15 的 minSdk 未单独核验。
- Wiki《发布文件说明（Android）》：
  - `arm64-v8a`：近几年主流手机平板，上游标为首选；`armeabi-v7a`：较老设备、部分电视盒子；`x86_64`：模拟器、部分 x86 平板 / Chromebook；`x86`：32 位 x86 设备 / 模拟器；`universal`：包含全部 ABI，体积约为单架构包两倍，不确定架构时可用。
  - F-Droid 版本（文件名带 `-fdroid`）：上游说明"只是包名不同"，用于一些特殊系统设备。
  - `.asc` / `.sig` 用于校验完整性；Release 页面提供 SHA-256。
- 2.3.15 发行说明：迁移到 Jetpack Compose 界面；订阅分组更新可组合后台任务；TCP ping 测试；支持导入 `v2rayn://` 内部分享；订阅自定义 HTTP headers；标注"紧急安全更新 Xray-core v26.10.31"。
- 2.4.8（预发布）发行说明：MASQUE(+WARP)、xdrive 传输、从 JSON 导入自定义出站、Android TV 界面重构等；引用 Xray-core v26.12.22。
- **界面路径**：2.3.x 起界面改为 Compose，旧教程里的菜单位置可能不适用。本站未实机核对任何版本的界面，教程里涉及菜单名称时必须注明"以你安装的版本为准"。
- 许可证 GPL-3.0。

### v2flyNG

- 上游自述：v2fly core 的 Android 客户端（README / 仓库描述）。
- README：源码直接复制自 v2rayNG，然后修改了包名和部分资源；有问题请到 v2rayNG issues 反馈。没有独立 Wiki。
- 构建配置（main，versionName 1.10.31）：`applicationId = com.v2ray.v2fly`；`minSdk = 21`；`targetSdk = 35`。
- 1.10.31 发行：4 个 APK（arm64-v8a、armeabi-v7a、x86、x86_64）；没有 universal、没有 fdroid 变体文件、没有签名文件。发行说明只有"同步 v2rayNG 最新代码"并链接 v2rayNG 1.10.31。
- 推论（需照此措辞，不要写成上游声明）：v2flyNG 1.10.31 的界面与功能对应 v2rayNG 1.10.x 时期，早于 v2rayNG 2.x 的 Compose 界面；Xray 专有的协议与传输（例如 REALITY、XHTTP 等）是否可用，取决于 v2fly 内核本身是否支持，**本站未实测**，不得写成"支持"或"不支持"的确定句，只能提示读者核对。
- 包名与 v2rayNG 不同（`com.v2ray.v2fly` vs `com.v2ray.ang`），因此两者是两个独立应用，数据不共享——这是由包名得出的 Android 常识性结论。
- 只有 Android 版；没有 Windows / macOS / iOS 版本。
- 许可证 GPL-3.0。

### V2Ray Core（V2Fly）与 Xray-core

- v2fly/v2ray-core：仓库自述为"构建代理的平台"；MIT；未归档，2026-12-18 仍有提交。官方文档 https://www.v2fly.org/ ，新手指南 https://guide.v2fly.org/ 。
- XTLS/Xray-core：自述含"Also the best v2ray-core"；MPL-2.0；官方文档 https://xtls.github.io/ 。
- 两个项目各自独立发行、独立版本号（v5.x 与 v26.x），不能混用版本号或把一方的功能说成另一方也有。
- 概念口径（全站统一）：
  - V2Ray 是内核软件项目 / 生态的名字，**不是单一协议**。
  - VMess、VLESS、Trojan、Shadowsocks 是协议；TCP、WebSocket、gRPC 等是传输方式；TLS 是传输层安全。三者是不同层次。
  - v2rayN / v2rayNG / v2flyNG 是图形客户端（GUI），它们调用内核工作。
  - 客户端**不自带可用节点**，需要用户自有或获得授权的服务器配置。
  - iOS：三款客户端都没有 iOS 版。不得把任何 iOS 第三方应用说成 v2rayNG / v2flyNG 的官方 iOS 版。

## 4. 待核验 / 未核验清单

| 事项 | 状态 | 处理 |
| --- | --- | --- |
| 各客户端具体版本的界面菜单名称与路径 | 未实机核对 | 教程写"以你安装的版本为准"，并链接上游 Wiki |
| v2rayNG 2.3.15 的 minSdk | 未单独核验（master 为 24） | 页面注明依据是 master 分支 |
| v2rayN 7.25.6 各平台最低系统 | Wiki 页面针对 v8.x | 页面注明出处版本 |
| v2flyNG 1.10.31 内置的 v2fly 内核具体版本 | 未核验 | 不写具体内核版本号 |
| v2rayN 发行包内置内核的具体版本 | 仅发行说明里的引用链接 | 写"发行说明引用了 …" |
| allowInsecure 移除讨论帖（v2rayN discussions #9460）正文 | 仅确认存在与标题 | 只链接，不转述细节 |
| 任何连接成功率、速度、延迟 | 未测试 | 不写数字 |
| v2rayN 7.25.6 发行说明中的 Xray-core v26.10.10 链接 | 2026-12-24 外链检查返回 404（该 tag 不在 Xray 当前的发行列表里） | 页面只写"说明里的链接指向该版本"，不附链接 |

## 5. 素材与许可

- 站点 Logo：站长指定的蓝色圆形 V 字标识（原文件名 `image(20261224-090614).webp`）。该文件始终没有找到。2026-12-26 起应站长要求使用本站原创绘制的 V2 字标，见 `assets/brand/README.md`。
- 上游项目图标、截图：未使用。
- 首页首屏概念图：站长于 2026-12-26 提供，原件在 `assets/hero/hero-concept-original.webp`；站点使用只裁掉四周留白的版本，图注标明"概念示意图"。图片的制作方式与授权由站长确认。
- 其它概念示意图（如客户端与内核关系图）：本站原创 SVG，均在图注中标明。
- 上游文字：只引用事实并链接，不整段转载；发行说明由本站自行概括（`src/data/release-notes.json`）。

### 机场推荐专区资料

- 来源：站长提供的《前 20 家机场资料库（读者版）》，资料更新 2026-12-23；19 家核对于 2026-12-09，无忧连接核对于 2026-12-13。核对由站长完成，本站未购买、未实测。
- 资料书面列出的第三方客户端主要是 Clash 与小火箭，**没有写 v2rayN、v2rayNG、v2flyNG**；能否导入这三款来自站长反馈，页面已注明。
- v2flyNG 的匹配程度由协议推断，依据是 V2Fly 文档（VLESS 标注为已弃用，REALITY 未见说明），不是连接测试。

## 6. 变更记录

| 日期 | 变更 |
| --- | --- |
| 2026-12-26 | 新增机场推荐专区资料说明。 |
| 2026-12-24 | 首次建立：五个项目的发行快照、README / Wiki / 构建配置核验。 |
