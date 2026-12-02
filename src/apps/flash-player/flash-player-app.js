import { Application } from '../../system/application.js';
import { ICONS } from '../../config/icons.js';
import { ShowDialogWindow } from '../../shared/components/dialog-window.js';
import { ShowFilePicker } from "../../shared/utils/file-picker.js";
import { SPECIAL_FOLDER_PATHS } from "../../config/special-folders.js";
import "./flashplayer.css";
import { isZenFSPath, getZenFSFileAsBlob } from '../../system/zenfs-utils.js';

const GAME_TITLES = {
  "games/helicopter-game.swf": "Helicopter Game",
  "games/bloons.swf": "Bloons",
  "games/sushi-cat.swf": "Sushi Cat",
  "games/sugar-sugar.swf": "Sugar, Sugar",
  "games/red-remover.swf": "Red Remover",
  "games/snail-bob.swf": "Snail Bob",
  "games/monkey-go-happy.swf": "Monkey Go Happy",
  "games/escaping-the-prison.swf": "Escaping the Prison",
};

// Keep the loading overlay up for at least this long once shown, so a
// fast (cached) load doesn't produce a one-frame flash of it.
const MIN_LOADING_DISPLAY_MS = 250;

export class FlashPlayerApp extends Application {
  static config = {
    id: "flash-player",
    title: "Flash Player",
    icon: ICONS.flashPlayer, category: "Accessories/Entertainment",
    width: 550,
    height: 400,
    resizable: true,
    // Round 3: several games can be open at once, each in its own window.
    isSingleton: false,
  };

  constructor(config) {
    super(config);
    this.player = null;
    this._panicObserver = null;
    this._loadToken = 0;
    this._loadingShownAt = 0;
    this._loadingHideTimer = null;
  }

  _createWindow(filePath) {
    // Per-game window title.
    if (filePath && typeof filePath === "string" && GAME_TITLES[filePath]) {
      this.title = GAME_TITLES[filePath];
    }
    this.win = new $Window({
      title: this.title,
      outerWidth: this.width,
      outerHeight: this.height,
      resizable: this.resizable,
      icons: this.icon,
    });

    const menuBar = this._createMenuBar();
    this.win.setMenuBar(menuBar);

    const container = document.createElement("div");
    container.className = "flashplayer-container";
    container.appendChild(this._createLoadingOverlay());

    this.win.$content.append(container);

    return this.win;
  }

  _createLoadingOverlay() {
    const overlay = document.createElement("div");
    overlay.className = "flashplayer-loading-overlay";

    const inner = document.createElement("div");
    inner.className = "flashplayer-loading-inner";

    const text = document.createElement("div");
    text.className = "flashplayer-loading-text";

    const bar = document.createElement("div");
    bar.className = "flashplayer-progress";
    const blocks = document.createElement("div");
    blocks.className = "flashplayer-progress-blocks";
    bar.appendChild(blocks);

    inner.appendChild(text);
    inner.appendChild(bar);
    overlay.appendChild(inner);

    this.loadingOverlay = overlay;
    this.loadingText = text;
    this.loadingBar = bar;
    // Shown from the moment the window opens: a game window only opens
    // to load a game, and big SWFs take a while to arrive.
    this._showLoading();
    return overlay;
  }

  _showLoading() {
    if (!this.loadingOverlay) return;
    if (this._loadingHideTimer) {
      clearTimeout(this._loadingHideTimer);
      this._loadingHideTimer = null;
    }
    this._loadingShownAt = performance.now();
    this.loadingOverlay.style.display = "flex";
    this.loadingOverlay.style.cursor = "wait";
    this.loadingBar.style.display = "block";
    this.loadingText.textContent = "";
    this.loadingText.append("Loading, please wait");
    const dots = document.createElement("span");
    dots.className = "flashplayer-loading-dots";
    dots.innerHTML = "<span>.</span><span>.</span><span>.</span>";
    this.loadingText.appendChild(dots);
  }

  _hideLoading() {
    if (!this.loadingOverlay) return;
    const token = this._loadToken;
    const remaining =
      MIN_LOADING_DISPLAY_MS - (performance.now() - this._loadingShownAt);
    const doHide = () => {
      if (token !== this._loadToken) return; // a newer load has started
      this.loadingOverlay.style.display = "none";
    };
    if (remaining > 0) {
      if (this._loadingHideTimer) clearTimeout(this._loadingHideTimer);
      this._loadingHideTimer = setTimeout(doHide, remaining);
    } else {
      doHide();
    }
  }

  _showLoadingError() {
    if (!this.loadingOverlay) return;
    if (this._loadingHideTimer) {
      clearTimeout(this._loadingHideTimer);
      this._loadingHideTimer = null;
    }
    this.loadingOverlay.style.display = "flex";
    this.loadingOverlay.style.cursor = "default";
    this.loadingBar.style.display = "none";
    this.loadingText.textContent = "This game couldn't load. Please try again.";
  }

  _createMenuBar() {
    return new MenuBar({
      "&File": [
        {
          label: "&Open...",
          action: () => this.openFile(),
        },
        "MENU_DIVIDER",
        {
          label: "E&xit",
          action: () => this.win.close(),
        },
      ],
    });
  }

