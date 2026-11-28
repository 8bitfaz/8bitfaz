
import { getAssociation } from '../../../system/directory.js';

/**
 * Common sorting logic for ZenExplorer
 */

export function sortFileInfos(fileInfos, sortBy, path, order = []) {
  const VIRTUAL_ORDER = [
    "My World",
    "Freelance Productions and Consultations",
    "Internet Explorer",
    "Recycle Bin",
  ];

  // Desktop order (Faz's spec, 28 Nov 2026): the grid fills down columns,
  // 6 rows per column on desktop and phone alike, so the full order is
  // pinned here. Column 1: My World, @food.i.cant.read, @8bitfaz, Games,
  // Winamp, Internet Explorer. Column 2: Partnerships, Freelance
  // Productions and Consultations, Contact Faz, Recycle Bin, Notepad,
  // Paint. The last four keep their previous relative order.
  const DESKTOP_ORDER = ["My World", "@food.i.cant.read", "@8bitfaz", "Games", "Winamp", "Internet Explorer", "Partnerships", "Freelance Productions and Consultations", "Contact Faz", "Recycle Bin", "Notepad", "Paint"];

  const getOrderIndex = (name) => {
    const index = order.indexOf(name);
    return index === -1 ? Infinity : index;
  };

  const sortFn = (a, b) => {
    // Desktop top order (applies to virtual items and real folders alike)
    if (path === "/Desktop" || path === "/C:/WINDOWS/Desktop") {
      // Shortcuts sort by their file name ("Winamp.lnk.json") but the order
      // list uses display names, so strip the suffix before matching.
      const stripLnk = (n) => n.replace(/\.lnk\.json$/i, "").replace(/\.lnk$/i, "");
      const dA = DESKTOP_ORDER.indexOf(stripLnk(a.name));
      const dB = DESKTOP_ORDER.indexOf(stripLnk(b.name));
      if (dA !== -1 || dB !== -1) {
        if (dA !== -1 && dB !== -1) return dA - dB;
        return dA !== -1 ? -1 : 1;
      }
    }

    // Special priority for specific virtual icons (regardless of sort method or order)
    const indexA = VIRTUAL_ORDER.indexOf(a.name);
    const indexB = VIRTUAL_ORDER.indexOf(b.name);
    const isSpecialA = indexA !== -1 && a.stat?.isVirtual;
    const isSpecialB = indexB !== -1 && b.stat?.isVirtual;

    if (isSpecialA || isSpecialB) {
      if (isSpecialA && isSpecialB) return indexA - indexB;
      return isSpecialA ? -1 : 1;
    }

    // Special sort for root: Drives before shell extensions
    if (path === "/" && order.length === 0) {
      const isDriveA = a.name.match(/^[A-Z]:$/i);
      const isDriveB = b.name.match(/^[A-Z]:$/i);
      if (isDriveA && !isDriveB) return -1;
      if (!isDriveA && isDriveB) return 1;
      // Faz's brand drives: Food I Can't Read first, 8bitfaz second.
      const brandOrder = ["Food I Can't Read (D:)", "8bitfaz (E:)"],
        brandA = brandOrder.indexOf(a.name),
        brandB = brandOrder.indexOf(b.name);
      if (brandA !== -1 && brandB !== -1) return brandA - brandB;
    }

    // Use order if provided
    if (order.length > 0) {
      const orderA = getOrderIndex(a.name);
      const orderB = getOrderIndex(b.name);
      if (orderA !== orderB) return orderA - orderB;
      return a.name.localeCompare(b.name);
    }

    // Folders first
    if (a.isDirectory && !b.isDirectory) return -1;
    if (!a.isDirectory && b.isDirectory) return 1;

    switch (sortBy) {
      case "size":
        return a.stat.size - b.stat.size || a.name.localeCompare(b.name);
      case "type":
        const associationA = getAssociation(a.name);
        const associationB = getAssociation(b.name);
        const typeA = a.isDirectory ? "" : (associationA ? (associationA.name || "") : "");
        const typeB = b.isDirectory ? "" : (associationB ? (associationB.name || "") : "");
        return typeA.localeCompare(typeB) || a.name.localeCompare(b.name);
      case "date":
        return (
          (a.stat.mtime?.getTime() || 0) - (b.stat.mtime?.getTime() || 0) ||
          a.name.localeCompare(b.name)
        );
      case "name":
      default:
        return a.name.localeCompare(b.name);
    }
  };

  return [...fileInfos].sort(sortFn);
}
