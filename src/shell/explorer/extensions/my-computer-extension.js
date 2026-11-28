import { ICONS } from '../../../config/icons.js';
import { VirtualStats } from './shell-manager.js';

/**
 * MyComputerExtension - Shell extension for My Computer ("/").
 *
 * Faz's computer has two drives, one per brand. Each drive opens that
 * brand's desktop folder (Instagram + TikTok shortcuts inside).
 * The raw floppy / hard-disk / CD-ROM mount points (A:, C:, E:) still
 * exist and stay reachable by typing their paths, but they are not
 * listed in the My Computer window — see DirectoryView.
 */
export class MyComputerExtension {
  constructor() {
    this.virtualPath = "/";
    this.virtualItems = [
      {
        name: "Food I Can't Read (D:)",
        icon: ICONS.drive,
        target: "/Desktop/@food.i.cant.read",
        isDirectory: true,
      },
      {
        name: "8bitfaz (E:)",
        icon: ICONS.drive,
        target: "/Desktop/@8bitfaz",
        isDirectory: true,
      },
    ];
  }

  handlesPath(path) {
    if (path === this.virtualPath) return true;
    return this.virtualItems.some((i) => `/${i.name}` === path);
  }

  async stat(path) {
    if (path === this.virtualPath) {
      return new VirtualStats({ isDirectory: true });
    }
    const item = this.virtualItems.find((i) => `/${i.name}` === path);
    if (item) {
      return new VirtualStats({ isDirectory: true, isVirtual: true });
    }
    return null;
  }

  async readdir(path) {
    if (path !== this.virtualPath) return null;
    return this.virtualItems.map((i) => i.name);
  }

  getIconObj(path) {
    if (path === this.virtualPath) return null;
    const item = this.virtualItems.find((i) => `/${i.name}` === path);
    return item ? item.icon : null;
  }

  getIcon(path, size = 32) {
    const iconObj = this.getIconObj(path);
    return iconObj ? iconObj[size] : null;
  }

  getRealPath(path) {
    const item = this.virtualItems.find((i) => `/${i.name}` === path);
    return item ? item.target : path;
  }

  getColumnValue(fullPath, columnKey) {
    const item = this.virtualItems.find((i) => `/${i.name}` === fullPath);
    if (item && columnKey === "type") return "Disk";
    return null;
  }

  async onOpen(path, app) {
    const item = this.virtualItems.find((i) => `/${i.name}` === path);
    if (item) {
      app.navigateTo(item.target);
      return true;
    }
    return false;
  }
}
