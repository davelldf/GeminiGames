// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: red; icon-glyph: walking;

/**
 * PokeWalker_Scriptable.js
 * ---------------------------------------------------------------------------
 * Companion iOS Scriptable Home Screen Widget + Interactive WebView Launcher
 * for pokewalker_modern.html.
 *
 * SETUP IN iCLOUD DRIVE -> Scriptable/:
 *   1. Place `pokewalker_modern.html` in iCloud Drive -> Scriptable/
 *   2. Place this script (`PokeWalker_Scriptable.js`) in Scriptable
 *   3. Create an Apple Shortcut that reads Apple Health "Steps" (Today) and
 *      saves `{"steps": <Steps>, "date": "<yyyy-MM-dd>"}` (or just the number)
 *      to iCloud Drive -> Scriptable/pokewalker_steps.json
 *   4. Add a Medium (recommended) or Small Scriptable Widget to your iOS Home
 *      Screen and select `PokeWalker_Scriptable`.
 */

const HTML_FILE = "pokewalker_modern.html";
const STATE_FILE = "pokewalker_state.json";
const STEPS_FILE = "pokewalker_steps.json";
const SPRITE_DIR = "pokewalker_sprites";

// Species names lookup for widget display (matches pokewalker_modern.html)
const SPECIES_NAMES = {
  1: "Bulbasaur", 2: "Ivysaur", 3: "Venusaur",
  4: "Charmander", 5: "Charmeleon", 6: "Charizard",
  7: "Squirtle", 8: "Wartortle", 9: "Blastoise",
  25: "Pikachu", 26: "Raichu",
  37: "Vulpix", 38: "Ninetales", 39: "Jigglypuff", 40: "Wigglytuff",
  58: "Growlithe", 59: "Arcanine", 60: "Poliwag", 61: "Poliwhirl", 62: "Poliwrath",
  63: "Abra", 64: "Kadabra", 65: "Alakazam",
  92: "Gastly", 93: "Haunter", 94: "Gengar",
  123: "Scyther", 129: "Magikarp", 130: "Gyarados", 131: "Lapras",
  133: "Eevee", 134: "Vaporeon", 135: "Jolteon", 136: "Flareon",
  143: "Snorlax", 147: "Dratini", 148: "Dragonair", 149: "Dragonite",
  155: "Cyndaquil", 156: "Quilava", 157: "Typhlosion",
  196: "Espeon", 197: "Umbreon", 212: "Scizor",
  280: "Ralts", 281: "Kirlia", 282: "Gardevoir",
  443: "Gible", 444: "Gabite", 445: "Garchomp",
  447: "Riolu", 448: "Lucario",
  470: "Leafeon", 471: "Glaceon",
  656: "Froakie", 657: "Frogadier", 658: "Greninja",
  700: "Sylveon", 722: "Rowlet", 723: "Dartrix", 724: "Decidueye", 778: "Mimikyu"
};

function getFileManager() {
  try {
    return FileManager.iCloud();
  } catch (_) {
    return FileManager.local();
  }
}

const fm = getFileManager();
const rootDir = fm.documentsDirectory();
const htmlPath = fm.joinPath(rootDir, HTML_FILE);
const statePath = fm.joinPath(rootDir, STATE_FILE);
const stepsPath = fm.joinPath(rootDir, STEPS_FILE);
const spriteDirPath = fm.joinPath(rootDir, SPRITE_DIR);

async function ensureDownloaded(path) {
  if (fm.fileExists(path) && fm.isFileStoredIniCloud(path) && !fm.isFileDownloaded(path)) {
    await fm.downloadFileFromiCloud(path);
  }
}

function getTodayDateString() {
  const df = new DateFormatter();
  df.dateFormat = "yyyy-MM-dd";
  return df.string(new Date());
}

