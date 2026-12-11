# AI Project Style Guide: Persistent iOS Header & Footer (HanziRogue Pattern)

Use this specification whenever building or updating standalone HTML/JS games and iOS Scriptable `WebView` apps in this repository (`davelldf/GeminiGames`).

## Quick Prompt Reference for AI Assistants

> Follow `HEADER_FOOTER_STYLE_GUIDE.md` in `davelldf/GeminiGames` for the persistent top header, bottom footer, compact battle/run HUD swap, and iOS Scriptable safe-area headroom (`54px` top, `26px` bottom).

---

## 1. Viewport & iOS Safe-Area Headroom

Always enable `viewport-fit=cover` so CSS `env(safe-area-inset-*)` works on notched / Dynamic Island iPhones:

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
```

Define top and bottom clearance variables with automatic Scriptable overrides (`54px` top to clear iOS's status bar + Scriptable WebView toolbar, `26px` bottom to clear the iPhone home indicator):

```css
body {
  --ios-top-clearance: env(safe-area-inset-top, 0px);
  --ios-bottom-clearance: env(safe-area-inset-bottom, 0px);
}

body.ios-scriptable {
  --ios-top-clearance: max(54px, env(safe-area-inset-top, 0px));
  --ios-bottom-clearance: max(26px, env(safe-area-inset-bottom, 0px));
}
```

### Auto-Detection on Load

Detect Scriptable automatically in the HTML app, and also support `?scriptable=1` for desktop testing:

```js
window.addEventListener('load', () => {
  const ua = navigator.userAgent || '';
  const isScriptable =
    /Scriptable/i.test(ua) ||
    (window.webkit && window.webkit.messageHandlers && /iPhone|iPad/i.test(ua)) ||
    location.search.includes('scriptable=1');
  if (isScriptable) {
    document.body.classList.add('ios-scriptable');
  }
});
```

In the companion Scriptable `.js` launcher, also force the class right after `await wv.loadHTML(html)` so safe-area padding is guaranteed across iOS updates:

```js
await wv.evaluateJavaScript(`document.body.classList.add('ios-scriptable');`);
```

---

## 2. Persistent Top Header (`.hr-header`)

### Visual & Layout Rules
- **Position:** `sticky top-0 z-30` with `padding-top: var(--ios-top-clearance)`.
- **Surface:** Frosted dark-slate glass (`rgba(15, 23, 42, 0.96)` to `0.88`, `backdrop-filter: blur(14px)`, `1px solid rgba(51, 65, 85, 0.85)` bottom border, soft drop shadow).
- **Single-line row:** Never wrap onto two lines on iPhone widths (`flex items-center justify-between gap-2 py-2.5 px-3 sm:px-5 max-w-6xl mx-auto`).
- **Left slot (Default / Menu / Idle):**
  - Compact 28x28px game emblem/icon
  - Short bold game title (`text-sm sm:text-base font-extrabold text-white truncate`)
  - Compact uppercase mode/status pill (`text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md`, e.g., `HSK` / `JLPT` / `READY` / `ALERT`)
- **Left slot (Active Run / Battle HUD Swap):**
  - During active battles, waves, or sorties, hide `#hdr-brand-bar` and show `#hdr-run-hud` in its place with a compact encounter/wave badge + concise matchup/progress summary.
- **Right slot:**
  - Primary currency pill (`rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-xs font-extrabold`, e.g., Jade, WP, Gold)
  - Circular 32x32px icon-only mute toggle (`🔊` / `🔇`)

### Reference CSS & HTML

```css
.hr-header {
  padding-top: var(--ios-top-clearance);
  background: linear-gradient(180deg, rgba(15, 23, 42, 0.96) 0%, rgba(15, 23, 42, 0.88) 100%);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-bottom: 1px solid rgba(51, 65, 85, 0.85);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.35);
}
```

