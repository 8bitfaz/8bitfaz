// Re-test after the Helicopter preloader patch (production build :8136):
// Helicopter on mobile + desktop (no play() call — the fix must work on
// its own), Line Rider on mobile (missed last time), Fancy Pants on mobile
// with a longer wait. One game per fresh browser.
import { chromium } from "playwright";
import { spawn } from "node:child_process";

const BASE = "http://localhost:8136/";
const server = spawn("bun", ["run", "preview", "--", "--port", "8136", "--strictPort"], {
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

const runOne = async (tag, contextOpts, gameLabel, waitMs, slug) => {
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
    await page.evaluate(() => {
      const icon = [...document.querySelectorAll(".desktop .explorer-icon")].find(
        (el) => el.querySelector(".icon-label")?.textContent.trim() === "Games",
      );
      (icon.querySelector(".icon-image, img, .icon") || icon).click();
    });
    await page.waitForTimeout(1200);
    await page.evaluate((label) => {
      const item = [...document.querySelectorAll(".explorer-icon, [class*='file-item'], .file-list-item")].find(
        (el) => el.textContent.trim().startsWith(label),
      );
      (item.querySelector(".icon-image, img, .icon") || item).click();
    }, gameLabel);
    await page.waitForTimeout(waitMs);
    const state = await page.evaluate(() => {
      const p = document.querySelector("ruffle-player");
      return p ? { hasPlayer: true, readyState: p.readyState } : { hasPlayer: false };
    }).catch(() => ({ hasPlayer: "unknown" }));
    console.log(`[${tag}] ${gameLabel}:`, JSON.stringify(state));
    await page.screenshot({ path: `/home/hatch/workspace/helicopter-fixed-${tag}-${slug}.png` });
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
  await runOne("mobile", mobile, "Helicopter Game", 10000, "helicopter");
  await runOne("desktop", desktop, "Helicopter Game", 10000, "helicopter");
  await runOne("mobile", mobile, "Line Rider", 20000, "line-rider");
  await runOne("mobile", mobile, "Fancy Pants (Keyboard needed)", 40000, "fancy-pants");
} finally {
  server.kill();
}
console.log("done");
