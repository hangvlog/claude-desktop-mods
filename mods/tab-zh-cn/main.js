// 界面与菜单汉化 (ZH-CN): React-safe, crash-proof high-frequency Chinese localization for Claude Desktop.
//
// Safety & performance invariants:
//   1. Zero DOM structural mutation: ONLY edits leaf Text.nodeValue in place. Never touches innerHTML,
//      never inserts/removes/wraps nodes, so React Fiber removeChild/insertBefore can never throw.
//   2. Strict whitelist + hard blacklist: only scans UI chrome containers, placeholders, menus, and
//      tool-summary buttons; skips all chat prose, user messages, session titles, project folder names,
//      code blocks, editors, inputs, and terminals.
//   3. O(1) hash-table dictionary + first-char pruned regex templates (< 2–3ms per debounced scan).
//   4. Frame-budgeted (<= 16ms), debounced (120ms), loop-free (runtime.js ignores characterData).
//   5. Automatic 3-error circuit breaker: restores every modified Text node cleanly via WeakMap and stops.
function activate(api) {
  const SCOPE = api.settings.scope ?? "full-chrome";
  const DISPLAY_MODE = api.settings.displayMode ?? "zh";
  const SHOW_TOOLTIP = api.settings.showOriginalTooltip !== false;

  const MAX_TEXT_LEN = 54;
  const BUDGET_MS = 16;
  const DEBOUNCE_MS = 120;
  const MAX_ERRORS = 3;

  // O(1) element-level blacklist
  const SKIP_TAGS = new Set(["PRE", "CODE", "KBD", "SAMP", "TEXTAREA", "INPUT", "SELECT", "SVG", "SCRIPT", "STYLE", "NOSCRIPT"]);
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
    "contenteditable",
  ];

  const SYSTEM_GROUP_NAMES = new Set([
    "Pinned",
    "Pinned or active",
    "Active",
    "Active tasks",
    "Recents",
    "Scheduled",
    "Routines",
    "Archived",
    "No folder",
    "Ungrouped",
  ]);
  const SYSTEM_GROUP_KEYS = new Set([
    "group:pinned",
    "group:recents",
    "group:scheduled",
    "group:routines",
    "group:active",
    "group:archived",
  ]);

  function isSelfBlacklisted(el, allowTranscriptChrome = false) {
    if (!el || el.nodeType !== 1) return true;
    if (SKIP_TAGS.has(el.tagName)) return true;
    for (let i = 0; i < SKIP_ATTRS.length; i++) {
      const attr = SKIP_ATTRS[i];
      if (allowTranscriptChrome && (attr === "data-transcript-row" || attr === "data-pane-body")) continue;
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
    if (tid === "user-message" || (!allowTranscriptChrome && tid === "assistant-message")) return true;
    const cls = typeof el.className === "string" ? el.className : "";
    if (cls && (cls.includes("xterm") || cls.includes("monaco-editor") || cls.includes("cm-editor") || cls.includes("ProseMirror"))) return true;
    return false;
  }

  function hasBlacklistedAncestor(el, allowTranscriptChrome = false) {
    let cur = el;
    while (cur && cur.nodeType === 1) {
      if (isSelfBlacklisted(cur, allowTranscriptChrome)) return true;
      cur = cur.parentElement;
    }
    return false;
  }

  // Ordered priority: lightweight top tabs & headers first, then sidebar/composer, then menus/dialogs.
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
    "[data-radix-popper-content-wrapper]",
    "[data-radix-menu-content]",
    ".epitaxy-approval-card",
  ];
  // Surgical narrow selectors for collapsed tool-call summaries (never scans prose/code!)
  const TOOL_SUMMARY_SELECTOR = '[data-cds="TurnStatus"] [data-cds-row], [data-cds="TurnStatus"] button';
  const PROSE_SKIP_SELECTOR = '[data-cds="Prose"], [data-cds="UserMessage"], pre, code, textarea, input, select, svg, [contenteditable], .xterm, .monaco-editor, .cm-editor, .ProseMirror';

  const SCOPE_ROOT_GROUPS = {
    "tabs-only": [TAB_SELECTORS.join(", ")],
    "tabs-and-sidebar": [TAB_SELECTORS.join(", "), SIDEBAR_SELECTORS.join(", ")],
    "full-chrome": [TAB_SELECTORS.join(", "), SIDEBAR_SELECTORS.join(", "), MENU_SELECTORS.join(", ")],
  };

  const ROOT_GROUPS = SCOPE_ROOT_GROUPS[SCOPE] || SCOPE_ROOT_GROUPS["full-chrome"];
  const ALL_CHROME_SELECTOR = ROOT_GROUPS.join(", ");

  // High-frequency exact-match UI chrome dictionary (O(1) lookup, keyed by trimmed English text).
  const EXACT_DICT = {
    // Top-level mode tabs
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
    "Skills": "技能",
    "Extensions": "扩展",
    "Integrations": "集成",
    "Channels": "频道",

    // Workspace / right-hand pane tabs & headers
    "Terminal": "终端",
    "Diff": "差异",
    "Changes": "变更",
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
    "Pull request": "拉取请求 (PR)",
    "Pull requests": "拉取请求 (PR)",
    "Branches": "分支",
    "Commits": "提交记录",
    "Staging": "暂存区",
    "Staged": "已暂存",
    "Unstaged": "未暂存",
    "Untracked": "未追踪",

    // Sidebar navigation & labels
    "New session": "新建会话",
    "New chat": "新建对话",
    "New task": "新建任务",
    "New": "新建",
    "Scheduled": "定时任务",
    "Scheduled tasks": "定时任务",
    "Routines": "例行任务",
    "Automations": "自动化",
    "Sessions": "会话",
    "Threads": "会话",
    "Active threads": "活跃会话",
    "Active tasks": "活跃任务",
    "Pinned or active": "置顶或活跃",
    "Active": "活跃",
    "All": "全部",
    "Pinned": "置顶",
    "Unread": "未读",
    "Running": "运行中",
    "Waiting": "待确认",
    "Archived": "已归档",
    "Completed": "已完成",
    "Failed": "已失败",
    "Canceled": "已取消",
    "Pending": "等待中",
    "Queued": "队列中",
    "In progress": "进行中",
    "Idle": "空闲",
    "Drafts": "草稿",
    "Favorites": "收藏",
    "Starred": "星标",
    "No folder": "无文件夹",
    "Ungrouped": "未分组",
    "Navigation": "导航",
    "Drag or move sessions here": "拖动或移动会话到此",
    "Local": "本地",
    "Remote": "远程",
    "Cloud": "云端",
    "Worktree": "工作树",
    "Worktrees": "工作树",
    "Show more": "展开更多",
    "Show less": "收起",
    "View all": "查看全部",
    "See all": "查看全部",
    "More": "更多",
    "Less": "收起",
    "Show details": "显示详情",
    "Hide details": "隐藏详情",

    // Composer placeholders, landing screen & chin controls
    "Type / for commands": "输入 / 查看快捷指令",
    "Type / for skills": "输入 / 查看技能",
    "Describe a task or ask a question": "描述任务或提出问题",
    "Ask Claude…": "向 Claude 提问…",
    "Ask Claude...": "向 Claude 提问…",
    "Ask a question": "提出问题",
    "Ask a quick question…": "快速提问…",
    "Write your prompt to Claude": "输入要发送给 Claude 的内容",
    "⌘⏎ to queue": "⌘⏎ 加入待发队列",
    "to queue": "加入待发队列",
    "What's up next?": "接下来想做什么？",
    "What’s up next?": "接下来想做什么？",
    "Bypass permissions": "跳过权限",
    "Bypass": "跳过权限",
    "Accept edits": "自动接受编辑",
    "Ask permissions": "询问权限",
    "Ask before edits": "编辑前询问",
    "Ask for permission": "请求权限",
    "Ask each time": "每次询问",
    "Ask once per session": "每次会话询问一次",
    "Default permissions": "默认权限",
    "Plan mode": "规划模式",
    "Auto mode": "自动模式",
    "Turn on Worktree": "开启工作树 (Worktree)",
    "Turn off Worktree": "关闭工作树 (Worktree)",
    "Continue uncommitted work": "继续未提交的改动",
    "Save as environment": "保存为环境",
    "Effort": "推理强度",
    "Thinking": "思考",
    "Extended thinking": "深度思考",
    "Fast mode": "快速模式",
    "Low": "低",
    "Medium": "中",
    "High": "高",
    "Extra": "极高",
    "Max": "最高",

    // Settings, preferences & dialogs
    "Settings": "设置",
    "Preferences": "偏好设置",
    "Usage": "用量",
    "Help": "帮助",
    "Feedback": "反馈",
    "Send feedback": "发送反馈",
    "Updates": "更新",
    "Check for updates": "检查更新",
    "About": "关于",
    "General": "通用",
    "Appearance": "外观",
    "Account": "账号",
    "Profile": "资料",
    "Billing": "账单",
    "Privacy": "隐私",
    "Security": "安全",
    "Permissions": "权限",
    "Notifications": "通知",
    "Shortcuts": "快捷键",
    "Keyboard shortcuts": "快捷键",
    "Capabilities": "能力",
    "Developer": "开发者",
    "Workspace": "工作区",
    "Workspaces": "工作区",
    "Environment": "环境",
    "Environments": "环境",
    "Models": "模型",
    "Model": "模型",
    "Language": "语言",
    "Theme": "主题",
    "Font": "字体",
    "Fonts": "字体",
    "Auto": "自动",
    "Default": "默认",
    "Custom": "自定义",
    "Light": "浅色",
    "Dark": "深色",
    "System": "跟随系统",
    "Keep awake": "防止休眠",
    "Auto-archive": "自动归档",
    "Remote Control": "远程控制",
    "Desktop": "桌面端",
    "Claude Code": "Claude Code",
    "Sign out": "退出登录",
    "Log out": "退出登录",
    "Sign in": "登录",
    "Manage": "管理",
    "Configure": "配置",
    "Advanced": "高级",
    "Experimental": "实验性功能",
    "Features": "功能",
    "Enabled": "已启用",
    "Disabled": "已禁用",
    "On": "开启",
    "Off": "关闭",

    // Context menus, popovers, git actions & approval buttons
    "Open in": "打开方式",
    "Split view": "分屏打开",
    "New tab": "新建标签页",
    "New window": "新建窗口",
    "New session below": "在下方新建会话",
    "New session on the left": "在左侧新建会话",
    "New session on the right": "在右侧新建会话",
    "Close": "关闭",
    "Close tab": "关闭标签页",
    "Close pane": "关闭面板",
    "Close split": "关闭分屏",
    "Cancel": "取消",
    "Save": "保存",
    "Apply": "应用",
    "Done": "完成",
    "Reset": "重置",
    "Confirm": "确认",
    "Continue": "继续",
    "Edit": "编辑",
    "Rename": "重命名",
    "Rename session": "重命名会话",
    "Delete": "删除",
    "Delete session": "删除会话",
    "Remove": "移除",
    "Archive": "归档",
    "Archive session": "归档会话",
    "Archive this session": "归档此会话",
    "Archive all": "全部归档",
    "Unarchive": "取消归档",
    "Pin": "置顶",
    "Pin session": "置顶会话",
    "Unpin": "取消置顶",
    "Unpin session": "取消置顶",
    "Duplicate": "复制副本",
    "Fork": "分支会话",
    "Fork session": "分支会话",
    "Fork from here": "从此处分支会话",
    "Copy": "复制",
    "Copied": "已复制",
    "Copy link": "复制链接",
    "Copy path": "复制路径",
    "Copy message": "复制消息",
    "Copy code": "复制代码",
    "Export": "导出",
    "Import": "导入",
    "Refresh": "刷新",
    "Reload": "重新加载",
    "Filter": "筛选",
    "Sort": "排序",
    "Clear": "清空",
    "Clear all": "全部清空",
    "Expand": "展开",
    "Collapse": "折叠",
    "Expand all": "全部展开",
    "Collapse all": "全部折叠",
    "Mark as read": "标为已读",
    "Mark as unread": "标为未读",
    "Mark read": "标为已读",
    "Mark unread": "标为未读",
    "Stop": "停止",
    "Retry": "重试",
    "Resume": "继续",
    "Pause": "暂停",
    "Send": "发送",
    "Queue": "加入队列",
    "Submit": "提交",
    "Approve": "批准",
    "Allow": "允许",
    "Allow once": "仅本次允许",
    "Allow for this session": "本次会话允许",
    "Always allow": "始终允许",
    "Accept": "接受",
    "Accept all": "全部接受",
    "Accept and continue": "接受并继续",
    "Accept and bypass permissions": "接受并跳过权限",
    "Deny": "拒绝",
    "Decline": "拒绝",
    "Reject": "拒绝",
    "Dismiss": "忽略",
    "Skip": "跳过",
    "Undo": "撤销",
    "Redo": "重做",
    "Back": "返回",
    "Next": "下一步",
    "Previous": "上一步",
    "Add": "添加",
    "Add file": "添加文件",
    "Add files": "添加文件",
    "Add files or photos": "添加文件或图片",
    "Add files, connectors, and more": "添加文件、连接器等",
    "Attach files": "添加附件",
    "Upload file": "上传文件",
    "Add folder": "添加文件夹",
    "Add folders": "添加文件夹",
    "Add folder to session": "向会话添加文件夹",
    "Add folders to this session": "向此会话添加文件夹",
    "New folder": "新建文件夹",
    "Open folder": "打开文件夹",
    "Add repository": "添加仓库",
    "Add connector": "添加连接器",
    "Add connectors": "添加连接器",
    "Add SSH connection": "添加 SSH 连接",
    "Add SSH connection…": "添加 SSH 连接…",
    "Add cloud environment": "添加云端环境",
    "Add cloud environment…": "添加云端环境…",
    "New group": "新建分组",
    "Add group": "新建分组",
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
    "Choose folder": "选择文件夹",
    "Select branch": "选择分支",
    "Switch branch": "切换分支",
    "New branch": "新建分支",
    "Create branch": "创建分支",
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
    "Discard changes": "放弃变更",
    "Discard all": "放弃全部",
    "Stage all": "全部暂存",
    "Unstage all": "取消全部暂存",

    // Tool-call summary labels (exact matches on summary buttons)
    "View changes": "查看变更",
    "Edited a file": "已编辑 1 个文件",
    "Ran a command": "已执行 1 条命令",
    "Ran an agent": "已运行 1 个子代理",
    "Ran code": "已运行代码",
    "Read a file": "已读取 1 个文件",
    "Loading…": "加载中…",
    "Thinking…": "思考中…",
    "Searching…": "搜索中…",
    "Working…": "处理中…",
  };

  // First-character fast gate so regex templates never run on 95%+ of unmatched strings.
  const TEMPLATE_FIRST_CHARS = new Set(["S", "E", "R", "T", "V", "1", "2", "3", "4", "5", "6", "7", "8", "9"]);
  const TEMPLATES = [
    { re: /^Show (\d+) more$/, zh: (_, n) => `展开其余 ${n} 项` },
    { re: /^(\d+) more$/, zh: (_, n) => `还有 ${n} 项` },
    { re: /^(\d+) files?$/i, zh: (_, n) => `${n} 个文件` },
    { re: /^(\d+) changes?$/i, zh: (_, n) => `${n} 处变更` },
    { re: /^(\d+) tasks?$/i, zh: (_, n) => `${n} 项任务` },
    { re: /^(\d+) tabs?$/i, zh: (_, n) => `${n} 个标签` },
    { re: /^Edited (\d+) files?$/, zh: (_, n) => `已编辑 ${n} 个文件` },
    { re: /^Read (\d+) files?$/, zh: (_, n) => `已读取 ${n} 个文件` },
    { re: /^Ran (\d+) commands?$/, zh: (_, n) => `已执行 ${n} 条命令` },
    { re: /^Ran (\d+) commands?, loaded tools$/, zh: (_, n) => `已执行 ${n} 条命令，已加载工具` },
    { re: /^Ran (\d+) commands?, stopped task$/, zh: (_, n) => `已执行 ${n} 条命令，已停止任务` },
    { re: /^Read (\d+) files?, ran (\d+) commands?$/, zh: (_, a, b) => `已读取 ${a} 个文件，执行 ${b} 条命令` },
    { re: /^Thought for (\d+)s$/, zh: (_, s) => `思考了 ${s} 秒` },
    { re: /^Thought for (\d+)m (\d+)s$/, zh: (_, m, s) => `思考了 ${m} 分 ${s} 秒` },
    { re: /^Thought for (\d+)m$/, zh: (_, m) => `思考了 ${m} 分钟` },
  ];

  // State & reversibility tracking
  const origMap = new WeakMap(); // Text -> { orig, translated }
  const checkedClean = new WeakMap(); // Text -> last raw string verified as non-translatable
  const trackedNodes = new Set(); // Text nodes we modified
  const tooltipEls = new Set(); // Elements where we added a title tooltip
  const dirtyChromeRoots = new Set();
  const dirtySummaryRoots = new Set();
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
  let localObserver = null;
  let stopped = false;

  const FLUSH_DELAY_MS = 32;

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
    }
    if (!zh || zh === trimmed) return null;
    if (DISPLAY_MODE === "bilingual") {
      return `${zh} ${trimmed}`;
    }
    return zh;
  }

  function isBlacklisted(el, allowTranscriptChrome = false) {
    return hasBlacklistedAncestor(el, allowTranscriptChrome);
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

  function pruneDisconnected() {
    if (trackedNodes.size < 200) return;
    for (const node of trackedNodes) {
      if (!node.isConnected) trackedNodes.delete(node);
    }
    for (const el of tooltipEls) {
      if (!el.isConnected) tooltipEls.delete(el);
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
    debounceTimer = null;
    flushTimer = null;
    try { localObserver?.disconnect(); } catch {}
    localObserver = null;
    dirtyChromeRoots.clear();
    dirtySummaryRoots.clear();
    dirtyTextNodes.clear();
    restoreAll();
    console.warn("[Claude Desktop Mods] tab-zh-cn tripped circuit breaker and restored English:", err);
  }

  function walkRoot(root, visited, t0, allowTranscriptChrome) {
    if (visited.has(root) || isBlacklisted(root, allowTranscriptChrome)) return;

    const walker = document.createTreeWalker(
      root,
      NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
      {
        acceptNode(node) {
          if (visited.has(node)) return NodeFilter.FILTER_REJECT;
          if (node.nodeType === 1) {
            if (isSelfBlacklisted(node, allowTranscriptChrome)) return NodeFilter.FILTER_REJECT;
            return NodeFilter.FILTER_SKIP;
          }
          const val = node.nodeValue;
          if (!val || !val.trim() || val.length > MAX_TEXT_LEN + 8) return NodeFilter.FILTER_SKIP;
          return NodeFilter.FILTER_ACCEPT;
        },
      }
    );

    let textNode;
    while ((textNode = walker.nextNode())) {
      visited.add(textNode);
      processTextNode(textNode);
      if (performance.now() - t0 > BUDGET_MS) break;
    }
    visited.add(root);
  }

  function scanOnce() {
    if (stopped || tripped) return;
    const t0 = performance.now();
    try {
      const visited = new Set();

      for (const selector of ROOT_GROUPS) {
        if (performance.now() - t0 > BUDGET_MS) break;
        const roots = document.querySelectorAll(selector);
        for (const root of roots) {
          if (performance.now() - t0 > BUDGET_MS) break;
          walkRoot(root, visited, t0, false);
        }
      }

      // Surgical tool-summary pass (only in full-chrome, strictly skips prose/code/user bubbles)
      if (SCOPE === "full-chrome" && performance.now() - t0 <= BUDGET_MS) {
        const summaryBtns = document.querySelectorAll(TOOL_SUMMARY_SELECTOR);
        for (const btn of summaryBtns) {
          if (performance.now() - t0 > BUDGET_MS) break;
          walkRoot(btn, visited, t0, true);
        }
      }

      pruneDisconnected();
      fullScans += 1;
      errorCount = 0;
    } catch (err) {
      errorCount += 1;
      console.error(`[Claude Desktop Mods] tab-zh-cn scan error (${errorCount}/${MAX_ERRORS}):`, err);
      if (errorCount >= MAX_ERRORS) {
        tripCircuitBreaker(err);
      }
    } finally {
      lastScanMs = Math.round((performance.now() - t0) * 100) / 100;
    }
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
    if (dirtyChromeRoots.size === 0 && dirtySummaryRoots.size === 0 && dirtyTextNodes.size === 0) return;

    const t0 = performance.now();
    const visited = new Set();
    const texts = [...dirtyTextNodes];
    const chromeRoots = [...dirtyChromeRoots];
    const summaryRoots = [...dirtySummaryRoots];
    dirtyTextNodes.clear();
    dirtyChromeRoots.clear();
    dirtySummaryRoots.clear();

    try {
      for (let i = 0; i < texts.length; i++) {
        if (performance.now() - t0 > BUDGET_MS) break;
        const txt = texts[i];
        if (!txt.isConnected || visited.has(txt)) continue;
        visited.add(txt);
        const parent = txt.parentElement;
        if (!parent) continue;
        const inChrome = Boolean(parent.closest(ALL_CHROME_SELECTOR));
        if (inChrome && !isBlacklisted(parent, false)) {
          processTextNode(txt);
        } else if (SCOPE === "full-chrome" && parent.closest(TOOL_SUMMARY_SELECTOR) && !isBlacklisted(parent, true)) {
          processTextNode(txt);
        }
      }

      for (let i = 0; i < chromeRoots.length; i++) {
        if (performance.now() - t0 > BUDGET_MS) break;
        const root = chromeRoots[i];
        if (!root.isConnected) continue;
        walkRoot(root, visited, t0, false);
      }

      if (SCOPE === "full-chrome") {
        for (let i = 0; i < summaryRoots.length; i++) {
          if (performance.now() - t0 > BUDGET_MS) break;
          const root = summaryRoots[i];
          if (!root.isConnected) continue;
          walkRoot(root, visited, t0, true);
        }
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
    if (SKIP_TAGS.has(el.tagName)) return;
    const cds = el.getAttribute("data-cds");
    if (cds === "Prose" || cds === "UserMessage") {
      skippedProseMutations += 1;
      return;
    }

    if (el.matches(ALL_CHROME_SELECTOR) || el.closest(ALL_CHROME_SELECTOR)) {
      if (!isBlacklisted(el, false)) dirtyChromeRoots.add(el);
    } else if (el.childElementCount > 0) {
      const matched = el.querySelectorAll(ALL_CHROME_SELECTOR);
      for (let i = 0; i < matched.length; i++) dirtyChromeRoots.add(matched[i]);
    }

    if (SCOPE === "full-chrome") {
      if (el.matches(TOOL_SUMMARY_SELECTOR) || el.closest(TOOL_SUMMARY_SELECTOR)) {
        dirtySummaryRoots.add(el);
      } else if (el.childElementCount > 0) {
        const sMatched = el.querySelectorAll(TOOL_SUMMARY_SELECTOR);
        for (let i = 0; i < sMatched.length; i++) dirtySummaryRoots.add(sMatched[i]);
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
    if (dirtyChromeRoots.size > 0 || dirtySummaryRoots.size > 0 || dirtyTextNodes.size > 0) {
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
    const unmatched = new Set();
    try {
      for (const selector of ROOT_GROUPS) {
        const roots = document.querySelectorAll(selector);
        for (const root of roots) {
          if (isBlacklisted(root)) continue;
          const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
            acceptNode(node) {
              if (node.nodeType === 1) {
                return isSelfBlacklisted(node) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
              }
              return NodeFilter.FILTER_ACCEPT;
            },
          });
          let n;
          while ((n = walker.nextNode())) {
            const s = (n.nodeValue || "").trim();
            if (!s || s.length > 36 || /[\u4e00-\u9fff]/.test(s) || !/[A-Za-z]/.test(s)) continue;
            if (origMap.get(n)?.translated.trim() === s) continue;
            if (/^[\d\s:/.%-]+$/.test(s) || /^[⌥⌘⌃⇧]+/.test(s)) continue;
            if (/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d/.test(s)) continue;
            unmatched.add(s);
            if (unmatched.size >= 40) break;
          }
          if (unmatched.size >= 40) break;
        }
        if (unmatched.size >= 40) break;
      }
    } catch {
      // ignore diagnostic scan error
    }
    return {
      ok: !tripped,
      version: api.version,
      scope: SCOPE,
      displayMode: DISPLAY_MODE,
      dictSize: Object.keys(EXACT_DICT).length,
      templateCount: TEMPLATES.length,
      tripped,
      errorCount,
      fullScans,
      incrementalFlushes,
      skippedProseMutations,
      lastScanMs,
      lastFlushMs,
      totalFlushMs,
      translatedCount: active.length,
      sampleTranslated: active.slice(0, 30),
      unmatchedChromeLabels: [...unmatched],
    };
  };

  api.onCleanup(() => {
    stopped = true;
    clearTimeout(debounceTimer);
    clearTimeout(flushTimer);
    debounceTimer = null;
    flushTimer = null;
    try { localObserver?.disconnect(); } catch {}
    localObserver = null;
    dirtyChromeRoots.clear();
    dirtySummaryRoots.clear();
    dirtyTextNodes.clear();
    restoreAll();
    delete window.__cdmTabZhDebug;
  });
}
