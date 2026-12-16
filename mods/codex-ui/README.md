# Codex 风格 UI (`codex-ui`)

将 Claude 桌面端（Claude 5）重塑为 **Codex 桌面端风格**的工程工作台界面，所有视觉与排版模块均提供独立开关，可按个人手感自由组合，并与 `color-tabs`、`session-status-glow`、`recent-sessions`、`smart-search`、`topic-board`、`session-project-tag`、`user-message-minimap` 与 `tab-zh-cn` 和平共存。

## 10 个独立可开关模块

1. **Codex 配色与画布层级**：去暖陶土调，沉底侧边栏 + 亮一层主画布 + 工程蓝焦点；内置 **Codex Neutral（默认）**、**Tokyo Night**、**GitHub**、**Linear Mono** 四套亮/暗双模式预设。
2. **macOS 系统无衬线字体与排版**：全站与回复正文切换为 `-apple-system, BlinkMacSystemFont` + `SF Mono` 等宽代码，提供 Codex 标准紧凑与舒适两档密度。
3. **悬浮圆角主画布与精干顶栏**：主工作区以 `12px` 圆角内嵌卡片 + `0.5px` 极细描边浮在侧边栏一侧，顶栏紧凑利落。
4. **悬浮大圆角胶囊输入框**：底部输入框升级为 `22px` 圆角悬浮胶囊（亮色多层柔光阴影 / 暗色玻璃内高光）+ 黑白反转圆形发送按钮。
5. **用户消息气泡形态与对齐**：支持 **右对齐（Codex 风格）** 或 **左对齐（工程卡片）**，圆角 `18px`。
6. **用户消息气泡背景色（独立开关）**：独立自定义用户提问气泡背景色与柔和细边；内置 **Codex 经典中性灰**、**工程淡蓝**、**冷雾蓝灰**、**薄荷绿**、**柔雾薰衣草** 与 **自定义色盘**，并支持极淡 / 适中 / 鲜明三档浓淡。
7. **紧凑工具调用与 Codex 风格 Diff / 代码块**：收紧 `TurnStatusStep` 间距，代码块与 Diff 配备 `0.5px` 细框及高对比清爽绿红增删配色。
8. **侧边栏高密度紧凑化**：行高收紧至 `30px`、分组标题小号灰字与清晰选中胶囊，自动避让 `color-tabs` 与 `session-status-glow` 着色层。
9. **对话阅读列居中最大宽度**：提供 `800px`（Codex 标准）/ `920px` / `1080px` 居中阅读宽度对齐。
10. **极细悬浮滚动条与毛玻璃弹层**：全站 `6px` 半透明悬浮滚动条与下拉弹层轻量毛玻璃质感。

## DevTools 排查入口

在 Claude Desktop DevTools Console 中运行：

```js
window.__cdmCodexUiDebug()
```

可即时查看当前识别的亮/暗模式、所有开关状态、实际生效的 CSS 变量与页面组件命中数量。
