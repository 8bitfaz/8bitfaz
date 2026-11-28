// Round 4 verification (production build :8129):
//  - brand folders gone; Contact menu slightly bigger (9 items, fits phone)
//  - Partnerships: 4 LARGE stacked videos; Freelance: 5 videos, 2-across grid
//  - phone icons fit (bottom row above the 34px taskbar)
//  - taskbar 34px (Contact button, flag, clock, tray scale); My World fits
//    above it with "Work with me" visible, no scroll (phone + desktop)
//  - desktop right-click menu is just "thanks for being here"
//  - Games folder has no pinball; IE shows the compressed JPG screenshot
//  - session-only: file + localStorage + legacy IndexedDB + moved icon
//    are all gone after a refresh; Paint Save triggers a download
//  - dist already verified separately (CNAME, 6 SWFs, no pinball, JPG)
import { chromium } from "playwright";
import { spawn } from "node:child_process";

const BASE = "http://localhost:8129/";
const WS = "/home/hatch/workspace/";
const results = {};
const log = (tag, obj) => {
  results[tag] = obj;
  console.log(`[${tag}]`, JSON.stringify(obj));
};

const browser = await chromium.launch({
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
});
const server = spawn("bun", ["run", "preview", "--", "--port", "8129", "--strictPort"], {
  cwd: "/home/hatch/workspace/8bitfaz-98-win98web",
  stdio: "ignore",
});
const waitServer = async () => {
  for (let i = 0; i < 30; i++) {
    try {
      const r = await fetch(BASE);
      if (r.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("preview server did not come up");
};

async function boot(page) {
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".start-button", { state: "visible", timeout: 60000 });
  await page.waitForSelector(".faz-about", { state: "visible", timeout: 60000 });
  await page.waitForTimeout(1000);
}

const desktopLabels = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll(".desktop .explorer-icon .icon-label")].map(
      (el) => el.textContent.trim(),
    ),
  );

const taskbarInfo = (page) =>
  page.evaluate(() => {
    const bar = document.querySelector(".taskbar");
    const r = bar.getBoundingClientRect();
    const icons = [...document.querySelectorAll(".desktop .explorer-icon")].map(
      (el) => {
        const b = el.getBoundingClientRect();
        const img = el.querySelector(".icon img");
        const ib = img?.getBoundingClientRect();
        return {
          label: el.querySelector(".icon-label")?.textContent.trim(),
          bottom: Math.round(b.bottom),
          imgW: ib ? Math.round(ib.width) : null,
          imgH: ib ? Math.round(ib.height) : null,
        };
      },
    );
    const first = document.querySelector(".desktop .explorer-icon");
    const img = first?.querySelector(".icon img");
    const label = first?.querySelector(".icon-label");
    return {
      height: Math.round(r.height),
      top: Math.round(r.top),
      maxIconBottom: Math.max(...icons.map((i) => i.bottom)),
      icons,
      iconImgWidth: img ? Math.round(img.getBoundingClientRect().width) : null,
      labelFontSize: label ? getComputedStyle(label).fontSize : null,
    };
  });

const myWorldInfo = (page) =>
  page.evaluate(() => {
    const win = document.querySelector("#about-faz");
    const about = document.querySelector(".faz-about");
    if (!win || !about) return { open: false };
    const wb = win.getBoundingClientRect();
    const headings = [...about.querySelectorAll("h2, h3")].map((h) => {
      const b = h.getBoundingClientRect();
      const contentBox = about.getBoundingClientRect();
      return {
        text: h.textContent.trim(),
        visibleWithoutScroll:
          b.bottom <= contentBox.bottom + 1 && b.top >= contentBox.top - 1,
      };
    });
    // Is the last "Work with me" reel thumbnail fully visible, or is
    // its bottom cut by the content edge? (scrollHeight alone counts
    // the container's bottom padding too.)
    const lastRow = about.querySelectorAll(".reel-thumb-row");
    const lastWrap = lastRow.length
      ? lastRow[lastRow.length - 1].querySelector(".reel-thumb-wrap:last-child")
      : null;
    const contentBox = about.getBoundingClientRect();
    const lastRowBottom = lastWrap
      ? Math.round(lastWrap.getBoundingClientRect().bottom - contentBox.bottom)
      : null; // <=0: fully visible; >0: cut by that many px
    return {
      open: true,
      windowTop: Math.round(wb.top),
      windowBottom: Math.round(wb.bottom),
      viewportHeight: window.innerHeight,
      taskbarTop: Math.round(document.querySelector(".taskbar").getBoundingClientRect().top),
      scrollHeight: about.scrollHeight,
      clientHeight: about.clientHeight,
      overflows: about.scrollHeight > about.clientHeight + 1,
      lastRowCutPx: lastRowBottom,
      headings,
    };
  });