  async _onLaunch(data) {
    await this.waitForRuffle();
    window.RufflePlayer.config = {
      splashScreen: false,
      autoplay: "on",
    };
    if (data) {
      this.loadSwf(data);
    } else if (this.loadingOverlay) {
      // Launched without a game (e.g. from the Start menu): nothing is
      // loading, so don't leave the overlay up.
      this.loadingOverlay.style.display = "none";
    }
  }

  async openFile() {
    const path = await ShowFilePicker({
      initialPath: SPECIAL_FOLDER_PATHS["my-documents"],
      fileTypes: [
        { label: "Flash Movies (*.swf)", extensions: ["swf"] },
        { label: "All Files (*.*)", extensions: ["*"] },
      ],
    });

    if (path) {
      this.loadSwf(path);
    }
  }

  loadSwf(fileData) {
    if (!window.RufflePlayer) {
      ShowDialogWindow({
        title: "Error",
        text: "Ruffle Player is not available.",
        buttons: [{ label: "OK", isDefault: true }],
      });
      return;
    }

    const token = ++this._loadToken;
    this._showLoading();
    if (this._panicObserver) {
      this._panicObserver.disconnect();
      this._panicObserver = null;
    }

    // Clear previous player if it exists
    if (this.player) {
      this.player.remove();
    }

    const ruffle = window.RufflePlayer.newest();
    const player = ruffle.createPlayer();
    this.player = player;
    const container = this.win.element.querySelector(".flashplayer-container");
    container.appendChild(player);

    let settled = false;
    let panicObserver = null;
    const stopWatchingForPanic = () => {
      if (panicObserver) {
        panicObserver.disconnect();
        panicObserver = null;
      }
      if (this._panicObserver) this._panicObserver = null;
    };
    const onReady = () => {
      if (settled || token !== this._loadToken) return;
      settled = true;
      stopWatchingForPanic();
      this._hideLoading();
    };
    const handleError = (e) => {
      if (settled || token !== this._loadToken) return;
      settled = true;
      stopWatchingForPanic();
      console.error(`Ruffle failed to load the file: ${e}`);
      this._showLoadingError();
    };

    // Readiness: the vendored Ruffle dispatches "loadedmetadata" from
    // setMetadata() — the same moment it hides its own splash screen and
    // shows the movie — so that event is the "game is up" signal. The
    // load() promise is NOT a readiness signal (verified against this
    // build): it resolves before the metadata is set, and it even
    // resolves on a failed load. Below it is only watched for rejections
    // from the data-preparation paths (file/blob reading).
    player.addEventListener("loadedmetadata", onReady);
    const trackLoad = (result) => {
      if (result && typeof result.then === "function") {
        result.then(undefined, handleError);
      }
    };

    // Failure watch: when a load fails, Ruffle swallows the error and
    // shows its own "#panic" panel inside the player's shadow DOM (the
    // element appears, display:flex, with the error text). Watch for
    // that panel and surface the failure in the overlay instead, so the
    // visitor never sits on an endless "Loading" or a blank window.
    if (player.shadowRoot) {
      const panicVisible = () => {
        const panic = player.shadowRoot.querySelector("#panic");
        return !!panic && getComputedStyle(panic).display !== "none";
      };
      if (panicVisible()) {
        handleError(new Error("Ruffle could not load the file."));
      } else {
        panicObserver = new MutationObserver(() => {
          if (panicVisible()) {
            handleError(new Error("Ruffle could not load the file."));
          }
        });
        panicObserver.observe(player.shadowRoot, {
          childList: true,
          subtree: true,
          attributes: true,
        });
        this._panicObserver = panicObserver;
      }
    }

    if (typeof fileData === "string") {
      // It's a URL or path from launch data
      if (isZenFSPath(fileData)) {
        trackLoad(
          getZenFSFileAsBlob(fileData).then(async (blob) => {
            const arrayBuffer = await blob.arrayBuffer();
            return player.load({ data: arrayBuffer });
          })
        );
      } else {
        trackLoad(player.load(fileData));
      }
    } else if (fileData instanceof File) {
      // It's a File object from the file input
      const reader = new FileReader();
      reader.onload = (event) => {
        trackLoad(player.load({ data: event.target.result }));
      };
      reader.onerror = (e) => {
        console.error("FileReader error:", e);
        handleError(e);
      };
      reader.readAsArrayBuffer(fileData);
    } else if (typeof fileData === "object" && fileData.content) {
      // It's a briefcase file object with base64 content
      try {
        const byteString = atob(fileData.content.split(",")[1]);
        const arrayBuffer = new ArrayBuffer(byteString.length);
        const uint8Array = new Uint8Array(arrayBuffer);
        for (let i = 0; i < byteString.length; i++) {
          uint8Array[i] = byteString.charCodeAt(i);
        }
        trackLoad(player.load({ data: arrayBuffer }));
      } catch (e) {
        handleError(e);
      }
    } else if (typeof fileData === "object" && fileData.contentUrl) {
      // It's a virtual file object from Explorer
      trackLoad(player.load(fileData.contentUrl));
    } else {
      handleError("Invalid file data provided.");
    }
  }

  waitForRuffle() {
    return new Promise((resolve) => {
      if (window.RufflePlayer) {
        return resolve();
      }
      const interval = setInterval(() => {
        if (window.RufflePlayer) {
          clearInterval(interval);
          resolve();
        }
      }, 100);
    });
  }
}
