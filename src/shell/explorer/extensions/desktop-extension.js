import { fs } from "@zenfs/core";
import { ICONS } from '../../../config/icons.js';
import { VirtualStats } from './shell-manager.js';
import { getPathName, joinPath } from '../navigation/path-utils.js';
import { getAssociation } from '../../../system/directory.js';
import { launchApp } from '../../../system/app-manager.js';

/**
 * DesktopExtension - Shell extension for the Desktop folder
 */
export class DesktopExtension {
  constructor() {
    this.virtualPath = "/Desktop";
    this.realPath = "/C:/WINDOWS/Desktop";
    this.virtualItems = [
      {
        name: "My World",
        icon: ICONS.computer,
        target: "launch:about-faz",
        isDirectory: false,
      },
      {
        name: "Freelance Productions and Consultations",
        icon: ICONS.briefcase,
        target: "launch:freelance-work",
        isDirectory: false,
      },
      {
        name: "Internet Explorer",
        icon: ICONS["internet-explorer"],
        target: "launch:internet-explorer",
      },
      {
        name: "Recycle Bin",
        icon: ICONS.recycleBinEmpty,
        target: "/Recycle Bin",
        isDirectory: true,
      },
    ];
  }

  /**
   * Check if this extension handles the given path
   * @param {string} path
   * @returns {boolean}
   */
  handlesPath(path) {
    return path === this.virtualPath || path.startsWith(this.virtualPath + "/") ||
           path === this.realPath || path.startsWith(this.realPath + "/");
  }

  /**
   * Get virtual stats for a path
   * @param {string} path
   * @returns {Promise<VirtualStats>}
   */
  async stat(path) {
    if (path === this.virtualPath || path === this.realPath) {
      return new VirtualStats({ isDirectory: true });
    }

    // Handle virtual path children
    if (path.startsWith(this.virtualPath + "/")) {
      const parts = path.split("/").filter((p) => p);
      if (parts.length === 2) {
        const name = parts[1];
        const item = this.virtualItems.find((i) => i.name === name);
        if (item) {
          return new VirtualStats({
            isDirectory: item.isDirectory || false,
            isVirtual: true,
          });
        }
      }

      // Fallback to real filesystem for other items in virtual folder
      return fs.promises.stat(this.getRealPath(path));
    }

    // Fallback to real filesystem for real path items (ensures no virtual items)
    return fs.promises.stat(path);
  }

  /**
   * Read virtual directory contents
   * @param {string} path
   * @returns {Promise<string[]|null>}
   */
  async readdir(path) {
    // Virtual Desktop path merges virtual items and real files
    if (path === this.virtualPath) {
      const virtualNames = this.virtualItems.map((i) => i.name);
      try {
        const realNames = await fs.promises.readdir(this.realPath);
        // Use Set to avoid duplicates if a virtual item matches a real file
        return [...new Set([...virtualNames, ...realNames])];
      } catch (e) {
        return virtualNames;
      }
    }

    // Subfolders of the virtual desktop stay virtual
    if (path.startsWith(this.virtualPath + "/")) {
      return fs.promises.readdir(this.getRealPath(path));
    }

    // Returning null for the real path ensures virtual items are NOT shown there
    return null;
  }

  /**
   * Get custom icon object for a path
   * @param {string} path
   * @returns {Object|null}
   */
  getIconObj(path) {
    if (path === this.virtualPath || path === this.realPath) {
      return ICONS.desktop_old;
    }

    const name = getPathName(path);
    // Faz's @food.i.cant.read folder uses the real logo as its icon.
    if (name === "@food.i.cant.read") {
      return ICONS.ficrLogo;
    }
    // Faz's @8bitfaz folder uses his face as its icon.
    if (name === "@8bitfaz") {
      return ICONS.fazFace;
    }
    // The Games folder uses the grey Game Boy icon.
    if (name === "Games") {
      return ICONS.gamesFolder;
    }
    const item = this.virtualItems.find((i) => i.name === name);
    if (item) {
      // Return null for themed items to allow FileIconRenderer's dynamic icon logic to take over
      if (["Recycle Bin", "My World"].includes(name)) return null;
      return item.icon;
    }

    return null;
  }

  /**
   * Get the real filesystem path for a virtual desktop path
   * @param {string} path
   * @returns {string}
   */
  getRealPath(path) {
    if (path === this.virtualPath) {
      return this.realPath;
    }
    if (path.startsWith(this.virtualPath + "/")) {
      const parts = path.split("/").filter((p) => p);
      // parts = ["Desktop", "Item Name", ...]
      if (parts.length >= 2) {
        const itemName = parts[1];
        const item = this.virtualItems.find((i) => i.name === itemName);
        if (item && item.target && !item.target.startsWith("launch:")) {
          const subPath = parts.slice(2).join("/");
          return subPath ? joinPath(item.target, subPath) : item.target;
        }
      }
      const relativePath = path.substring(this.virtualPath.length);
      return joinPath(this.realPath, relativePath);
    }
    return path;
  }

  /**
   * Get custom icon for a path
   * @param {string} path
   * @param {number} size
   * @returns {string|null}
   */
  getIcon(path, size = 32) {
    const iconObj = this.getIconObj(path);
    return iconObj ? iconObj[size] : null;
  }

  /**
   * Handle opening a path
   * @param {string} path
   * @param {Object} app - ZenExplorerApp instance
   * @returns {Promise<boolean>}
   */
  async onOpen(path, app) {
    if (path === this.virtualPath) {
      app.navigateTo(this.virtualPath);
      return true;
    }

    const name = getPathName(path);

    // Round 3: the brand folders open their Instagram profiles in a new
    // tab instead of a folder window. Labels are the Instagram handles.
    const brandInstagram = {
      "@food.i.cant.read": "https://www.instagram.com/food.i.cant.read/",
      "@8bitfaz": "https://instagram.com/8bitfaz",
    };
    if (brandInstagram[name]) {
      window.open(brandInstagram[name], "_blank", "noopener");
      return true;
    }

    const item = this.virtualItems.find((i) => i.name === name);
    if (item) {
      if (item.target.startsWith("launch:")) {
        const appId = item.target.split(":")[1];
        launchApp(appId);
        return true;
      }
      app.navigateTo(item.target);
      return true;
    }

    // For real files opened from the virtual path, use the real path for the app
    if (path.startsWith(this.virtualPath + "/")) {
      const relativePath = path.substring(this.virtualPath.length);
      const realFullPath = joinPath(this.realPath, relativePath);

      const stats = await fs.promises.stat(realFullPath);
      if (!stats.isDirectory()) {
        if (name.endsWith(".lnk.json") || name.endsWith(".lnk")) return false; // Let the app handle shortcuts

        const association = getAssociation(name);
        if (association.appId) {
          launchApp(association.appId, realFullPath);
          return true;
        }
      }
    }

    return false;
  }
}
