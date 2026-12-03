import { initDesktop } from "../shell/desktop/desktop.js";
import { getItem, LOCAL_STORAGE_KEYS } from "./local-storage.js";
import { registerCustomApp } from "./custom-app-manager.js";
import { taskbar } from "../shell/taskbar/taskbar.js";
import { ShowDialogWindow } from "../shared/components/dialog-window.js";
import { playSound } from "./sound-manager.js";
import { setTheme, getCurrentTheme, setColorScheme, loadThemesFromZenFS } from "./theme-manager.js";
import * as themeManager from "./theme-manager.js";
import * as cursorManager from "./cursor-manager.js";
import { profiles } from "../config/profiles.js";
import {
  hideBootScreen,
  startBootProcessStep,
  finalizeBootProcessStep,
  showSetupScreen,
  prepareBootScreen,
  getTerminal,
  writeBootError,
} from "./boot-screen.js";
import { preloadThemeAssets } from "./asset-preloader.js";
import { launchApp } from "./app-manager.js";
import { createMainUI } from "../shell/ui.js";
import { initColorModeManager } from "./color-mode-manager.js";
import screensaver from "./screensaver-utils.js";
import { initScreenManager } from "./screen-manager.js";
import { DOSShell } from "./dos-shell.js";
import { fs, mounts } from "@zenfs/core";
import { initFileSystem } from "./zenfs-init.js";
import { clearVisitorState, deleteLegacyDatabases } from "./session-only.js";
import { existsAsync } from "./zenfs-utils.js";
import { RecycleBinManager } from "../shell/explorer/file-operations/recycle-bin-manager.js";
import { appManager } from "./app-manager.js";
import { WindowManager } from "./window-manager.js";

