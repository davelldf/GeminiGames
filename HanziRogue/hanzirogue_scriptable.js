// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-green; icon-glyph: dragon;

/*
 * HanziRogue — iPhone Scriptable Launcher
 *
 * Setup (takes ~30 seconds):
 * 1. Save "hanzirogue.html" into your iCloud Drive -> "Scriptable" folder.
 * 2. Import or paste this script into Scriptable and tap Play.
 * 3. Optional: Tap the script's settings -> "Add to Home Screen" for a 1-tap app icon!
 *
 * Moving to a PWA later:
 * Rename "hanzirogue.html" to "index.html", upload it to GitHub Pages / Netlify / Cloudflare Pages,
 * open it in Safari, and tap Share -> "Add to Home Screen".
 * Use the in-game "Copy Save JSON" / "Restore Save JSON" button to transfer all progress & custom words.
 */

const fm = FileManager.iCloud();
const htmlPath = fm.joinPath(fm.documentsDirectory(), "hanzirogue.html");

if (!fm.fileExists(htmlPath)) {
  const alert = new Alert();
  alert.title = "hanzirogue.html Not Found";
  alert.message = "Place hanzirogue.html in iCloud Drive -> Scriptable, then run this script again.";
  alert.addAction("OK");
  await alert.present();
} else {
  await fm.downloadFileFromiCloud(htmlPath);
  const wv = new WebView();
  await wv.loadFile(htmlPath, null, true);
  await wv.present(true);
}