function createInitialState() {
  const mkMon = (speciesId, uid) => ({
    uid,
    speciesId,
    level: 5,
    xp: 0,
    hp: 39,
    hunger: 15,
    happiness: 85,
    bonus: { hp: 0, atk: 0, def: 0, spd: 0 },
    knownFav: false,
    caughtAt: Date.now()
  });
  const p1 = mkMon(25, "pk_starter_pikachu");
  const p2 = mkMon(133, "pk_starter_eevee");
  return {
    version: 1,
    stepsToday: 0,
    totalSteps: 0,
    stepRemainder: 0,
    lastStepDate: getTodayDateString(),
    points: 45,
    activeUid: p1.uid,
    pcBox: [p1, p2],
    bag: {
      thunder_stone: 0, water_stone: 0, fire_stone: 0, leaf_stone: 0,
      ice_stone: 0, sun_stone: 0, moon_stone: 0, shiny_stone: 0,
      link_cable: 0, metal_coat: 0
    },
    logs: [{ t: "Init", msg: "Welcome! Pikachu & Eevee joined your PokéWalker." }]
  };
}

async function loadState() {
  if (fm.fileExists(statePath)) {
    await ensureDownloaded(statePath);
    try {
      const parsed = JSON.parse(fm.readString(statePath));
      if (parsed && Array.isArray(parsed.pcBox) && parsed.pcBox.length > 0) {
        return parsed;
      }
    } catch (_) {}
  }
  const fresh = createInitialState();
  saveState(fresh);
  return fresh;
}

function saveState(state) {
  fm.writeString(statePath, JSON.stringify(state));
}

/**
 * Reads Apple Health steps written by Shortcuts to pokewalker_steps.json
 * Supports either JSON `{"steps": 6420, "date": "2026-12-10"}` or plain number `6420`.
 * Converts 10,000 steps -> 100 WP (100 steps = 1 WP).
 */
async function syncHealthSteps(state) {
  if (!fm.fileExists(stepsPath)) return state;
  await ensureDownloaded(stepsPath);

  let raw = "";
  try {
    raw = fm.readString(stepsPath).trim();
  } catch (_) {
    return state;
  }
  if (!raw) return state;

  let healthSteps = 0;
  let stepDate = getTodayDateString();

  try {
    const parsed = JSON.parse(raw);
    if (typeof parsed === "number") {
      healthSteps = Math.floor(parsed);
    } else if (parsed && typeof parsed === "object") {
      healthSteps = Math.floor(Number(parsed.steps || parsed.count || 0));
      if (parsed.date) stepDate = String(parsed.date).slice(0, 10);
    }
  } catch (_) {
    const num = Number(raw.replace(/[^0-9.]/g, ""));
    if (!isNaN(num)) healthSteps = Math.floor(num);
  }

  // Daily rollover check
  if (state.lastStepDate && state.lastStepDate !== stepDate) {
    state.stepsToday = 0;
  }
  state.lastStepDate = stepDate;

  if (healthSteps > (state.stepsToday || 0)) {
    const delta = healthSteps - (state.stepsToday || 0);
    state.stepsToday = healthSteps;
    state.totalSteps = (state.totalSteps || 0) + delta;

    const pool = (state.stepRemainder || 0) + delta;
    const earnedWP = Math.floor(pool / 100); // 10,000 steps = 100 WP
    state.stepRemainder = pool % 100;

    if (earnedWP > 0) {
      state.points = (state.points || 0) + earnedWP;
      if (!Array.isArray(state.logs)) state.logs = [];
      const df = new DateFormatter();
      df.dateFormat = "HH:mm";
      state.logs.unshift({
        t: df.string(new Date()),
        msg: `👟 Apple Health sync: +${delta.toLocaleString()} steps (+${earnedWP} WP)`
      });
      if (state.logs.length > 35) state.logs.pop();
    }
    saveState(state);
  }
  return state;
}

