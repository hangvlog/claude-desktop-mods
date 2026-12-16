// Codex 部分风格 (codex-lite-ui): Lightweight, surgical Codex touches for Claude Desktop.
// Preserves 100% of Claude Desktop's native palette, typography, sidebar, header, and prose.
// Only touches three explicitly requested areas, each independently switchable:
//   1. User message bubble shape & background color (single-layer via native CDS variables)
//   2. Composer border-radius (optional unified card using Claude's own native surface tokens)
//   3. Left-shifting the main conversation stream & composer to leave breathing room on the right
function activate(api) {
  const s = api.settings || {};

  const opts = {
    enableUserBubble: s.enableUserBubble !== false,
    userBubbleAlign: String(s.userBubbleAlign || "right"),
    enableUserBubbleColor: s.enableUserBubbleColor !== false,
    userBubbleColorStyle: String(s.userBubbleColorStyle || "codex-blue"),
    userBubbleCustomColor: /^#[0-9A-Fa-f]{6}$/.test(String(s.userBubbleCustomColor || ""))
      ? String(s.userBubbleCustomColor)
      : "#173E76",
    userBubbleColorStrength: String(s.userBubbleColorStrength || "medium"),
    enableComposerStyle: s.enableComposerStyle !== false,
    composerRadius: Math.max(8, Math.min(28, Number(s.composerRadius) || 22)),
    composerBottomOffsetPx: Math.max(0, Math.min(64, s.composerBottomOffsetPx !== undefined ? Number(s.composerBottomOffsetPx) : 18)),
    composerTwoRow: s.composerTwoRow !== false,
    composerEditorMinHeightPx: Math.max(36, Math.min(140, Number(s.composerEditorMinHeightPx) || 48)),
    composerUnifyChin: s.composerUnifyChin !== false,
    composerBlueSend: s.composerBlueSend !== false,
    enableShiftLeft: s.enableShiftLeft !== false,
    shiftMode: String(s.shiftMode || "align-left"),
    chatMaxWidthPx: Math.max(680, Math.min(1200, Number(s.chatMaxWidthPx) || 880)),
    leftOffsetPx: Math.max(12, Math.min(160, Number(s.leftOffsetPx) || 36)),
    rightReservePx: Math.max(80, Math.min(520, Number(s.rightReservePx) || 300)),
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

    if (style === "codex-blue") {
      if (strength === "subtle") {
        return {
          lightBg: "#eef5fe",
          lightFg: "#0c274a",
          darkBg: "#15335e",
          darkFg: "#edf4fd",
        };
      }
      if (strength === "vivid") {
        return {
          lightBg: "#2861c7",
          lightFg: "#ffffff",
          darkBg: "#1f4f94",
          darkFg: "#ffffff",
        };
      }
      return {
        lightBg: "#e8f3fe",
        lightFg: "#0c274a",
        darkBg: "#173e76",
        darkFg: "#f6fafe",
      };
    }

    if (style === "codex-neutral") {
      if (strength === "subtle") {
        return {
          lightBg: "#f4f4f5",
          lightFg: "#1a1c1f",
          darkBg: "#262628",
          darkFg: "#e4e4e7",
        };
      }
      if (strength === "vivid") {
        return {
          lightBg: "#e7e8ec",
          lightFg: "#111318",
          darkBg: "#36373c",
          darkFg: "#ffffff",
        };
      }
      return {
        lightBg: "#efefef",
        lightFg: "#1a1c1f",
        darkBg: "#2f2f33",
        darkFg: "#ececef",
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
      const fg = relativeLuminance(r, g, b) > 0.42 ? "#111318" : "#f6fafe";
      return {
        lightBg: `rgb(${r}, ${g}, ${b})`,
        lightFg: fg,
        darkBg: `rgb(${r}, ${g}, ${b})`,
        darkFg: fg,
      };
    }

    const alphaLight = strength === "subtle" ? 0.09 : strength === "vivid" ? 0.22 : 0.14;
    const mixDark = strength === "subtle" ? 28 : strength === "vivid" ? 60 : 44;
    return {
      lightBg: `rgba(${r}, ${g}, ${b}, ${alphaLight})`,
      lightFg: "#1a1c1f",
      darkBg: `color-mix(in srgb, rgb(${r}, ${g}, ${b}) ${mixDark}%, var(--cds-surface-1, #1e1e1e))`,
      darkFg: "#f6fafe",
    };
  }

  function buildCss() {
    const parts = [];

    // 1. User Message Bubble Shape & Alignment (single-layer via native CDS variables)
    if (opts.enableUserBubble) {
      const isRight = opts.userBubbleAlign === "right";
      parts.push(`
        html[data-cdm-cxl-mode] [data-cds="UserMessage"] {
          --cds-message-bubble-radius: 18px !important;
          --cds-message-bubble-pad-x: 14px !important;
          --cds-message-bubble-pad-y: 8px !important;
          --cds-message-bubble-measure: ${isRight ? "min(456px, 82%)" : "min(640px, 100%)"} !important;
          align-items: ${isRight ? "flex-end" : "flex-start"} !important;
        }
        html[data-cdm-cxl-mode] [data-cds="UserMessage"] .cds-user-message-body {
          line-height: 1.44 !important;
        }
      `);
    }

    // 2. User Message Bubble Background Color (independent toggle, zero double-box)
    if (opts.enableUserBubbleColor) {
      const ub = resolveUserBubbleColors();
      parts.push(`
        html[data-cdm-cxl-mode="light"],
        html[data-cdm-cxl-mode="light"] .cds-root,
        html[data-cdm-cxl-mode="light"] [data-cds="UserMessage"] {
          --cds-bg-user-message: ${ub.lightBg} !important;
          --cdm-cxl-ub-fg: ${ub.lightFg};
        }
        html[data-cdm-cxl-mode="dark"],
        html[data-cdm-cxl-mode="dark"] .cds-root,
        html[data-cdm-cxl-mode="dark"] [data-cds="UserMessage"] {
          --cds-bg-user-message: ${ub.darkBg} !important;
          --cdm-cxl-ub-fg: ${ub.darkFg};
        }
        html[data-cdm-cxl-mode] [data-cds="UserMessage"] .cds-user-message-body {
          color: var(--cdm-cxl-ub-fg) !important;
        }
        html[data-cdm-cxl-mode] [data-cds="UserMessage"] .cds-user-message-body :not(pre) > code {
          background-color: color-mix(in srgb, currentColor 12%, transparent) !important;
          border: none !important;
          color: inherit !important;
        }
      `);
    }

    // 3. Composer Radius & Optional Unified Native Card (preserves Claude's native palette!)
    if (opts.enableComposerStyle) {
      const r = `${opts.composerRadius}px`;
      parts.push(`
        html[data-cdm-cxl-mode],
        html[data-cdm-cxl-mode] .cds-root {
          --cds-radius-composer: ${r} !important;
        }
      `);

      if (opts.composerUnifyChin) {
        const mergeActionsIntoChin = opts.composerTwoRow;
        parts.push(`
          html[data-cdm-cxl-mode] [data-cds="ChatComposer"]:has([data-cds="ChatComposerChin"]) {
            position: relative !important;
            background-color: var(--cds-surface-2, var(--cds-surface-popover)) !important;
            border: 1px solid var(--cds-border) !important;
            border-radius: ${r} !important;
            padding: ${mergeActionsIntoChin ? "10px 12px 0px 12px" : "8px 10px 6px 10px"} !important;
            box-shadow: var(--cds-shadow-sm) !important;
            transition: border-color 140ms ease !important;
          }
          html[data-cdm-cxl-mode] [data-cds="ChatComposer"]:has([data-cds="ChatComposerChin"]):has([data-cds="ChatComposerEditor"]:focus-within) {
            border-color: var(--cds-border-strong) !important;
          }
          html[data-cdm-cxl-mode] [data-cds="ChatComposer"]:has([data-cds="ChatComposerChin"]) [data-cds-part="composer-card"],
          html[data-cdm-cxl-mode] [data-cds="ChatComposer"]:has([data-cds="ChatComposerChin"]) [data-testid="messages-compose-card"] {
            background-color: transparent !important;
            border: none !important;
            box-shadow: none !important;
            outline: none !important;
            border-radius: calc(${r} - 6px) !important;
            ${mergeActionsIntoChin ? "position: static !important; overflow: visible !important; padding: 0 !important;" : "padding-bottom: 2px !important;"}
          }
          html[data-cdm-cxl-mode] [data-cds="ChatComposer"]:has([data-cds="ChatComposerChin"]) [data-cds="ChatComposerChin"] {
            background: transparent !important;
            border-top: 1px solid color-mix(in srgb, var(--cds-border) 45%, transparent) !important;
            margin-top: ${mergeActionsIntoChin ? "6px" : "2px"} !important;
            margin-bottom: 0 !important;
            margin-inline: 0 !important;
            clip-path: none !important;
            padding: ${mergeActionsIntoChin ? "6px 38px 6px 34px" : "5px 0px 1px 0px"} !important;
            box-sizing: border-box !important;
            ${mergeActionsIntoChin ? "min-height: 44px !important; display: flex !important; align-items: center !important;" : ""}
          }
          ${mergeActionsIntoChin ? `
          html[data-cdm-cxl-mode] [data-cds="ChatComposer"]:has([data-cds="ChatComposerChin"]) [data-cds="ChatComposerChin"] > div {
            width: 100% !important;
            min-width: 0 !important;
          }
          html[data-cdm-cxl-mode] [data-cds="ChatComposer"]:has([data-cds="ChatComposerChin"]) [data-cds="ChatComposerChin"] [data-touch-size] {
            margin-top: 0 !important;
            margin-bottom: 0 !important;
            padding-inline: 0 !important;
            min-height: 32px !important;
            height: 32px !important;
            align-items: center !important;
          }
          html[data-cdm-cxl-mode] [data-cds="ChatComposer"]:has([data-cds="ChatComposerChin"]) [data-cds="ChatComposerChin"] [data-touch-size] > div {
            align-self: center !important;
            align-items: center !important;
          }
          ` : ""}
          html[data-cdm-cxl-mode] [data-cds="ChatComposer"]:not(:has([data-cds="ChatComposerChin"])) [data-cds-part="composer-card"],
          html[data-cdm-cxl-mode] [data-cds="ChatComposer"]:not(:has([data-cds="ChatComposerChin"])) [data-testid="messages-compose-card"] {
            border-radius: ${r} !important;
          }
        `);
      } else {
        parts.push(`
          html[data-cdm-cxl-mode] [data-cds-part="composer-card"],
          html[data-cdm-cxl-mode] [data-testid="messages-compose-card"] {
            border-radius: ${r} !important;
          }
        `);
      }

      if (opts.composerTwoRow) {
        const minH = `${opts.composerEditorMinHeightPx}px`;
        if (opts.composerUnifyChin) {
          parts.push(`
            /* Active sessions with ChatComposerChin: collapse + and Send directly into
               the bottom chin toolbar row (true 2-row Codex composer, zero empty middle row) */
            html[data-cdm-cxl-mode] [data-cds="ChatComposer"]:has([data-cds="ChatComposerChin"]) [data-cds-part="composer-card"] [style*="--cmp-lead-w"] {
              position: static !important;
              overflow: visible !important;
              --cmp-lead-w: 0px !important;
              --cmp-trail-w: 0px !important;
              padding: 0 !important;
            }
            html[data-cdm-cxl-mode] [data-cds="ChatComposer"]:has([data-cds="ChatComposerChin"]) [data-cds-part="composer-card"] [style*="--cmp-lead-w"] > div:first-child {
              padding-inline-start: 2px !important;
              padding-inline-end: 2px !important;
              padding-bottom: 0 !important;
            }
            html[data-cdm-cxl-mode] [data-cds="ChatComposer"]:has([data-cds="ChatComposerChin"]) [data-cds="ChatComposerActions"] {
              display: contents !important;
            }
            html[data-cdm-cxl-mode] [data-cds="ChatComposer"]:has([data-cds="ChatComposerChin"]) [data-cds="ChatComposerActions"] > :first-child:not([data-cds-part="actions-trailing"]) {
              position: absolute !important;
              left: 10px !important;
              bottom: 6px !important;
              z-index: 3 !important;
              margin: 0 !important;
              padding: 0 !important;
              display: flex !important;
              align-items: center !important;
              justify-content: center !important;
              height: 32px !important;
            }
            html[data-cdm-cxl-mode] [data-cds="ChatComposer"]:has([data-cds="ChatComposerChin"]) [data-cds="ChatComposerActions"] > [data-cds-part="actions-trailing"] {
              position: absolute !important;
              right: 10px !important;
              bottom: 6px !important;
              z-index: 3 !important;
              margin: 0 !important;
              padding: 0 !important;
              display: flex !important;
              align-items: center !important;
              justify-content: center !important;
              height: 32px !important;
            }
            /* Landing / Chin-less composer fallback: reserve the bottom action row inside the
               editor wrapper (> div:first-child), never on [style*="--cmp-lead-w"] itself —
               otherwise multiline in-flow ChatComposerActions (+ / Send) float above a 34px void. */
            html[data-cdm-cxl-mode] [data-cds="ChatComposer"]:not(:has([data-cds="ChatComposerChin"])) [data-cds-part="composer-card"] [style*="--cmp-lead-w"] {
              --cmp-lead-w: 0px !important;
              --cmp-trail-w: 0px !important;
              padding: 0 !important;
            }
            html[data-cdm-cxl-mode] [data-cds="ChatComposer"]:not(:has([data-cds="ChatComposerChin"])) [data-cds-part="composer-card"] [style*="--cmp-lead-w"] > div:first-child {
              padding-inline-start: 4px !important;
              padding-inline-end: 4px !important;
              padding-top: 2px !important;
              padding-bottom: calc(var(--cds-h-control, 32px) + 6px) !important;
            }
            html[data-cdm-cxl-mode] [data-cds="ChatComposer"]:not(:has([data-cds="ChatComposerChin"])) [data-cds="ChatComposerActions"] {
              align-items: center !important;
            }
            html[data-cdm-cxl-mode] [data-cds="ChatComposer"] [data-cds="ChatComposerEditor"] {
              min-height: ${minH} !important;
            }
          `);
        } else {
          parts.push(`
            /* Standalone composer-card 2-tier layout */
            html[data-cdm-cxl-mode] [data-cds="ChatComposer"] [data-cds-part="composer-card"] [style*="--cmp-lead-w"] {
              --cmp-lead-w: 0px !important;
              --cmp-trail-w: 0px !important;
              padding: 0 !important;
            }
            html[data-cdm-cxl-mode] [data-cds="ChatComposer"] [data-cds-part="composer-card"] [style*="--cmp-lead-w"] > div:first-child {
              padding-inline-start: 4px !important;
              padding-inline-end: 4px !important;
              padding-top: 2px !important;
              padding-bottom: calc(var(--cds-h-control, 32px) + 6px) !important;
            }
            html[data-cdm-cxl-mode] [data-cds="ChatComposer"] [data-cds="ChatComposerActions"] {
              align-items: center !important;
            }
            html[data-cdm-cxl-mode] [data-cds="ChatComposer"] [data-cds="ChatComposerEditor"] {
              min-height: ${minH} !important;
            }
          `);
        }
      }

      if (opts.composerBottomOffsetPx > 0) {
        const lift = `${opts.composerBottomOffsetPx}px`;
        parts.push(`
          html[data-cdm-cxl-mode] [data-epitaxy-chat-column]:not(:has([data-code-composer-column="landing"])) {
            padding-bottom: ${lift} !important;
          }
          html[data-cdm-cxl-mode] [data-claude-chat-column] [data-composer-card-holder] {
            margin-bottom: ${lift} !important;
          }
        `);
      }

      if (opts.composerBlueSend) {
        parts.push(`
          html[data-cdm-cxl-mode] [data-cds="ChatComposerActions"] button[type="submit"],
          html[data-cdm-cxl-mode] [data-cds="ChatComposer"] button[type="submit"],
          html[data-cdm-cxl-mode] [data-cds="ChatComposer"] button[data-variant="brand"],
          html[data-cdm-cxl-mode] [data-cds="ChatComposer"] button[aria-label*="Send" i],
          html[data-cdm-cxl-mode] [data-cds="ChatComposer"] button[aria-label*="发送"],
          html[data-cdm-cxl-mode] [data-cds="ChatComposer"] button[data-testid*="send" i] {
            border-radius: 9999px !important;
          }
          html[data-cdm-cxl-mode="dark"] [data-cds="ChatComposerActions"] button[type="submit"]:not(:disabled),
          html[data-cdm-cxl-mode="dark"] [data-cds="ChatComposer"] button[type="submit"]:not(:disabled),
          html[data-cdm-cxl-mode="dark"] [data-cds="ChatComposer"] button[data-variant="brand"]:not(:disabled),
          html[data-cdm-cxl-mode="dark"] [data-cds="ChatComposer"] button[aria-label*="Send" i]:not(:disabled),
          html[data-cdm-cxl-mode="dark"] [data-cds="ChatComposer"] button[aria-label*="发送"]:not(:disabled) {
            background-color: #3c66bf !important;
            color: #ffffff !important;
            border-color: transparent !important;
          }
          html[data-cdm-cxl-mode="light"] [data-cds="ChatComposerActions"] button[type="submit"]:not(:disabled),
          html[data-cdm-cxl-mode="light"] [data-cds="ChatComposer"] button[type="submit"]:not(:disabled),
          html[data-cdm-cxl-mode="light"] [data-cds="ChatComposer"] button[data-variant="brand"]:not(:disabled),
          html[data-cdm-cxl-mode="light"] [data-cds="ChatComposer"] button[aria-label*="Send" i]:not(:disabled),
          html[data-cdm-cxl-mode="light"] [data-cds="ChatComposer"] button[aria-label*="发送"]:not(:disabled) {
            background-color: #2c67c5 !important;
            color: #ffffff !important;
            border-color: transparent !important;
          }
        `);
      }
    }

    // 4. Shift Main Conversation & Composer Left Together + Adjustable Column Width
    // CRITICAL:
    //  a) Never add padding-right to [data-autoscroll-container] or its ancestors,
    //     otherwise the native vertical scrollbar gets pulled away from the window's right edge!
    //  b) Never shift or widen the New Session landing page ([data-code-composer-column="landing"],
    //     [data-start-screen-slot], [data-quiet-greeting]), so "What's up next?" and its centered
    //     composer stay cleanly aligned in the center of the page!
    if (opts.enableShiftLeft) {
      const colW = `${opts.chatMaxWidthPx}px`;
      const activeRegionSel = `[data-epitaxy-transcript-region]:not(:has([data-start-screen-slot], [data-quiet-greeting]))`;
      const activeComposerColSel = `[data-epitaxy-chat-column]:not(:has([data-code-composer-column="landing"]))`;
      // Claude imperatively appends zero-width helper divs (including a 10,000,000px-tall
      // aria-hidden scroll-follower anchor on text selection and selection-band overlays)
      // directly under [data-autoscroll-container]. Giving those padding widens them from
      // 0px and expands scrollHeight to ~9,990,000px, so target only the content wrapper.
      const scrollContentSel = `[data-autoscroll-container] > div:first-child:not([aria-hidden="true"]):not([data-wheel-cover]):not(.epitaxy-selection-band-layer)`;

      parts.push(`
        @media (min-width: 960px) {
          html[data-cdm-cxl-mode] ${activeRegionSel},
          html[data-cdm-cxl-mode] ${activeRegionSel} [data-transcript-width],
          html[data-cdm-cxl-mode] ${activeComposerColSel},
          html[data-cdm-cxl-mode] [data-claude-chat-column] {
            --transcript-measure: ${colW} !important;
          }
          html[data-cdm-cxl-mode] .dframe-pane-host[data-split] ${activeRegionSel},
          html[data-cdm-cxl-mode] .dframe-pane-host[data-split] ${activeRegionSel} [data-transcript-width],
          html[data-cdm-cxl-mode] .dframe-pane-host[data-split] ${activeComposerColSel} {
            --transcript-measure: 768px !important;
          }
        }
      `);

      if (opts.shiftMode === "reserve-right") {
        const reservePx = opts.rightReservePx;
        parts.push(`
          @media (min-width: 960px) {
            html[data-cdm-cxl-mode] {
              --cdm-cxl-reserve: clamp(0px, calc(100vw - 880px), ${reservePx}px);
            }
            /* Shift transcript INSIDE [data-autoscroll-container] so scrollbar stays at right edge */
            html[data-cdm-cxl-mode] ${activeRegionSel} ${scrollContentSel} {
              padding-right: var(--cdm-cxl-reserve) !important;
              box-sizing: border-box !important;
            }
            /* Shift composer [data-epitaxy-chat-column] with the exact same left margin & width */
            html[data-cdm-cxl-mode] ${activeComposerColSel} {
              --cdm-cxl-avail: calc(100% - var(--cdm-cxl-reserve));
              --cdm-cxl-col-target: calc(var(--max-content-width, var(--transcript-measure, ${colW})) + var(--chat-column-gutter-start, 32px) + var(--chat-column-gutter-end, 32px));
              max-width: min(var(--cdm-cxl-avail), var(--cdm-cxl-col-target)) !important;
              margin-left: max(0px, calc((var(--cdm-cxl-avail) - min(var(--cdm-cxl-avail), var(--cdm-cxl-col-target))) / 2)) !important;
              margin-right: auto !important;
            }
            /* Regular Claude Chat tab fallback (also inside its scroll container) */
            html[data-cdm-cxl-mode] [data-claude-chat-column] ${scrollContentSel} {
              padding-right: var(--cdm-cxl-reserve) !important;
              box-sizing: border-box !important;
            }
            html[data-cdm-cxl-mode] .dframe-pane-host[data-split] {
              --cdm-cxl-reserve: 0px;
            }
          }
        `);
      } else {
        // Default: align-left — tighten excess left void, keep scrollbar pinned at far right edge,
        // and align both transcript rows and bottom composer to the exact same leftOffsetPx.
        const leftPx = `${opts.leftOffsetPx}px`;
        parts.push(`
          @media (min-width: 960px) {
            /* Transcript canvas INSIDE [data-autoscroll-container]: scrollbar stays at right: 0! */
            html[data-cdm-cxl-mode] ${activeRegionSel} ${scrollContentSel} {
              padding-left: ${leftPx} !important;
              box-sizing: border-box !important;
            }
            /* Zero out mx-auto centering on transcript column wrappers so nested ones never double-indent */
            html[data-cdm-cxl-mode] ${activeRegionSel} ${scrollContentSel} .mx-auto:not([data-cds="Prose"] *):not([data-cds="UserMessage"] *) {
              margin-left: 0 !important;
              margin-right: auto !important;
            }
            /* Bottom composer column: exact same left offset and exact same max-width as transcript */
            html[data-cdm-cxl-mode] ${activeComposerColSel} {
              margin-left: ${leftPx} !important;
              margin-right: auto !important;
              max-width: min(
                calc(100% - ${leftPx}),
                calc(var(--max-content-width, var(--transcript-measure, ${colW})) + var(--chat-column-gutter-start, 32px) + var(--chat-column-gutter-end, 32px))
              ) !important;
            }
            /* Regular Claude Chat tab */
            html[data-cdm-cxl-mode] [data-claude-chat-column] ${scrollContentSel} {
              padding-left: ${leftPx} !important;
              box-sizing: border-box !important;
            }
            html[data-cdm-cxl-mode] [data-claude-chat-column] ${scrollContentSel} .mx-auto:not([data-cds="Prose"] *):not([data-cds="UserMessage"] *) {
              margin-left: 0 !important;
              margin-right: auto !important;
            }
            /* Split pane safety: restore centered layout when side-by-side panes are open */
            html[data-cdm-cxl-mode] .dframe-pane-host[data-split] ${activeRegionSel} ${scrollContentSel},
            html[data-cdm-cxl-mode] .dframe-pane-host[data-split] [data-claude-chat-column] ${scrollContentSel} {
              padding-left: 0px !important;
            }
            html[data-cdm-cxl-mode] .dframe-pane-host[data-split] ${activeRegionSel} ${scrollContentSel} .mx-auto:not([data-cds="Prose"] *):not([data-cds="UserMessage"] *),
            html[data-cdm-cxl-mode] .dframe-pane-host[data-split] ${activeComposerColSel} {
              margin-left: auto !important;
              margin-right: auto !important;
            }
          }
        `);
      }
    }

    return parts.join("\n");
  }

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
    return "light";
  }

  let currentMode = "";
  function syncModeAttr() {
    const next = detectMode();
    if (next !== currentMode) {
      currentMode = next;
      document.documentElement.setAttribute("data-cdm-cxl-mode", next);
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

  window.__cdmCodexLiteDebug = () => {
    const userMsg = document.querySelector('[data-cds="UserMessage"]');
    const chatHost = document.querySelector('div:has(> [data-epitaxy-chat-column]), [data-claude-chat-column]');
    const transcriptRow = document.querySelector('[data-epitaxy-transcript-region] [role="feed"] > div');
    const composerCol = document.querySelector('[data-epitaxy-chat-column]');
    const composer = document.querySelector('[data-cds="ChatComposer"]');
    return {
      version: api.version,
      mode: currentMode,
      options: opts,
      computed: {
        userBubbleBg: userMsg ? getComputedStyle(userMsg).getPropertyValue("--cds-bg-user-message").trim() : null,
        chatHostPaddingRight: chatHost ? getComputedStyle(chatHost).paddingRight : null,
        transcriptLeft: transcriptRow ? Math.round(transcriptRow.getBoundingClientRect().left) : null,
        composerColLeft: composerCol ? Math.round(composerCol.getBoundingClientRect().left) : null,
        composerWidth: composer ? Math.round(composer.getBoundingClientRect().width) : null,
        composerRadius: composer ? getComputedStyle(composer).borderRadius : null,
      },
    };
  };

  api.onCleanup(() => {
    if (mq && mq.removeEventListener) mq.removeEventListener("change", onMqChange);
    document.documentElement.removeAttribute("data-cdm-cxl-mode");
    if (window.__cdmCodexLiteDebug) delete window.__cdmCodexLiteDebug;
  });
}