export async function initializeOS() {
  // Session-only (round 4): wipe anything a previous visit changed
  // before any system reads it — localStorage settings first, then
  // the legacy IndexedDB databases. The C: drive itself is in-memory
  // now (see zenfs-init.js), so it starts fresh on every load.
  clearVisitorState();
  await deleteLegacyDatabases();

  const isMSDOSMode = window.location.hash === "#msdos";

  // Initialize Window Management System
  window.System = new WindowManager();

  const path = window.location.pathname;
  const profileName = path.startsWith("/win98-web/")
    ? path.substring("/win98-web/".length).split("/")[0]
    : "";

  window.activeProfile = null;
  const ignoredProfiles = ["", "index.html", "404.html"];
  if (profileName && !ignoredProfiles.includes(profileName)) {
    if (profiles[profileName]) {
      window.activeProfile = profiles[profileName];
      await setTheme(window.activeProfile.theme);
      await setColorScheme(window.activeProfile.colorScheme);
    } else {
      window.location.href =
        (import.meta.env.BASE_URL || "/win98-web/") + "404.html";
      return;
    }
  }

  let setupEntered = false;

  const handleKeyDown = (e) => {
    if (e.key === "F8" || e.key === "Delete") {
      setupEntered = true;
      showSetupScreen();
      window.removeEventListener("keydown", handleKeyDown);
    }
  };
  window.addEventListener("keydown", handleKeyDown);

  const executeBootStep = async (func) => {
    if (setupEntered) return;
    try {
      await func();
    } catch (error) {
      if (error.message === "Setup interrupted") {
        setupEntered = true;
        return;
      }
      console.error("Boot step failed:", error);
      writeBootError(error.message);
    }
  };

  const bootErrorHandler = (event) => {
    const message = event.error ? event.error.message : event.message;
    writeBootError(message);
  };

  const bootRejectionHandler = (event) => {
    const message = event.reason
      ? event.reason.message || event.reason
      : "Unhandled Rejection";
    writeBootError(message);
  };

  window.addEventListener("error", bootErrorHandler);
  window.addEventListener("unhandledrejection", bootRejectionHandler);

  try {
    let splashScreenVisible = false;
    let bootProcessFinished = false;
    let splashScreenTimer = null;

    const splashScreen = document.getElementById("splash-screen");
    // The splash (sky background with the flag baked in, plus the
    // "8bitfaz / Windows" pixel-font lockup) lives in index.html and
    // splash.css; no background image is set here any more.

    function showSplashScreen() {
      if (isMSDOSMode) return;
      if (splashScreen) {
        splashScreen.style.display = "block";
        splashScreenVisible = true;
        splashScreenTimer = setTimeout(async () => {
          if (bootProcessFinished) {
            await hideBootAndSplash();
          } else {
            hideSplashScreenOnly();
          }
        }, 2000);
      }
    }

    function hideSplashScreenOnly() {
      if (splashScreen) {
        splashScreen.style.display = "none";
      }
      splashScreenVisible = false;
    }

    async function hideBootAndSplash() {
      hideSplashScreenOnly();
      hideBootScreen();
      document.body.classList.remove("booting");
      document.getElementById("screen").classList.remove("boot-mode");
      playSound("WindowsLogon");
      document.dispatchEvent(new CustomEvent("desktop-ready-to-launch-apps"));
      // Faz: the About window is the first thing a visitor sees — who he
      // is, his photo, and his reels. (about-faz is a singleton, so this
      // is safe even if hideBootAndSplash runs twice.)
      // Faz (2 Dec 2026, corrected same evening): My World must NOT be
      // seen open first — the site lands on the desktop, then My World
      // pops up FROM minimised. So the app is launched with
      // startMinimized: the window is created already minimised (never
      // painted visible, no minimise animation to watch), and restored
      // a moment later. Fail-open: any hiccup leaves the window simply
      // open and visible, never stuck minimised or missing.
      (async () => {
        try {
          const app = await launchApp("about-faz", { startMinimized: true });
          const winEl = app?.win?.element;
          if (!winEl) return;
          setTimeout(() => {
            try {
              window.System.restoreWindow(winEl);
            } catch (e) {
              winEl.style.display = "";
            }
            // v15: the window was laid out while hidden (minimised
            // start). Once it pops up, fire one resize pass so every
            // app re-measures against its real, visible geometry.
            requestAnimationFrame(() => {
              window.dispatchEvent(new Event("resize"));
            });
            // Fail-open safety net: if the restore animation did not
            // leave the window visible, just show it outright.
            setTimeout(() => {
              try {
                if (winEl.isConnected && !$(winEl).is(":visible")) {
                  winEl.style.display = "";
                  winEl.isMinimized = false;
                  taskbar.updateTaskbarButton(winEl.id, true, false);
                }
              } catch (e) {
                /* nothing more to do */
              }
            }, 600);
          }, 900);
        } catch (e) {
          /* fail open: launch normally so My World still appears */
          launchApp("about-faz").catch(() => {});
        }
      })();

      // Stale tab after a redeploy (28 Nov 2026): if the page reloaded
      // itself because an app failed to launch from a tab left open
      // since the previous version (its hashed chunk was gone from the
      // server), re-open the app the visitor was launching.
      try {
        const pending = JSON.parse(
          window.sessionStorage.getItem("win98-relaunch-app") || "null",
        );
        if (pending?.appId) {
          window.sessionStorage.removeItem("win98-relaunch-app");
          launchApp(pending.appId, pending.data ?? null);
        }
      } catch {
        // Malformed pending launch or storage unavailable — ignore.
      }
    }

    async function handleBootCompletion() {
      bootProcessFinished = true;
      if (!splashScreenVisible) {
        await hideBootAndSplash();
      }
      // v15: once the webfonts land, run one re-measure pass — anything
      // laid out with fallback font metrics (windows opened during
      // boot, Notepad's padding math) settles to its final geometry.
      try {
        document.fonts?.ready.then(() => {
          window.dispatchEvent(new Event("resize"));
        });
      } catch {
        /* fonts API unavailable — nothing to do */
      }
      // v15: warm the app chunks + reel posters for the content
      // windows during idle time, so first opens paint complete
      // instead of trickling in over a phone connection. Best-effort:
      // any failure just means the open loads them the old way.
      const runIdle =
        window.requestIdleCallback ||
        ((cb) => setTimeout(() => cb(), 2500));
      runIdle(
        async () => {
          try {
            const { appRegistry } = await import("../config/app-registry.js");
            for (const id of [
              "about-faz",
              "partnerships",
              "freelance-work",
              "notepad",
            ]) {
              try {
                await appRegistry[id]?.importApp();
              } catch {
                /* one bad chunk must not stop the others */
              }
            }
            const { prefetchReelThumbs } = await import(
              "../shared/utils/instagram-embed.js"
            );
            prefetchReelThumbs();
          } catch {
            /* prefetch is an optimisation only */
          }
        },
        { timeout: 5000 },
      );
    }

    await executeBootStep(async () => {
      document.body.classList.add("booting");
      document.getElementById("screen").classList.add("boot-mode");
      document.getElementById("initial-boot-message").style.display = "none";
      document.getElementById("boot-screen-content").style.display = "flex";

      await prepareBootScreen();
    });

    function loadCustomApps() {
      const savedApps = getItem(LOCAL_STORAGE_KEYS.CUSTOM_APPS) || [];
      savedApps.forEach((appInfo) => {
        registerCustomApp(appInfo);
      });
    }

    await executeBootStep(async () => {
      let logElement = startBootProcessStep("Detecting mouse...");
      try {
        await new Promise((resolve) => setTimeout(resolve, 100));
        const hasMouse = window.matchMedia("(any-pointer: fine)").matches;
        finalizeBootProcessStep(logElement, hasMouse ? "OK" : "FAILED");
      } catch (e) {
        finalizeBootProcessStep(logElement, "FAILED", e);
      }
    });

    await executeBootStep(async () => {
      let logElement = startBootProcessStep("Detecting touch support...");
      try {
        await new Promise((resolve) => setTimeout(resolve, 100));
        const hasTouch =
          window.matchMedia("(any-pointer: coarse)").matches ||
          navigator.maxTouchPoints > 0;
        finalizeBootProcessStep(logElement, hasTouch ? "OK" : "FAILED");
      } catch (e) {
        finalizeBootProcessStep(logElement, "FAILED", e);
      }
    });

    await executeBootStep(async () => {
      let logElement = startBootProcessStep("Connecting to network...");
      try {
        await new Promise((resolve) => setTimeout(resolve, 200));
        finalizeBootProcessStep(logElement, navigator.onLine ? "OK" : "FAILED");
      } catch (e) {
        finalizeBootProcessStep(logElement, "FAILED", e);
      }
    });

    await executeBootStep(async () => {
      const baseMsg = "Initializing file system...";
      let logElement = startBootProcessStep(baseMsg);
      try {
        await initFileSystem((subStep) => {
          if (logElement && logElement.firstChild) {
            logElement.firstChild.nodeValue = `${baseMsg} ${subStep}`;
          }
        });
        if (logElement && logElement.firstChild) {
          logElement.firstChild.nodeValue = baseMsg;
        }
        finalizeBootProcessStep(logElement, "OK");
      } catch (e) {
        finalizeBootProcessStep(logElement, "FAILED", e);
      }
    });

    await executeBootStep(async () => {
      let logElement = startBootProcessStep("Loading system themes...");
      try {
        await loadThemesFromZenFS();

        const activeTheme = themeManager.getActiveTheme();
        if (activeTheme?.isZenFS && !activeTheme.colors) {
          await themeManager.parseZenFSTheme(activeTheme);
        }

        // Round 3: themes are removed — the site always runs the default
        // Windows 98 theme, even if a previous visit stored another one.
        // (setTheme("default") also clears any stored wallpaper, so the
        // desktop stays plain with no background image.)
        if (getCurrentTheme() !== "default") {
          await setTheme("default");
        }

        finalizeBootProcessStep(logElement, "OK");
      } catch (e) {
        finalizeBootProcessStep(logElement, "FAILED", e);
      }
    });

    await executeBootStep(async () => {
      let logElement = startBootProcessStep("Initializing Recycle Bin...");
      try {
        await RecycleBinManager.init();
        finalizeBootProcessStep(logElement, "OK");
      } catch (e) {
        finalizeBootProcessStep(logElement, "FAILED", e);
      }
    });

    await executeBootStep(async () => {
      const baseMsg = "Preloading default theme assets...";
      let logElement = startBootProcessStep(baseMsg);

      // Warm the theme cache in the background — the desktop must not
      // wait for every sound file to download before it appears.
      // Sounds still play on demand; this only pre-fills the cache.
      preloadThemeAssets("default").catch((e) =>
        console.warn("Background theme preload failed:", e),
      );
      if (logElement && logElement.firstChild) {
        logElement.firstChild.nodeValue = baseMsg;
      }
      finalizeBootProcessStep(logElement, "OK");
    });

    await executeBootStep(async () => {
      const currentTheme = getCurrentTheme();
      if (currentTheme !== "default") {
        const baseMsg = `Preloading ${currentTheme} theme assets...`;
        let logElement = startBootProcessStep(baseMsg);

        preloadThemeAssets(currentTheme).catch((e) =>
          console.warn("Background theme preload failed:", e),
        );
        if (logElement && logElement.firstChild) {
          logElement.firstChild.nodeValue = baseMsg;
        }
        finalizeBootProcessStep(logElement, "OK");
      }
    });

    await executeBootStep(async () => {
      let logElement = startBootProcessStep("Loading custom applications...");
      try {
        await new Promise((resolve) => setTimeout(resolve, 50));
        loadCustomApps();
        finalizeBootProcessStep(logElement, "OK");
      } catch (e) {
        finalizeBootProcessStep(logElement, "FAILED", e);
      }
    });

    // Round 3: no boot countdown — the splash shows briefly, then the
    // site goes straight to the desktop.

    if (!isMSDOSMode) {
      await executeBootStep(async () => {
        let logElement = startBootProcessStep("Creating main UI...");
        try {
          showSplashScreen();
          await new Promise((resolve) => setTimeout(resolve, 50));
          createMainUI();
          initColorModeManager(document.body);
          finalizeBootProcessStep(logElement, "OK");
        } catch (e) {
          finalizeBootProcessStep(logElement, "FAILED", e);
        }
      });
    }

    if (!isMSDOSMode) {
      await executeBootStep(async () => {
        let logElement = startBootProcessStep("Initializing taskbar...");
        try {
          await new Promise((resolve) => setTimeout(resolve, 50));
          taskbar.init();
          finalizeBootProcessStep(logElement, "OK");
        } catch (e) {
          finalizeBootProcessStep(logElement, "FAILED", e);
        }
      });

      await executeBootStep(async () => {
        let logElement = startBootProcessStep("Setting up desktop...");
        try {
          await new Promise((resolve) => setTimeout(resolve, 50));
          await initDesktop(window.activeProfile);
          document.dispatchEvent(new CustomEvent("desktop-refresh"));
          finalizeBootProcessStep(logElement, "OK");
        } catch (e) {
          finalizeBootProcessStep(logElement, "FAILED", e);
        }
      });
    }

    await executeBootStep(async () => {
      startBootProcessStep("azOS Ready!");
      await new Promise((resolve) => setTimeout(resolve, 50));
    });

    window.removeEventListener("keydown", handleKeyDown);

    if (isMSDOSMode) {
      const term = getTerminal();
      if (term) {
        term.write("\x1b[r"); // Reset scrolling region
        term.write("\x1b[2J\x1b[H"); // Clear screen and home
        const shell = new DOSShell(term, { isMSDOSMode: true });
        shell.init();
      }
      window.fs = fs;
      window.mounts = mounts;
      return;
    }

    await handleBootCompletion();

    window.ShowDialogWindow = ShowDialogWindow;
    window.playSound = playSound;
    window.setTheme = setTheme;
    window.System.themeManager = themeManager;
    window.System.cursorManager = cursorManager;
    window.fs = fs;
    window.mounts = mounts;
    window.RecycleBinManager = RecycleBinManager;
    window.System.launchApp = launchApp;
    window.System.appManager = appManager;
    console.log("azOS initialized");

    let inactivityTimer;

    function resetInactivityTimer() {
      clearTimeout(inactivityTimer);
      if (screensaver.active) {
        screensaver.hide();
      }

      // Faz (2 Dec 2026): screensaver kicks in after 1 minute idle
      // (30 seconds was too short, per Faz the same evening).
      const timeoutDuration =
        getItem(LOCAL_STORAGE_KEYS.SCREENSAVER_TIMEOUT) || 60 * 1000;

      inactivityTimer = setTimeout(() => {
        screensaver.show();
      }, timeoutDuration);
    }

    window.System.resetInactivityTimer = resetInactivityTimer;

    window.addEventListener("mousemove", resetInactivityTimer);
    window.addEventListener("mousedown", resetInactivityTimer);
    window.addEventListener("keydown", resetInactivityTimer);

    resetInactivityTimer();
    initScreenManager();
  } catch (error) {
    if (error.message !== "Setup interrupted") {
      console.error("An error occurred during boot:", error);
      writeBootError(error.message);
    }
  } finally {
    window.removeEventListener("error", bootErrorHandler);
    window.removeEventListener("unhandledrejection", bootRejectionHandler);
  }
}
