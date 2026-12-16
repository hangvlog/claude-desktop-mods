// Codex 风格 UI: Modular Codex-inspired skin & layout transformation for Claude Desktop.
// Every visual area is controlled by an independent toggle in manifest.json so users can
// mix and match freely without conflicting with Color Tabs, Session Status Glow,
// Recent Sessions, Smart Search, Topic Board, Session Project Tag, or User Message Minimap.
function activate(api) {
  const s = api.settings || {};

  const opts = {
    enablePalette: s.enablePalette !== false,
    themePreset: String(s.themePreset || "codex-neutral"),
    enableTypography: s.enableTypography !== false,
    fontDensity: String(s.fontDensity || "codex"),
    enableInsetCanvas: s.enableInsetCanvas !== false,
    enableComposer: s.enableComposer !== false,
    enableUserBubbleLayout: s.enableUserBubbleLayout !== false,
    userBubbleAlign: String(s.userBubbleAlign || "right"),
    enableUserBubbleColor: s.enableUserBubbleColor !== false,
    userBubbleColorStyle: String(s.userBubbleColorStyle || "codex-neutral"),
    userBubbleCustomColor: /^#[0-9A-Fa-f]{6}$/.test(String(s.userBubbleCustomColor || ""))
      ? String(s.userBubbleCustomColor)
      : "#3A83F7",
    userBubbleColorStrength: String(s.userBubbleColorStrength || "medium"),
    enableCompactTools: s.enableCompactTools !== false,
    enableCompactSidebar: s.enableCompactSidebar !== false,
    enableChatWidth: s.enableChatWidth !== false,
    chatMaxWidth: Number(s.chatMaxWidth) || 800,
    enableMicroChrome: s.enableMicroChrome !== false,
  };

  const PALETTES = {
    "codex-neutral": {
      light: {
        sidebar: "#f6f6f7",
        surface0: "#f6f6f7",
        surface1: "#ffffff",
        surface2: "#ffffff",
        surface3: "#f9f9fa",
        popover: "#ffffff",
        composerBg: "#ffffff",
        textPrimary: "#18181b",
        textSecondary: "#5d5d63",
        textMuted: "#8b8b92",
        border: "rgba(15, 23, 42, 0.09)",
        borderStrong: "rgba(15, 23, 42, 0.16)",
        accent: "#0285ff",
        accentHover: "#0169cc",
        accentSoft: "rgba(2, 133, 255, 0.10)",
        primaryBg: "#0d0d0d",
        primaryHover: "#282828",
        primaryFg: "#ffffff",
        codeBg: "#f5f5f6",
        codeHeaderBg: "#f0f0f2",
        toolBg: "#fafafa",
        selectionBg: "rgba(2, 133, 255, 0.16)",
      },
      dark: {
        sidebar: "#0d0d0d",
        surface0: "#0d0d0d",
        surface1: "#181818",
        surface2: "#202020",
        surface3: "#262626",
        popover: "#222222",
        composerBg: "#212121",
        textPrimary: "#ececec",
        textSecondary: "#a1a1aa",
        textMuted: "#73737c",
        border: "rgba(255, 255, 255, 0.09)",
        borderStrong: "rgba(255, 255, 255, 0.16)",
        accent: "#339cff",
        accentHover: "#66b5ff",
        accentSoft: "rgba(51, 156, 255, 0.16)",
        primaryBg: "#ffffff",
        primaryHover: "#e4e4e7",
        primaryFg: "#0d0d0d",
        codeBg: "#141415",
        codeHeaderBg: "#1c1c1e",
        toolBg: "#1c1c1e",
        selectionBg: "rgba(51, 156, 255, 0.24)",
      },
    },
    "tokyo-night": {
      light: {
        sidebar: "#eef0f7",
        surface0: "#eef0f7",
        surface1: "#f9fafe",
        surface2: "#ffffff",
        surface3: "#f1f3fa",
        popover: "#ffffff",
        composerBg: "#ffffff",
        textPrimary: "#1f2335",
        textSecondary: "#565f89",
        textMuted: "#7e87ab",
        border: "rgba(52, 59, 88, 0.11)",
        borderStrong: "rgba(52, 59, 88, 0.20)",
        accent: "#3d59a1",
        accentHover: "#2e4685",
        accentSoft: "rgba(61, 89, 161, 0.12)",
        primaryBg: "#1f2335",
        primaryHover: "#343b58",
        primaryFg: "#ffffff",
        codeBg: "#f2f4fb",
        codeHeaderBg: "#e8ecf8",
        toolBg: "#f5f6fc",
        selectionBg: "rgba(61, 89, 161, 0.18)",
      },
      dark: {
        sidebar: "#16161e",
        surface0: "#16161e",
        surface1: "#1a1b26",
        surface2: "#202331",
        surface3: "#24283b",
        popover: "#24283b",
        composerBg: "#222638",
        textPrimary: "#c0caf5",
        textSecondary: "#9aa5ce",
        textMuted: "#6c769c",
        border: "rgba(122, 162, 247, 0.14)",
        borderStrong: "rgba(122, 162, 247, 0.24)",
        accent: "#7aa2f7",
        accentHover: "#9ab8fa",
        accentSoft: "rgba(122, 162, 247, 0.18)",
        primaryBg: "#7aa2f7",
        primaryHover: "#9ab8fa",
        primaryFg: "#15161e",
        codeBg: "#15161e",
        codeHeaderBg: "#1e202e",
        toolBg: "#1e202e",
        selectionBg: "rgba(122, 162, 247, 0.26)",
      },
    },
    github: {
      light: {
        sidebar: "#f6f8fa",
        surface0: "#f6f8fa",
        surface1: "#ffffff",
        surface2: "#ffffff",
        surface3: "#f6f8fa",
        popover: "#ffffff",
        composerBg: "#ffffff",
        textPrimary: "#1f2328",
        textSecondary: "#59636e",
        textMuted: "#818b98",
        border: "rgba(31, 35, 40, 0.12)",
        borderStrong: "rgba(31, 35, 40, 0.20)",
        accent: "#0969da",
        accentHover: "#0550ae",
        accentSoft: "rgba(9, 105, 218, 0.11)",
        primaryBg: "#1f2328",
        primaryHover: "#32383f",
        primaryFg: "#ffffff",
        codeBg: "#f6f8fa",
        codeHeaderBg: "#eff2f5",
        toolBg: "#f6f8fa",
        selectionBg: "rgba(9, 105, 218, 0.16)",
      },
      dark: {
        sidebar: "#010409",
        surface0: "#010409",
        surface1: "#0d1117",
        surface2: "#161b22",
        surface3: "#1c2128",
        popover: "#161b22",
        composerBg: "#161b22",
        textPrimary: "#e6edf3",
        textSecondary: "#9198a1",
        textMuted: "#656c76",
        border: "rgba(240, 246, 252, 0.11)",
        borderStrong: "rgba(240, 246, 252, 0.20)",
        accent: "#58a6ff",
        accentHover: "#79c0ff",
        accentSoft: "rgba(88, 166, 255, 0.16)",
        primaryBg: "#f0f6fc",
        primaryHover: "#d0d7de",
        primaryFg: "#0d1117",
        codeBg: "#0b0f15",
        codeHeaderBg: "#151a22",
        toolBg: "#131820",
        selectionBg: "rgba(88, 166, 255, 0.24)",
      },
    },
    linear: {
      light: {
        sidebar: "#f4f5f7",
        surface0: "#f4f5f7",
        surface1: "#ffffff",
        surface2: "#ffffff",
        surface3: "#f7f8fa",
        popover: "#ffffff",
        composerBg: "#ffffff",
        textPrimary: "#111318",
        textSecondary: "#575c68",
        textMuted: "#878d9c",
        border: "rgba(17, 19, 24, 0.09)",
        borderStrong: "rgba(17, 19, 24, 0.16)",
        accent: "#5e6ad2",
        accentHover: "#4d58bf",
        accentSoft: "rgba(94, 106, 210, 0.11)",
        primaryBg: "#111318",
        primaryHover: "#282c36",
        primaryFg: "#ffffff",
        codeBg: "#f5f6f9",
        codeHeaderBg: "#eef0f5",
        toolBg: "#f8f9fb",
        selectionBg: "rgba(94, 106, 210, 0.16)",
      },
      dark: {
        sidebar: "#0b0c0e",
        surface0: "#0b0c0e",
        surface1: "#111215",
        surface2: "#181a1f",
        surface3: "#1f2229",
        popover: "#191b20",
        composerBg: "#181a1f",
        textPrimary: "#f4f5f8",
        textSecondary: "#8a8f98",
        textMuted: "#62666d",
        border: "rgba(255, 255, 255, 0.08)",
        borderStrong: "rgba(255, 255, 255, 0.15)",
        accent: "#818cf8",
        accentHover: "#a5b4fc",
        accentSoft: "rgba(129, 140, 248, 0.17)",
        primaryBg: "#f4f5f8",
        primaryHover: "#dcdfe6",
        primaryFg: "#0b0c0e",
        codeBg: "#0e0f12",
        codeHeaderBg: "#16181d",
        toolBg: "#15171c",
        selectionBg: "rgba(129, 140, 248, 0.25)",
      },
    },
  };

  function hexToRgb(hex) {
    const clean = hex.replace("#", "");
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }

  function resolveUserBubbleColors() {
    const strength = opts.userBubbleColorStrength;
    const style = opts.userBubbleColorStyle;

    // Neutral presets use exact crisp grays modeled on Codex Electron's --color-background-user-message
    if (style === "codex-neutral") {
      if (strength === "subtle") {
        return {
          lightBg: "#f3f3f4",
          lightBorder: "rgba(15, 23, 42, 0.06)",
          darkBg: "#232326",
          darkBorder: "rgba(255, 255, 255, 0.07)",
        };
      }
      if (strength === "vivid") {
        return {
          lightBg: "#e6e7eb",
          lightBorder: "rgba(15, 23, 42, 0.12)",
          darkBg: "#323338",
          darkBorder: "rgba(255, 255, 255, 0.13)",
        };
      }
      return {
        lightBg: "#ededef",
        lightBorder: "rgba(15, 23, 42, 0.08)",
        darkBg: "#2a2b2f",
        darkBorder: "rgba(255, 255, 255, 0.09)",
      };
    }

    const PRESET_HEX = {
      "codex-blue": "#0285FF",
      "soft-slate": "#64748B",
      "soft-mint": "#10B981",
      "soft-lavender": "#8B5CF6",
      custom: opts.userBubbleCustomColor,
    };
    const [r, g, b] = hexToRgb(PRESET_HEX[style] || opts.userBubbleCustomColor);
    const alphaLight = strength === "subtle" ? 0.08 : strength === "vivid" ? 0.20 : 0.13;
    const alphaDark = strength === "subtle" ? 0.13 : strength === "vivid" ? 0.28 : 0.20;
    const borderLight = strength === "subtle" ? 0.14 : strength === "vivid" ? 0.30 : 0.22;
    const borderDark = strength === "subtle" ? 0.20 : strength === "vivid" ? 0.38 : 0.28;
    return {
      lightBg: `rgba(${r}, ${g}, ${b}, ${alphaLight})`,
      lightBorder: `rgba(${r}, ${g}, ${b}, ${borderLight})`,
      darkBg: `rgba(${r}, ${g}, ${b}, ${alphaDark})`,
      darkBorder: `rgba(${r}, ${g}, ${b}, ${borderDark})`,
    };
  }

  function buildCss() {
    const parts = [];
    const pal = PALETTES[opts.themePreset] || PALETTES["codex-neutral"];

    // 1. Codex Palette & Surface Hierarchy
    if (opts.enablePalette) {
      const renderModeVars = (mode, p) => `
        html[data-cdm-codex-mode="${mode}"],
        html[data-cdm-codex-mode="${mode}"] .cds-root,
        html[data-cdm-codex-mode="${mode}"] .cds-dark-scope,
        html[data-cdm-codex-mode="${mode}"] .dframe-root {
          --cds-surface-0: ${p.surface0} !important;
          --cds-surface-1: ${p.surface1} !important;
          --cds-surface-2: ${p.surface2} !important;
          --cds-surface-3: ${p.surface3} !important;
          --cds-surface-panel: ${p.surface2} !important;
          --cds-surface-popover: ${p.popover} !important;
          --cds-surface-sidebar: ${p.sidebar} !important;
          --cds-page-bg: ${p.surface1} !important;
          --df-sidebar-bg: ${p.sidebar} !important;
          --df-web-sidebar-bg: ${p.sidebar} !important;
          --df-bg-page: ${p.surface1} !important;
          --cds-text-primary: ${p.textPrimary} !important;
          --cds-text-secondary: ${p.textSecondary} !important;
          --cds-text-muted: ${p.textMuted} !important;
          --cds-text-placeholder: ${p.textMuted} !important;
          --cds-border: ${p.border} !important;
          --cds-border-line: ${p.border} !important;
          --cds-border-line-muted: ${p.border} !important;
          --cds-border-strong: ${p.borderStrong} !important;
          --cds-composer-ring: ${p.borderStrong} !important;
          --cds-fill-accent: ${p.accent} !important;
          --cds-fill-accent-hover: ${p.accentHover} !important;
          --cds-text-accent: ${p.accent} !important;
          --cds-bg-accent: ${p.accentSoft} !important;
          --cds-bg-accent-muted: ${p.accentSoft} !important;
          --cds-fill-brand: ${p.primaryBg} !important;
          --cds-fill-brand-hover: ${p.primaryHover} !important;
          --cds-fill-brand-icon-only: ${p.primaryBg} !important;
          --cds-on-brand: ${p.primaryFg} !important;
          --cds-fill-primary: ${p.primaryBg} !important;
          --cds-fill-primary-hover: ${p.primaryHover} !important;
          --cds-on-primary: ${p.primaryFg} !important;
          --cdm-cx-sidebar: ${p.sidebar};
          --cdm-cx-canvas: ${p.surface1};
          --cdm-cx-composer: ${p.composerBg};
          --cdm-cx-border: ${p.border};
          --cdm-cx-border-strong: ${p.borderStrong};
          --cdm-cx-accent: ${p.accent};
          --cdm-cx-code-bg: ${p.codeBg};
          --cdm-cx-code-hdr: ${p.codeHeaderBg};
          --cdm-cx-tool-bg: ${p.toolBg};
          --cdm-cx-primary-bg: ${p.primaryBg};
          --cdm-cx-primary-fg: ${p.primaryFg};
        }
        html[data-cdm-codex-mode="${mode}"] ::selection {
          background: ${p.selectionBg};
        }
      `;
      parts.push(renderModeVars("light", pal.light));
      parts.push(renderModeVars("dark", pal.dark));
      parts.push(`
        html[data-cdm-codex-mode] .dframe-root,
        html[data-cdm-codex-mode] .dframe-sidebar,
        html[data-cdm-codex-mode] .dframe-sidebar-body,
        html[data-cdm-codex-mode] [data-app-frame-sidebar] {
          background-color: var(--cdm-cx-sidebar) !important;
        }
        html[data-cdm-codex-mode] .dframe-pane,
        html[data-cdm-codex-mode] [data-pane-root] {
          background-color: var(--cdm-cx-canvas);
        }
      `);
    }

    // 2. macOS Native Sans-Serif Typography & Density
    if (opts.enableTypography) {
      const isCodex = opts.fontDensity === "codex";
      const proseSize = isCodex ? "14px" : "15px";
      const proseLead = isCodex ? "1.55" : "1.62";
      const codeSize = isCodex ? "12.5px" : "13px";
      const uiSans = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Segoe UI", system-ui, sans-serif';
      const uiMono = '"SF Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

      parts.push(`
        html[data-cdm-codex-mode],
        html[data-cdm-codex-mode] .cds-root,
        html[data-cdm-codex-mode] .dframe-root {
          --cds-font-sans: ${uiSans} !important;
          --cds-font-sans-display: ${uiSans} !important;
          --cds-font-voice: ${uiSans} !important;
          --font-claude-response: ${uiSans} !important;
          --font-sans: ${uiSans} !important;
          --cds-font-mono: ${uiMono} !important;
          --cds-font-mono-ui: ${uiMono} !important;
          --font-mono: ${uiMono} !important;
          --cds-font-size-prose: ${proseSize} !important;
          --cds-font-size-code: ${codeSize} !important;
        }
        html[data-cdm-codex-mode] [data-cds="Prose"],
        html[data-cdm-codex-mode] [data-cds="AssistantMessage"],
        html[data-cdm-codex-mode] [data-cds="UserMessage"],
        html[data-cdm-codex-mode] .font-claude-response {
          font-family: ${uiSans} !important;
          font-size: ${proseSize} !important;
          line-height: ${proseLead} !important;
          -webkit-font-smoothing: antialiased;
        }
        html[data-cdm-codex-mode] [data-cds="Prose"] h1,
        html[data-cdm-codex-mode] [data-cds="Prose"] h2,
        html[data-cdm-codex-mode] [data-cds="Prose"] h3,
        html[data-cdm-codex-mode] [data-cds="Prose"] h4 {
          font-family: ${uiSans} !important;
          letter-spacing: -0.015em;
          font-weight: 600 !important;
        }
        html[data-cdm-codex-mode] [data-cds="Prose"] :not(pre) > code,
        html[data-cdm-codex-mode] .cds-user-message-body :not(pre) > code {
          font-family: ${uiMono} !important;
          font-size: 0.88em !important;
          padding: 0.12em 0.42em !important;
          border-radius: 5px !important;
          border: 0.5px solid var(--cds-border) !important;
        }
      `);
    }

    // 3. Inset Rounded Main Canvas & Crisp Header
    if (opts.enableInsetCanvas) {
      parts.push(`
        html[data-cdm-codex-mode] .dframe-content {
          padding: 7px 7px 7px 0 !important;
          box-sizing: border-box !important;
        }
        html[data-cdm-codex-mode] .dframe-root[data-collapsed] .dframe-content {
          padding-left: 7px !important;
        }
        html[data-cdm-codex-mode] .dframe-pane-host,
        html[data-cdm-codex-mode] .dframe-content > .dframe-pane,
        html[data-cdm-codex-mode] .dframe-content [data-pane-root] {
          border-radius: 12px !important;
          border: 0.5px solid var(--cds-border-strong, rgba(127, 127, 127, 0.18)) !important;
          overflow: hidden !important;
        }
        html[data-cdm-codex-mode="light"] .dframe-pane-host,
        html[data-cdm-codex-mode="light"] .dframe-content > .dframe-pane {
          box-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.05), 0 2px 10px rgba(0, 0, 0, 0.04) !important;
        }
        html[data-cdm-codex-mode="dark"] .dframe-pane-host,
        html[data-cdm-codex-mode="dark"] .dframe-content > .dframe-pane {
          box-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.06), 0 4px 16px rgba(0, 0, 0, 0.35) !important;
        }
        html[data-cdm-codex-mode] .dframe-header,
        html[data-cdm-codex-mode] [data-cds="PageHeader"] {
          min-height: 42px !important;
          border-bottom: 0.5px solid var(--cds-border) !important;
        }
      `);
    }

    // 4. Floating Pill Composer (22px radius + Codex elevation + monochrome circular send button)
    if (opts.enableComposer) {
      parts.push(`
        html[data-cdm-codex-mode],
        html[data-cdm-codex-mode] .cds-root {
          --cds-radius-composer: 22px !important;
        }
        html[data-cdm-codex-mode] [data-cds-part="composer-card"],
        html[data-cdm-codex-mode] [data-testid="messages-compose-card"] {
          border-radius: 22px !important;
          border-width: 0.5px !important;
          transition: border-color 140ms ease, box-shadow 160ms ease !important;
        }
        html[data-cdm-codex-mode="light"] [data-cds-part="composer-card"],
        html[data-cdm-codex-mode="light"] [data-testid="messages-compose-card"] {
          background-color: var(--cdm-cx-composer, #ffffff) !important;
          border-color: rgba(15, 23, 42, 0.14) !important;
          box-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.05), 0 3px 12px rgba(0, 0, 0, 0.05), 0 10px 32px rgba(0, 0, 0, 0.04) !important;
        }
        html[data-cdm-codex-mode="dark"] [data-cds-part="composer-card"],
        html[data-cdm-codex-mode="dark"] [data-testid="messages-compose-card"] {
          background-color: var(--cdm-cx-composer, #212121) !important;
          border-color: rgba(255, 255, 255, 0.14) !important;
          box-shadow: inset 0 0.5px 0 0 rgba(255, 255, 255, 0.16), 0 4px 18px rgba(0, 0, 0, 0.36) !important;
        }
        html[data-cdm-codex-mode] [data-cds-part="composer-card"]:has([data-cds="ChatComposerEditor"]:focus-within) {
          outline: none !important;
          border-color: var(--cdm-cx-accent, var(--cds-fill-accent)) !important;
        }
        html[data-cdm-codex-mode] [data-cds="ChatComposerActions"] button[type="submit"],
        html[data-cdm-codex-mode] [data-cds="ChatComposer"] button[aria-label*="Send" i],
        html[data-cdm-codex-mode] [data-cds="ChatComposer"] button[aria-label*="发送"],
        html[data-cdm-codex-mode] [data-cds="ChatComposer"] button[data-testid*="send" i] {
          border-radius: 9999px !important;
        }
        html[data-cdm-codex-mode="light"] [data-cds="ChatComposerActions"] button[type="submit"]:not(:disabled),
        html[data-cdm-codex-mode="light"] [data-cds="ChatComposer"] button[aria-label*="Send" i]:not(:disabled),
        html[data-cdm-codex-mode="light"] [data-cds="ChatComposer"] button[aria-label*="发送"]:not(:disabled) {
          background-color: var(--cdm-cx-primary-bg, #0d0d0d) !important;
          color: var(--cdm-cx-primary-fg, #ffffff) !important;
        }
        html[data-cdm-codex-mode="dark"] [data-cds="ChatComposerActions"] button[type="submit"]:not(:disabled),
        html[data-cdm-codex-mode="dark"] [data-cds="ChatComposer"] button[aria-label*="Send" i]:not(:disabled),
        html[data-cdm-codex-mode="dark"] [data-cds="ChatComposer"] button[aria-label*="发送"]:not(:disabled) {
          background-color: var(--cdm-cx-primary-bg, #ffffff) !important;
          color: var(--cdm-cx-primary-fg, #0d0d0d) !important;
        }
      `);
    }

    // 5. User Message Bubble Layout & Alignment
    if (opts.enableUserBubbleLayout) {
      const isRight = opts.userBubbleAlign === "right";
      parts.push(`
        html[data-cdm-codex-mode] [data-cds="UserMessage"] {
          --cds-message-bubble-radius: 18px !important;
          --cds-message-bubble-pad-x: 15px !important;
          --cds-message-bubble-pad-y: 10px !important;
          --cds-message-bubble-measure: ${isRight ? "82%" : "100%"} !important;
          display: flex !important;
          flex-direction: column !important;
          align-items: ${isRight ? "flex-end" : "flex-start"} !important;
        }
        html[data-cdm-codex-mode] [data-cds="UserMessage"] > div:has(.cds-user-message-body),
        html[data-cdm-codex-mode] [data-testid="user-message"] {
          border-radius: 18px !important;
          padding: 10px 15px !important;
          max-width: ${isRight ? "82%" : "100%"} !important;
          width: ${isRight ? "fit-content" : "100%"} !important;
          margin-left: ${isRight ? "auto" : "0"} !important;
          margin-right: ${isRight ? "0" : "auto"} !important;
        }
      `);
    }

    // 6. User Message Bubble Background Color (independent toggle + presets + custom color)
    if (opts.enableUserBubbleColor) {
      const ub = resolveUserBubbleColors();
      parts.push(`
        html[data-cdm-codex-mode="light"],
        html[data-cdm-codex-mode="light"] .cds-root,
        html[data-cdm-codex-mode="light"] [data-cds="UserMessage"] {
          --cds-bg-user-message: ${ub.lightBg} !important;
          --cdm-cx-ub-bg: ${ub.lightBg};
          --cdm-cx-ub-border: ${ub.lightBorder};
        }
        html[data-cdm-codex-mode="dark"],
        html[data-cdm-codex-mode="dark"] .cds-root,
        html[data-cdm-codex-mode="dark"] [data-cds="UserMessage"] {
          --cds-bg-user-message: ${ub.darkBg} !important;
          --cdm-cx-ub-bg: ${ub.darkBg};
          --cdm-cx-ub-border: ${ub.darkBorder};
        }
        html[data-cdm-codex-mode] [data-cds="UserMessage"] > div:has(.cds-user-message-body),
        html[data-cdm-codex-mode] [data-testid="user-message"] {
          background-color: var(--cdm-cx-ub-bg) !important;
          border: 0.5px solid var(--cdm-cx-ub-border) !important;
        }
      `);
    }

    // 7. Compact Tool Steps, Thinking Disclosures, Code Blocks & Codex Diff Colors
    if (opts.enableCompactTools) {
      parts.push(`
        html[data-cdm-codex-mode="light"],
        html[data-cdm-codex-mode="light"] .cds-root {
          --cds-text-git-added: #008635 !important;
          --cds-file-diff-added: #008635 !important;
          --cds-bg-git-added: rgba(0, 162, 64, 0.11) !important;
          --cds-border-git-added: rgba(0, 162, 64, 0.28) !important;
          --cds-text-git-removed: #ba2623 !important;
          --cds-file-diff-removed: #ba2623 !important;
          --cds-bg-git-removed: rgba(224, 46, 42, 0.10) !important;
          --cds-border-git-removed: rgba(224, 46, 42, 0.26) !important;
        }
        html[data-cdm-codex-mode="dark"],
        html[data-cdm-codex-mode="dark"] .cds-root {
          --cds-text-git-added: #40c977 !important;
          --cds-file-diff-added: #40c977 !important;
          --cds-bg-git-added: rgba(4, 184, 76, 0.14) !important;
          --cds-border-git-added: rgba(64, 201, 119, 0.30) !important;
          --cds-text-git-removed: #ff6764 !important;
          --cds-file-diff-removed: #ff6764 !important;
          --cds-bg-git-removed: rgba(250, 66, 62, 0.15) !important;
          --cds-border-git-removed: rgba(255, 103, 100, 0.30) !important;
        }
        html[data-cdm-codex-mode] [data-cds="TurnStatus"],
        html[data-cdm-codex-mode] [data-cds="TurnStatusStep"] {
          font-size: 12.5px !important;
          line-height: 1.4 !important;
        }
        html[data-cdm-codex-mode] [data-cds="TurnStatusStep"] {
          padding-block: 3px !important;
          border-radius: 7px !important;
        }
        html[data-cdm-codex-mode] [data-cds="FileDiff"],
        html[data-cdm-codex-mode] [data-cds="Prose"] pre {
          border: 0.5px solid var(--cds-border-strong, rgba(127, 127, 127, 0.2)) !important;
          border-radius: 9px !important;
          overflow: hidden;
        }
        html[data-cdm-codex-mode] [data-cds="Prose"] pre {
          background-color: var(--cdm-cx-code-bg, var(--cds-surface-0)) !important;
          font-size: 12.5px !important;
          line-height: 1.52 !important;
        }
        html[data-cdm-codex-mode] [data-cds="Prose"] blockquote {
          border-left: 2px solid var(--cds-border-strong) !important;
          color: var(--cds-text-secondary) !important;
          padding-left: 12px !important;
        }
        html[data-cdm-codex-mode] [data-cds="Prose"] table {
          border-collapse: collapse;
          font-size: 13px;
        }
        html[data-cdm-codex-mode] [data-cds="Prose"] th,
        html[data-cdm-codex-mode] [data-cds="Prose"] td {
          border-color: var(--cds-border) !important;
        }
      `);
    }

    // 8. Compact Sidebar Density (explicitly preserves Color Tabs & Session Status Glow styling)
    if (opts.enableCompactSidebar) {
      parts.push(`
        html[data-cdm-codex-mode] .dframe-sidebar {
          --df-row-h: 30px !important;
          --df-row-stack-gap: 1.5px !important;
          --df-row-font: 13px !important;
          --df-group-font: 11px !important;
          --df-group-pt: 12px !important;
          --df-radius-pill: 8px !important;
        }
        html[data-cdm-codex-mode] .dframe-sidebar [data-group-name] {
          font-size: 11px !important;
          letter-spacing: 0.02em !important;
          opacity: 0.76;
        }
        html[data-cdm-codex-mode] .dframe-sidebar [data-row-key^="code:"]:not([data-ssg-state]):not([data-ssg-active]) [data-row-main-button] {
          border-radius: 8px !important;
        }
      `);
    }

    // 9. Centered Readable Chat Column Width (Codex 800px / 920px / 1080px)
    if (opts.enableChatWidth) {
      const maxW = `${Math.max(680, Math.min(1280, opts.chatMaxWidth))}px`;
      parts.push(`
        html[data-cdm-codex-mode] [role="feed"] > [data-transcript-row],
        html[data-cdm-codex-mode] [role="feed"] > [data-reply-scope],
        html[data-cdm-codex-mode] [data-epitaxy-transcript-region] [role="feed"] > div,
        html[data-cdm-codex-mode] [data-claude-chat-column] [role="feed"] > div,
        html[data-cdm-codex-mode] [data-composer-card-holder] > div,
        html[data-cdm-codex-mode] [data-cds="ChatComposer"] {
          max-width: ${maxW} !important;
          margin-left: auto !important;
          margin-right: auto !important;
          width: 100%;
        }
      `);
    }

    // 10. Micro-chrome: Ultra-thin Scrollbars & Frosted Popovers
    if (opts.enableMicroChrome) {
      parts.push(`
        html[data-cdm-codex-mode] ::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        html[data-cdm-codex-mode] ::-webkit-scrollbar-track {
          background: transparent;
        }
        html[data-cdm-codex-mode="light"] ::-webkit-scrollbar-thumb {
          background: rgba(15, 23, 42, 0.14);
          border-radius: 9999px;
        }
        html[data-cdm-codex-mode="light"] ::-webkit-scrollbar-thumb:hover {
          background: rgba(15, 23, 42, 0.28);
        }
        html[data-cdm-codex-mode="dark"] ::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.14);
          border-radius: 9999px;
        }
        html[data-cdm-codex-mode="dark"] ::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.28);
        }
        html[data-cdm-codex-mode] [data-cds-popup],
        html[data-cdm-codex-mode] [role="menu"],
        html[data-cdm-codex-mode] [role="listbox"] {
          border-width: 0.5px !important;
          backdrop-filter: blur(12px) saturate(140%) !important;
          -webkit-backdrop-filter: blur(12px) saturate(140%) !important;
        }
      `);
    }

    return parts.join("\n");
  }

  // ---- Effective light/dark mode sync ----
  function detectMode() {
    const candidates = [
      document.querySelector(".cds-root[data-mode]"),
      document.documentElement,
      document.body,
    ];
    for (const el of candidates) {
      const m = el?.getAttribute?.("data-mode");
      if (m === "dark" || m === "light") return m;
    }
    const themeAttr = document.documentElement.getAttribute("data-theme");
    if (themeAttr === "dark" || themeAttr === "light") return themeAttr;
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    // Computed luminance fallback
    const ref = document.querySelector(".dframe-pane") || document.body;
    if (ref) {
      const bg = getComputedStyle(ref).backgroundColor || "";
      const match = bg.match(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/);
      if (match) {
        const lum = 0.2126 * Number(match[1]) + 0.7152 * Number(match[2]) + 0.0722 * Number(match[3]);
        return lum < 128 ? "dark" : "light";
      }
    }
    return "light";
  }

  let currentMode = "";
  function syncModeAttr() {
    const next = detectMode();
    if (next !== currentMode) {
      currentMode = next;
      document.documentElement.setAttribute("data-cdm-codex-mode", next);
    }
  }

  syncModeAttr();
  api.css(buildCss());

  const mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  const onMqChange = () => syncModeAttr();
  if (mq && mq.addEventListener) mq.addEventListener("change", onMqChange);

  api.watch(() => {
    syncModeAttr();
  });

  // Diagnostic helper for DevTools & dev_loop.py verification
  window.__cdmCodexUiDebug = () => {
    const rootStyle = getComputedStyle(document.documentElement);
    const cdsRoot = document.querySelector(".cds-root");
    const cdsStyle = cdsRoot ? getComputedStyle(cdsRoot) : rootStyle;
    const userBub = document.querySelector('[data-cds="UserMessage"] > div, [data-testid="user-message"]');
    const composer = document.querySelector('[data-cds-part="composer-card"], [data-testid="messages-compose-card"]');
    return {
      version: api.version,
      mode: currentMode,
      options: opts,
      computed: {
        surface0: cdsStyle.getPropertyValue("--cds-surface-0").trim(),
        surface1: cdsStyle.getPropertyValue("--cds-surface-1").trim(),
        sidebarBg: cdsStyle.getPropertyValue("--df-sidebar-bg").trim(),
        userBubbleVar: cdsStyle.getPropertyValue("--cds-bg-user-message").trim(),
        userBubbleBg: userBub ? getComputedStyle(userBub).backgroundColor : null,
        composerRadius: composer ? getComputedStyle(composer).borderRadius : null,
        fontSans: cdsStyle.getPropertyValue("--cds-font-sans").trim(),
      },
      domCounts: {
        userMessages: document.querySelectorAll('[data-cds="UserMessage"], [data-testid="user-message"]').length,
        composers: document.querySelectorAll('[data-cds-part="composer-card"], [data-testid="messages-compose-card"]').length,
        turnSteps: document.querySelectorAll('[data-cds="TurnStatusStep"]').length,
        fileDiffs: document.querySelectorAll('[data-cds="FileDiff"]').length,
        panes: document.querySelectorAll(".dframe-pane, [data-pane-root]").length,
        sidebarRows: document.querySelectorAll('[data-row-key^="code:"]').length,
      },
    };
  };

  api.onCleanup(() => {
    if (mq && mq.removeEventListener) mq.removeEventListener("change", onMqChange);
    document.documentElement.removeAttribute("data-cdm-codex-mode");
    if (window.__cdmCodexUiDebug) delete window.__cdmCodexUiDebug;
  });
}
