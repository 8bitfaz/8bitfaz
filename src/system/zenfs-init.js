import { resolveMountConfig, InMemory, fs } from "@zenfs/core";
import { IndexedDB, WebAccess } from "@zenfs/dom";
import {
  migrateToZenFS,
  refreshPrograms,
  PINNED_PATH,
  START_MENU_PATH,
  FAVORITES_PATH,
} from "../shell/start-menu/start-menu-utils.js";
import { migrateShortcuts } from "./migrate-shortcuts.js";
import startMenuConfig from "../config/start-menu.js";
import { getStartupApps } from "./startup-manager.js";
import { apps } from "../config/apps.js";
import { existsAsync } from "./zenfs-utils.js";
import { wallpapers } from "../config/wallpapers.js";
import {
  getAllDiskHandles,
  removeDiskHandle,
} from "./removable-disk-persistence.js";
import { RemovableDiskManager } from "../shell/explorer/drives/removable-disk-manager.js";
import { DriveService } from "./drive-service.js";

let isInitialized = false;

export async function initFileSystem(onProgress) {
  if (isInitialized) return;

  try {
    if (onProgress) onProgress("Mounting root...");
    // / is mounted by default, but we can re-mount it if needed or just skip
    // For now, let's just ensure we have our mounts.
    // If / is already mounted, we might need to unmount it first to use manual mount.
    try {
      fs.umount("/");
    } catch (e) {
      // Root might not be unmountable or not mounted
    }
    const rootFs = await resolveMountConfig(InMemory);
    fs.mount("/", rootFs);

    if (onProgress) onProgress("Mounting C: drive...");
    const cDriveFs = await resolveMountConfig({
      backend: IndexedDB,
      name: "win98-c-drive",
    });
    // Ensure C: mount point exists in root
    if (!(await existsAsync("/C:"))) {
      await fs.promises.mkdir("/C:");
    }
    fs.mount("/C:", cDriveFs);

    if (onProgress) onProgress("Checking system folders...");
    // Ensure A: and E: drive directory exists in the root
    if (!(await existsAsync("/A:"))) {
      await fs.promises.mkdir("/A:");
    }
    if (!(await existsAsync("/E:"))) {
      await fs.promises.mkdir("/E:");
    }

    // Ensure WINDOWS directory exists on C: for persistence
    if (!(await existsAsync("/C:/WINDOWS"))) {
      await fs.promises.mkdir("/C:/WINDOWS");
    }

    const wallpaperDir = "/C:/WINDOWS";
    let wallpapersNeeded = false;
    for (const w of wallpapers.default) {
      if (!(await existsAsync(`${wallpaperDir}/${w.filename}`))) {
        wallpapersNeeded = true;
        break;
      }
    }

    if (wallpapersNeeded) {
      for (const w of wallpapers.default) {
        const path = `${wallpaperDir}/${w.filename}`;
        if (!(await existsAsync(path))) {
          if (onProgress) onProgress(`Loading wallpaper: ${w.filename}...`);
          try {
            const response = await fetch(w.src);
            const buffer = await response.arrayBuffer();
            await fs.promises.writeFile(path, new Uint8Array(buffer));
          } catch (e) {
            console.error(`Failed to load wallpaper ${w.filename}:`, e);
          }
        }
      }
    }

    // Ensure Program Files exists
    if (!(await existsAsync("/C:/Program Files"))) {
      await fs.promises.mkdir("/C:/Program Files");
    }

    // Ensure WINDOWS/Desktop directory exists for the Desktop shell extension
    if (!(await existsAsync("/C:/WINDOWS/Desktop"))) {
      await fs.promises.mkdir("/C:/WINDOWS/Desktop");
    }

    // Add default shortcuts to Desktop
    const defaultShortcuts = [
      { name: "Winamp.lnk.json", appId: "webamp" },
      { name: "Notepad.lnk.json", appId: "notepad" },
      { name: "Paint.lnk.json", appId: "paint" },
      // Faz's brand partnerships, in their own window.
      { name: "Partnerships.lnk.json", appId: "partnerships" },
      // Faz's email, front and centre on the desktop.
      { name: "Contact Faz.lnk.json", url: "mailto:hello@8bitfaz.com" },
    ];

    for (const shortcut of defaultShortcuts) {
      const lnkPath = `/C:/WINDOWS/Desktop/${shortcut.name}`;
      if (!(await existsAsync(lnkPath))) {
        const data =
          shortcut.appId !== undefined
            ? { type: "shortcut", appId: shortcut.appId }
            : { type: "shortcut", url: shortcut.url };
        await fs.promises.writeFile(lnkPath, JSON.stringify(data, null, 2));
      }
    }

    // Add Games folder to Desktop
    const gamesPath = "/C:/WINDOWS/Desktop/Games";
    if (!(await existsAsync(gamesPath))) {
      await fs.promises.mkdir(gamesPath);
    }

    const games = [
      { name: "Space Cadet Pinball.lnk.json", appId: "pinball" },
      { name: "Minesweeper.lnk.json", appId: "minesweeper" },
      { name: "Solitaire.lnk.json", appId: "solitaire" },
      { name: "Spider Solitaire.lnk.json", appId: "spider-solitaire" },
      { name: "FreeCell.lnk.json", appId: "freecell" },
      // Faz's Flash games (Ruffle). Keyboard-needed games say so in the title.
      { name: "Line Rider.lnk.json", appId: "flash-player", args: "games/line-rider.swf" },
      { name: "QWOP (Keyboard needed).lnk.json", appId: "flash-player", args: "games/qwop.swf" },
      { name: "Helicopter Game.lnk.json", appId: "flash-player", args: "games/helicopter-game.swf" },
      { name: "N (Keyboard needed).lnk.json", appId: "flash-player", args: "games/n.swf" },
      { name: "Bloons.lnk.json", appId: "flash-player", args: "games/bloons.swf" },
      { name: "Fancy Pants (Keyboard needed).lnk.json", appId: "flash-player", args: "games/fancy-pants-world-1.swf" },
    ];

    for (const game of games) {
      const lnkPath = `${gamesPath}/${game.name}`;
      if (!(await existsAsync(lnkPath))) {
        const data = { type: "shortcut", appId: game.appId };
        if (game.args) data.args = game.args;
        if (game.icon) data.icon = game.icon;
        await fs.promises.writeFile(lnkPath, JSON.stringify(data, null, 2));
      }
    }

    // Game credits — who made the Flash games in this folder.
    const creditsPath = `${gamesPath}/Game credits.txt`;
    if (!(await existsAsync(creditsPath))) {
      await fs.promises.writeFile(
        creditsPath,
        [
          "Flash games — credits",
          "",
          "Line Rider (2006) — Boštjan Čadež",
          "QWOP (2008) — Bennett Foddy",
          "Helicopter Game (2004)",
          "N, The Way of the Ninja (2004) — Metanet Software",
          "Bloons (2007) — Ninja Kiwi",
          "Fancy Pants Adventures: World 1 (2006) — Brad Borne",
          "",
          "The games run here with Ruffle, the open-source Flash Player emulator.",
        ].join("\n"),
      );
    }

    // Faz's brand folders on the Desktop. Each one opens its Instagram
    // profile in a new browser tab (see DesktopExtension.onOpen) — the
    // folders themselves hold no links any more. Labels are the Instagram
    // handles. The @food.i.cant.read folder shows his real logo as its
    // icon (see DesktopExtension.getIconObj).
    const brandFolders = [{ name: "@8bitfaz" }, { name: "@food.i.cant.read" }];

    for (const folder of brandFolders) {
      const folderPath = `/C:/WINDOWS/Desktop/${folder.name}`;
      if (!(await existsAsync(folderPath))) {
        await fs.promises.mkdir(folderPath);
      }
    }

    // Ensure the Freelance Productions and Consultations folder exists
    // on C: (renamed from My Documents). Its content lives in the
    // freelance-work app window; this folder holds any files of his.
    if (!(await existsAsync("/C:/Freelance Productions and Consultations"))) {
      await fs.promises.mkdir("/C:/Freelance Productions and Consultations");
    }

    // Ensure Games directory exists on C:
    if (!(await existsAsync("/C:/Games"))) {
      await fs.promises.mkdir("/C:/Games");
    }

    // Ensure Plus!/Themes directory exists
    if (!(await existsAsync("/C:/Program Files/Plus!"))) {
      await fs.promises.mkdir("/C:/Program Files/Plus!");
    }
    if (!(await existsAsync("/C:/Program Files/Plus!/Themes"))) {
      await fs.promises.mkdir("/C:/Program Files/Plus!/Themes");
    }

    if (onProgress) onProgress("Initializing Start Menu...");
    // Ensure PINNED_PATH exists (C:/WINDOWS/Start Menu)
    if (!(await existsAsync(PINNED_PATH))) {
      await fs.promises.mkdir(PINNED_PATH, { recursive: true });
    }

    // Ensure Windows Update shortcut exists in PINNED_PATH
    const updateLnkPath = `${PINNED_PATH}/Windows Update.lnk.json`;
    if (!(await existsAsync(updateLnkPath))) {
      await fs.promises.writeFile(
        updateLnkPath,
        JSON.stringify(
          {
            type: "shortcut",
            appId: "windows-update",
          },
          null,
          2,
        ),
      );
    }

    // Cleanup old About shortcut
    const aboutLnkPath = `${PINNED_PATH}/About.lnk.json`;
    if (await existsAsync(aboutLnkPath)) {
      try {
        await fs.promises.unlink(aboutLnkPath);
      } catch (e) {
        console.warn("Failed to remove old About shortcut:", e);
      }
    }

    if (!(await existsAsync(START_MENU_PATH))) {
      if (onProgress) onProgress("Populating Programs menu...");
      await refreshPrograms();

      // Migrate startup apps from localStorage to ZenFS
      const startupApps = await getStartupApps();
      if (startupApps.length > 0) {
        const startupPath = `${START_MENU_PATH}/StartUp`;
        if (!(await existsAsync(startupPath))) {
          await fs.promises.mkdir(startupPath, { recursive: true });
        }
        for (const appId of startupApps) {
          const app = apps.find((a) => a.id === appId);
          const label = app ? app.title : appId;
          const lnkPath = `${startupPath}/${label}.lnk.json`;
          if (!(await existsAsync(lnkPath))) {
            await fs.promises.writeFile(
              lnkPath,
              JSON.stringify(
                {
                  type: "shortcut",
                  appId: appId,
                },
                null,
                2,
              ),
            );
          }
        }
      }

      // Faz: the desktop sheep starts with the computer.
      const sheepStartupPath = `${START_MENU_PATH}/StartUp`;
      if (!(await existsAsync(sheepStartupPath))) {
        await fs.promises.mkdir(sheepStartupPath, { recursive: true });
      }
      const sheepLnkPath = `${sheepStartupPath}/eSheep.lnk.json`;
      if (!(await existsAsync(sheepLnkPath))) {
        await fs.promises.writeFile(
          sheepLnkPath,
          JSON.stringify(
            {
              type: "shortcut",
              appId: "esheep",
            },
            null,
            2,
          ),
        );
      }
    }

    // Round 3 one-time migration (flag file: /C:/.round3_migrated).
    // Cleans up the old desktop for returning visitors: drops the saved
    // desktop layout so the new icon order applies, removes the deleted
    // Themes / Videos / About shortcuts and the old Instagram links
    // inside the brand folders, and moves My Documents (or My Other Work)
    // into Freelance Productions and Consultations.
    if (!(await existsAsync("/C:/.round3_migrated"))) {
      const rmIfExists = async (path) => {
        try {
          if (await existsAsync(path)) await fs.promises.unlink(path);
        } catch (e) {
          console.warn(`Round 3 migration: could not remove ${path}:`, e);
        }
      };
      await rmIfExists("/C:/WINDOWS/Desktop.zen_layout.json");
      await rmIfExists("/C:/WINDOWS/Desktop/Desktop Themes.lnk.json");
      await rmIfExists("/C:/WINDOWS/Desktop/Videos.lnk.json");
      await rmIfExists("/C:/WINDOWS/Desktop/About 8bitfaz.lnk.json");
      for (const folder of ["8bitfaz", "Food I Can't Read"]) {
        await rmIfExists(`/C:/WINDOWS/Desktop/${folder}/Instagram.lnk.json`);
        await rmIfExists(`/C:/WINDOWS/Desktop/${folder}/TikTok.lnk.json`);
      }
      // Move the old My Documents folder (or My Other Work, if that
      // intermediate name was ever used) into Freelance Productions and
      // Consultations, if present.
      for (const oldFolder of ["/C:/My Documents", "/C:/My Other Work"]) {
        try {
          if (await existsAsync(oldFolder)) {
            if (!(await existsAsync("/C:/Freelance Productions and Consultations"))) {
              await fs.promises.mkdir("/C:/Freelance Productions and Consultations");
            }
            const children = await fs.promises.readdir(oldFolder);
            for (const child of children) {
              try {
                await fs.promises.rename(
                  `${oldFolder}/${child}`,
                  `/C:/Freelance Productions and Consultations/${child}`,
                );
              } catch (e) {
                console.warn(`Round 3 migration: could not move ${child}:`, e);
              }
            }
            try {
              await fs.promises.rmdir(oldFolder);
            } catch (e) {
              console.warn(`Round 3 migration: could not remove old ${oldFolder}:`, e);
            }
          }
        } catch (e) {
          console.warn(`Round 3 migration: ${oldFolder} move failed:`, e);
        }
      }
      try {
        await fs.promises.writeFile("/C:/.round3_migrated", "done");
      } catch (e) {
        console.warn("Round 3 migration: could not write flag file:", e);
      }
    }

    // Brand folder labels migration (flag file: /C:/.brand_labels_migrated).
    // The desktop brand folders were renamed to their Instagram handles
    // ("8bitfaz" -> "@8bitfaz", "Food I Can't Read" -> "@food.i.cant.read").
    // Returning visitors still have the old folder names in their saved
    // filesystem, so rename them in place (keeping any files inside).
    if (!(await existsAsync("/C:/.brand_labels_migrated"))) {
      const brandRenames = [
        ["/C:/WINDOWS/Desktop/8bitfaz", "/C:/WINDOWS/Desktop/@8bitfaz"],
        ["/C:/WINDOWS/Desktop/Food I Can't Read", "/C:/WINDOWS/Desktop/@food.i.cant.read"],
      ];
      for (const [oldPath, newPath] of brandRenames) {
        try {
          if ((await existsAsync(oldPath)) && !(await existsAsync(newPath))) {
            await fs.promises.rename(oldPath, newPath);
          }
        } catch (e) {
          console.warn(`Brand labels migration: could not rename ${oldPath}:`, e);
        }
      }
      try {
        await fs.promises.writeFile("/C:/.brand_labels_migrated", "done");
      } catch (e) {
        console.warn("Brand labels migration: could not write flag file:", e);
      }
    }

    // Sheep desktop icon removal (flag file: /C:/.sheep_icon_removed).
    // The eSheep pet still auto-starts (profiles.js startup list and the
    // StartUp folder shortcut are untouched), but the "sheep" desktop
    // icon is redundant, so remove the saved desktop shortcut for
    // returning visitors. New visitors never get it (dropped from the
    // default shortcuts above).
    if (!(await existsAsync("/C:/.sheep_icon_removed"))) {
      try {
        const sheepDesktopPath = "/C:/WINDOWS/Desktop/sheep.lnk.json";
        if (await existsAsync(sheepDesktopPath)) {
          await fs.promises.unlink(sheepDesktopPath);
        }
      } catch (e) {
        console.warn("Sheep icon removal: could not remove desktop shortcut:", e);
      }
      try {
        await fs.promises.writeFile("/C:/.sheep_icon_removed", "done");
      } catch (e) {
        console.warn("Sheep icon removal: could not write flag file:", e);
      }
    }

    if (!(await existsAsync("/C:/.shortcuts_migrated"))) {
      if (onProgress) onProgress("Migrating shortcuts...");
      await migrateShortcuts("/C:");
      await fs.promises.writeFile("/C:/.shortcuts_migrated", "done");
    }

    if (onProgress) onProgress("Initializing Favorites...");
    if (!(await existsAsync(FAVORITES_PATH))) {
      const favoritesConfig = startMenuConfig.find(
        (item) => item.label === "Favorites",
      );
      if (favoritesConfig && favoritesConfig.submenu) {
        await migrateToZenFS(favoritesConfig.submenu, FAVORITES_PATH);
      }
    }

    if (onProgress) onProgress("Restoring removable disks...");
    try {
      const savedHandles = await getAllDiskHandles();
      for (const [letter, handle] of Object.entries(savedHandles)) {
        const mountPoint = `/${letter}:`;
        try {
          if (!(await existsAsync(mountPoint))) {
            await fs.promises.mkdir(mountPoint);
          }
          const diskFs = await WebAccess.create({ handle });
          fs.mount(mountPoint, diskFs);

          // Accessibility check
          await fs.promises.readdir(mountPoint);

          RemovableDiskManager.mount(letter, handle.name);
          console.log(`Restored removable disk ${letter}: (${handle.name})`);
        } catch (e) {
          console.warn(`Failed to restore removable disk ${letter}:`, e);
          // Clean up if it failed to mount or is inaccessible
          try {
            if (mounts.has(mountPoint)) {
              fs.umount(mountPoint);
            }
          } catch (umountErr) {}

          try {
            if (await existsAsync(mountPoint)) {
              await fs.promises.rmdir(mountPoint);
            }
          } catch (rmdirErr) {}

          await removeDiskHandle(letter);
          RemovableDiskManager.unmount(letter);
        }
      }
    } catch (e) {
      console.error("Failed to load persisted removable disks:", e);
    }

    isInitialized = true;
    window.fs = fs; // Expose for debugging
    console.log("ZenFS initialized successfully.");
  } catch (error) {
    console.error("Failed to initialize ZenFS:", error);
    throw error;
  }
}
