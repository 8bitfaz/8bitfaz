// Helicopter Game on the phone — repro (production build :8132):
//  Mobile emulation (390x700, touch, iPhone Safari UA) vs desktop:
//  open the Games folder, launch Helicopter Game, and capture console,
//  failed requests, what the Flash Player window actually shows, and
//  whether the game renders. Also launches the other five games on the
//  phone viewport and records each one's status.
import { chromium } from "playwright";
import { spawn } from "node:child_process";

const BASE = "http://localhost:8132/";
const browser = await chromium.launch({
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
});
const server = spawn("bun", ["run", "preview", "--", "--port", "8132", "--strictPort"], {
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

const IPHONE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

const waitDesktop = async (page) => {
  await page.waitForSelector(".desktop", { timeout: 30000 });
  await page.waitForTimeout(2500);
};

const clickDesktopIcon = async (page, label) => {
  await page.evaluate((label) => {
    const icon = [...document.querySelectorAll(".desktop .explorer-icon")].find(
      (el) => el.querySelector(".icon-label")?.textContent.trim() === label,
    );
    if (!icon) throw new Error(`desktop icon not found: ${label}`);
    (icon.querySelector(".icon-image, img, .icon") || icon).click();
  }, label);
};

const clickExplorerItem = async (page, label) => {
  await page.evaluate((label) => {
    const items = [...document.querySelectorAll(".explorer-icon, [class*='file-item'], .file-list-item")];
    const item = items.find((el) => el.textContent.trim().startsWith(label));
    if (!item) throw new Error(`explorer item not found: ${label}`);
    (item.querySelector(".icon-image, img, .icon") || item).click();
  }, label);
};

const flashWindowInfo = async (page) => {
  return await page.evaluate(() => {
    const container = document.querySelector(".flashplayer-container");
    if (!container) return { found: false };
    const player = container.querySelector("ruffle-player");
    const obj = container.querySelector("object, embed");
    return {
      found: true,
      text: container.innerText.slice(0, 500),
      htmlSnippet: container.innerHTML.slice(0, 800),
      hasRufflePlayer: !!player,
      playerSize: player ? { w: player.offsetWidth, h: player.offsetHeight } : null,
      hasObjectEmbed: !!obj,
      objectTag: obj ? obj.outerHTML.slice(0, 300) : null,
      ruffleLoaded: !!window.RufflePlayer,
    };
  });
};

const closeTopWindow = async (page) => {
  await page.evaluate(() => {
    const btns = [...document.querySelectorAll(".window-close-button")];
    if (btns.length) btns[btns.length - 1].click();
  });
  await page.waitForTimeout(600);
};

const runMobile = async () => {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 700 },
    isMobile: true,
    hasTouch: true,
    userAgent: IPHONE_UA,
    deviceScaleFactor: 2,
  });
  const page = await ctx.newPage();
  const consoleMsgs = [];
  const failedReqs = [];
  page.on("console", (m) => { if (["error", "warning"].includes(m.type())) consoleMsgs.push(`[${m.type()}] ${m.text().slice(0, 300)}`); });
  page.on("pageerror", (e) => consoleMsgs.push(`[pageerror] ${String(e).slice(0, 300)}`));
  page.on("requestfailed", (r) => failedReqs.push(`${r.url()} :: ${r.failure()?.errorText}`));
  page.on("response", (r) => { if (r.status() >= 400) failedReqs.push(`${r.url()} :: HTTP ${r.status()}`); });

  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await waitDesktop(page);
  console.log("[mobile] RufflePlayer present on boot:", await page.evaluate(() => !!window.RufflePlayer));

  await clickDesktopIcon(page, "Games");
  await page.waitForTimeout(1200);
  await page.screenshot({ path: "/home/hatch/workspace/helicopter-phone-games-folder.png" });

  const games = ["Helicopter Game", "Line Rider", "QWOP (Keyboard needed)", "N (Keyboard needed)", "Bloons", "Fancy Pants (Keyboard needed)"];
  for (const g of games) {
    try {
      await clickExplorerItem(page, g);
    } catch (e) {
      console.log(`[mobile] ${g}: CLICK FAILED ${e.message}`);
      continue;
    }
    await page.waitForTimeout(4000);
    const info = await flashWindowInfo(page);
    console.log(`[mobile] ${g}:`, JSON.stringify(info));
    const slug = g.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    await page.screenshot({ path: `/home/hatch/workspace/helicopter-phone-${slug}.png` });
    await closeTopWindow(page);
  }
  console.log("[mobile] console errors:", JSON.stringify(consoleMsgs.slice(0, 15), null, 1));
  console.log("[mobile] failed requests:", JSON.stringify(failedReqs.slice(0, 15), null, 1));
  await ctx.close();
};

const runDesktop = async () => {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const consoleMsgs = [];
  const failedReqs = [];
  page.on("console", (m) => { if (m.type() === "error") consoleMsgs.push(m.text().slice(0, 300)); });
  page.on("pageerror", (e) => consoleMsgs.push(`[pageerror] ${String(e).slice(0, 300)}`));
  page.on("requestfailed", (r) => failedReqs.push(`${r.url()} :: ${r.failure()?.errorText}`));
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await waitDesktop(page);
  console.log("[desktop] RufflePlayer present on boot:", await page.evaluate(() => !!window.RufflePlayer));
  await clickDesktopIcon(page, "Games");
  await page.waitForTimeout(1200);
  await clickExplorerItem(page, "Helicopter Game");
  await page.waitForTimeout(4000);
  console.log("[desktop] Helicopter:", JSON.stringify(await flashWindowInfo(page)));
  await page.screenshot({ path: "/home/hatch/workspace/helicopter-desktop.png" });
  console.log("[desktop] console errors:", JSON.stringify(consoleMsgs.slice(0, 10)));
  console.log("[desktop] failed requests:", JSON.stringify(failedReqs.slice(0, 10)));
  await ctx.close();
};

try {
  await waitServer();
  await runMobile();
  await runDesktop();
} finally {
  server.kill();
  await browser.close();
}
console.log("done");