async function getCachedSpriteImage(speciesId) {
  if (!fm.fileExists(spriteDirPath)) {
    fm.createDirectory(spriteDirPath, true);
  }
  const filePath = fm.joinPath(spriteDirPath, `${speciesId}.png`);
  if (fm.fileExists(filePath)) {
    await ensureDownloaded(filePath);
    const img = fm.readImage(filePath);
    if (img) return img;
  }
  try {
    const url = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${speciesId}.png`;
    const req = new Request(url);
    req.timeoutInterval = 8;
    const img = await req.loadImage();
    if (img) {
      fm.writeImage(filePath, img);
      return img;
    }
  } catch (_) {}
  return null;
}

function drawProgressBar(width, height, pct, fillHex, bgHex = "#334155") {
  const dc = new DrawContext();
  dc.size = new Size(width, height);
  dc.opaque = false;
  dc.respectScreenScale = true;

  const r = height / 2;
  const bgPath = new Path();
  bgPath.addRoundedRect(new Rect(0, 0, width, height), r, r);
  dc.addPath(bgPath);
  dc.setFillColor(new Color(bgHex));
  dc.fillPath();

  const clamped = Math.max(0, Math.min(1, pct));
  const fillW = Math.max(height, Math.round(width * clamped));
  if (clamped > 0) {
    const fillPath = new Path();
    fillPath.addRoundedRect(new Rect(0, 0, fillW, height), r, r);
    dc.addPath(fillPath);
    dc.setFillColor(new Color(fillHex));
    dc.fillPath();
  }
  return dc.getImage();
}

function buildDeepLinkUrl(action) {
  const base = URLScheme.forRunningScript();
  const sep = base.includes("?") ? "&" : "?";
  return `${base}${sep}action=${encodeURIComponent(action)}`;
}

async function buildWidget(state) {
  const mon = state.pcBox.find(p => p.uid === state.activeUid) || state.pcBox[0];
  const name = SPECIES_NAMES[mon.speciesId] || `#${mon.speciesId}`;
  const isDanger = mon.happiness <= 20 || mon.hunger >= 80;
  const spriteImg = await getCachedSpriteImage(mon.speciesId);

  const w = new ListWidget();
  w.setPadding(12, 14, 12, 14);
  const grad = new LinearGradient();
  grad.locations = [0, 1];
  grad.colors = [new Color("#0f172a"), new Color("#1e293b")];
  w.backgroundGradient = grad;
  w.url = URLScheme.forRunningScript();
  w.refreshAfterDate = new Date(Date.now() + 15 * 60 * 1000);

  const family = config.widgetFamily || "medium";

  // Top Header Row (HanziRogue-style compact bar)
  const hdr = w.addStack();
  hdr.centerAlignContent();
  const titleTxt = hdr.addText(`PokéWalker`);
  titleTxt.font = Font.boldSystemFont(12);
  titleTxt.textColor = Color.white();

  hdr.addSpacer(6);
  const statusPill = hdr.addStack();
  statusPill.setPadding(2, 6, 2, 6);
  statusPill.cornerRadius = 5;
  statusPill.backgroundColor = new Color(isDanger ? "#ef4444" : "#10b981", 0.25);
  const statusTxt = statusPill.addText(isDanger ? "ALERT" : "READY");
  statusTxt.font = Font.boldSystemFont(9);
  statusTxt.textColor = new Color(isDanger ? "#fca5a5" : "#6ee7b7");

  hdr.addSpacer();
  const wpPill = hdr.addStack();
  wpPill.setPadding(2, 7, 2, 7);
  wpPill.cornerRadius = 9;
  wpPill.backgroundColor = new Color("#f59e0b", 0.2);
  const wpTxt = wpPill.addText(`⚡ ${state.points} WP`);
  wpTxt.font = Font.boldSystemFont(10);
  wpTxt.textColor = new Color("#fcd34d");

  w.addSpacer(8);

  if (family === "small") {
    const mid = w.addStack();
    mid.centerAlignContent();
    if (spriteImg) {
      const imgEl = mid.addImage(spriteImg);
      imgEl.imageSize = new Size(52, 52);
    }
    mid.addSpacer(6);
    const col = mid.addStack();
    col.layoutVertically();
    const nm = col.addText(name);
    nm.font = Font.boldSystemFont(13);
    nm.textColor = Color.white();
    nm.lineLimit = 1;
    const lv = col.addText(`Lv.${mon.level}`);
    lv.font = Font.semiboldSystemFont(11);
    lv.textColor = new Color("#38bdf8");
    const st = col.addText(`👟 ${(state.stepsToday || 0).toLocaleString()}`);
    st.font = Font.mediumSystemFont(10);
    st.textColor = new Color("#cbd5e1");

    w.addSpacer(6);
    const barRow = w.addStack();
    barRow.addText(`🍖${mon.hunger}%`).font = Font.mediumSystemFont(10);
    barRow.addSpacer();
    barRow.addText(`😊${mon.happiness}%`).font = Font.mediumSystemFont(10);
    return w;
  }

  // Medium & Large Widget Body
  const body = w.addStack();
  body.centerAlignContent();

  // Left: Sprite box + Identity
  const spriteWrap = body.addStack();
  spriteWrap.size = new Size(64, 64);
  spriteWrap.cornerRadius = 14;
  spriteWrap.backgroundColor = new Color("#38bdf8", 0.14);
  spriteWrap.centerAlignContent();
  if (spriteImg) {
    const imgEl = spriteWrap.addImage(spriteImg);
    imgEl.imageSize = new Size(58, 58);
  } else {
    const ph = spriteWrap.addText("🔴");
    ph.font = Font.systemFont(26);
  }

  body.addSpacer(10);

  // Middle: Name, Level, Steps
  const infoCol = body.addStack();
  infoCol.layoutVertically();
  const nameRow = infoCol.addStack();
  nameRow.centerAlignContent();
  const nm = nameRow.addText(name);
  nm.font = Font.boldSystemFont(15);
  nm.textColor = Color.white();
  nm.lineLimit = 1;
  nameRow.addSpacer(5);
  const lv = nameRow.addText(`Lv.${mon.level}`);
  lv.font = Font.boldSystemFont(11);
  lv.textColor = new Color("#38bdf8");

  infoCol.addSpacer(3);
  const stepsTxt = infoCol.addText(`👟 ${(state.stepsToday || 0).toLocaleString()} / 10,000`);
  stepsTxt.font = Font.semiboldSystemFont(11);
  stepsTxt.textColor = new Color("#cbd5e1");

  infoCol.addSpacer(4);
  const stepBarImg = drawProgressBar(118, 6, (state.stepsToday || 0) / 10000, "#38bdf8");
  infoCol.addImage(stepBarImg).imageSize = new Size(118, 6);

  body.addSpacer();

  // Right: Hunger & Happiness Bars
  const vitalsCol = body.addStack();
  vitalsCol.layoutVertically();

  const hLabel = vitalsCol.addText(`🍖 Hunger ${mon.hunger}%`);
  hLabel.font = Font.semiboldSystemFont(10);
  hLabel.textColor = new Color(mon.hunger >= 80 ? "#fda4af" : "#fdba74");
  vitalsCol.addSpacer(2);
  vitalsCol.addImage(drawProgressBar(88, 6, mon.hunger / 100, mon.hunger >= 80 ? "#f43f5e" : "#fb923c")).imageSize = new Size(88, 6);

  vitalsCol.addSpacer(7);
  const hapLabel = vitalsCol.addText(`😊 Happy ${mon.happiness}%`);
  hapLabel.font = Font.semiboldSystemFont(10);
  hapLabel.textColor = new Color(mon.happiness <= 20 ? "#fda4af" : "#f9a8d4");
  vitalsCol.addSpacer(2);
  vitalsCol.addImage(drawProgressBar(88, 6, mon.happiness / 100, mon.happiness <= 20 ? "#f43f5e" : "#f472b6")).imageSize = new Size(88, 6);

  w.addSpacer(10);

  // Bottom Quick-Action Row (deep-links directly into actions!)
  const actionsRow = w.addStack();
  actionsRow.spacing = 6;
  const quickButtons = [
    { label: "🏋️ Train", action: "train", bg: "#334155" },
    { label: "🍱 Eat",   action: "eat",   bg: "#334155" },
    { label: "🫧 Bath",  action: "bath",  bg: "#334155" },
    { label: "🌿 Wild",  action: "wild",  bg: "#065f46" }
  ];

  for (const qb of quickButtons) {
    const pill = actionsRow.addStack();
    pill.setPadding(5, 8, 5, 8);
    pill.cornerRadius = 9;
    pill.backgroundColor = new Color(qb.bg, 0.85);
    pill.url = buildDeepLinkUrl(qb.action);
    const t = pill.addText(qb.label);
    t.font = Font.boldSystemFont(10);
    t.textColor = Color.white();
  }

  return w;
}

async function launchInteractiveWebView(state, deepLinkAction) {
  if (!fm.fileExists(htmlPath)) {
    const alert = new Alert();
    alert.title = "pokewalker_modern.html Not Found";
    alert.message = `Please copy ${HTML_FILE} into your iCloud Drive -> Scriptable/ folder, then run this script again.`;
    alert.addAction("OK");
    await alert.present();
    return;
  }

  await ensureDownloaded(htmlPath);
  const html = fm.readString(htmlPath);
  const wv = new WebView();

  // Persist state back to iCloud Drive whenever the HTML app saves
  let saving = false;
  wv.shouldAllowRequest = (req) => {
    if (req.url && req.url.startsWith("pokewalker://save")) {
      if (!saving) {
        saving = true;
        wv.evaluateJavaScript("JSON.stringify(window.POKEWALKER_BRIDGE ? window.POKEWALKER_BRIDGE.exportState() : null)")
          .then((jsonStr) => {
            if (jsonStr && jsonStr !== "null") {
              const parsed = JSON.parse(jsonStr);
              if (parsed && Array.isArray(parsed.pcBox) && parsed.pcBox.length > 0) {
                saveState(parsed);
              }
            }
          })
          .catch(() => {})
          .finally(() => { saving = false; });
      }
      return false;
    }
    return true;
  };

  await wv.loadHTML(html);

  // Hydrate iCloud state + activate HanziRogue-style iOS Scriptable top safe-area headroom
  const serialized = JSON.stringify(state);
  const actionStr = deepLinkAction ? JSON.stringify(String(deepLinkAction)) : "null";
  await wv.evaluateJavaScript(`
    window.__POKEWALKER_SCRIPTABLE__ = true;
    document.body.classList.add('ios-scriptable');
    if (window.POKEWALKER_BRIDGE) {
      window.POKEWALKER_BRIDGE.loadExternalState(${serialized});
      const act = ${actionStr};
      if (act) setTimeout(() => window.POKEWALKER_BRIDGE.handleDeepLink(act), 250);
    }
  `);

  await wv.present(true);

  // Final safety save when closing WebView
  try {
    const finalJson = await wv.evaluateJavaScript("JSON.stringify(window.POKEWALKER_BRIDGE ? window.POKEWALKER_BRIDGE.exportState() : null)");
    if (finalJson && finalJson !== "null") {
      const parsed = JSON.parse(finalJson);
      if (parsed && Array.isArray(parsed.pcBox) && parsed.pcBox.length > 0) {
        saveState(parsed);
      }
    }
  } catch (_) {}
}

// Entrypoint
async function main() {
  let state = await loadState();
  state = await syncHealthSteps(state);

  if (config.runsInWidget) {
    const widget = await buildWidget(state);
    Script.setWidget(widget);
  } else {
    const action = (args.queryParameters && args.queryParameters.action) || null;
    await launchInteractiveWebView(state, action);
  }
  Script.complete();
}

await main();
