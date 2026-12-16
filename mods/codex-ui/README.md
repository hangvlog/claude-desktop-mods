# Codex 风格 UI (`codex-ui`)

直接基于本机 **ChatGPT（Codex）Electron 客户端源码（`webview.asar`）** 的真实设计参数与组件样式，将 Claude 桌面端（Claude 5）重塑为干净克制的 Codex 工程工作台；全部 10 个模块均可独立开关，并与 `color-tabs`、`session-status-glow`、`recent-sessions`、`smart-search`、`topic-board`、`session-project-tag`、`user-message-minimap` 与 `tab-zh-cn` 和平共存。

## 源自 Codex Electron 源码的核心参数

- **三层暗色画布**：侧边栏 `#1e1e1e`、主画布 `#181818`、内嵌卡片 `#212121`、浮起输入框 `#2b2b2b`、正文字色 `#dfdfdf`（`--gray-fixed-150`）。
- **全局系统字体与排版**（`16eb7c61af1d.css`）：全界面 `-apple-system-body / PingFang SC / SF Pro Text`，正文 `14px`、行高 `1.5`（`21px`），行内代码无边框柔和胶囊（`padding: 1px 6px`、`border-radius: 6px`）。
- **精炼用户消息气泡**（`compactMessageBubble-F3pTmK`）：`max-width: min(456px, 100%)`、`18px` 圆角、`8px × 14px` 内边距、`1.42` 行高，默认采用 Codex 原色 `light-dark(#e8f3fe, #173e76)` + `light-dark(#0c274a, #f6fafe)`，并支持预设与自定义色盘。
- **一体化圆角输入框**：将 Claude 的输入区（`composer-card`）与底部模型/权限栏（`ChatComposerChin`）融合成 Codex 风格的单个 `20px` 圆角浮起卡片与 `#3c66bf` 蓝色圆形发送键。
- **无边框沉浸顶栏**：清除 `.dframe-content-inner::before` 顶栏横线，侧边栏与主区以极细竖线无缝衔接。