```html
<header class="hr-header sticky top-0 z-30">
  <div class="max-w-6xl mx-auto px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2">
    <!-- Default Brand + Mode Badge -->
    <div id="hdr-brand-bar" class="flex items-center gap-2 min-w-0">
      <div class="w-7 h-7 rounded-full flex items-center justify-center shrink-0"><!-- Icon --></div>
      <h1 class="text-sm sm:text-base font-extrabold tracking-tight text-white leading-none truncate">Game Title</h1>
      <span id="hdr-mode-badge" class="px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-extrabold uppercase tracking-wider shrink-0">READY</span>
    </div>

    <!-- Compact Run / Battle HUD (replaces Brand Bar during active runs/battles) -->
    <div id="hdr-run-hud" class="hidden flex items-center gap-2 min-w-0">
      <span id="hdr-run-tag" class="px-2 py-0.5 rounded-md bg-rose-500/25 border border-rose-400/40 text-rose-200 text-[10px] font-extrabold uppercase tracking-wider shrink-0">WAVE 1</span>
      <span id="hdr-run-summary" class="text-xs sm:text-sm font-bold text-white truncate">Active Unit vs Enemy</span>
    </div>

    <!-- Currency Pill + Circular Mute Toggle -->
    <div class="flex items-center gap-1.5 sm:gap-2 shrink-0">
      <div class="flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-300 text-xs font-extrabold">
        <span>⚡</span>
        <span id="hdr-currency">0</span>
      </div>
      <button id="btn-sound" type="button" class="w-8 h-8 rounded-full bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 flex items-center justify-center transition" aria-label="Toggle Sound">🔊</button>
    </div>
  </div>
</header>
```

---

## 3. Persistent Bottom Footer (`.hr-footer`)

### Visual & Layout Rules
- **Position:** `fixed bottom-0 left-0 right-0 z-30` with `padding-bottom: var(--ios-bottom-clearance)`.
- **Main content clearance:** Give `<main>` extra bottom padding (`padding-bottom: calc(64px + var(--ios-bottom-clearance))`) so the footer never overlaps buttons or logs.
- **Surface:** Matches `.hr-header` frosted dark-slate glass with a subtle `1px solid rgba(51, 65, 85, 0.85)` top border.
- **Single-line row (`py-2 px-3 sm:px-5`):**
  - **Left:** Active character/unit/Pokemon name + level or key stat.
  - **Right:** Active game mode, language/difficulty tag, or compact status indicator.

### Reference CSS & HTML

```css
.hr-footer {
  padding-bottom: var(--ios-bottom-clearance);
  background: linear-gradient(0deg, rgba(15, 23, 42, 0.97) 0%, rgba(15, 23, 42, 0.88) 100%);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-top: 1px solid rgba(51, 65, 85, 0.85);
}

main {
  padding-bottom: calc(64px + var(--ios-bottom-clearance));
}
```

```html
<footer class="hr-footer fixed bottom-0 left-0 right-0 z-30">
  <div class="max-w-6xl mx-auto px-3 sm:px-5 py-2 flex items-center justify-between gap-2 text-xs">
    <div class="flex items-center gap-1.5 min-w-0">
      <span class="text-slate-400 shrink-0">Active:</span>
      <strong id="ftr-active-unit" class="text-white font-bold truncate">Pikachu • Lv. 5</strong>
    </div>
    <div class="flex items-center gap-2 shrink-0 text-[11px] text-slate-300 font-semibold">
      <span id="ftr-mode-label" class="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-sky-300">Standard</span>
    </div>
  </div>
</footer>
```

---

## 4. Compatibility Checklist for Future AI Builds

- [ ] `viewport-fit=cover` is present in `<meta name="viewport">`.
- [ ] `body.ios-scriptable` applies `max(54px, env(safe-area-inset-top, 0px))` on top and `max(26px, env(safe-area-inset-bottom, 0px))` on bottom.
- [ ] Top header stays on a single line at `375px` iPhone width (no wrapping or horizontal overflow).
- [ ] Top header swaps `#hdr-brand-bar` to `#hdr-run-hud` during active battles/runs.
- [ ] Bottom footer never obscures scrollable content (`main` includes bottom clearance).
- [ ] No HTML `<details>` tags are used anywhere (incompatible with iOS Markdown/WebView rendering).