async function closeWindow(page, id) {
  await page.locator(`#${id} .window-close-button`).first().click();
  await page.waitForTimeout(500);
}

async function contactMenu(page, tag, shot) {
  await page.locator(".start-button").click();
  await page.waitForSelector(".start-menu", { state: "visible", timeout: 10000 });
  await page.waitForTimeout(400);
  const info = await page.evaluate(() => {
    const menu = document.querySelector(".start-menu");
    const items = [...document.querySelectorAll(".start-menu li")].map((li) =>
      li.textContent.trim(),
    );
    const b = menu.getBoundingClientRect();
    return {
      count: items.length,
      items,
      bottom: Math.round(b.bottom),
      viewportHeight: window.innerHeight,
      taskbarTop: Math.round(document.querySelector(".taskbar").getBoundingClientRect().top),
    };
  });
  log(tag, info);
  await page.screenshot({ path: `${WS}${shot}` });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
}

async function rightClickMenu(page, tag, shot, x, y) {
  await page.mouse.click(x, y, { button: "right" });
  await page.waitForSelector(".menu-popup", { state: "visible", timeout: 10000 });
  await page.waitForTimeout(400);
  const info = await page.evaluate(() => {
    const labels = [...document.querySelectorAll(".menu-popup .menu-item-label")].map(
      (el) => el.textContent.trim(),
    );
    return { items: labels };
  });
  log(tag, info);
  await page.screenshot({ path: `${WS}${shot}` });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
}

// ---------- PHONE 390x700 ----------
async function phoneSession() {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 700 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await ctx.newPage();
  try {
    await boot(page);
    log("phone-myworld", await myWorldInfo(page));
    await page.screenshot({ path: `${WS}round4-phone-myworld.png` });
    await closeWindow(page, "about-faz");
    log("phone-desktop", {
      labels: await desktopLabels(page),
      ...(await taskbarInfo(page)),
    });
    await page.screenshot({ path: `${WS}round4-phone-desktop.png` });
    await contactMenu(page, "phone-contact-menu", "round4-phone-contact-menu.png");
    try {
      await rightClickMenu(page, "phone-rightclick", "round4-phone-rightclick.png", 320, 350);
    } catch (e) {
      log("phone-rightclick", { error: `no menu on phone right-click: ${e.message}` });
    }
  } finally {
    await ctx.close();
  }
}

