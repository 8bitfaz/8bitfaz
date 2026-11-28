// Helicopter frame-1 stall check (production build :8133), one game per
// fresh browser: launch Helicopter Game, screenshot at 3s / 8s, click the
// player, screenshot again. Run for mobile (390x700, iPhone UA, touch)
// and desktop viewports.
import { chromium } from "playwright";
import { spawn } from "node:child_process";

const BASE = "http://localhost:8133/";
const server = spawn("bun", ["run", "preview", "--", "--port", "8133", "--strictPort"], {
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

const runOne = async (tag, contextOpts) => {
  const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"] });
  const ctx = await browser.newContext(contextOpts);
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e).slice(0, 200)));
  page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("ERR_TUNNEL")) errors.push(m.text().slice(0, 200)); });
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".desktop", { timeout: 30000 });
  await page.waitForFunction(
    () => [...document.querySelectorAll(".desktop .explorer-icon .icon-label")].some(
      (el) => el.textContent.trim() === "Games",
    ),
    { timeout: 30000 },
  );
  await page.waitForTimeout(1000);
  await page.evaluate(() => {
    const icon = [...document.querySelectorAll(".desktop .explorer-icon")].find(
      (el) => el.querySelector(".icon-label")?.textContent.trim() === "Games",
    );
    (icon.querySelector(".icon-image, img, .icon") || icon).click();
  });
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    const item = [...document.querySelectorAll(".explorer-icon, [class*='file-item'], .file-list-item")].find(
      (el) => el.textContent.trim().startsWith("Helicopter Game"),
    );
    (item.querySelector(".icon-image, img, .icon") || item).click();
  });
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `/home/hatch/workspace/helicopter-${tag}-3s.png` });
  await page.waitForTimeout(5000);
  await page.screenshot({ path: `/home/hatch/workspace/helicopter-${tag}-8s.png` });
  // Click into the game (the way Faz would start playing it).
  const player = await page.$("ruffle-player");
  if (player) {
    const box = await player.boundingBox();
    if (box) await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  }
  await page.waitForTimeout(2500);
  await page.screenshot({ path: `/home/hatch/workspace/helicopter-${tag}-clicked.png` });
  const state = await page.evaluate(() => {
    const p = document.querySelector("ruffle-player");
    return p ? { hasPlayer: true, w: p.offsetWidth, h: p.offsetHeight } : { hasPlayer: false };
  }).catch(() => ({ error: "evaluate failed (target may have crashed)" }));
  console.log(`[${tag}]`, JSON.stringify(state), "errors:", JSON.stringify(errors.slice(0, 5)));
  await browser.close();
};

try {
  await waitServer();
  await runOne("mobile", { viewport: { width: 390, height: 700 }, isMobile: true, hasTouch: true, userAgent: IPHONE_UA, deviceScaleFactor: 2 });
  await runOne("desktop", { viewport: { width: 1280, height: 800 } });
} finally {
  server.kill();
}
console.log("done");
