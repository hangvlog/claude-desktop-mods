# Codex 风格 UI (`codex-ui`)

按真机 macOS **Codex（ChatGPT 桌面端）** 像素级采样对齐，将 Claude 桌面端（Claude 5）改造为清爽统一的 Codex 工程工作台界面；全部 10 个视觉与排版模块均可独立开关，并与 `color-tabs`、`session-status-glow`、`recent-sessions`、`smart-search`、`topic-board`、`session-project-tag`、`user-message-minimap` 与 `tab-zh-cn` 和平共存。

## 10 个独立可开关模块

1. **Codex 配色与画布层级**：对齐 Codex 真实明暗关系（暗色 `#1e1e1e` 炭灰侧边栏 + `#181818` 沉稳石墨主画布 + Codex 蓝强调；亮色 `#f9f9f9` + `#ffffff`），另内置 **Tokyo Night**、**GitHub**、**Linear Mono** 三套亮/暗预设。
2. **macOS 原生字体与无框行内代码**：统一为 `PingFang SC / SF Pro Text` 无衬线并清除 Anthropic 可变字重偏移，去除行内代码杂乱方框，改为 Codex 柔和灰底芯片（`#2c2c2c` / `#efefef`）。
3. **无边框沉浸顶栏与画布分栏**：默认采用 Codex 真实的无缝平铺与无底线顶栏，也支持切到可选的圆角内嵌卡片形态。
4. **Codex 浮起圆角输入框与蓝圆发送键**：底部输入框采用 `#303030` 温润浮起底色与 `22px` 圆角，发送按钮切换为 Codex 标志性的 `#3c66bf` 蓝色圆形按钮。
5. **用户消息气泡形态与对齐**：直接通过 Claude 5 原生 `--cds-message-bubble-*` 变量调整为 `20px` 单层胶囊气泡（绝无双层套娃框），支持右对齐或左对齐。
6. **用户消息气泡背景色（独立开关）**：默认对齐 Codex 标志性的深海蓝胶囊（暗 `#223d72` + 清晰白字，亮 `#e3eefe` + 深墨字），另提供中性灰、冷雾蓝灰、薄荷绿、柔雾薰衣草与自定义色盘及三档浓淡。
7. **紧凑工具条与 Codex 风格表格 / Diff**：收紧工具步骤间距、表格改为 Codex 无竖线极简横分割线、Diff 与代码块切换为清爽高对比配色。
8. **侧边栏高密度紧凑化**：行高收紧至 `30px`、淡灰小号分组标题与 `#2a2a2a` 选中态，显式避让 `color-tabs` 与 `session-status-glow` 着色层。
9. **对话阅读列居中最大宽度**：支持 `800px`（Codex 标准）/ `920px` / `1080px` 居中阅读列宽。
10. **极细悬浮滚动条与柔和弹层**：全站 `6px` 半透明悬浮滚动条与菜单轻量毛玻璃背景。
