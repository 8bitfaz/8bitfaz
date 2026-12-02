import { ShowDialogWindow } from '../shared/components/dialog-window.js';
import { createTaskbarButton, createTrayIcon } from '../shell/taskbar/taskbar.js';
import { appManager } from './app-manager.js';

const openWindows = new Map();
export const openApps = new Map();

export class Application {
  constructor(config) {
    if (this.constructor === Application) {
      throw new TypeError(
        'Abstract class "Application" cannot be instantiated directly.',
      );
    }

    this.config = config; // Store the entire config object
    this.id = config.id;
    this.title = config.title;
    this.icon = config.icon;
    this.isSingleton = config.isSingleton !== false;
    this.hasTaskbarButton = config.hasTaskbarButton !== false;
    this.hasTray = config.hasTray === true;
    this.tray = config.tray;
    this.win = null;

    // Store window properties
    // Round 3: every window opens tall/portrait (phone-friendly, ~9:16).
    // Wide windows are narrowed to at most 420px and stretched tall
    // (capped to the viewport); small fixed windows keep their size.
    let width = config.width;
    let height = config.height;
    if (width && width > 420 && typeof window !== "undefined") {
      width = Math.min(width, 420, Math.max(280, window.innerWidth - 16));
      height = Math.min(
        Math.round((width * 16) / 9),
        Math.max(320, window.innerHeight - 48),
      );
    }
    this.width = width;
    this.height = height;
    this.resizable = config.resizable;
    this.minimizeButton = config.minimizeButton;
    this.maximizeButton = config.maximizeButton;
  }

  async launch(data = null) {
    let filePath = null;
    let windowIdOverride = null;
    let startMinimized = false;

    if (data) {
      if (typeof data === "string") {
        filePath = data;
      } else {
        // Handle both file objects and file path strings
        filePath = data.file || data.filePath || data;
        windowIdOverride = data.windowId;
        // Boot-time option: create the window already minimised so it
        // is never painted on screen before being restored (My World).
        startMinimized = data.startMinimized === true;
        if (startMinimized && !data.file && !data.filePath) {
          filePath = null;
        }
      }
    }

    const windowId = windowIdOverride || this._getWindowId(filePath);
    const instanceKey = this.isSingleton ? this.id : windowId;
    this.instanceKey = instanceKey;

    if (openApps.has(instanceKey)) {
      const existingApp = openApps.get(instanceKey);
      if (existingApp.win) {
        const $win = $(existingApp.win.element);
        if ($win.is(":visible")) {
          existingApp.win.focus();
        } else {
          existingApp.win.restore();
          setTimeout(() => existingApp.win.focus(), 0);
        }
      } else if (!existingApp.win && existingApp.isSingleton) {
        // It's a non-windowed singleton app, delegate to its own launch logic
        existingApp._onLaunch(filePath);
      }
      return;
    }

    this.win = await this._createWindow(filePath);

    if (this.win) {
      this._setupWindow(windowId, instanceKey);
      if (startMinimized) {
        // Hide before anything can paint: this runs in the same
        // microtask chain as window creation, so the window is in the
        // minimised state from its very first frame. Fail-open — if
        // hiding fails, the window simply stays visible.
        try {
          if (window.System?.minimizeWindowInstantly) {
            window.System.minimizeWindowInstantly(this.win.element);
          } else {
            this.win.element.style.display = "none";
          }
        } catch {
          this.win.element.style.display = "none";
        }
      }
      openWindows.set(windowId, this.win);
    }

    if (this.hasTray) {
      createTrayIcon(this);
    }

    await this._onLaunch(filePath);
    openApps.set(instanceKey, this);
    appManager.runningApps[instanceKey] = this;
  }

  _getWindowId(filePath) {
    const fileName = filePath?.name || filePath?.filename;
    if (filePath && typeof filePath === "object" && fileName) {
      return `${this.id}-${fileName}`;
    }
    return filePath && typeof filePath === "string"
      ? `${this.id}-${filePath}`
      : this.id;
  }

  _createWindow(filePath) {
    throw new Error("Application must implement the _createWindow() method.");
  }

  async _onLaunch(filePath) {
    // Optional hook for subclasses to implement for post-launch logic
  }

  _setupWindow(windowId, instanceKey) {
    this.win.element.id = windowId;
    this.win.element.dataset.appId = this.id;

    this.win.onClosed(() => {
      if (typeof this._onClose === "function") {
        this._onClose();
      }
      if (this.hasTaskbarButton) {
        const taskbarButton = document.querySelector(
          `.taskbar-button[for="${windowId}"]`,
        );
        if (taskbarButton) {
          taskbarButton.remove();
        }
      }
      openWindows.delete(windowId);
      appManager.closeApp(instanceKey);
    });

    if (this.hasTaskbarButton) {
      const taskbarButton = createTaskbarButton(
        windowId,
        this.icon,
        this.title,
      );
      this.win.element.classList.add("app-window");
      this.win.setMinimizeTarget(taskbarButton);
    }

    this.win.center();
    this.win.focus();
  }

  showProperties() {
    let text = `<b>${this.config.title}</b>`;
    if (this.config.description) {
      text += `<br><br>${this.config.description}`;
    }
    if (this.config.summary) {
      text += `<br><br>${this.config.summary}`;
    }

    ShowDialogWindow({
      title: `${this.config.title} Properties`,
      contentIconUrl: this.config.icon[32],
      text: text,
      buttons: [{ label: "OK", isDefault: true }],
    });
  }
}
