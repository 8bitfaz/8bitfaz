// Final round-4 probes (production build :8129):
//  A. Moved-icon reset: seed a moved Games position into the desktop
//     layout file (+ localStorage iconPositions), show it applies live,
//     reload, and confirm the icon is back at its default spot and the
//     layout file is gone. (A UI drag can't move icons while
//     auto-arrange is on — that's the designed behaviour — so the
//     moved state is seeded the way a drag would save it.)
//  B. Paint Save: draw, Ctrl+S, expect a download event to the
//     visitor's device (not a write into the site), and no new file
//     on the virtual C: drive.
import { chromium } from "playwright";
import { spawn } from "node:child_process";

const BASE = "http://localhost:8129/";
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
const log = (tag, obj) => console.log(`[${tag}]`, JSON.stringify(obj));

const gamesBox = (page) =>
  page.evaluate(() => {
    const icon = [...document.querySelectorAll(".desktop .explorer-icon")].find(
      (el) => el.querySelector(".icon-label")?.textContent.trim() === "Games",
    );
    const b = icon.getBoundingClientRect();
    return { x: Math.round(b.x), y: Math.round(b.y) };
  });

try {
  await waitServer();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".start-button", { state: "visible", timeout: 60000 });
  await page.waitForSelector(".faz-about", { state: "visible", timeout: 60000 });
  await page.waitForTimeout(1000);
  await page.locator("#about-faz .window-close-button").first().click();
  await page.waitForTimeout(500);

  // --- A. moved-icon reset ---
  const def = await gamesBox(page);
  log("icon-default", def);
  await page.evaluate(async () => {
    await window.fs.promises.writeFile(
      "/C:/WINDOWS/Desktop.zen_layout.json",
      JSON.stringify({ autoArrange: false, sortBy: null, positions: { Games: { x: 500, y: 500 } }, order: [] }, null, 2),
    );
    localStorage.setItem("iconPositions", JSON.stringify({ Games: { x: 500, y: 500 } }));
    document.dispatchEvent(new CustomEvent("layout-change", { detail: { path: "/Desktop" } }));
    document.dispatchEvent(new CustomEvent("desktop-refresh"));
  });
  await page.waitForTimeout(1000);
  const moved = await gamesBox(page);
  log("icon-after-seed", { ...moved, applied: moved.x !== def.x || moved.y !== def.y });
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.waitForSelector(".start-button", { state: "visible", timeout: 60000 });
  await page.waitForTimeout(1500);
  log("icon-after-refresh", {
    ...(await gamesBox(page)),
    backAtDefault: JSON.stringify(await gamesBox(page)) === JSON.stringify(def),
    ...(await page.evaluate(async () => {
      let layoutExists = true;
      try {
        await window.fs.promises.readFile("/C:/WINDOWS/Desktop.zen_layout.json", "utf8");
      } catch {
        layoutExists = false;
      }
      return { layoutFileExists: layoutExists, iconPositions: localStorage.getItem("iconPositions") };
    })),
  });

  // --- B. Paint Save downloads ---
  const beforeFiles = await page.evaluate(async () => {
    const list = async (dir) => {
      try { return await window.fs.promises.readdir(dir); } catch { return []; }
    };
    return { windows: await list("/C:/WINDOWS"), desktop: await list("/C:/WINDOWS/Desktop") };
  });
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
  const downloadPromise = page.waitForEvent("download", { timeout: 20000 });
  await page.keyboard.press("Control+s");
  try {
    const download = await downloadPromise;
    log("paint-download", { downloaded: true, filename: download.suggestedFilename() });
    await download.saveAs("/tmp/round4-paint-download.png").catch(() => {});
  } catch (e) {
    log("paint-download", { downloaded: false, error: e.message.split("\n")[0] });
  }
  log("paint-after-save", await page.evaluate(async () => {
    const list = async (dir) => {
      try { return await window.fs.promises.readdir(dir); } catch { return []; }
    };
    return {
      systemFileHandle: typeof window.system_file_handle === "string" ? window.system_file_handle : window.system_file_handle === null ? null : typeof window.system_file_handle,
      windows: await list("/C:/WINDOWS"),
      desktop: await list("/C:/WINDOWS/Desktop"),
    };
  }));
  log("paint-before-files", beforeFiles);
  await ctx.close();
} finally {
  await browser.close();
  server.kill();
}
console.log("done");