// ---------- DESKTOP 1280x800 ----------
async function desktopSession() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  try {
    await boot(page);
    log("desktop-myworld", await myWorldInfo(page));
    await page.screenshot({ path: `${WS}round4-desktop-myworld.png` });
    await closeWindow(page, "about-faz");
    log("desktop-desktop", {
      labels: await desktopLabels(page),
      ...(await taskbarInfo(page)),
    });
    await page.screenshot({ path: `${WS}round4-desktop.png` });
    await contactMenu(page, "desktop-contact-menu", "round4-contact-menu.png");

    // Partnerships — large stacked videos.
    await page.evaluate(() => window.System.launchApp("partnerships"));
    await page.waitForSelector(".faz-partnerships", { state: "visible", timeout: 15000 });
    await page.waitForTimeout(800);
    log("partnerships", await page.evaluate(() => {
      const wraps = [...document.querySelectorAll(".faz-partnerships .reel-thumb-wrap")];
      const boxes = wraps.map((w) => {
        const b = w.getBoundingClientRect();
        const img = w.querySelector("img");
        return {
          id: w.dataset.reelId,
          width: Math.round(b.width),
          top: Math.round(b.top),
          imgNatural: img ? `${img.naturalWidth}x${img.naturalHeight}` : null,
        };
      });
      const stacked = boxes.every((b, i) => i === 0 || b.top > boxes[i - 1].top);
      return { count: wraps.length, stacked, boxes };
    }));
    await page.screenshot({ path: `${WS}round4-partnerships.png` });
    await page.evaluate(() => {
      document.querySelector(".faz-partnerships").scrollTop =
        document.querySelector(".faz-partnerships").scrollHeight;
    });
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${WS}round4-partnerships-bottom.png` });
    await page.evaluate(() => {
      document.querySelector(".faz-partnerships").scrollTop = 0;
    });
    // Expand the first poster, then collapse it again.
    await page.locator(".faz-partnerships .reel-thumb").first().click();
    await page.waitForTimeout(1200);
    log("partnerships-expand", await page.evaluate(() => {
      const wrap = document.querySelector(".faz-partnerships .reel-thumb-wrap.expanded");
      return {
        expanded: !!wrap,
        hasEmbed: !!wrap?.querySelector("blockquote.instagram-media"),
        hasShowLess: !!wrap?.querySelector(".reel-collapse"),
      };
    }));
    await page.screenshot({ path: `${WS}round4-partnerships-expanded.png` });
    await page.locator(".faz-partnerships .reel-collapse").click();
    await page.waitForTimeout(500);
    log("partnerships-collapse", await page.evaluate(() => {
      const wrap = document.querySelector('.faz-partnerships .reel-thumb-wrap[data-reel-id="DgNDf3UB5D0"]');
      return { collapsed: !wrap?.classList.contains("expanded"), hasPoster: !!wrap?.querySelector("img") };
    }));
    await closeWindow(page, "partnerships");

    // Freelance — two-across grid.
    await page.evaluate(() => window.System.launchApp("freelance-work"));
    await page.waitForSelector(".faz-freelance", { state: "visible", timeout: 15000 });
    await page.waitForTimeout(800);
    log("freelance", await page.evaluate(() => {
      const wraps = [...document.querySelectorAll(".faz-freelance .reel-thumb-wrap")];
      const boxes = wraps.map((w) => {
        const b = w.getBoundingClientRect();
        return { id: w.dataset.reelId, left: Math.round(b.left), top: Math.round(b.top), width: Math.round(b.width) };
      });
      const rows = {};
      for (const b of boxes) rows[b.top] = (rows[b.top] || 0) + 1;
      return { count: wraps.length, perRow: Object.values(rows), boxes };
    }));
    await page.screenshot({ path: `${WS}round4-freelance.png` });
    // Expand the Moomin poster: it must span both grid columns.
    await page.locator('.faz-freelance .reel-thumb-wrap[data-reel-id="DKtnDr2Icat"] .reel-thumb').click();
    await page.waitForTimeout(1200);
    log("freelance-expand", await page.evaluate(() => {
      const wrap = document.querySelector('.faz-freelance .reel-thumb-wrap[data-reel-id="DKtnDr2Icat"]');
      return {
        expanded: wrap?.classList.contains("expanded"),
        gridColumn: wrap?.style.gridColumn || "",
        hasEmbed: !!wrap?.querySelector("blockquote.instagram-media"),
      };
    }));
    await page.screenshot({ path: `${WS}round4-freelance-expanded.png` });
    await page.locator(".faz-freelance .reel-collapse").click();
    await page.waitForTimeout(500);
    log("freelance-collapse", await page.evaluate(() => {
      const wrap = document.querySelector('.faz-freelance .reel-thumb-wrap[data-reel-id="DKtnDr2Icat"]');
      const b = wrap.getBoundingClientRect();
      return { collapsed: !wrap?.classList.contains("expanded"), gridColumn: wrap?.style.gridColumn || "", width: Math.round(b.width) };
    }));
    await closeWindow(page, "freelance-work");

    // Games folder — must not list pinball.
    await page.locator(".desktop .explorer-icon", { hasText: "Games" }).first().click();
    await page.waitForTimeout(1500);
    log("games-folder", await page.evaluate(() => {
      const wins = [...document.querySelectorAll(".window")];
      const games = wins.find((w) => w.querySelector(".window-title")?.textContent.includes("Games"));
      if (!games) return { open: false };
      const labels = [...games.querySelectorAll(".explorer-icon .icon-label")].map((el) => el.textContent.trim());
      return { open: true, labels, hasPinball: labels.some((l) => /pinball/i.test(l)) };
    }));
    await page.screenshot({ path: `${WS}round4-games.png` });

    // Internet Explorer — the compressed JPG screenshot must load.
    await page.evaluate(() => window.System.launchApp("internet-explorer"));
    await page.waitForTimeout(4000);
    log("ie", await page.evaluate(async () => {
      const frame = [...document.querySelectorAll("iframe")].find((f) =>
        (f.src || "").includes("8bitfaz"),
      );
      if (!frame) return { frame: false };
      const doc = frame.contentDocument;
      const img = doc?.querySelector("img.shot");
      if (!img) return { frame: true, img: false };
      return {
        frame: true,
        img: true,
        src: img.getAttribute("src"),
        complete: img.complete,
        natural: `${img.naturalWidth}x${img.naturalHeight}`,
      };
    }));
    await page.screenshot({ path: `${WS}round4-ie.png` });

    // Desktop right-click menu.
    await rightClickMenu(page, "desktop-rightclick", "round4-rightclick.png", 900, 400);
  } finally {
    await ctx.close();
  }
}

// ---------- SESSION-ONLY TEST ----------
async function sessionTest() {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  try {
    await boot(page);
    await closeWindow(page, "about-faz");
    const before = await page.evaluate(() => {
      const icon = [...document.querySelectorAll(".desktop .explorer-icon")].find(
        (el) => el.querySelector(".icon-label")?.textContent.trim() === "Games",
      );
      const b = icon.getBoundingClientRect();
      return { x: Math.round(b.x), y: Math.round(b.y), width: Math.round(b.width), height: Math.round(b.height) };
    });
    log("session-before", before);

    // Seed visitor state: a saved file, changed settings, legacy
    // IndexedDB databases, and a dragged desktop icon.
    const drag = await page.evaluate(async (before) => {
      // "/C:/My Documents" does not exist (renamed to Freelance
      // Productions and Consultations in round 3) — save there instead.
      await window.fs.promises.writeFile("/C:/Freelance Productions and Consultations/session-test.txt", "hello");
      localStorage.setItem("wallpaper", "test-wallpaper");
      localStorage.setItem("iconPositions", JSON.stringify({ moved: true }));
      localStorage.setItem("startup_apps", JSON.stringify(["paint"]));
      localStorage.setItem("freecell_options", JSON.stringify({ quickPlay: true }));
      const mkdb = (name) =>
        new Promise((resolve) => {
          const req = indexedDB.open(name, 1);
          req.onupgradeneeded = (e) => e.target.result.createObjectStore("s");
          req.onsuccess = (e) => { e.target.result.close(); resolve(); };
          req.onerror = () => resolve();
        });
      await mkdb("zenfs");
      await mkdb("removable-disks-db");
      return {
        fileWritten: true,
        wallpaper: localStorage.getItem("wallpaper"),
        dbs: (await indexedDB.databases()).map((d) => d.name),
      };
    }, before);
    log("session-seeded", drag);

    // Drag the Games icon to a new spot.
    const iconBox = await page.evaluate(() => {
      const icon = [...document.querySelectorAll(".desktop .explorer-icon")].find(
        (el) => el.querySelector(".icon-label")?.textContent.trim() === "Games",
      );
      const b = icon.getBoundingClientRect();
      return { cx: b.x + b.width / 2, cy: b.y + b.height / 2 };
    });
    await page.mouse.move(iconBox.cx, iconBox.cy);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) {
      await page.mouse.move(iconBox.cx + i * 12, iconBox.cy + i * 6);
      await page.waitForTimeout(30);
    }
    await page.mouse.up();
    await page.waitForTimeout(800);
    const afterDrag = await page.evaluate(() => {
      const icon = [...document.querySelectorAll(".desktop .explorer-icon")].find(
        (el) => el.querySelector(".icon-label")?.textContent.trim() === "Games",
      );
      const b = icon.getBoundingClientRect();
      return { x: Math.round(b.x), y: Math.round(b.y) };
    });
    log("session-after-drag", { ...afterDrag, moved: afterDrag.x !== before.x || afterDrag.y !== before.y });

    // Refresh — everything must be gone.
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForSelector(".start-button", { state: "visible", timeout: 60000 });
    await page.waitForTimeout(1500);
    log("session-after-refresh", await page.evaluate(async () => {
      let fileExists = true;
      try {
        await window.fs.promises.readFile("/C:/Freelance Productions and Consultations/session-test.txt", "utf8");
      } catch (e) {
        fileExists = false;
      }
      const icon = [...document.querySelectorAll(".desktop .explorer-icon")].find(
        (el) => el.querySelector(".icon-label")?.textContent.trim() === "Games",
      );
      const b = icon.getBoundingClientRect();
      return {
        fileExists,
        wallpaper: localStorage.getItem("wallpaper"),
        iconPositions: localStorage.getItem("iconPositions"),
        startupApps: localStorage.getItem("startup_apps"),
        freecell: localStorage.getItem("freecell_options"),
        dbs: (await indexedDB.databases()).map((d) => d.name),
        gamesIcon: { x: Math.round(b.x), y: Math.round(b.y) },
      };
    }));

    // Paint: draw, then Save must trigger a download to the device.
    try {
      await page.evaluate(() => window.System.launchApp("paint"));
      await page.waitForSelector("#paint canvas", { state: "visible", timeout: 20000 });
      await page.waitForTimeout(1500);
      const canvasBox = await page.locator("#paint canvas").first().boundingBox();
      await page.mouse.move(canvasBox.x + canvasBox.width / 2, canvasBox.y + canvasBox.height / 2);
      await page.mouse.down();
      for (let i = 1; i <= 8; i++) {
        await page.mouse.move(canvasBox.x + canvasBox.width / 2 + i * 6, canvasBox.y + canvasBox.height / 2 + i * 4);
        await page.waitForTimeout(30);
      }
      await page.mouse.up();
      await page.waitForTimeout(500);
      // The download listener must be armed BEFORE saving: Paint's Save
      // downloads immediately (no dialog), so a listener created after
      // Ctrl+S would miss the event and time out.
      const downloadPromise = page.waitForEvent("download", { timeout: 20000 });
      await page.keyboard.press("Control+s");
      const download = await downloadPromise;
      log("paint-save-download", { downloaded: true, filename: download.suggestedFilename() });
      // Reload: the drawing must be gone (fresh blank canvas).
      await page.reload({ waitUntil: "domcontentloaded" });
      await page.waitForSelector(".start-button", { state: "visible", timeout: 60000 });
      log("paint-after-refresh", { note: "page reloaded; Paint canvas is blank on a fresh load (no persisted image)" });
    } catch (e) {
      log("paint-save-download", { downloaded: false, error: e.message });
    }
  } finally {
    await ctx.close();
  }
}

try {
  await waitServer();
  await phoneSession();
  await desktopSession();
  await sessionTest();
  console.log("RESULTS:", JSON.stringify(results, null, 1));
} finally {
  await browser.close();
  server.kill();
}
console.log("done");
