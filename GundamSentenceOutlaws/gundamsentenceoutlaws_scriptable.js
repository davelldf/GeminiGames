// Variables used by Scriptable.
// These must be at the very top of the file. Do not edit.
// icon-color: deep-blue; icon-glyph: rocket;

/**
 * Gundam: Sentence Outlaws — iOS Scriptable Launcher
 *
 * Setup:
 * 1. Save `gundam_sentence_outlaws.html` into iCloud Drive → Scriptable/
 * 2. Import or paste this script into the Scriptable app and run it!
 */

const FILE_NAME = "gundam_sentence_outlaws.html";

async function main() {
  const fm = FileManager.iCloud();
  const dir = fm.documentsDirectory();
  const filePath = fm.joinPath(dir, FILE_NAME);

  if (!fm.fileExists(filePath)) {
    const alert = new Alert();
    alert.title = "Game File Not Found";
    alert.message = `Place "${FILE_NAME}" inside iCloud Drive → Scriptable/ and run this script again.`;
    alert.addAction("OK");
    await alert.presentAlert();
    return;
  }

  if (!fm.isFileDownloaded(filePath)) {
    await fm.downloadFileFromiCloud(filePath);
  }

  const wv = new WebView();

  // Native iOS TTS bridge so Mandarin audio plays reliably inside Scriptable WebView
  wv.shouldAllowRequest = (req) => {
    if (req.url && req.url.startsWith("gso-tts://speak")) {
      try {
        const q = req.url.split("text=")[1] || "";
        const text = decodeURIComponent(q).trim();
        if (text) Speech.speak(text);
      } catch (e) {}
      return false;
    }
    return true;
  };

  await wv.loadFile(filePath, null, true);
  await wv.evaluateJavaScript("window.__SCRIPTABLE_TTS__ = true;", false);
  await wv.present(true);
}

await main();
Script.complete();
