# 站点 Logo 素材

## 当前使用：V2 字标（2026-12-26）

- 源文件：`logo-source.svg`，应站长要求为本站原创绘制：蓝色圆角方块加 "V2" 字样。
- 它只代表本站，不是 V2Ray、V2Fly、v2rayN、v2rayNG 或 v2flyNG 的标志，也没有参照这些项目的图标绘制。
- 不与上游项目图标并排使用，以免被误认为官方标识。

运行 `npm run brand` 会从它生成 `public/` 下的全部文件：`brand/logo-96.png`、`brand/logo-192.png`、
`favicon.ico`（16/32/48）、`icon-32.png`、`apple-touch-icon.png`、`icon-192.png`、`icon-512.png`、
`site.webmanifest` 与带小 Logo 的 `og-default.png`。

## 想换成其它图片

站长最初指定的是一枚蓝色圆形 V 字标识，原文件名 `image(20261224-090614).webp`，至今没有找到。
找到后把它放进本目录即可，脚本会**优先使用它**，不需要删除 `logo-source.svg`：

```powershell
npm run brand
npm run check
```

图片建议不小于 512px。脚本不会拉伸或放大，清晰度不够的尺寸会跳过并提示。
