import { LOCAL_STORAGE_KEYS } from "./local-storage.js";

// Session-only mode (round 4, 28 Nov 2026 — Faz's call): anything a
// visitor changes on the site must not survive a refresh. The site
// comes back exactly as Faz made it: no saved files, no moved icons,
// no changed settings. Faz's own content is baked into the build and
// re-seeded fresh on every load, so nothing of his is lost.
//
// Three persistence surfaces, all reset here at boot (before anything
// reads them) or made in-memory:
//   1. The virtual C: drive — now an in-memory ZenFS backend (see
//      zenfs-init.js). Files saved in Notepad/Paint, moved icons,
//      desktop layout and StartUp shortcuts live only for the session.
//      Paint's own Save is a download to the visitor's device.
//   2. localStorage — theme, wallpaper, icon positions, screensaver,
//      sound scheme, solitaire/FreeCell options, Paint prefs, startup
//      apps, custom apps. Cleared below on every boot.
//   3. IndexedDB — the old ZenFS C: drive database ("zenfs") and the
//      removable-disk handles database ("removable-disks-db").
//      Deleted below on every boot, and removable-disk handles are no
//      longer saved at all (see removable-disk-persistence.js).
// No cookies are used anywhere on the site.

// localStorage keys the site (and its bundled apps) write. Anything
// not listed here is not ours — nothing else on this origin writes
// localStorage, so clearing exactly these keys is a full reset.
const EXTRA_KEYS = [
  "startup_apps", // startup-manager.js fallback list
  "freecell_options", // FreeCell options-manager.js
  // jsPaint (src/apps/paint/src/): canvas-size defaults and prefs.
  "width",
  "height",
  "jspaint language",
  "jspaint latest news seen",
  "jspaint confirmed overwrite capable",
  "jspaint theme",
  "jspaint disable seasonal theme",
  // jsPaint dev flags (set from the console only).
  "dev_theme_tool_icons",
  "dev_custom_zoom",
  "test_speech_recognition",
];

// Wipe every visitor-change key from localStorage. Runs at the very
// start of boot, before theme/startup/desktop code reads any of them.
export function clearVisitorState() {
  try {
    const keys = [...Object.values(LOCAL_STORAGE_KEYS), ...EXTRA_KEYS];
    for (const key of keys) {
      try {
        localStorage.removeItem(key);
      } catch (e) {
        // One bad key must not stop the rest.
      }
    }
  } catch (e) {
    console.warn("Session-only: could not clear localStorage:", e);
  }
}

// Delete the IndexedDB databases the old persistent mode left behind
// (returning visitors may still have them). Best-effort: a failure
// here changes nothing, because nothing reads them any more.
export async function deleteLegacyDatabases() {
  if (typeof indexedDB === "undefined" || !indexedDB.deleteDatabase) return;
  for (const name of ["zenfs", "removable-disks-db"]) {
    try {
      await new Promise((resolve) => {
        const req = indexedDB.deleteDatabase(name);
        req.onsuccess = () => resolve();
        req.onerror = () => resolve();
        req.onblocked = () => resolve();
      });
    } catch (e) {
      console.warn(`Session-only: could not delete IndexedDB "${name}":`, e);
    }
  }
}
