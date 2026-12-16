// Codex 风格 UI (v1.1.0): Pixel-calibrated Codex (ChatGPT Desktop) skin for Claude Desktop.
// Calibrated directly against the real macOS Codex Desktop window:
// - Dark mode: #1e1e1e charcoal sidebar + #181818 calm graphite seamless main canvas,
//   borderless header, #223d72 deep-blue single-layer user pill bubble with crisp white text,
//   borderless soft #2c2c2c inline code chips, #303030 elevated rounded composer,
//   and #3c66bf Codex blue circular send button.
// - Every visual dimension is controlled by an independent toggle and explicitly coexists
//   with Color Tabs, Session Status Glow, Recent Sessions, Smart Search, Topic Board,
//   Session Project Tag, User Message Minimap, and Tab ZH-CN.
function activate(api) {
  const s = api.settings || {};

  const opts = {
    enablePalette: s.enablePalette !== false,
    themePreset: String(s.themePreset || "codex-neutral"),
    enableTypography: s.enableTypography !== false,
    fontDensity: String(s.fontDensity || "codex"),
    enableInsetCanvas: s.enableInsetCanvas !== false,
    canvasFrameStyle: String(s.canvasFrameStyle || "codex-seamless"),
    enableComposer: s.enableComposer !== false,
    enableUserBubbleLayout: s.enableUserBubbleLayout !== false,
    userBubbleAlign: String(s.userBubbleAlign || "right"),
    enableUserBubbleColor: s.enableUserBubbleColor !== false,
    userBubbleColorStyle: String(s.userBubbleColorStyle || "codex-blue"),
    userBubbleCustomColor: /^#[0-9A-Fa-f]{6}$/.test(String(s.userBubbleCustomColor || ""))
      ? String(s.userBubbleCustomColor)
      : "#223D72",
    userBubbleColorStrength: String(s.userBubbleColorStrength || "medium"),
    enableCompactTools: s.enableCompactTools !== false,
    enableCompactSidebar: s.enableCompactSidebar !== false,
    enableChatWidth: s.enableChatWidth !== false,
    chatMaxWidth: Number(s.chatMaxWidth) || 800,
    enableMicroChrome: s.enableMicroChrome !== false,
  };

  // Real pixel-calibrated Codex palettes (dark sidebar is slightly lighter charcoal #1e1e1e
  // than the calm #181818 main canvas, matching the live macOS Codex Desktop window).
  const PALETTES = {
    "codex-neutral": {
      light: {
        sidebar: "#f9f9f9",
        canvas: "#ffffff",
        surface2: "#ffffff",
        surface3: "#f4f4f5",
        popover: "#ffffff",
        composerBg: "#ffffff",
        composerBorder: "rgba(15, 23, 42, 0.12)",
        seam: "rgba(15, 23, 42, 0.07)",
        textPrimary: "#171717",
        textSecondary: "#5d5d5d",
        textMuted: "#8f8f8f",
        border: "rgba(15, 23, 42, 0.08)",
        borderStrong: "rgba(15, 23, 42, 0.14)",
        accent: "#2c67c5",
        accentHover: "#1f4e94",
        accentSoft: "rgba(44, 103, 197, 0.10)",
        sendBg: "#2c67c5",
        sendHover: "#2255a8",
        sendFg: "#ffffff",
        primaryBg: "#171717",
        primaryHover: "#333333",
        primaryFg: "#ffffff",
        inlineCodeBg: "#efefef",
        inlineCodeFg: "#171717",
        codeBg: "#f6f6f7",
        selectionBg: "rgba(44, 103, 197, 0.16)",
        sidebarActive: "rgba(0, 0, 0, 0.06)",
      },
      dark: {
        sidebar: "#1e1e1e",
        canvas: "#181818",
        surface2: "#242424",
        surface3: "#2c2c2c",
        popover: "#262626",
        composerBg: "#303030",
        composerBorder: "rgba(255, 255, 255, 0.10)",
        seam: "rgba(255, 255, 255, 0.06)",
        textPrimary: "#ececec",
        textSecondary: "#9e9ea3",
        textMuted: "#737378",
        border: "rgba(255, 255, 255, 0.08)",
        borderStrong: "rgba(255, 255, 255, 0.14)",
        accent: "#4ea1ff",
        accentHover: "#75b7ff",
        accentSoft: "rgba(78, 161, 255, 0.15)",
        sendBg: "#3c66bf",
        sendHover: "#4a77d4",
        sendFg: "#ffffff",
        primaryBg: "#ececec",
        primaryHover: "#d8d8dc",
        primaryFg: "#181818",
        inlineCodeBg: "#2c2c2c",
        inlineCodeFg: "#e8e8ea",
        codeBg: "#141414",
        selectionBg: "rgba(60, 102, 191, 0.34)",
        sidebarActive: "#2a2a2a",
      },
    },
    "tokyo-night": {
      light: {
        sidebar: "#eff1f8",
        canvas: "#fafbff",
        surface2: "#ffffff",
        surface3: "#eef0f8",
        popover: "#ffffff",
        composerBg: "#ffffff",
        composerBorder: "rgba(52, 59, 88, 0.13)",
        seam: "rgba(52, 59, 88, 0.09)",
        textPrimary: "#1f2335",
        textSecondary: "#565f89",
        textMuted: "#7e87ab",
        border: "rgba(52, 59, 88, 0.10)",
        borderStrong: "rgba(52, 59, 88, 0.18)",
        accent: "#3d59a1",
        accentHover: "#2e4685",
        accentSoft: "rgba(61, 89, 161, 0.12)",
        sendBg: "#3d59a1",
        sendHover: "#2e4685",
        sendFg: "#ffffff",
        primaryBg: "#1f2335",
        primaryHover: "#343b58",
        primaryFg: "#ffffff",
        inlineCodeBg: "#eaedf7",
        inlineCodeFg: "#1f2335",
        codeBg: "#f2f4fb",
        selectionBg: "rgba(61, 89, 161, 0.18)",
        sidebarActive: "rgba(61, 89, 161, 0.10)",
      },
      dark: {
        sidebar: "#1d1f2b",
        canvas: "#161722",
        surface2: "#202331",
        surface3: "#262a3c",
        popover: "#232638",
        composerBg: "#262a3e",
        composerBorder: "rgba(122, 162, 247, 0.16)",
        seam: "rgba(122, 162, 247, 0.09)",
        textPrimary: "#c8d3f5",
        textSecondary: "#9aa5ce",
        textMuted: "#6c769c",
        border: "rgba(122, 162, 247, 0.12)",
        borderStrong: "rgba(122, 162, 247, 0.22)",
        accent: "#7aa2f7",
        accentHover: "#9ab8fa",
        accentSoft: "rgba(122, 162, 247, 0.18)",
        sendBg: "#4c72c9",
        sendHover: "#5e86e0",
        sendFg: "#ffffff",
        primaryBg: "#7aa2f7",
        primaryHover: "#9ab8fa",
        primaryFg: "#15161e",
        inlineCodeBg: "#25293d",
        inlineCodeFg: "#d5defa",
        codeBg: "#12131c",
        selectionBg: "rgba(122, 162, 247, 0.26)",
        sidebarActive: "#262a3c",
      },
    },
    github: {
      light: {
        sidebar: "#f6f8fa",
        canvas: "#ffffff",
        surface2: "#ffffff",
        surface3: "#f6f8fa",
        popover: "#ffffff",
        composerBg: "#ffffff",
        composerBorder: "rgba(31, 35, 40, 0.14)",
        seam: "rgba(31, 35, 40, 0.09)",
        textPrimary: "#1f2328",
        textSecondary: "#59636e",
        textMuted: "#818b98",
        border: "rgba(31, 35, 40, 0.10)",
        borderStrong: "rgba(31, 35, 40, 0.18)",
        accent: "#0969da",
        accentHover: "#0550ae",
        accentSoft: "rgba(9, 105, 218, 0.11)",
        sendBg: "#0969da",
        sendHover: "#0550ae",
        sendFg: "#ffffff",
        primaryBg: "#1f2328",
        primaryHover: "#32383f",
        primaryFg: "#ffffff",
        inlineCodeBg: "#eff2f5",
        inlineCodeFg: "#1f2328",
        codeBg: "#f6f8fa",
        selectionBg: "rgba(9, 105, 218, 0.16)",
        sidebarActive: "rgba(31, 35, 40, 0.06)",
      },
      dark: {
        sidebar: "#141920",
        canvas: "#0d1117",
        surface2: "#161b22",
        surface3: "#21262d",
        popover: "#161b22",
        composerBg: "#1f252e",
        composerBorder: "rgba(240, 246, 252, 0.12)",
        seam: "rgba(240, 246, 252, 0.07)",
        textPrimary: "#e6edf3",
        textSecondary: "#9198a1",
        textMuted: "#656c76",
        border: "rgba(240, 246, 252, 0.09)",
        borderStrong: "rgba(240, 246, 252, 0.18)",
        accent: "#58a6ff",
        accentHover: "#79c0ff",
        accentSoft: "rgba(88, 166, 255, 0.16)",
        sendBg: "#2f6fd6",
        sendHover: "#4080e8",
        sendFg: "#ffffff",
        primaryBg: "#f0f6fc",
        primaryHover: "#d0d7de",
        primaryFg: "#0d1117",
        inlineCodeBg: "#21262d",
        inlineCodeFg: "#e6edf3",
        codeBg: "#0a0e14",
        selectionBg: "rgba(88, 166, 255, 0.24)",
        sidebarActive: "#21262d",
      },
    },
    linear: {
      light: {
        sidebar: "#f5f6f8",
        canvas: "#ffffff",
        surface2: "#ffffff",
        surface3: "#f4f5f7",
        popover: "#ffffff",
        composerBg: "#ffffff",
        composerBorder: "rgba(17, 19, 24, 0.12)",
        seam: "rgba(17, 19, 24, 0.07)",
        textPrimary: "#111318",
        textSecondary: "#575c68",
        textMuted: "#878d9c",
        border: "rgba(17, 19, 24, 0.08)",
        borderStrong: "rgba(17, 19, 24, 0.15)",
        accent: "#5e6ad2",
        accentHover: "#4d58bf",
        accentSoft: "rgba(94, 106, 210, 0.11)",
        sendBg: "#5e6ad2",
        sendHover: "#4d58bf",
        sendFg: "#ffffff",
        primaryBg: "#111318",
        primaryHover: "#282c36",
        primaryFg: "#ffffff",
        inlineCodeBg: "#eff1f5",
        inlineCodeFg: "#111318",
        codeBg: "#f6f7f9",
        selectionBg: "rgba(94, 106, 210, 0.16)",
        sidebarActive: "rgba(17, 19, 24, 0.06)",
      },
      dark: {
        sidebar: "#191b20",
        canvas: "#121317",
        surface2: "#1b1d23",
        surface3: "#242730",
        popover: "#1d1f26",
        composerBg: "#252830",
        composerBorder: "rgba(255, 255, 255, 0.10)",
        seam: "rgba(255, 255, 255, 0.06)",
        textPrimary: "#f0f2f6",
        textSecondary: "#8a8f98",
        textMuted: "#62666d",
        border: "rgba(255, 255, 255, 0.08)",
        borderStrong: "rgba(255, 255, 255, 0.14)",
        accent: "#818cf8",
        accentHover: "#a5b4fc",
        accentSoft: "rgba(129, 140, 248, 0.17)",
        sendBg: "#5e6ad2",
        sendHover: "#707ce0",
        sendFg: "#ffffff",
        primaryBg: "#f0f2f6",
        primaryHover: "#dcdfe6",
        primaryFg: "#121317",
        inlineCodeBg: "#242730",
        inlineCodeFg: "#eceef4",
        codeBg: "#0e0f13",
        selectionBg: "rgba(129, 140, 248, 0.25)",
        sidebarActive: "#252830",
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

  function relativeLuminance(r, g, b) {
    const toLin = (v) => {
      const c = v / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLin(r) + 0.7152 * toLin(g) + 0.0722 * toLin(b);
  }

  function resolveUserBubbleColors() {
    const strength = opts.userBubbleColorStrength;
    const style = opts.userBubbleColorStyle;

    // Default: pixel-matched Codex Desktop deep navy-blue pill (#223d72 in dark)
    if (style === "codex-blue") {
      if (strength === "subtle") {
        return {
          lightBg: "#eaf2fe",
          lightFg: "#14294a",
          darkBg: "#1c3159",
          darkFg: "#eef4ff",
        };
      }
      if (strength === "vivid") {
        return {
          lightBg: "#2b63c9",
          lightFg: "#ffffff",
          darkBg: "#284c91",
          darkFg: "#ffffff",
        };
      }
      return {
        lightBg: "#e3eefe",
        lightFg: "#13294b",
        darkBg: "#223d72",
        darkFg: "#f5f8ff",
      };
    }

    if (style === "codex-neutral") {
      if (strength === "subtle") {
        return {
          lightBg: "#f4f4f5",
          lightFg: "#171717",
          darkBg: "#272729",
          darkFg: "#ececec",
        };
      }
      if (strength === "vivid") {
        return {
          lightBg: "#e7e8ec",
          lightFg: "#111113",
          darkBg: "#36373c",
          darkFg: "#ffffff",
        };
      }
      return {
        lightBg: "#efefef",
        lightFg: "#171717",
        darkBg: "#2f2f32",
        darkFg: "#f0f0f2",
      };
    }

    const PRESET_HEX = {
      "soft-slate": "#475569",
      "soft-mint": "#0F766E",
      "soft-lavender": "#6D28D9",
      custom: opts.userBubbleCustomColor,
    };
    const [r, g, b] = hexToRgb(PRESET_HEX[style] || opts.userBubbleCustomColor);

    if (style === "custom" && strength === "vivid") {
      const darkText = relativeLuminance(r, g, b) > 0.42 ? "#111318" : "#ffffff";
      return {
        lightBg: `rgb(${r}, ${g}, ${b})`,
        lightFg: darkText,
        darkBg: `rgb(${r}, ${g}, ${b})`,
        darkFg: darkText,
      };
    }

    const alphaLight = strength === "subtle" ? 0.09 : strength === "vivid" ? 0.22 : 0.14;
    const alphaDark = strength === "subtle" ? 0.26 : strength === "vivid" ? 0.56 : 0.40;
    return {
      lightBg: `rgba(${r}, ${g}, ${b}, ${alphaLight})`,
      lightFg: "#171717",
      darkBg: `color-mix(in srgb, rgb(${r}, ${g}, ${b}) ${Math.round(alphaDark * 100)}%, #181818)`,
      darkFg: "#f5f7fb",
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
          --cds-surface-0: ${p.canvas} !important;
          --cds-surface-1: ${p.canvas} !important;
          --cds-surface-2: ${p.surface2} !important;
          --cds-surface-3: ${p.surface3} !important;
          --cds-surface-panel: ${p.surface2} !important;
          --cds-surface-popover: ${p.popover} !important;
          --cds-surface-sidebar: ${p.sidebar} !important;
          --cds-page-bg: ${p.canvas} !important;
          --df-sidebar-bg: ${p.sidebar} !important;
          --df-web-sidebar-bg: ${p.sidebar} !important;
          --df-bg-page: ${p.canvas} !important;
          --cds-text-primary: ${p.textPrimary} !important;
          --cds-text-secondary: ${p.textSecondary} !important;
          --cds-text-muted: ${p.textMuted} !important;
          --cds-text-placeholder: ${p.textMuted} !important;
          --cds-border: ${p.border} !important;
          --cds-border-line: ${p.border} !important;
          --cds-border-line-muted: ${p.border} !important;
          --cds-border-strong: ${p.borderStrong} !important;
          --cds-composer-ring: ${p.composerBorder} !important;
          --cds-fill-accent: ${p.accent} !important;
          --cds-fill-accent-hover: ${p.accentHover} !important;
          --cds-text-accent: ${p.accent} !important;
          --cds-bg-accent: ${p.accentSoft} !important;
          --cds-bg-accent-muted: ${p.accentSoft} !important;
          --cds-fill-brand: ${p.sendBg} !important;
          --cds-fill-brand-hover: ${p.sendHover} !important;
          --cds-fill-brand-icon-only: ${p.sendBg} !important;
          --cds-on-brand: ${p.sendFg} !important;
          --cds-fill-primary: ${p.primaryBg} !important;
          --cds-fill-primary-hover: ${p.primaryHover} !important;
          --cds-on-primary: ${p.primaryFg} !important;
          --cdm-cx-sidebar: ${p.sidebar};
          --cdm-cx-canvas: ${p.canvas};
          --cdm-cx-seam: ${p.seam};
          --cdm-cx-composer: ${p.composerBg};
          --cdm-cx-composer-border: ${p.composerBorder};
          --cdm-cx-accent: ${p.accent};
          --cdm-cx-send-bg: ${p.sendBg};
          --cdm-cx-send-hover: ${p.sendHover};
          --cdm-cx-send-fg: ${p.sendFg};
          --cdm-cx-inline-code-bg: ${p.inlineCodeBg};
          --cdm-cx-inline-code-fg: ${p.inlineCodeFg};
          --cdm-cx-code-bg: ${p.codeBg};
          --cdm-cx-sidebar-active: ${p.sidebarActive};
        }
        html[data-cdm-codex-mode="${mode}"] ::selection {
          background: ${p.selectionBg};
        }
      `;
      parts.push(renderModeVars("light", pal.light));
      parts.push(renderModeVars("dark", pal.dark));
      parts.push(`
        html[data-cdm-codex-mode] .dframe-sidebar,
        html[data-cdm-codex-mode] .dframe-sidebar-body,
        html[data-cdm-codex-mode] [data-app-frame-sidebar] {
          background-color: var(--cdm-cx-sidebar) !important;
        }
        html[data-cdm-codex-mode] .dframe-root,
        html[data-cdm-codex-mode] .dframe-content,
        html[data-cdm-codex-mode] .dframe-pane,
        html[data-cdm-codex-mode] [data-pane-root],
        html[data-cdm-codex-mode] .dframe-header {
          background-color: var(--cdm-cx-canvas) !important;
        }
      `);
    }

    // 2. macOS Native PingFang / SF Pro Typography & Borderless Inline Code Chips
    if (opts.enableTypography) {
      const isCodex = opts.fontDensity === "codex";
      const proseSize = isCodex ? "14px" : "15px";
      const proseLead = isCodex ? "1.65" : "1.68";
      const codeSize = isCodex ? "12.5px" : "13px";
      const uiSans = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans GB", "Helvetica Neue", system-ui, sans-serif';
      const uiMono = '"SF Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

      parts.push(`
        html[data-cdm-codex-mode],
        html[data-cdm-codex-mode] .cds-root,
        html[data-cdm-codex-mode] .dframe-root {
          --cds-font-sans: ${uiSans} !important;
          --cds-font-sans-display: ${uiSans} !important;
          --cds-font-voice: ${uiSans} !important;
          --cds-font-system: ${uiSans} !important;
          --font-anthropic-sans: ${uiSans} !important;
          --font-anthropic-serif: ${uiSans} !important;
          --font-claude-response: ${uiSans} !important;
          --font-sans: ${uiSans} !important;
          --cds-font-mono: ${uiMono} !important;
          --cds-font-mono-ui: ${uiMono} !important;
          --font-mono: ${uiMono} !important;
          --cds-font-size-prose: ${proseSize} !important;
          --cds-font-size-code: ${codeSize} !important;
          --cds-font-wght-body: normal !important;
          --cds-font-wght-regular: normal !important;
          --cds-font-axis-wght-body: normal !important;
          --cds-font-axis-wght-regular: normal !important;
          --_inline-code-kept-line: 0px !important;
        }
        html[data-cdm-codex-mode] [data-cds="Prose"],
        html[data-cdm-codex-mode] [data-cds="Prose"] p,
        html[data-cdm-codex-mode] [data-cds="Prose"] li,
        html[data-cdm-codex-mode] [data-cds="AssistantMessage"],
        html[data-cdm-codex-mode] [data-cds="UserMessage"],
        html[data-cdm-codex-mode] .cds-user-message-body,
        html[data-cdm-codex-mode] .font-claude-response {
          font-family: ${uiSans} !important;
          font-size: ${proseSize} !important;
          line-height: ${proseLead} !important;
          font-variation-settings: normal !important;
          -webkit-font-smoothing: antialiased;
        }
        html[data-cdm-codex-mode] [data-cds="Prose"] strong,
        html[data-cdm-codex-mode] [data-cds="Prose"] h1,
        html[data-cdm-codex-mode] [data-cds="Prose"] h2,
        html[data-cdm-codex-mode] [data-cds="Prose"] h3,
        html[data-cdm-codex-mode] [data-cds="Prose"] h4 {
          font-family: ${uiSans} !important;
          font-variation-settings: normal !important;
          font-weight: 600 !important;
          letter-spacing: -0.01em;
        }
        /* Codex signature borderless soft pill inline code */
        html[data-cdm-codex-mode] [data-cds="Prose"] :not(pre) > code,
        html[data-cdm-codex-mode] .cds-user-message-body :not(pre) > code {
          font-family: ${uiMono} !important;
          font-size: 0.87em !important;
          font-weight: 400 !important;
          padding: 0.14em 0.46em !important;
          border-radius: 6px !important;
          border: none !important;
          box-shadow: none !important;
          background-color: var(--cdm-cx-inline-code-bg, rgba(128, 128, 134, 0.16)) !important;
          color: var(--cdm-cx-inline-code-fg, inherit) !important;
        }
        html[data-cdm-codex-mode] [data-cds="Prose"] a:where(:not([data-cds])) {
          color: var(--cdm-cx-accent, var(--cds-text-accent)) !important;
          text-decoration-color: transparent !important;
        }
        html[data-cdm-codex-mode] [data-cds="Prose"] a:where(:not([data-cds])):hover {
          text-decoration-color: currentColor !important;
        }
      `);
    }

    // 3. Seamless Borderless Chrome (real Codex default) OR Optional Inset Rounded Card
    if (opts.enableInsetCanvas) {
      if (opts.canvasFrameStyle === "inset-card") {
        parts.push(`
          html[data-cdm-codex-mode] .dframe-content {
            padding: 6px 6px 6px 0 !important;
            box-sizing: border-box !important;
          }
          html[data-cdm-codex-mode] .dframe-root[data-collapsed] .dframe-content {
            padding-left: 6px !important;
          }
          html[data-cdm-codex-mode] .dframe-pane-host,
          html[data-cdm-codex-mode] .dframe-content > .dframe-pane {
            border-radius: 12px !important;
            border: 0.5px solid var(--cds-border-strong, rgba(127, 127, 127, 0.16)) !important;
            overflow: hidden !important;
          }
        `);
      } else {
        // Real Codex Desktop: flat flush edge-to-edge canvas with whisper-quiet vertical seam & borderless top header
        parts.push(`
          html[data-cdm-codex-mode] .dframe-sidebar {
            border-right: 1px solid var(--cdm-cx-seam, var(--cds-border)) !important;
          }
          html[data-cdm-codex-mode] .dframe-header,
          html[data-cdm-codex-mode] [data-cds="PageHeader"] {
            border-bottom: none !important;
            box-shadow: none !important;
          }
        `);
      }
    }

    // 4. Codex Elevated Rounded Composer (#303030 dark / #fff light) & Blue Circular Send Button
    if (opts.enableComposer) {
      parts.push(`
        html[data-cdm-codex-mode],
        html[data-cdm-codex-mode] .cds-root {
          --cds-radius-composer: 22px !important;
        }
        html[data-cdm-codex-mode] [data-cds-part="composer-card"],
        html[data-cdm-codex-mode] [data-testid="messages-compose-card"] {
          border-radius: 22px !important;
          border-width: 1px !important;
          border-style: solid !important;
          transition: border-color 140ms ease, box-shadow 160ms ease !important;
        }
        html[data-cdm-codex-mode="light"] [data-cds-part="composer-card"],
        html[data-cdm-codex-mode="light"] [data-testid="messages-compose-card"] {
          background-color: var(--cdm-cx-composer, #ffffff) !important;
          border-color: var(--cdm-cx-composer-border, rgba(15, 23, 42, 0.12)) !important;
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04), 0 8px 24px rgba(0, 0, 0, 0.03) !important;
        }
        html[data-cdm-codex-mode="dark"] [data-cds-part="composer-card"],
        html[data-cdm-codex-mode="dark"] [data-testid="messages-compose-card"] {
          background-color: var(--cdm-cx-composer, #303030) !important;
          border-color: var(--cdm-cx-composer-border, rgba(255, 255, 255, 0.10)) !important;
          box-shadow: 0 4px 18px rgba(0, 0, 0, 0.24) !important;
        }
        html[data-cdm-codex-mode] [data-cds-part="composer-card"]:has([data-cds="ChatComposerEditor"]:focus-within) {
          outline: none !important;
          border-color: rgba(128, 160, 230, 0.42) !important;
        }
        /* Codex blue circular Send button */
        html[data-cdm-codex-mode] [data-cds="ChatComposerActions"] button[type="submit"],
        html[data-cdm-codex-mode] [data-cds="ChatComposer"] button[type="submit"],
        html[data-cdm-codex-mode] [data-cds="ChatComposer"] button[data-variant="brand"],
        html[data-cdm-codex-mode] [data-cds="ChatComposer"] button[aria-label*="Send" i],
        html[data-cdm-codex-mode] [data-cds="ChatComposer"] button[aria-label*="发送"],
        html[data-cdm-codex-mode] [data-cds="ChatComposer"] button[data-testid*="send" i] {
          border-radius: 9999px !important;
        }
        html[data-cdm-codex-mode] [data-cds="ChatComposerActions"] button[type="submit"]:not(:disabled),
        html[data-cdm-codex-mode] [data-cds="ChatComposer"] button[type="submit"]:not(:disabled),
        html[data-cdm-codex-mode] [data-cds="ChatComposer"] button[data-variant="brand"]:not(:disabled),
        html[data-cdm-codex-mode] [data-cds="ChatComposer"] button[aria-label*="Send" i]:not(:disabled),
        html[data-cdm-codex-mode] [data-cds="ChatComposer"] button[aria-label*="发送"]:not(:disabled) {
          background-color: var(--cdm-cx-send-bg, #3c66bf) !important;
          color: var(--cdm-cx-send-fg, #ffffff) !important;
          border-color: transparent !important;
        }
        html[data-cdm-codex-mode] [data-cds="ChatComposerActions"] button[type="submit"]:not(:disabled):hover,
        html[data-cdm-codex-mode] [data-cds="ChatComposer"] button[data-variant="brand"]:not(:disabled):hover,
        html[data-cdm-codex-mode] [data-cds="ChatComposer"] button[aria-label*="Send" i]:not(:disabled):hover,
        html[data-cdm-codex-mode] [data-cds="ChatComposer"] button[aria-label*="发送"]:not(:disabled):hover {
          background-color: var(--cdm-cx-send-hover, #4a77d4) !important;
        }
      `);
    }

    // 5. User Message Bubble Layout & Alignment (ONLY via native CDS vars — zero double-box!)
    if (opts.enableUserBubbleLayout) {
      const isRight = opts.userBubbleAlign === "right";
      parts.push(`
        html[data-cdm-codex-mode] [data-cds="UserMessage"] {
          --cds-message-bubble-radius: 20px !important;
          --cds-message-bubble-pad-x: 16px !important;
          --cds-message-bubble-pad-y: 9px !important;
          --cds-message-bubble-measure: ${isRight ? "78%" : "100%"} !important;
          align-items: ${isRight ? "flex-end" : "flex-start"} !important;
        }
      `);
    }

    // 6. User Message Bubble Background Color (ONLY sets native --cds-bg-user-message & readable ink — zero double-box!)
    if (opts.enableUserBubbleColor) {
      const ub = resolveUserBubbleColors();
      parts.push(`
        html[data-cdm-codex-mode="light"],
        html[data-cdm-codex-mode="light"] .cds-root,
        html[data-cdm-codex-mode="light"] [data-cds="UserMessage"] {
          --cds-bg-user-message: ${ub.lightBg} !important;
          --cdm-cx-ub-fg: ${ub.lightFg};
        }
        html[data-cdm-codex-mode="dark"],
        html[data-cdm-codex-mode="dark"] .cds-root,
        html[data-cdm-codex-mode="dark"] [data-cds="UserMessage"] {
          --cds-bg-user-message: ${ub.darkBg} !important;
          --cdm-cx-ub-fg: ${ub.darkFg};
        }
        html[data-cdm-codex-mode] [data-cds="UserMessage"] .cds-user-message-body {
          color: var(--cdm-cx-ub-fg) !important;
        }
        html[data-cdm-codex-mode] [data-cds="UserMessage"] .cds-user-message-body :not(pre) > code {
          background-color: rgba(255, 255, 255, 0.14) !important;
          color: inherit !important;
        }
      `);
    }

    // 7. Compact Tool Steps, Codex Horizontal-Only Tables & Clean Diff/Code Blocks
    if (opts.enableCompactTools) {
      parts.push(`
        html[data-cdm-codex-mode="light"],
        html[data-cdm-codex-mode="light"] .cds-root {
          --cds-text-git-added: #008635 !important;
          --cds-file-diff-added: #008635 !important;
          --cds-bg-git-added: rgba(0, 162, 64, 0.10) !important;
          --cds-border-git-added: rgba(0, 162, 64, 0.25) !important;
          --cds-text-git-removed: #ba2623 !important;
          --cds-file-diff-removed: #ba2623 !important;
          --cds-bg-git-removed: rgba(224, 46, 42, 0.10) !important;
          --cds-border-git-removed: rgba(224, 46, 42, 0.24) !important;
        }
        html[data-cdm-codex-mode="dark"],
        html[data-cdm-codex-mode="dark"] .cds-root {
          --cds-text-git-added: #40c977 !important;
          --cds-file-diff-added: #40c977 !important;
          --cds-bg-git-added: rgba(4, 184, 76, 0.13) !important;
          --cds-border-git-added: rgba(64, 201, 119, 0.26) !important;
          --cds-text-git-removed: #ff6764 !important;
          --cds-file-diff-removed: #ff6764 !important;
          --cds-bg-git-removed: rgba(250, 66, 62, 0.14) !important;
          --cds-border-git-removed: rgba(255, 103, 100, 0.26) !important;
        }
        html[data-cdm-codex-mode] [data-cds="TurnStatus"],
        html[data-cdm-codex-mode] [data-cds="TurnStatusStep"] {
          font-size: 13px !important;
          line-height: 1.45 !important;
        }
        html[data-cdm-codex-mode] [data-cds="TurnStatusStep"] {
          padding-block: 2px !important;
        }
        html[data-cdm-codex-mode] [data-cds="FileDiff"],
        html[data-cdm-codex-mode] [data-cds="Prose"] pre {
          border: 1px solid var(--cds-border, rgba(127, 127, 127, 0.14)) !important;
          border-radius: 10px !important;
        }
        html[data-cdm-codex-mode] [data-cds="Prose"] pre {
          background-color: var(--cdm-cx-code-bg, var(--cds-surface-0)) !important;
          font-size: 12.5px !important;
          line-height: 1.55 !important;
        }
        /* Codex clean horizontal-only table dividers */
        html[data-cdm-codex-mode] [data-cds="Prose"] table {
          border-collapse: collapse !important;
          font-size: 13.5px !important;
          width: 100%;
        }
        html[data-cdm-codex-mode] [data-cds="Prose"] th,
        html[data-cdm-codex-mode] [data-cds="Prose"] td {
          border-left: none !important;
          border-right: none !important;
          border-top: none !important;
          border-bottom: 1px solid var(--cds-border) !important;
          padding: 9px 10px 9px 0 !important;
        }
        html[data-cdm-codex-mode] [data-cds="Prose"] th {
          font-weight: 500 !important;
          color: var(--cds-text-secondary) !important;
        }
        html[data-cdm-codex-mode] [data-cds="Prose"] blockquote {
          border-left: 2px solid var(--cds-border-strong) !important;
          color: var(--cds-text-secondary) !important;
          padding-left: 12px !important;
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
          --df-group-font: 11.5px !important;
          --df-group-pt: 12px !important;
          --df-radius-pill: 8px !important;
        }
        html[data-cdm-codex-mode] .dframe-sidebar [data-group-name] {
          font-size: 11.5px !important;
          color: var(--cds-text-muted);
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

    // 10. Micro-chrome: Ultra-thin Scrollbars & Soft Popovers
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
          background: rgba(255, 255, 255, 0.15);
          border-radius: 9999px;
        }
        html[data-cdm-codex-mode="dark"] ::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.28);
        }
        html[data-cdm-codex-mode] [data-cds-popup],
        html[data-cdm-codex-mode] [role="menu"],
        html[data-cdm-codex-mode] [role="listbox"] {
          border-width: 1px !important;
          backdrop-filter: blur(12px) saturate(135%) !important;
          -webkit-backdrop-filter: blur(12px) saturate(135%) !important;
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

  window.__cdmCodexUiDebug = () => {
    const rootStyle = getComputedStyle(document.documentElement);
    const cdsRoot = document.querySelector(".cds-root");
    const cdsStyle = cdsRoot ? getComputedStyle(cdsRoot) : rootStyle;
    const userMsg = document.querySelector('[data-cds="UserMessage"]');
    const composer = document.querySelector('[data-cds-part="composer-card"], [data-testid="messages-compose-card"]');
    return {
      version: api.version,
      mode: currentMode,
      options: opts,
      computed: {
        sidebarBg: cdsStyle.getPropertyValue("--df-sidebar-bg").trim(),
        canvasBg: cdsStyle.getPropertyValue("--cds-page-bg").trim(),
        userBubbleVar: userMsg ? getComputedStyle(userMsg).getPropertyValue("--cds-bg-user-message").trim() : null,
        composerBg: composer ? getComputedStyle(composer).backgroundColor : null,
        composerRadius: composer ? getComputedStyle(composer).borderRadius : null,
        fontSans: cdsStyle.getPropertyValue("--cds-font-sans").trim(),
      },
      domCounts: {
        userMessages: document.querySelectorAll('[data-cds="UserMessage"]').length,
        composers: document.querySelectorAll('[data-cds-part="composer-card"], [data-testid="messages-compose-card"]').length,
        turnSteps: document.querySelectorAll('[data-cds="TurnStatusStep"]').length,
        fileDiffs: document.querySelectorAll('[data-cds="FileDiff"]').length,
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
