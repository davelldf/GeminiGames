# PokéWalker Modern — iOS Setup Guide

Run **PokéWalker Modern** natively on your iPhone as an interactive **iOS Home Screen Widget** + full-screen **Scriptable WebView** synced with **Apple Health** steps via **Apple Shortcuts**.

## Prerequisites

- **Scriptable** (free iOS app) with iCloud Drive enabled
- **Apple Shortcuts** (built into iOS) with Apple Health read permission for Steps
- `pokewalker_modern.html` and `PokeWalker_Scriptable.js` from this repository

## File Layout (`iCloud Drive/Scriptable/`)

Copy the two project files into your iCloud Drive `Scriptable/` folder. The remaining files are created automatically at runtime.

| File / Folder | Source | Purpose |
| :--- | :--- | :--- |
| `pokewalker_modern.html` | Copy from repo | Standalone interactive game UI and combat/care engine |
| `PokeWalker_Scriptable.js` | Copy from repo | iOS Home Screen Widget renderer, WebView launcher, and step syncer |
| `pokewalker_state.json` | Auto-generated | Shared save file read by both the widget and the WebView |
| `pokewalker_steps.json` | Written by Shortcuts | Daily Apple Health step snapshot synced into Watt Points |
| `pokewalker_sprites/` | Auto-cached | Cached Pokémon pixel sprites for fast offline widget rendering |

## Step 1: Install the Files in Scriptable

1. Open the **Files** app on your iPhone and navigate to **iCloud Drive → `Scriptable/`**.
2. Copy `pokewalker_modern.html` and `PokeWalker_Scriptable.js` into that folder.
3. Open the **Scriptable** app and confirm **`PokeWalker_Scriptable`** appears in your script list.
4. Tap **`PokeWalker_Scriptable`** once to verify the full-screen WebView opens cleanly and creates `pokewalker_state.json`.

## Step 2: Add the iOS Home Screen Widget

1. Long-press an empty area on your iPhone Home Screen and tap **+** in the top-left corner.
2. Search for **Scriptable** and select a widget size:
   - **Medium (Recommended):** Shows your active Pokémon sprite, level, status badge (`READY` / `ALERT`), today's steps (`X / 10,000`), banked Watt Points (`WP`), Hunger/Happiness bars, and 4 quick-action deep-link buttons (**Train**, **Eat**, **Bath**, **Wild**).
   - **Small:** Compact view showing sprite, name, level, steps, WP, and Hunger/Happiness percentages.
3. Tap the new widget to edit its settings and set **Script** to **`PokeWalker_Scriptable`**.
4. Leave **When Interacting** set to **Run Script** (or **Open URL** if you prefer direct deep-link taps).

## Step 3: Sync Apple Health Steps with Apple Shortcuts

Because JavaScript inside Scriptable cannot read Apple Health directly, a lightweight 4-action Shortcut writes your daily step count to `pokewalker_steps.json`.

1. Open the **Shortcuts** app and tap **+** to create a new Shortcut named **`Sync PokéWalker Steps`**.
2. Add these 4 actions in order:
   1. **Find Health Samples**
      - Type: **Steps**
      - Start Date: **is today**
      - Group By: **Day**
   2. **Get Details of Health Sample**
      - Detail: **Value**
      - Input: **Health Samples** (from step 1)
   3. **Text**
      - Content:
        ```json
        {"steps": [Value], "date": "[Current Date]"}
        ```
      - Tap **Current Date** → set Date Format to **Custom** → `yyyy-MM-dd`.
      - *(Note: `PokeWalker_Scriptable.js` also accepts a plain number like `[Value]` without JSON if you prefer an even simpler Shortcut.)*
   4. **Save File**
      - Input: **Text** (from step 3)
      - **Ask Where to Save:** **Off**
      - Destination: **iCloud Drive → `Scriptable/`**
      - Subpath: `pokewalker_steps.json`
      - **Overwrite If File Exists:** **On**
3. Run the Shortcut once manually and grant **Apple Health → Steps** read access when prompted.

### Automate Step Syncing in the Background

In the **Shortcuts** app, open the **Automation** tab and add one or more **Personal Automations** set to **Run Immediately** (with **Notify When Run** turned off) that call **Run Shortcut → `Sync PokéWalker Steps`**:

- **Time of Day:** e.g., 10:00 AM, 2:00 PM, 6:00 PM, and 10:00 PM daily.
- **App Trigger (Optional):** Run whenever you close an app you open frequently (such as Messages, Safari, or Fitness) so your steps stay fresh all day.

## How Syncing & Point Banking Works

- **Conversion rate:** `10,000 steps = 100 WP` (`100 steps = 1 WP`). Partial step remainders (`0–99`) carry over cleanly across syncs.
- **Daily rollover:** When `date` in `pokewalker_steps.json` advances to a new day, `stepsToday` resets to `0` while keeping your `totalSteps`, step remainder, and banked `WP`.
- **Two-way WebView save:** Every action inside `pokewalker_modern.html` triggers `pokewalker://save`, which `PokeWalker_Scriptable.js` intercepts to write the latest state immediately back to `pokewalker_state.json` so your Home Screen Widget stays up to date.
- **No passive decay:** Hunger and Happiness never decrease over time—they only change from active actions (**Train**, **Eat**, **Bath**, and **Wild/Trainer Encounters**).

## JavaScript Bridge Reference (`window.POKEWALKER_BRIDGE`)

| Method | Description |
| :--- | :--- |
| `syncSteps(steps, dateStr)` | Syncs today's step count and banks `+1 WP` per 100 new steps |
| `loadExternalState(stateObj)` | Hydrates `pokewalker_state.json` from iCloud Drive into the WebView |
| `exportState()` | Returns the full current state object for persistence |
| `handleDeepLink(action)` | Jumps straight into `train`, `eat`, `bath`, `wild`, `trainer`, `box`, or `shop` |
| `getWidgetSnapshot()` | Returns compact active Pokémon, step, WP, and care metrics for widget display |

## Troubleshooting

- **Widget shows old stats:** Swipe down or open and close the widget once; iOS throttles automatic widget refreshes to roughly every 15 minutes.
- **Steps not increasing:** Open **Files → iCloud Drive → `Scriptable/pokewalker_steps.json`** and confirm the Shortcut is writing today's step count and `yyyy-MM-dd` date.
- **Backup or move your save:** Open the **Widget & Sim** tab inside the app and tap **Export** to copy your raw save JSON, or back up `pokewalker_state.json` directly from iCloud Drive.
