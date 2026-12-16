// 界面与菜单汉化 (ZH-CN): React-safe, crash-proof comprehensive Chinese localization for Claude Desktop.
//
// Safety & performance invariants:
//   1. Zero DOM structural mutation: ONLY edits leaf Text.nodeValue and input/textarea placeholder attrs
//      in place. Never touches innerHTML, never inserts/removes/wraps nodes, so React Fiber cannot throw.
//   2. Strict whitelist + hard blacklist:
//      - Chrome containers (titlebar, tabs, sidebar, composer, menus, dialogs, tooltips, toasts) always scan.
//      - Non-chat full-page views (/settings, /plugins, /scheduled, /customize, /connectors, /projects,
//        /artifacts, /usage, /billing) scan headings, labels, toggles, buttons, and short descriptions.
//      - Inside chat/code panes ([data-pane-body]), ONLY semantic UI controls (buttons, tabs, headings,
//        labels, switches, approval cards, TurnStatus tool summaries, empty states) are scanned — never
//        chat prose, user messages, code blocks, diff lines, editors, terminals, session titles, or
//        user project/branch names.
//   3. O(1) hash-table dictionary + first-char pruned regex templates + composable TurnStatus clause
//      translator (< 3ms per debounced scan).
//   4. Frame-budgeted (<= 16ms), debounced (32ms incremental / 120ms full), loop-free.
//   5. Automatic 3-error circuit breaker: restores every modified Text node & placeholder cleanly via WeakMap.
function activate(api) {
  const SCOPE = api.settings.scope ?? "full-chrome";
  const DISPLAY_MODE = api.settings.displayMode ?? "zh";
  const SHOW_TOOLTIP = api.settings.showOriginalTooltip !== false;

  const MAX_TEXT_LEN = 96;
  const BUDGET_MS = 12;
  const DEBOUNCE_MS = 120;
  const FLUSH_DELAY_MS = 32;
  const MAX_ERRORS = 3;
  const MAX_SCAN_SLICES = 12;

  // O(1) element-level blacklist (never descend into code, terminals, editors, SVG, or script/style)
  const SKIP_TAGS = new Set([
    "PRE", "CODE", "KBD", "SAMP", "TEXTAREA", "INPUT", "SELECT", "SVG", "SCRIPT", "STYLE", "NOSCRIPT", "CANVAS",
  ]);
  const SKIP_ATTRS = [
    "data-transcript-row",
    "data-group-name",
    "data-pane-body",
    "data-rs-panel",
    "data-rs-overlay",
    "data-rs-entry",
    "data-tb-overlay",
    "data-tb-entry",
    "data-ssg-summary",
    "data-ssg-timer",
    "data-umm-root",
    "data-diff-line",
    "data-code-line",
    "data-file-content",
    "contenteditable",
  ];

  const SYSTEM_GROUP_NAMES = new Set([
    "Pinned",
    "Pinned or active",
    "Active",
    "Active tasks",
    "Active sessions",
    "Active threads",
    "Recents",
    "Scheduled",
    "Scheduled tasks",
    "Routines",
    "Archived",
    "No folder",
    "Ungrouped",
    "Today",
    "Yesterday",
    "This week",
    "Last week",
    "Older",
  ]);
  const SYSTEM_GROUP_KEYS = new Set([
    "group:pinned",
    "group:recents",
    "group:scheduled",
    "group:routines",
    "group:active",
    "group:archived",
  ]);

  // Routes whose <main> / [data-pane-body] content is pure app UI (not chat prose or source code)
  const NON_CHAT_ROUTE_RE = /\/(settings|preferences|plugins|skills|connectors|scheduled|routines|customize|projects|artifacts|usage|billing|account|extensions|integrations|channels|environments|workspaces)(\/|$|\?)/i;

  function isNonChatPage() {
    try {
      return NON_CHAT_ROUTE_RE.test(location.pathname + location.hash);
    } catch {
      return false;
    }
  }

  function isSelfBlacklisted(el, mode = "chrome") {
    // mode:
    //   "chrome"     -> normal top/sidebar/menu/dialog scan (respects data-pane-body & data-transcript-row skip)
    //   "transcript" -> surgical TurnStatus / approval / turn-action chrome inside transcript
    //   "pane-ui"    -> semantic UI controls inside [data-pane-body] (diff/tasks/plan/start-screen/settings)
    if (!el || el.nodeType !== 1) return true;
    if (SKIP_TAGS.has(el.tagName)) return true;
    for (let i = 0; i < SKIP_ATTRS.length; i++) {
      const attr = SKIP_ATTRS[i];
      if (attr === "data-pane-body" && (mode === "transcript" || mode === "pane-ui")) continue;
      if (attr === "data-transcript-row" && mode === "transcript") continue;
      if (attr === "data-group-name") {
        if (el.hasAttribute(attr)) {
          const gText = (el.getAttribute(attr) || el.textContent || "").trim();
          if (!SYSTEM_GROUP_NAMES.has(gText)) return true;
        }
        continue;
      }
      if (el.hasAttribute(attr)) return true;
    }
    const cds = el.getAttribute("data-cds");
    if (cds === "Prose" || cds === "UserMessage") return true;
    const rk = el.getAttribute("data-row-key");
    if (rk && (
      rk.startsWith("code:")
      || rk.startsWith("scheduled-task:")
      || rk.startsWith("chat:")
      || rk.startsWith("session:")
      || (rk.startsWith("group:") && !SYSTEM_GROUP_KEYS.has(rk.toLowerCase()))
    )) return true;
    const tid = el.getAttribute("data-testid");
    if (tid === "user-message" || (mode !== "transcript" && tid === "assistant-message")) return true;
    const cls = typeof el.className === "string" ? el.className : "";
    if (cls && (
      cls.includes("xterm")
      || cls.includes("monaco-editor")
      || cls.includes("cm-editor")
      || cls.includes("ProseMirror")
      || cls.includes("hljs")
      || cls.includes("shiki")
      || cls.includes("diff-line")
      || cls.includes("code-line")
    )) return true;
    return false;
  }

  function hasBlacklistedAncestor(el, mode = "chrome") {
    let cur = el;
    while (cur && cur.nodeType === 1) {
      if (isSelfBlacklisted(cur, mode)) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  // Ordered priority: lightweight top tabs & headers first, then sidebar/composer, then menus/dialogs/tooltips.
  const TAB_SELECTORS = [
    "[data-titlebar-tabs]",
    ".df-titlebar",
    ".epitaxy-titlebar",
    ".dframe-chrome-bar",
    ".dframe-header",
    "[data-pane-header]",
    "[data-pane-actions]",
    "[data-pane-opener]",
    "[data-pane-mini-card]",
    "[data-pane-lead-actions]",
    '[role="tablist"]',
    '[role="tab"]',
    "[data-tab]",
    "[data-pane-tab]",
    "header",
    "nav",
  ];
  const SIDEBAR_SELECTORS = [
    ".dframe-sidebar",
    "aside",
    "[data-select-domain]",
    '[data-row-key^="label:"]',
    "[data-sidebar-group-label]",
    '[data-cds="ChatComposerChin"]',
    '[data-cds="ChatComposer"] [data-composer-placeholder-ghost]',
    '[data-cds="ChatComposer"] [aria-hidden="true"]',
    '[data-cds="ChatComposer"] button',
    '[data-cds="ChatComposer"] [role="button"]',
    "[data-start-screen-slot]",
    "[data-quiet-greeting]",
  ];
  const MENU_SELECTORS = [
    '[role="menubar"]',
    '[role="menu"]',
    '[role="menuitem"]',
    '[role="menuitemcheckbox"]',
    '[role="menuitemradio"]',
    '[role="toolbar"]',
    '[role="dialog"]',
    '[role="alertdialog"]',
    '[role="listbox"]',
    '[role="option"]',
    '[role="tooltip"]',
    '[role="status"]',
    '[role="alert"]',
    "[data-radix-popper-content-wrapper]",
    "[data-radix-menu-content]",
    "[data-radix-toast-viewport]",
    "[data-sonner-toast]",
    "[data-floating-ui-portal]",
    ".epitaxy-approval-card",
  ];
  // Surgical narrow selectors for transcript tool summaries, turn actions & approval cards
  const TRANSCRIPT_CHROME_SELECTOR = [
    '[data-cds="TurnStatus"] [data-cds-row]',
    '[data-cds="TurnStatus"] button',
    '[data-cds="TurnStatus"] [role="button"]',
    ".epitaxy-approval-card",
    '[data-transcript-row] [role="toolbar"] button',
    '[data-transcript-row] [data-cds="TurnActions"] button',
  ].join(", ");
  // Semantic UI controls inside [data-pane-body] / <main> (diff/tasks/plan/files/empty-states/wrap-up)
  const PANE_UI_CONTROL_SELECTOR = [
    '[data-pane-body] button',
    '[data-pane-body] [role="button"]',
    '[data-pane-body] [role="tab"]',
    '[data-pane-body] [role="tablist"]',
    '[data-pane-body] [role="toolbar"]',
    '[data-pane-body] [role="switch"]',
    '[data-pane-body] [role="checkbox"]',
    '[data-pane-body] [role="radio"]',
    '[data-pane-body] [role="heading"]',
    '[data-pane-body] [role="status"]',
    '[data-pane-body] [role="alert"]',
    '[data-pane-body] h1',
    '[data-pane-body] h2',
    '[data-pane-body] h3',
    '[data-pane-body] h4',
    '[data-pane-body] label',
    '[data-pane-body] legend',
    '[data-pane-body] [data-start-screen-slot]',
    '[data-pane-body] [data-quiet-greeting]',
    'main button',
    'main [role="tab"]',
    'main [role="switch"]',
    'main [role="heading"]',
    'main h1',
    'main h2',
    'main h3',
    'main h4',
    'main label',
    'main legend',
  ].join(", ");
  // Full non-chat page root (only scanned when URL is on settings/plugins/scheduled/etc.)
  const NON_CHAT_MAIN_SELECTOR = "main, [data-pane-body]";
  const PLACEHOLDER_SELECTOR = "input[placeholder], textarea[placeholder], [data-placeholder]";
  const PROSE_SKIP_SELECTOR = '[data-cds="Prose"], [data-cds="UserMessage"], pre, code, textarea, input, select, svg, [contenteditable], .xterm, .monaco-editor, .cm-editor, .ProseMirror, .hljs, .shiki';

  const SCOPE_ROOT_GROUPS = {
    "tabs-only": [TAB_SELECTORS.join(", ")],
    "tabs-and-sidebar": [TAB_SELECTORS.join(", "), SIDEBAR_SELECTORS.join(", ")],
    "full-chrome": [TAB_SELECTORS.join(", "), SIDEBAR_SELECTORS.join(", "), MENU_SELECTORS.join(", ")],
  };

  const ROOT_GROUPS = SCOPE_ROOT_GROUPS[SCOPE] || SCOPE_ROOT_GROUPS["full-chrome"];
  const ALL_CHROME_SELECTOR = ROOT_GROUPS.join(", ");

  // High-frequency exact-match UI chrome dictionary (O(1) lookup, keyed by trimmed English text).
  const EXACT_DICT = {
    // Top-level mode tabs & navigation
    "Chat": "对话",
    "Cowork": "协作",
    "Code": "代码",
    "Shared": "共享",
    "Projects": "项目",
    "Artifacts": "产物",
    "Recents": "最近",
    "Customize": "自定义",
    "Plugins": "插件",
    "Connectors": "连接器",
    "Connectors & tools": "连接器与工具",
    "Connectors and skills": "连接器与技能",
    "Skills": "技能",
    "Extensions": "扩展",
    "Integrations": "集成",
    "Channels": "频道",
    "Agents": "子代理",
    "Subagents": "子代理",
    "Workflows": "工作流",
    "Hooks": "钩子",
    "Commands": "命令",
    "Templates": "模板",
    "Prompts": "提示词",
    "Tools": "工具",
    "MCP": "MCP",
    "MCP servers": "MCP 服务",
    "Directory": "目录",
    "Marketplace": "市场",
    "Library": "资源库",
    "Home": "主页",
    "Inbox": "收件箱",
    "Activity": "动态",

    // Workspace / right-hand pane tabs, headers & controls
    "Terminal": "终端",
    "Diff": "差异",
    "Changes": "变更",
    "Changed files": "变更文件",
    "Files": "文件",
    "Explorer": "文件树",
    "Tasks": "任务",
    "Plan": "计划",
    "Browser": "浏览器",
    "Preview": "预览",
    "Console": "控制台",
    "Output": "输出",
    "Logs": "日志",
    "Problems": "问题",
    "Git": "Git",
    "Search": "搜索",
    "History": "历史",
    "Memory": "记忆",
    "Timeline": "时间线",
    "Outline": "大纲",
    "Comments": "评论",
    "Checks": "检查",
    "Summary": "摘要",
    "Details": "详情",
    "Overview": "概览",
    "Raw": "源码",
    "Rendered": "渲染",
    "Split": "分屏",
    "Unified": "合并视图",
    "Side by side": "并排对比",
    "Inline": "行内视图",
    "Pull request": "拉取请求 (PR)",
    "Pull requests": "拉取请求 (PR)",
    "Branch": "分支",
    "Branches": "分支",
    "Commits": "提交记录",
    "Staging": "暂存区",
    "Staged": "已暂存",
    "Staged changes": "已暂存变更",
    "Unstaged": "未暂存",
    "Unstaged changes": "未暂存变更",
    "Untracked": "未追踪",
    "Untracked files": "未追踪文件",
    "Modified": "已修改",
    "Added": "已新增",
    "Deleted": "已删除",
    "Renamed": "已重命名",
    "No changes": "暂无变更",
    "No changes yet": "暂无变更",
    "No changes yet.": "暂无变更",
    "No changes to show": "无可显示的变更",
    "No changes to commit": "无可提交的变更",
    "No changes to create a PR from": "暂无可创建 PR 的变更",
    "No tasks": "暂无任务",
    "No tasks yet": "暂无任务",
    "No files": "暂无文件",
    "No results": "无匹配结果",
    "No results found": "未找到匹配结果",
    "No sessions": "暂无会话",
    "No active sessions": "暂无活跃会话",
    "No scheduled tasks": "暂无定时任务",
    "No plugins installed": "未安装插件",
    "No connectors": "暂无连接器",
    "No comments": "暂无评论",
    "No checks": "暂无检查项",
    "No open pull request": "暂无打开的 PR",
    "Review": "评审",
    "Code Review": "代码评审",
    "Checks passing": "检查通过",
    "Checks failing": "检查失败",
    "Checks failed": "检查失败",
    "Checks running": "检查运行中",
    "Auto-fix": "自动修复",
    "Auto-fix CI": "自动修复 CI",
    "Auto-fix pull requests": "自动修复 PR",
    "Auto-merge": "自动合并",
    "Auto-merge enabled": "已开启自动合并",
    "Auto-merge disabled": "已关闭自动合并",
    "Merge conflicts": "合并冲突",
    "Resolve conflicts": "解决冲突",
    "Address comments": "处理评论",
    "Fix CI": "修复 CI",
    "Verify": "验证",
    "Line wrap": "自动换行",
    "Word wrap": "自动换行",
    "Ignore whitespace": "忽略空白字符",
    "Show whitespace": "显示空白字符",
    "View file": "查看文件",
    "Open file": "打开文件",
    "Copy branch name": "复制分支名",
    "Checkout": "检出",
    "Commit and push": "提交并推送",
    "Commit as WIP": "提交为 WIP",
    "Committed": "已提交",
    "Committed and pushed": "已提交并推送",
    "Committing": "提交中",
    "Committing…": "提交中…",
    "Commits pushed": "提交已推送",
    "Merged": "已合并",
    "Merged PR": "已合并 PR",
    "Merge pending": "等待合并",
    "Merge when ready": "就绪后合并",
    "Merge base branch": "合并基线分支",
    "Branch already up to date": "分支已是最新",
    "Approve plan": "批准计划",
    "Edit plan": "编辑计划",
    "Reject plan": "拒绝计划",
    "Next step": "下一步",
    "Next steps": "后续步骤",

    // Sidebar navigation, sections, status & session labels
    "New session": "新建会话",
    "New chat": "新建对话",
    "New task": "新建任务",
    "New project": "新建项目",
    "New": "新建",
    "Untitled": "未命名",
    "Untitled session": "未命名会话",
    "Untitled chat": "未命名对话",
    "Scheduled": "定时任务",
    "Scheduled tasks": "定时任务",
    "Routines": "例行任务",
    "Automations": "自动化",
    "Sessions": "会话",
    "Threads": "会话",
    "Active threads": "活跃会话",
    "Active sessions": "活跃会话",
    "Active tasks": "活跃任务",
    "Active now": "当前活跃",
    "Pinned or active": "置顶或活跃",
    "Active": "活跃",
    "All": "全部",
    "All sessions": "全部会话",
    "Pinned": "置顶",
    "Unread": "未读",
    "Running": "运行中",
    "running": "运行中",
    "Waiting": "待确认",
    "waiting": "待确认",
    "Archived": "已归档",
    "Completed": "已完成",
    "completed": "已完成",
    "Completed task": "已完成任务",
    "Failed": "已失败",
    "failed": "已失败",
    "Error": "出错",
    "Canceled": "已取消",
    "Cancelled": "已取消",
    "Pending": "等待中",
    "pending": "等待中",
    "Queued": "队列中",
    "queued": "队列中",
    "In progress": "进行中",
    "In progress:": "进行中：",
    "Idle": "空闲",
    "idle": "空闲",
    "Stopped": "已停止",
    "stopped": "已停止",
    "Paused": "已暂停",
    "paused": "已暂停",
    "Working": "处理中",
    "working": "处理中",
    "Chat mode": "对话模式",
    "Code mode": "代码模式",
    "Cowork mode": "协作模式",
    "Claude is responding": "Claude 正在回复",
    "Claude is thinking": "Claude 正在思考",
    "Claude can modify or delete files without asking": "Claude 可直接修改或删除文件而无需询问",
    "Couldn’t start the shell": "无法启动终端 Shell",
    "Couldn't start the shell": "无法启动终端 Shell",
    "Load earlier messages": "加载更早的消息",
    "Load later messages": "加载更新的消息",
    "New reply": "新回复",
    "New message": "新消息",
    "Drafts": "草稿",
    "Draft": "草稿",
    "Favorites": "收藏",
    "Starred": "星标",
    "No folder": "无文件夹",
    "Ungrouped": "未分组",
    "Navigation": "导航",
    "Drag or move sessions here": "拖动或移动会话到此",
    "Local": "本地",
    "Remote": "远程",
    "Cloud": "云端",
    "Cloud session": "云端会话",
    "Cloud sessions": "云端会话",
    "Cloud environment": "云端环境",
    "Cloud environments": "云端环境",
    "SSH": "SSH",
    "Worktree": "工作树",
    "Worktrees": "工作树",
    "Show more": "展开更多",
    "Show less": "收起",
    "View all": "查看全部",
    "See all": "查看全部",
    "More": "更多",
    "More options": "更多选项",
    "Less": "收起",
    "Show details": "显示详情",
    "Hide details": "隐藏详情",
    "Show sidebar": "显示侧边栏",
    "Hide sidebar": "隐藏侧边栏",
    "Toggle sidebar": "切换侧边栏",
    "Group by": "分组方式",
    "Sort by": "排序方式",
    "Filter by": "筛选条件",
    "By project": "按项目",
    "By date": "按时间",
    "By status": "按状态",
    "Chronological": "按时间顺序",
    "Recent activity": "最近活跃",
    "Newest first": "最新优先",
    "Oldest first": "最早优先",

    // Relative time labels
    "Just now": "刚刚",
    "just now": "刚刚",
    "Today": "今天",
    "Yesterday": "昨天",
    "Tomorrow": "明天",
    "This week": "本周",
    "Last week": "上周",
    "This month": "本月",
    "Last month": "上月",
    "Older": "更早",

    // Composer placeholders, landing screen, mode & chin controls
    "Type / for commands": "输入 / 查看快捷指令",
    "Type / for skills": "输入 / 查看技能",
    "Describe a task or ask a question": "描述任务或提出问题",
    "Describe the change you want…": "描述你想要的修改…",
    "Ask Claude": "向 Claude 提问",
    "Ask Claude…": "向 Claude 提问…",
    "Ask Claude...": "向 Claude 提问…",
    "Ask Claude anything": "向 Claude 提出任何问题",
    "Ask Claude a question or start a task…": "向 Claude 提问或开始一项任务…",
    "Ask Claude about this artifact…": "就当前产物向 Claude 提问…",
    "Ask a question": "提出问题",
    "Ask a quick question…": "快速提问…",
    "Write your prompt to Claude": "输入要发送给 Claude 的内容",
    "Reply to Claude…": "回复 Claude…",
    "Reply…": "回复…",
    "Message Claude…": "给 Claude 发消息…",
    "Add a comment…": "添加评论…",
    "Add a comment": "添加评论",
    "Add a note (optional)": "添加备注（可选）",
    "Commit message": "提交说明",
    "Commit message…": "输入提交说明…",
    "Search...": "搜索…",
    "Search…": "搜索…",
    "Search chats and sessions...": "搜索对话与会话…",
    "Search sessions…": "搜索会话…",
    "Search sessions...": "搜索会话…",
    "Search recents...": "搜索最近会话…",
    "Search files…": "搜索文件…",
    "Search folders…": "搜索文件夹…",
    "Search branches…": "搜索分支…",
    "Search models…": "搜索模型…",
    "Search projects...": "搜索项目…",
    "Search artifacts...": "搜索产物…",
    "Search extensions...": "搜索扩展…",
    "Search plugins…": "搜索插件…",
    "Search skills…": "搜索技能…",
    "Search connectors…": "搜索连接器…",
    "Search repositories…": "搜索仓库…",
    "Search scheduled tasks…": "搜索定时任务…",
    "Search workspaces…": "搜索工作区…",
    "Filter files…": "筛选文件…",
    "Filter…": "筛选…",
    "Find…": "查找…",
    "Find in file…": "在文件中查找…",
    "Find in changes…": "在变更中查找…",
    "Find in terminal…": "在终端中查找…",
    "⌘⏎ to queue": "⌘⏎ 加入待发队列",
    "to queue": "加入待发队列",
    "What's up next?": "接下来想做什么？",
    "What’s up next?": "接下来想做什么？",
    "Permission": "权限",
    "Permission mode": "权限模式",
    "Permission mode: Bypass permissions": "权限模式：跳过权限",
    "Permission mode: Accept edits": "权限模式：自动接受编辑",
    "Permission mode: Ask permissions": "权限模式：询问权限",
    "Permission mode: Ask before edits": "权限模式：编辑前询问",
    "Permission mode: Default permissions": "权限模式：默认权限",
    "Permission mode: Plan mode": "权限模式：规划模式",
    "Permission mode: Auto mode": "权限模式：自动模式",
    "Bypass permissions": "跳过权限",
    "Bypass permissions mode": "跳过权限模式",
    "Bypass all permissions?": "确认跳过所有权限检查？",
    "Bypass": "跳过权限",
    "Accept edits": "自动接受编辑",
    "Auto-accept permissions mode": "自动接受编辑模式",
    "Ask permissions": "询问权限",
    "Ask before edits": "编辑前询问",
    "Ask before changes on your computer": "修改本机前询问",
    "Ask for permission": "请求权限",
    "Ask each time": "每次询问",
    "Ask once per session": "每次会话询问一次",
    "Default permissions": "默认权限",
    "Plan mode": "规划模式",
    "Auto mode": "自动模式",
    "Auto mode rules": "自动模式规则",
    "Turn on Worktree": "开启工作树 (Worktree)",
    "Turn off Worktree": "关闭工作树 (Worktree)",
    "Continue uncommitted work": "继续未提交的改动",
    "Save as environment": "保存为环境",
    "Effort": "推理强度",
    "Effort level": "推理强度",
    "Thinking": "思考",
    "Extended": "深度",
    "Extended thinking": "深度思考",
    "Extended thinking for complex work": "复杂任务开启深度思考",
    "Fast mode": "快速模式",
    "Fast mode on": "快速模式已开启",
    "Fast mode off": "快速模式已关闭",
    "Low": "低",
    "Medium": "中",
    "High": "高",
    "Extra": "极高",
    "Max": "最高",
    "Context": "上下文",
    "Context window": "上下文窗口",
    "Context cleared": "上下文已清空",
    "Compact": "压缩上下文",
    "Compact session": "压缩会话",
    "Compact this session": "压缩此会话",
    "Compacted session": "已压缩会话上下文",
    "Compacted the session": "已压缩会话上下文",
    "Compacted conversation": "已压缩对话上下文",
    "Compacting…": "正在压缩上下文…",
    "Compacting session…": "正在压缩会话…",
    "Compaction failed": "压缩失败",
    "Send now": "立即发送",
    "Discard queued message": "丢弃待发消息",
    "Discard queued message?": "确定丢弃这条待发消息？",
    "Collapse queued messages": "折叠待发消息",
    "Enter": "回车",
    "Esc": "Esc",

    // Settings, preferences, account, usage & dialogs
    "Settings": "设置",
    "Preferences": "偏好设置",
    "Usage": "用量",
    "Usage limits": "用量限额",
    "Current session": "当前会话",
    "Weekly limits": "每周限额",
    "Help": "帮助",
    "Help & support": "帮助与支持",
    "Documentation": "文档",
    "Release notes": "更新日志",
    "What's new": "新功能",
    "What’s new": "新功能",
    "Feedback": "反馈",
    "Send feedback": "发送反馈",
    "Report a bug": "反馈问题",
    "Updates": "更新",
    "Check for updates": "检查更新",
    "Checking for updates": "正在检查更新",
    "Checking for updates…": "正在检查更新…",
    "Checking for updates...": "正在检查更新…",
    "Up to date": "已是最新版本",
    "Restart to update": "重启以更新",
    "About": "关于",
    "General": "通用",
    "Appearance": "外观",
    "Color mode": "色彩模式",
    "Account": "账号",
    "Account details": "账号详情",
    "Account settings": "账号设置",
    "Profile": "资料",
    "Organization": "组织",
    "Billing": "账单",
    "Billing history": "账单历史",
    "Subscription": "订阅",
    "Plan & billing": "方案与账单",
    "Upgrade": "升级",
    "Privacy": "隐私",
    "Data and privacy": "数据与隐私",
    "Security": "安全",
    "Permissions": "权限",
    "Notifications": "通知",
    "Desktop notifications": "桌面通知",
    "Notification sound": "通知提示音",
    "Badge only": "仅角标",
    "Shortcuts": "快捷键",
    "Keyboard": "键盘",
    "Keyboard shortcuts": "快捷键",
    "Capabilities": "能力",
    "Developer": "开发者",
    "Developer Mode": "开发者模式",
    "Allow Developer Mode": "允许开发者模式",
    "Workspace": "工作区",
    "Workspaces": "工作区",
    "Environment": "环境",
    "Environments": "环境",
    "Models": "模型",
    "Model": "模型",
    "Language": "语言",
    "Languages": "语言",
    "Theme": "主题",
    "Font": "字体",
    "Fonts": "字体",
    "Chat font": "对话字体",
    "Interface font": "界面字体",
    "Code font": "代码字体",
    "Auto": "自动",
    "Default": "默认",
    "Custom": "自定义",
    "Light": "浅色",
    "Dark": "深色",
    "System": "跟随系统",
    "Match system": "跟随系统",
    "Keep awake": "防止休眠",
    "Keep awake for this session": "此会话期间防止休眠",
    "Keep awake on battery power": "使用电池时也防止休眠",
    "Auto-archive": "自动归档",
    "Auto-archive settings": "自动归档设置",
    "Auto-archive after PR merge": "PR 合并后自动归档",
    "Auto-archive after PR merge or close": "PR 合并或关闭后自动归档",
    "Auto-archive on merge or close": "合并或关闭后自动归档",
    "Auto-archive sessions after PR merge": "PR 合并后自动归档会话",
    "Auto-archive sessions after PR merge or close": "PR 合并或关闭后自动归档会话",
    "Branch prefix": "分支前缀",
    "Output style": "输出风格",
    "Transcript": "对话记录",
    "Transcript view": "对话视图",
    "Compact view": "紧凑视图",
    "Comfortable": "舒适",
    "Spacious": "宽松",
    "Sidebar": "侧边栏",
    "Default editor": "默认编辑器",
    "Default terminal": "默认终端",
    "Remote Control": "远程控制",
    "Claude Remote Control": "Claude 远程控制",
    "Claude Code Remote Control": "Claude Code 远程控制",
    "Connect new sessions to Remote Control": "新建会话自动连接远程控制",
    "Enable Remote Control for all sessions": "为所有会话启用远程控制",
    "Disable Remote Control": "关闭远程控制",
    "Connected via Remote Control": "已通过远程控制连接",
    "Desktop": "桌面端",
    "Desktop app": "桌面应用",
    "Claude Code": "Claude Code",
    "Sign out": "退出登录",
    "Log out": "退出登录",
    "Sign in": "登录",
    "Log in": "登录",
    "Manage": "管理",
    "Configure": "配置",
    "Install": "安装",
    "Installed": "已安装",
    "Uninstall": "卸载",
    "Update": "更新",
    "Update all": "全部更新",
    "Enable": "启用",
    "Disable": "禁用",
    "Advanced": "高级",
    "Experimental": "实验性功能",
    "Beta": "测试版",
    "Features": "功能",
    "Enabled": "已启用",
    "Disabled": "已禁用",
    "Connected": "已连接",
    "Disconnected": "未连接",
    "Connect": "连接",
    "Disconnect": "断开连接",
    "Reconnect": "重新连接",
    "On": "开启",
    "Off": "关闭",
    "Yes": "是",
    "No": "否",
    "Never": "从不",
    "Always": "始终",
    "Optional": "可选",
    "Required": "必填",
    "Recommended": "推荐",
    "Learn more": "了解更多",
    "Memory across conversations": "跨对话记忆",
    "Language server": "语言服务器",
    "Language servers": "语言服务器",
    "Browser use": "浏览器控制",
    "Browser extensions": "浏览器扩展",
    "Browser tools": "浏览器工具",

    // Context menus, popovers, git actions, turn actions & approval buttons
    "Open": "打开",
    "Open in": "打开方式",
    "Split view": "分屏打开",
    "Open in split view": "在分屏中打开",
    "New tab": "新建标签页",
    "New window": "新建窗口",
    "New session below": "在下方新建会话",
    "New session on the left": "在左侧新建会话",
    "New session on the right": "在右侧新建会话",
    "Close": "关闭",
    "Close tab": "关闭标签页",
    "Close pane": "关闭面板",
    "Close split": "关闭分屏",
    "Close window": "关闭窗口",
    "Cancel": "取消",
    "Save": "保存",
    "Save changes": "保存更改",
    "Apply": "应用",
    "Done": "完成",
    "Reset": "重置",
    "Reset to default": "恢复默认",
    "Confirm": "确认",
    "Continue": "继续",
    "Continue anyway": "仍然继续",
    "Continue here": "在此继续",
    "Continue in Code": "在代码模式继续",
    "Continue in browser": "在浏览器继续",
    "Continue in cloud": "在云端继续",
    "Continue in cloud…": "在云端继续…",
    "Continue on the web": "在网页端继续",
    "Continue on this device": "在本设备继续",
    "Edit": "编辑",
    "Edit message": "编辑消息",
    "Rename": "重命名",
    "Rename…": "重命名…",
    "Rename session": "重命名会话",
    "Delete": "删除",
    "Delete session": "删除会话",
    "Delete forever": "永久删除",
    "Remove": "移除",
    "Archive": "归档",
    "Archive session": "归档会话",
    "Archive session?": "确定归档此会话？",
    "Archive this session": "归档此会话",
    "Archive all": "全部归档",
    "Archive anyway": "仍然归档",
    "Unarchive": "取消归档",
    "Mark completed": "标为已完成",
    "Mark as completed": "标为已完成",
    "Pin": "置顶",
    "Pin session": "置顶会话",
    "Unpin": "取消置顶",
    "Unpin session": "取消置顶",
    "Duplicate": "复制副本",
    "Fork": "分支会话",
    "Fork session": "分支会话",
    "Fork from here": "从此处分支会话",
    "Branch from here": "从此处分支",
    "Branch to new chat": "分支到新对话",
    "Copy": "复制",
    "Copied": "已复制",
    "Copied!": "已复制",
    "Copy link": "复制链接",
    "Copy path": "复制路径",
    "Copy relative path": "复制相对路径",
    "Copy message": "复制消息",
    "Copy code": "复制代码",
    "Copy output": "复制输出",
    "Copy command": "复制命令",
    "Export": "导出",
    "Export transcript": "导出对话记录",
    "Import": "导入",
    "Download": "下载",
    "Upload": "上传",
    "Share": "分享",
    "Refresh": "刷新",
    "Reload": "重新加载",
    "Filter": "筛选",
    "Sort": "排序",
    "Clear": "清空",
    "Clear all": "全部清空",
    "Clear session": "清空会话",
    "Clear conversation": "清空对话",
    "Clear filters": "清除筛选",
    "Expand": "展开",
    "Collapse": "折叠",
    "Expand all": "全部展开",
    "Collapse all": "全部折叠",
    "Mark as read": "标为已读",
    "Mark as unread": "标为未读",
    "Mark read": "标为已读",
    "Mark unread": "标为未读",
    "Click to mark as unread": "点击标为未读",
    "Stop": "停止",
    "Stop generating": "停止生成",
    "Interrupt": "中断",
    "Retry": "重试",
    "Regenerate": "重新生成",
    "Try again": "重试",
    "Resume": "继续",
    "Pause": "暂停",
    "Start": "启动",
    "Run": "运行",
    "Run now": "立即运行",
    "Run again": "重新运行",
    "Send": "发送",
    "Queue": "加入队列",
    "Submit": "提交",
    "Approve": "批准",
    "Allow": "允许",
    "Allow once": "仅本次允许",
    "Allow for this session": "本次会话允许",
    "Always allow": "始终允许",
    "Allow Access": "允许访问",
    "Accept": "接受",
    "Accept all": "全部接受",
    "Accept and continue": "接受并继续",
    "Accept and allow edits": "接受并允许编辑",
    "Accept and bypass permissions": "接受并跳过权限",
    "Accept and use auto mode": "接受并使用自动模式",
    "Deny": "拒绝",
    "Decline": "拒绝",
    "Reject": "拒绝",
    "Dismiss": "忽略",
    "Skip": "跳过",
    "Undo": "撤销",
    "Redo": "重做",
    "Restore": "恢复",
    "Revert": "还原",
    "Back": "返回",
    "Next": "下一步",
    "Previous": "上一步",
    "Good response": "回复有帮助",
    "Bad response": "回复待改进",
    "Add": "添加",
    "Add…": "添加…",
    "Add file": "添加文件",
    "Add files": "添加文件",
    "Add files or photos": "添加文件或图片",
    "Add photos or videos…": "添加图片或视频…",
    "Add photos, videos, or files…": "添加图片、视频或文件…",
    "Add files, connectors, and more": "添加文件、连接器等",
    "Attach files": "添加附件",
    "Upload file": "上传文件",
    "Add folder": "添加文件夹",
    "Add folder…": "添加文件夹…",
    "Add folders": "添加文件夹",
    "Add a folder": "添加文件夹",
    "Add folder to session": "向会话添加文件夹",
    "Add folders to this session": "向此会话添加文件夹",
    "Add another folder to this session": "向此会话再添加一个文件夹",
    "New folder": "新建文件夹",
    "Open folder": "打开文件夹",
    "Add repository": "添加仓库",
    "Add repository…": "添加仓库…",
    "Add a repository": "添加仓库",
    "Add connector": "添加连接器",
    "Add connectors": "添加连接器",
    "Add a connector": "添加连接器",
    "Add custom connector…": "添加自定义连接器…",
    "Add SSH connection": "添加 SSH 连接",
    "Add SSH connection…": "添加 SSH 连接…",
    "Add cloud environment": "添加云端环境",
    "Add cloud environment…": "添加云端环境…",
    "New group": "新建分组",
    "Add group": "新建分组",
    "Add a group": "新建分组",
    "New section": "新建分区",
    "Rename group": "重命名分组",
    "Delete group": "删除分组",
    "Move to group": "移至分组",
    "Remove from group": "移出分组",
    "Open in Terminal": "在终端打开",
    "Open in Finder": "在访达显示",
    "Open in Editor": "在编辑器打开",
    "Reveal in Finder": "在访达中显示",
    "Open terminal": "打开终端",
    "New terminal": "新建终端",
    "Select folder": "选择文件夹",
    "Select a folder...": "选择文件夹…",
    "Choose folder": "选择文件夹",
    "Choose folder…": "选择文件夹…",
    "Choose a folder…": "选择文件夹…",
    "Choose a different folder…": "选择其他文件夹…",
    "Choose a working folder…": "选择工作文件夹…",
    "Select branch": "选择分支",
    "Switch branch": "切换分支",
    "New branch": "新建分支",
    "Create branch": "创建分支",
    "Branch name": "分支名称",
    "Commit": "提交",
    "Commit changes": "提交变更",
    "Push": "推送",
    "Pull": "拉取",
    "Fetch": "获取",
    "Merge": "合并",
    "Stash": "暂存",
    "Rebase": "变基",
    "Create PR": "创建 PR",
    "Create pull request": "创建 PR",
    "Open PR": "打开 PR",
    "View PR": "查看 PR",
    "Discard": "放弃",
    "Discard changes": "放弃变更",
    "Discard Changes": "放弃变更",
    "Discard all": "放弃全部",
    "Discard uncommitted changes?": "确定放弃未提交的变更？",
    "Discard draft": "丢弃草稿",
    "Discard draft?": "确定丢弃草稿？",
    "Stage": "暂存",
    "Stage all": "全部暂存",
    "Unstage": "取消暂存",
    "Unstage all": "取消全部暂存",

    // Tool-call summary labels & live status messages
    "View changes": "查看变更",
    "Show diff": "查看差异",
    "Hide diff": "隐藏差异",
    "Edited a file": "已编辑 1 个文件",
    "Wrote a file": "已写入 1 个文件",
    "Created a file": "已创建 1 个文件",
    "Deleted a file": "已删除 1 个文件",
    "Read a file": "已读取 1 个文件",
    "Ran a command": "已执行 1 条命令",
    "Ran an agent": "已运行 1 个子代理",
    "Ran a tool": "已调用 1 个工具",
    "Used a tool": "已使用 1 个工具",
    "Ran code": "已运行代码",
    "Searched the web": "已搜索网页",
    "Searched files": "已搜索文件",
    "Searched code": "已搜索代码",
    "Listed files": "已列出文件",
    "Listed directory": "已列出目录",
    "Fetched a page": "已抓取页面",
    "Fetched a URL": "已抓取链接",
    "Created a plan": "已创建计划",
    "Updated plan": "已更新计划",
    "Updated tasks": "已更新任务",
    "Checked for changes": "已检查变更",
    "Checked open panes": "已检查打开的面板",
    "Checked settings": "已检查设置",
    "Checked memory": "已检查记忆",
    "Checked usage": "已检查用量",
    "Checked plugins": "已检查插件",
    "Checked skills": "已检查技能",
    "Checked connectors": "已检查连接器",
    "Checked pull request": "已检查拉取请求",
    "Checked command output": "已检查命令输出",
    "Checked background task": "已检查后台任务",
    "Loading…": "加载中…",
    "Loading...": "加载中…",
    "Thinking…": "思考中…",
    "Thinking...": "思考中…",
    "Searching…": "搜索中…",
    "Searching...": "搜索中…",
    "Searching files…": "正在搜索文件…",
    "Searching the web…": "正在搜索网页…",
    "Working…": "处理中…",
    "Working...": "处理中…",
    "Running…": "运行中…",
    "Connecting…": "连接中…",
    "Starting…": "启动中…",
    "Stopping…": "停止中…",
    "Saving…": "保存中…",
    "Installing…": "安装中…",
    "Updating…": "更新中…",
    "Deleting…": "删除中…",
    "Discarding changes…": "正在放弃变更…",
    "Waiting for Claude…": "等待 Claude 响应…",
    "Allowed. Waiting for Claude…": "已允许，等待 Claude 继续…",
    "Can’t connect. Retrying…": "无法连接，正在重试…",
    "Can't connect. Retrying…": "无法连接，正在重试…",
    "Offline": "离线",
    "Online": "在线",
  };

  // Permission mode inner lookup for dynamic "Permission mode: <X>" labels
  const PERMISSION_MODE_ZH = {
    "Bypass permissions": "跳过权限",
    "Bypass": "跳过权限",
    "Accept edits": "自动接受编辑",
    "Ask permissions": "询问权限",
    "Ask before edits": "编辑前询问",
    "Default permissions": "默认权限",
    "Default": "默认",
    "Plan mode": "规划模式",
    "Plan": "规划模式",
    "Auto mode": "自动模式",
    "Auto": "自动模式",
  };

  const EFFORT_ZH = {
    "Low": "低",
    "Medium": "中",
    "High": "高",
    "Extra": "极高",
    "Extra high": "极高",
    "Max": "最高",
    "Auto": "自动",
  };

  // Composable TurnStatus clause translator: translates single or comma-separated tool summaries
  // such as "Read 2 files, edited 1 file, ran 3 commands" or "Searched for 2 patterns, read 4 files".
  const CLAUSE_RULES = [
    { re: /^read (\d+) files?$/i, zh: (_, n) => `读取 ${n} 个文件` },
    { re: /^read a file$/i, zh: () => "读取 1 个文件" },
    { re: /^edited (\d+) files?$/i, zh: (_, n) => `编辑 ${n} 个文件` },
    { re: /^edited a file$/i, zh: () => "编辑 1 个文件" },
    { re: /^wrote (\d+) files?$/i, zh: (_, n) => `写入 ${n} 个文件` },
    { re: /^wrote a file$/i, zh: () => "写入 1 个文件" },
    { re: /^created (\d+) files?$/i, zh: (_, n) => `创建 ${n} 个文件` },
    { re: /^created a file$/i, zh: () => "创建 1 个文件" },
    { re: /^deleted (\d+) files?$/i, zh: (_, n) => `删除 ${n} 个文件` },
    { re: /^deleted a file$/i, zh: () => "删除 1 个文件" },
    { re: /^ran (\d+) commands?$/i, zh: (_, n) => `执行 ${n} 条命令` },
    { re: /^ran a command$/i, zh: () => "执行 1 条命令" },
    { re: /^ran (\d+) agents?$/i, zh: (_, n) => `运行 ${n} 个子代理` },
    { re: /^ran an agent$/i, zh: () => "运行 1 个子代理" },
    { re: /^ran (\d+) subagents?$/i, zh: (_, n) => `运行 ${n} 个子代理` },
    { re: /^ran (\d+) tools?$/i, zh: (_, n) => `调用 ${n} 个工具` },
    { re: /^used (\d+) tools?$/i, zh: (_, n) => `使用 ${n} 个工具` },
    { re: /^called (\d+) tools?$/i, zh: (_, n) => `调用 ${n} 个工具` },
    { re: /^searched for (\d+) patterns?$/i, zh: (_, n) => `搜索 ${n} 个模式` },
    { re: /^searched (\d+) files?$/i, zh: (_, n) => `搜索 ${n} 个文件` },
    { re: /^searched (\d+) times?$/i, zh: (_, n) => `搜索 ${n} 次` },
    { re: /^searched the web$/i, zh: () => "搜索网页" },
    { re: /^searched code$/i, zh: () => "搜索代码" },
    { re: /^searched files$/i, zh: () => "搜索文件" },
    { re: /^listed (\d+) (?:files?|directories|folders?)$/i, zh: (_, n) => `列出 ${n} 处文件` },
    { re: /^listed files$/i, zh: () => "列出文件" },
    { re: /^fetched (\d+) (?:pages?|urls?)$/i, zh: (_, n) => `抓取 ${n} 个页面` },
    { re: /^fetched a (?:page|url)$/i, zh: () => "抓取 1 个页面" },
    { re: /^loaded tools?$/i, zh: () => "加载工具" },
    { re: /^loaded (\d+) tools?$/i, zh: (_, n) => `加载 ${n} 个工具` },
    { re: /^stopped task$/i, zh: () => "停止任务" },
    { re: /^stopped (\d+) tasks?$/i, zh: (_, n) => `停止 ${n} 项任务` },
    { re: /^updated (\d+) tasks?$/i, zh: (_, n) => `更新 ${n} 项任务` },
    { re: /^updated tasks?$/i, zh: () => "更新任务" },
    { re: /^updated plan$/i, zh: () => "更新计划" },
    { re: /^created a plan$/i, zh: () => "创建计划" },
    { re: /^checked (\d+) items?$/i, zh: (_, n) => `检查 ${n} 项` },
    { re: /^viewed (\d+) files?$/i, zh: (_, n) => `查看 ${n} 个文件` },
    { re: /^viewed a file$/i, zh: () => "查看 1 个文件" },
    { re: /^compacted the session$/i, zh: () => "压缩会话上下文" },
  ];

  function translateClauseList(trimmed) {
    // Support leading-comma sibling text nodes like ", read 5 files" or ", edited 1 file, ran 2 commands"
    const leadingComma = /^,\s+/.test(trimmed);
    const body = leadingComma ? trimmed.replace(/^,\s+/, "") : trimmed;
    const parts = body.includes(", ") ? body.split(", ") : (leadingComma ? [body] : null);
    if (!parts || parts.length < 1 || parts.length > 6) return null;
    const out = [];
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i].trim();
      let matched = null;
      for (let j = 0; j < CLAUSE_RULES.length; j++) {
        const m = part.match(CLAUSE_RULES[j].re);
        if (m) {
          matched = CLAUSE_RULES[j].zh(...m);
          break;
        }
      }
      if (!matched) return null;
      out.push(matched);
    }
    return leadingComma ? `，${out.join("，")}` : `已${out.join("，")}`;
  }

  // First-character fast gate so regex templates never run on unmatched random strings.
  const TEMPLATE_FIRST_CHARS = new Set([
    ",", "A", "B", "C", "D", "E", "F", "L", "P", "R", "S", "T", "U", "V", "W",
    "0", "1", "2", "3", "4", "5", "6", "7", "8", "9",
  ]);
  const TEMPLATES = [
    { re: /^Show (\d+) more$/, zh: (_, n) => `展开其余 ${n} 项` },
    { re: /^(\d+) more$/, zh: (_, n) => `还有 ${n} 项` },
    { re: /^(\d+) files?$/i, zh: (_, n) => `${n} 个文件` },
    { re: /^(\d+) files? changed$/i, zh: (_, n) => `${n} 个文件有变更` },
    { re: /^(\d+) changes?$/i, zh: (_, n) => `${n} 处变更` },
    { re: /^(\d+) tasks?$/i, zh: (_, n) => `${n} 项任务` },
    { re: /^(\d+) tabs?$/i, zh: (_, n) => `${n} 个标签` },
    { re: /^(\d+) queued$/i, zh: (_, n) => `${n} 条待发` },
    { re: /^(\d+) sessions?$/i, zh: (_, n) => `${n} 个会话` },
    { re: /^(\d+) results?$/i, zh: (_, n) => `${n} 条结果` },
    { re: /^(\d+) comments?$/i, zh: (_, n) => `${n} 条评论` },
    { re: /^(\d+) checks?$/i, zh: (_, n) => `${n} 项检查` },
    { re: /^(\d+) new repl(?:y|ies)$/i, zh: (_, n) => `${n} 条新回复` },
    { re: /^(\d+) new messages?$/i, zh: (_, n) => `${n} 条新消息` },
    { re: /^(\d+) of (\d+) completed$/i, zh: (_, a, b) => `已完成 ${a}/${b}` },
    { re: /^Active (\d+)$/, zh: (_, n) => `活跃 ${n}` },
    { re: /^Archive all \((\d+)\)$/, zh: (_, n) => `全部归档 (${n})` },
    { re: /^Permission mode:\s*(.+)$/, zh: (_, mode) => `权限模式：${PERMISSION_MODE_ZH[mode.trim()] || mode.trim()}` },
    { re: /^Effort:\s*(.+)$/, zh: (_, lvl) => `推理强度：${EFFORT_ZH[lvl.trim()] || lvl.trim()}` },
    // Live progressive tool activity labels (e.g. "Reading trigger_cli.py")
    { re: /^Reading ([^\n]{1,42})$/, zh: (_, x) => `正在读取 ${x}` },
    { re: /^Editing ([^\n]{1,42})$/, zh: (_, x) => `正在编辑 ${x}` },
    { re: /^Writing ([^\n]{1,42})$/, zh: (_, x) => `正在写入 ${x}` },
    { re: /^Running ([^\n]{1,42})$/, zh: (_, x) => `正在执行 ${x}` },
    { re: /^Searching ([^\n]{1,42})$/, zh: (_, x) => `正在搜索 ${x}` },
    { re: /^Checking ([^\n]{1,42})$/, zh: (_, x) => `正在检查 ${x}` },
    { re: /^Fetching ([^\n]{1,42})$/, zh: (_, x) => `正在抓取 ${x}` },
    { re: /^Listing ([^\n]{1,42})$/, zh: (_, x) => `正在列出 ${x}` },
    { re: /^Creating ([^\n]{1,42})$/, zh: (_, x) => `正在创建 ${x}` },
    { re: /^Deleting ([^\n]{1,42})$/, zh: (_, x) => `正在删除 ${x}` },
    { re: /^Updating ([^\n]{1,42})$/, zh: (_, x) => `正在更新 ${x}` },
    // Single-clause tool summaries
    { re: /^Edited (\d+) files?$/, zh: (_, n) => `已编辑 ${n} 个文件` },
    { re: /^Read (\d+) files?$/, zh: (_, n) => `已读取 ${n} 个文件` },
    { re: /^Wrote (\d+) files?$/, zh: (_, n) => `已写入 ${n} 个文件` },
    { re: /^Created (\d+) files?$/, zh: (_, n) => `已创建 ${n} 个文件` },
    { re: /^Deleted (\d+) files?$/, zh: (_, n) => `已删除 ${n} 个文件` },
    { re: /^Viewed (\d+) files?$/, zh: (_, n) => `已查看 ${n} 个文件` },
    { re: /^Ran (\d+) commands?$/, zh: (_, n) => `已执行 ${n} 条命令` },
    { re: /^Ran (\d+) agents?$/, zh: (_, n) => `已运行 ${n} 个子代理` },
    { re: /^Ran (\d+) subagents?$/, zh: (_, n) => `已运行 ${n} 个子代理` },
    { re: /^Used (\d+) tools?$/, zh: (_, n) => `已使用 ${n} 个工具` },
    { re: /^Called (\d+) tools?$/, zh: (_, n) => `已调用 ${n} 个工具` },
    { re: /^Searched for (\d+) patterns?$/, zh: (_, n) => `已搜索 ${n} 个模式` },
    { re: /^Searched (\d+) files?$/, zh: (_, n) => `已搜索 ${n} 个文件` },
    { re: /^Fetched (\d+) (?:pages?|URLs?)$/i, zh: (_, n) => `已抓取 ${n} 个页面` },
    { re: /^Listed (\d+) (?:files?|directories|folders?)$/i, zh: (_, n) => `已列出 ${n} 处文件` },
    // Duration summaries
    { re: /^Thought for (\d+)s$/, zh: (_, s) => `思考了 ${s} 秒` },
    { re: /^Thought for (\d+)m (\d+)s$/, zh: (_, m, s) => `思考了 ${m} 分 ${s} 秒` },
    { re: /^Thought for (\d+)m$/, zh: (_, m) => `思考了 ${m} 分钟` },
    { re: /^Worked for (\d+)s$/, zh: (_, s) => `耗时 ${s} 秒` },
    { re: /^Worked for (\d+)m (\d+)s$/, zh: (_, m, s) => `耗时 ${m} 分 ${s} 秒` },
    { re: /^Worked for (\d+)m$/, zh: (_, m) => `耗时 ${m} 分钟` },
    { re: /^Brewed for (\d+)s$/, zh: (_, s) => `耗时 ${s} 秒` },
    { re: /^Brewed for (\d+)m (\d+)s$/, zh: (_, m, s) => `耗时 ${m} 分 ${s} 秒` },
    // Relative timestamps
    { re: /^(\d+)s ago$/, zh: (_, n) => `${n} 秒前` },
    { re: /^(\d+)m ago$/, zh: (_, n) => `${n} 分钟前` },
    { re: /^(\d+)h ago$/, zh: (_, n) => `${n} 小时前` },
    { re: /^(\d+)d ago$/, zh: (_, n) => `${n} 天前` },
    { re: /^(\d+)w ago$/, zh: (_, n) => `${n} 周前` },
    { re: /^(\d+) seconds? ago$/, zh: (_, n) => `${n} 秒前` },
    { re: /^(\d+) minutes? ago$/, zh: (_, n) => `${n} 分钟前` },
    { re: /^(\d+) hours? ago$/, zh: (_, n) => `${n} 小时前` },
    { re: /^(\d+) days? ago$/, zh: (_, n) => `${n} 天前` },
    { re: /^(\d+) weeks? ago$/, zh: (_, n) => `${n} 周前` },
    { re: /^(\d+) months? ago$/, zh: (_, n) => `${n} 个月前` },
  ];

  // State & reversibility tracking
  const origMap = new WeakMap(); // Text -> { orig, translated }
  const checkedClean = new WeakMap(); // Text -> last raw string verified as non-translatable
  const origPlaceholderMap = new WeakMap(); // Element -> { attr, orig, translated }
  const trackedNodes = new Set(); // Text nodes we modified
  const trackedPlaceholders = new Set(); // Elements whose placeholder/data-placeholder we modified
  const tooltipEls = new Set(); // Elements where we added a title tooltip
  const dirtyChromeRoots = new Set();
  const dirtySummaryRoots = new Set();
  const dirtyPaneUiRoots = new Set();
  const dirtyPlaceholderEls = new Set();
  const dirtyTextNodes = new Set();
  let errorCount = 0;
  let tripped = false;
  let lastScanMs = 0;
  let lastFlushMs = 0;
  let totalFlushMs = 0;
  let fullScans = 0;
  let incrementalFlushes = 0;
  let skippedProseMutations = 0;
  let debounceTimer = null;
  let flushTimer = null;
  let sliceTimer = null;
  let localObserver = null;
  let stopped = false;

  function translateTrimmed(trimmed) {
    if (!trimmed || trimmed.length > MAX_TEXT_LEN) return null;
    if (/[\u4e00-\u9fff]/.test(trimmed)) return null;

    let zh = EXACT_DICT[trimmed];
    if (!zh && TEMPLATE_FIRST_CHARS.has(trimmed[0])) {
      for (let i = 0; i < TEMPLATES.length; i++) {
        const tpl = TEMPLATES[i];
        const m = trimmed.match(tpl.re);
        if (m) {
          zh = tpl.zh(...m);
          break;
        }
      }
      if (!zh) {
        zh = translateClauseList(trimmed);
      }
    }
    if (!zh || zh === trimmed) return null;
    if (DISPLAY_MODE === "bilingual") {
      return `${zh} ${trimmed}`;
    }
    return zh;
  }

  function isBlacklisted(el, mode = "chrome") {
    return hasBlacklistedAncestor(el, mode);
  }

  function maybeAttachTooltip(parentEl, origEnglish) {
    if (!SHOW_TOOLTIP || !parentEl || parentEl.nodeType !== 1) return;
    const host = parentEl.closest('button, a, [role="tab"], [role="menuitem"]') || parentEl;
    if (!host || host.hasAttribute("title") || host.hasAttribute("data-zh-tip")) return;
    host.setAttribute("title", origEnglish);
    host.setAttribute("data-zh-tip", "1");
    tooltipEls.add(host);
  }

  function processTextNode(node) {
    const raw = node.nodeValue;
    if (!raw || raw.length > MAX_TEXT_LEN + 8) return false;

    const existing = origMap.get(node);
    if (existing && raw === existing.translated) return false;
    if (checkedClean.get(node) === raw) return false;

    const trimmed = raw.trim();
    if (!trimmed) {
      checkedClean.set(node, raw);
      return false;
    }

    const translatedCore = translateTrimmed(trimmed);
    if (!translatedCore) {
      checkedClean.set(node, raw);
      return false;
    }

    const idx = raw.indexOf(trimmed);
    const nextVal = `${raw.slice(0, idx)}${translatedCore}${raw.slice(idx + trimmed.length)}`;
    if (nextVal === raw) {
      checkedClean.set(node, raw);
      return false;
    }

    // Only mutate leaf Text.nodeValue in place — zero DOM tree change!
    node.nodeValue = nextVal;
    checkedClean.delete(node);
    origMap.set(node, { orig: raw, translated: nextVal });
    trackedNodes.add(node);
    maybeAttachTooltip(node.parentElement, trimmed);
    return true;
  }

  function processPlaceholder(el) {
    if (!el || el.nodeType !== 1) return false;
    const cls = typeof el.className === "string" ? el.className : "";
    if (cls && (cls.includes("xterm") || cls.includes("monaco") || cls.includes("cm-"))) return false;
    if (el.closest(".xterm, .monaco-editor, .cm-editor, [data-rs-overlay], [data-tb-overlay]")) return false;

    const attr = el.hasAttribute("placeholder") ? "placeholder" : (el.hasAttribute("data-placeholder") ? "data-placeholder" : null);
    if (!attr) return false;

    const raw = el.getAttribute(attr);
    if (!raw || raw.length > MAX_TEXT_LEN) return false;

    const existing = origPlaceholderMap.get(el);
    if (existing && existing.attr === attr && raw === existing.translated) return false;

    const trimmed = raw.trim();
    const translated = translateTrimmed(trimmed);
    if (!translated || translated === raw) return false;

    el.setAttribute(attr, translated);
    origPlaceholderMap.set(el, { attr, orig: raw, translated });
    trackedPlaceholders.add(el);
    return true;
  }

  function pruneDisconnected() {
    if (trackedNodes.size >= 200) {
      for (const node of trackedNodes) {
        if (!node.isConnected) trackedNodes.delete(node);
      }
    }
    if (trackedPlaceholders.size >= 60) {
      for (const el of trackedPlaceholders) {
        if (!el.isConnected) trackedPlaceholders.delete(el);
      }
    }
    if (tooltipEls.size >= 200) {
      for (const el of tooltipEls) {
        if (!el.isConnected) tooltipEls.delete(el);
      }
    }
  }

  function restoreAll() {
    for (const node of trackedNodes) {
      try {
        const rec = origMap.get(node);
        if (rec && node.isConnected && node.nodeValue === rec.translated) {
          node.nodeValue = rec.orig;
        }
      } catch {
        // Never throw during restore
      }
    }
    trackedNodes.clear();
    for (const el of trackedPlaceholders) {
      try {
        const rec = origPlaceholderMap.get(el);
        if (rec && el.isConnected && el.getAttribute(rec.attr) === rec.translated) {
          el.setAttribute(rec.attr, rec.orig);
        }
      } catch {
        // Never throw during restore
      }
    }
    trackedPlaceholders.clear();
    for (const el of tooltipEls) {
      try {
        if (el.isConnected && el.getAttribute("data-zh-tip") === "1") {
          el.removeAttribute("title");
          el.removeAttribute("data-zh-tip");
        }
      } catch {
        // Never throw during restore
      }
    }
    tooltipEls.clear();
  }

  function tripCircuitBreaker(err) {
    tripped = true;
    stopped = true;
    clearTimeout(debounceTimer);
    clearTimeout(flushTimer);
    clearTimeout(sliceTimer);
    debounceTimer = null;
    flushTimer = null;
    sliceTimer = null;
    try { localObserver?.disconnect(); } catch {}
    localObserver = null;
    dirtyChromeRoots.clear();
    dirtySummaryRoots.clear();
    dirtyPaneUiRoots.clear();
    dirtyPlaceholderEls.clear();
    dirtyTextNodes.clear();
    restoreAll();
    console.warn("[Claude Desktop Mods] tab-zh-cn tripped circuit breaker and restored English:", err);
  }

  function walkRoot(root, visited, t0, mode = "chrome") {
    if (visited.has(root) || isBlacklisted(root, mode)) return true;

    const walker = document.createTreeWalker(
      root,
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          if (visited.has(node)) return NodeFilter.FILTER_REJECT;
          if (node.nodeType === 1) {
            if (isSelfBlacklisted(node, mode)) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_SKIP;
          }
          const val = node.nodeValue;
          if (!val || !val.trim() || val.length > MAX_TEXT_LEN + 8) return NodeFilter.FILTER_SKIP;
          return NodeFilter.FILTER_ACCEPT;
        },
      }
    );

    let textNode;
    let completed = true;
    while ((textNode = walker.nextNode())) {
      visited.add(textNode);
      processTextNode(textNode);
      if (performance.now() - t0 > BUDGET_MS) {
        completed = false;
        break;
      }
    }
    if (completed) visited.add(root);
    return completed;
  }

  function scanOnce() {
    if (stopped || tripped) return;
    clearTimeout(sliceTimer);
    sliceTimer = null;

    // Build ordered queue of (root, mode) tasks + placeholder targets once, then process
    // across frame-budgeted slices so large sidebars never starve composer/panes/TurnStatus.
    const queue = [];
    const seenRoots = new Set();
    const enqueueRoot = (el, mode) => {
      if (!el || el.nodeType !== 1 || seenRoots.has(el)) return;
      seenRoots.add(el);
      queue.push({ el, mode });
    };

    try {
      for (const selector of ROOT_GROUPS) {
        const roots = document.querySelectorAll(selector);
        for (let i = 0; i < roots.length; i++) enqueueRoot(roots[i], "chrome");
      }
      if (SCOPE === "full-chrome") {
        const summaryNodes = document.querySelectorAll(TRANSCRIPT_CHROME_SELECTOR);
        for (let i = 0; i < summaryNodes.length; i++) enqueueRoot(summaryNodes[i], "transcript");

        if (isNonChatPage()) {
          const pages = document.querySelectorAll(NON_CHAT_MAIN_SELECTOR);
          for (let i = 0; i < pages.length; i++) enqueueRoot(pages[i], "pane-ui");
        } else {
          const controls = document.querySelectorAll(PANE_UI_CONTROL_SELECTOR);
          for (let i = 0; i < controls.length; i++) enqueueRoot(controls[i], "pane-ui");
        }
      }
    } catch (err) {
      errorCount += 1;
      console.error(`[Claude Desktop Mods] tab-zh-cn queue error (${errorCount}/${MAX_ERRORS}):`, err);
      if (errorCount >= MAX_ERRORS) tripCircuitBreaker(err);
      return;
    }

    const phEls = SCOPE === "full-chrome" ? [...document.querySelectorAll(PLACEHOLDER_SELECTOR)] : [];
    const visited = new Set();
    let idx = 0;
    let phIdx = 0;
    let slices = 0;
    let totalMs = 0;

    function runSlice() {
      sliceTimer = null;
      if (stopped || tripped) return;
      const t0 = performance.now();
      slices += 1;
      try {
        while (idx < queue.length) {
          const item = queue[idx];
          if (!item.el.isConnected) {
            idx += 1;
            continue;
          }
          const done = walkRoot(item.el, visited, t0, item.mode);
          if (done) {
            idx += 1;
          } else {
            break;
          }
          if (performance.now() - t0 > BUDGET_MS) break;
        }
        while (idx >= queue.length && phIdx < phEls.length) {
          const el = phEls[phIdx++];
          if (el.isConnected) processPlaceholder(el);
          if (performance.now() - t0 > BUDGET_MS) break;
        }

        const elapsed = performance.now() - t0;
        totalMs += elapsed;
        if ((idx < queue.length || phIdx < phEls.length) && slices < MAX_SCAN_SLICES) {
          sliceTimer = setTimeout(runSlice, 16);
          return;
        }

        pruneDisconnected();
        fullScans += 1;
        errorCount = 0;
        lastScanMs = Math.round(totalMs * 100) / 100;
      } catch (err) {
        errorCount += 1;
        console.error(`[Claude Desktop Mods] tab-zh-cn scan error (${errorCount}/${MAX_ERRORS}):`, err);
        if (errorCount >= MAX_ERRORS) {
          tripCircuitBreaker(err);
        }
      }
    }

    runSlice();
  }

  function scheduleFullScan() {
    if (stopped || tripped || debounceTimer !== null) return;
    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      scanOnce();
    }, DEBOUNCE_MS);
  }

  function flushDirty() {
    flushTimer = null;
    if (stopped || tripped) return;
    if (
      dirtyChromeRoots.size === 0
      && dirtySummaryRoots.size === 0
      && dirtyPaneUiRoots.size === 0
      && dirtyPlaceholderEls.size === 0
      && dirtyTextNodes.size === 0
    ) return;

    const t0 = performance.now();
    const visited = new Set();
    const texts = [...dirtyTextNodes];
    const chromeRoots = [...dirtyChromeRoots];
    const summaryRoots = [...dirtySummaryRoots];
    const paneUiRoots = [...dirtyPaneUiRoots];
    const phEls = [...dirtyPlaceholderEls];
    dirtyTextNodes.clear();
    dirtyChromeRoots.clear();
    dirtySummaryRoots.clear();
    dirtyPaneUiRoots.clear();
    dirtyPlaceholderEls.clear();

    try {
      const nonChat = isNonChatPage();
      let ti = 0, ci = 0, si = 0, pi = 0, phi = 0;

      for (; ti < texts.length; ti++) {
        if (performance.now() - t0 > BUDGET_MS) break;
        const txt = texts[ti];
        if (!txt.isConnected || visited.has(txt)) continue;
        visited.add(txt);
        const parent = txt.parentElement;
        if (!parent) continue;
        if (parent.closest(ALL_CHROME_SELECTOR) && !isBlacklisted(parent, "chrome")) {
          processTextNode(txt);
        } else if (SCOPE === "full-chrome") {
          if (parent.closest(TRANSCRIPT_CHROME_SELECTOR) && !isBlacklisted(parent, "transcript")) {
            processTextNode(txt);
          } else if (
            (nonChat ? parent.closest(NON_CHAT_MAIN_SELECTOR) : parent.closest(PANE_UI_CONTROL_SELECTOR))
            && !isBlacklisted(parent, "pane-ui")
          ) {
            processTextNode(txt);
          }
        }
      }

      for (; ci < chromeRoots.length; ci++) {
        if (performance.now() - t0 > BUDGET_MS) break;
        const root = chromeRoots[ci];
        if (!root.isConnected) continue;
        if (!walkRoot(root, visited, t0, "chrome")) break;
      }

      if (SCOPE === "full-chrome") {
        for (; si < summaryRoots.length; si++) {
          if (performance.now() - t0 > BUDGET_MS) break;
          const root = summaryRoots[si];
          if (!root.isConnected) continue;
          if (!walkRoot(root, visited, t0, "transcript")) break;
        }
        for (; pi < paneUiRoots.length; pi++) {
          if (performance.now() - t0 > BUDGET_MS) break;
          const root = paneUiRoots[pi];
          if (!root.isConnected) continue;
          if (!walkRoot(root, visited, t0, "pane-ui")) break;
        }
        for (; phi < phEls.length; phi++) {
          if (performance.now() - t0 > BUDGET_MS) break;
          const el = phEls[phi];
          if (!el.isConnected) continue;
          processPlaceholder(el);
        }
      }

      // Re-enqueue any overflow so budget slicing never drops nodes
      for (; ti < texts.length; ti++) dirtyTextNodes.add(texts[ti]);
      for (; ci < chromeRoots.length; ci++) dirtyChromeRoots.add(chromeRoots[ci]);
      if (SCOPE === "full-chrome") {
        for (; si < summaryRoots.length; si++) dirtySummaryRoots.add(summaryRoots[si]);
        for (; pi < paneUiRoots.length; pi++) dirtyPaneUiRoots.add(paneUiRoots[pi]);
        for (; phi < phEls.length; phi++) dirtyPlaceholderEls.add(phEls[phi]);
      }
      if (
        dirtyTextNodes.size > 0
        || dirtyChromeRoots.size > 0
        || dirtySummaryRoots.size > 0
        || dirtyPaneUiRoots.size > 0
        || dirtyPlaceholderEls.size > 0
      ) {
        scheduleFlush();
      }

      pruneDisconnected();
      incrementalFlushes += 1;
      errorCount = 0;
    } catch (err) {
      errorCount += 1;
      console.error(`[Claude Desktop Mods] tab-zh-cn flush error (${errorCount}/${MAX_ERRORS}):`, err);
      if (errorCount >= MAX_ERRORS) {
        tripCircuitBreaker(err);
      }
    } finally {
      const elapsed = performance.now() - t0;
      lastFlushMs = Math.round(elapsed * 100) / 100;
      totalFlushMs = Math.round((totalFlushMs + elapsed) * 100) / 100;
    }
  }

  function scheduleFlush() {
    if (stopped || tripped || flushTimer !== null) return;
    flushTimer = setTimeout(flushDirty, FLUSH_DELAY_MS);
  }

  function enqueueAddedElement(el) {
    if (!el || el.nodeType !== 1) return;
    if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") {
      if (SCOPE === "full-chrome" && el.hasAttribute("placeholder")) dirtyPlaceholderEls.add(el);
      return;
    }
    if (SKIP_TAGS.has(el.tagName)) return;
    const cds = el.getAttribute("data-cds");
    if (cds === "Prose" || cds === "UserMessage") {
      skippedProseMutations += 1;
      return;
    }

    if (el.matches(ALL_CHROME_SELECTOR) || el.closest(ALL_CHROME_SELECTOR)) {
      if (!isBlacklisted(el, "chrome")) dirtyChromeRoots.add(el);
    } else if (el.childElementCount > 0) {
      const matched = el.querySelectorAll(ALL_CHROME_SELECTOR);
      for (let i = 0; i < matched.length; i++) dirtyChromeRoots.add(matched[i]);
    }

    if (SCOPE === "full-chrome") {
      if (el.matches(TRANSCRIPT_CHROME_SELECTOR) || el.closest(TRANSCRIPT_CHROME_SELECTOR)) {
        dirtySummaryRoots.add(el);
      } else if (el.childElementCount > 0) {
        const sMatched = el.querySelectorAll(TRANSCRIPT_CHROME_SELECTOR);
        for (let i = 0; i < sMatched.length; i++) dirtySummaryRoots.add(sMatched[i]);
      }

      if (isNonChatPage()) {
        if (el.matches(NON_CHAT_MAIN_SELECTOR) || el.closest(NON_CHAT_MAIN_SELECTOR)) {
          if (!isBlacklisted(el, "pane-ui")) dirtyPaneUiRoots.add(el);
        }
      } else {
        if (el.matches(PANE_UI_CONTROL_SELECTOR) || el.closest(PANE_UI_CONTROL_SELECTOR)) {
          if (!isBlacklisted(el, "pane-ui")) dirtyPaneUiRoots.add(el);
        } else if (el.childElementCount > 0) {
          const pMatched = el.querySelectorAll(PANE_UI_CONTROL_SELECTOR);
          for (let i = 0; i < pMatched.length; i++) dirtyPaneUiRoots.add(pMatched[i]);
        }
      }

      if (el.hasAttribute("data-placeholder")) {
        dirtyPlaceholderEls.add(el);
      } else if (el.childElementCount > 0) {
        const phMatched = el.querySelectorAll(PLACEHOLDER_SELECTOR);
        for (let i = 0; i < phMatched.length; i++) dirtyPlaceholderEls.add(phMatched[i]);
      }
    }
  }

  function handleMutations(records) {
    if (stopped || tripped || !records) return;
    for (let i = 0; i < records.length; i++) {
      const rec = records[i];
      if (rec.type === "characterData") {
        const txt = rec.target;
        const val = txt.nodeValue;
        if (!val || val.length > MAX_TEXT_LEN + 8) {
          skippedProseMutations += 1;
          continue;
        }
        const existing = origMap.get(txt);
        if (existing && val === existing.translated) continue;
        const parent = txt.parentElement;
        if (!parent || parent.closest(PROSE_SKIP_SELECTOR)) {
          skippedProseMutations += 1;
          continue;
        }
        dirtyTextNodes.add(txt);
      } else if (rec.type === "childList" && rec.addedNodes.length > 0) {
        const targetEl = rec.target.nodeType === 1 ? rec.target : rec.target.parentElement;
        if (!targetEl || targetEl.closest(PROSE_SKIP_SELECTOR)) {
          skippedProseMutations += 1;
          continue;
        }
        for (let j = 0; j < rec.addedNodes.length; j++) {
          const added = rec.addedNodes[j];
          if (added.nodeType === 3) {
            const val = added.nodeValue;
            if (val && val.length <= MAX_TEXT_LEN + 8) dirtyTextNodes.add(added);
          } else if (added.nodeType === 1) {
            enqueueAddedElement(added);
          }
        }
      }
    }
    if (
      dirtyChromeRoots.size > 0
      || dirtySummaryRoots.size > 0
      || dirtyPaneUiRoots.size > 0
      || dirtyPlaceholderEls.size > 0
      || dirtyTextNodes.size > 0
    ) {
      scheduleFlush();
    }
  }

  scanOnce();

  if (typeof MutationObserver !== "undefined" && document.body) {
    localObserver = new MutationObserver(handleMutations);
    localObserver.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }

  // Only fall back to a full scan on route/session switches; ignore transcript streaming frames.
  api.watch((hint) => {
    if (hint && hint.urlChanged) scheduleFullScan();
  });

  window.__cdmTabZhDebug = () => {
    const active = [];
    for (const node of trackedNodes) {
      if (!node.isConnected) continue;
      const rec = origMap.get(node);
      if (rec) active.push({ orig: rec.orig.trim(), zh: rec.translated.trim() });
    }
    const activePlaceholders = [];
    for (const el of trackedPlaceholders) {
      if (!el.isConnected) continue;
      const rec = origPlaceholderMap.get(el);
      if (rec) activePlaceholders.push({ orig: rec.orig, zh: rec.translated });
    }
    const unmatched = new Set();
    const collectUnmatched = (selector, mode) => {
      const roots = document.querySelectorAll(selector);
      for (const root of roots) {
        if (isBlacklisted(root, mode)) continue;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
          acceptNode(node) {
            if (node.nodeType === 1) {
              return isSelfBlacklisted(node, mode) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
            }
            return NodeFilter.FILTER_ACCEPT;
          },
        });
        let n;
        while ((n = walker.nextNode())) {
          const s = (n.nodeValue || "").trim();
          if (!s || s.length > 48 || /[\u4e00-\u9fff]/.test(s) || !/[A-Za-z]/.test(s)) continue;
          if (origMap.get(n)?.translated.trim() === s) continue;
          if (/^[\d\s:/.%-]+$/.test(s) || /^[⌥⌘⌃⇧]+/.test(s)) continue;
          if (/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d/.test(s)) continue;
          unmatched.add(s);
          if (unmatched.size >= 50) return;
        }
        if (unmatched.size >= 50) return;
      }
    };
    try {
      for (const selector of ROOT_GROUPS) {
        collectUnmatched(selector, "chrome");
        if (unmatched.size >= 50) break;
      }
      if (SCOPE === "full-chrome" && unmatched.size < 50) {
        collectUnmatched(PANE_UI_CONTROL_SELECTOR, "pane-ui");
      }
      if (SCOPE === "full-chrome" && unmatched.size < 50) {
        collectUnmatched(TRANSCRIPT_CHROME_SELECTOR, "transcript");
      }
    } catch {
      // ignore diagnostic scan error
    }
    return {
      ok: !tripped,
      version: api.version,
      scope: SCOPE,
      displayMode: DISPLAY_MODE,
      nonChatPage: isNonChatPage(),
      dictSize: Object.keys(EXACT_DICT).length,
      templateCount: TEMPLATES.length,
      clauseRuleCount: CLAUSE_RULES.length,
      tripped,
      errorCount,
      fullScans,
      incrementalFlushes,
      skippedProseMutations,
      lastScanMs,
      lastFlushMs,
      totalFlushMs,
      translatedCount: active.length,
      placeholderCount: activePlaceholders.length,
      sampleTranslated: active.slice(0, 35),
      samplePlaceholders: activePlaceholders.slice(0, 15),
      unmatchedChromeLabels: [...unmatched],
    };
  };

  api.onCleanup(() => {
    stopped = true;
    clearTimeout(debounceTimer);
    clearTimeout(flushTimer);
    clearTimeout(sliceTimer);
    debounceTimer = null;
    flushTimer = null;
    sliceTimer = null;
    try { localObserver?.disconnect(); } catch {}
    localObserver = null;
    dirtyChromeRoots.clear();
    dirtySummaryRoots.clear();
    dirtyPaneUiRoots.clear();
    dirtyPlaceholderEls.clear();
    dirtyTextNodes.clear();
    restoreAll();
    delete window.__cdmTabZhDebug;
  });
}
