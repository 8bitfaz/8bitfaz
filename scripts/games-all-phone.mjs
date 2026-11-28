// All six games on the phone (production build :8135), one game per fresh
// browser: launch, wait up to 20s, screenshot, record player state.
// Desktop Helicopter gets a 30s long wait too.
import { chromium } from "playwright";
import { spawn } from "node:child_process";

const BASE = "http://localhost:8135/";
const server = spawn("bun", ["run", "preview", "--", "--port", "8135", "--strictPort"], {
  cwd: "/home/hatch/workspace/8bitfaz-98-win98web",
  stdio: "ignore",
});
const waitServer = async () => {
  for (let i = 0; i < 30; i++) {
    try { const r = await fetch(BASE); if (r.ok) return; } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error("preview server did not come up");
};
const IPHONE_UA =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";

const launchGame = async (page, label) => {
  await page.evaluate((label) => {
    const icons = [...document.querySelectorAll(".desktop .explorer-icon")];
    const icon = icons.find((el) => el.querySelector(".icon-label")?.textContent.trim() === label);
    if (!icon) throw new Error(`desktop icon not found: ${label}`);
    (icon.querySelector(".icon-image, img, .icon") || icon).click();
  }, label);
  await page.waitForTimeout(1200);
};

const openGame = async (page, label) => {
  await page.evaluate((label) => {
    const item = [...document.querySelectorAll(".explorer-icon, [class*='file-item'], .file-list-item")].find(
      (el) => el.textContent.trim().startsWith(label),
    );
    if (!item) throw new Error(`game not found: ${label}`);
    (item.querySelector(".icon-image, img, .icon") || item).click();
  }, label);
};

const runOne = async (tag, contextOpts, gameLabel, waitMs) => {
  const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"] });
  const ctx = await browser.newContext(contextOpts);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(`[${tag} pageerror]`, String(e).slice(0, 120)));
  try {
    await page.goto(BASE, { waitUntil: "domcontentloaded" });
    await page.waitForFunction(
      () => [...document.querySelectorAll(".desktop .explorer-icon .icon-label")].some((el) => el.textContent.trim() === "Games"),
      { timeout: 30000 },
    );
    await page.waitForTimeout(1500);
    await launchGame(page, "Games");
    await openGame(page, gameLabel);
    await page.waitForTimeout(waitMs);
    const state = await page.evaluate(() => {
      const p = document.querySelector("ruffle-player");
      return p ? { hasPlayer: true, readyState: p.readyState } : { hasPlayer: false };
    }).catch(() => ({ hasPlayer: "unknown (target crashed?)" }));
    console.log(`[${tag}] ${gameLabel}:`, JSON.stringify(state));
    const slug = gameLabel.toLowerCase().replace(/[^a-z0-9]+/g, "-");
    await page.screenshot({ path: `/home/hatch/workspace/games-all-${tag}-${slug}.png` }).catch((e) => console.log(`[${tag}] screenshot failed`, String(e).slice(0, 100)));
  } catch (e) {
    console.log(`[${tag}] ${gameLabel}: ERROR`, String(e).slice(0, 200));
  } finally {
    await browser.close().catch(() => {});
  }
};

const mobile = { viewport: { width: 390, height: 700 }, isMobile: true, hasTouch: true, userAgent: IPHONE_UA, deviceScaleFactor: 2 };
const desktop = { viewport: { width: 1280, height: 800 } };

try {
  await waitServer();
  const games = ["Helicopter Game", "Line Rider", "QWOP (Keyboard needed)", "N (Keyboard needed)", "Bloons", "Fancy Pants (Keyboard needed)"];
  for (const g of games) await runOne("mobile", mobile, g, 20000);
  await runOne("desktop", desktop, "Helicopter Game", 30000);
} finally {
  server.kill();
}
console.log("done");
