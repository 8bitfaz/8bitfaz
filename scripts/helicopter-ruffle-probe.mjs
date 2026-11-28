// Probe Ruffle runtime state for Helicopter Game (production build :8134):
// launch the game on mobile + desktop, inspect the <ruffle-player> element
// (paused? play()?), sample the canvas over time, and try explicit play().
import { chromium } from "playwright";
import { spawn } from "node:child_process";

const BASE = "http://localhost:8134/";
const server = spawn("bun", ["run", "preview", "--", "--port", "8134", "--strictPort"], {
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

const probePlayer = async (page) => page.evaluate(() => {
  const p = document.querySelector("ruffle-player");
  if (!p) return { hasPlayer: false };
  const out = { hasPlayer: true };
  for (const k of ["paused", "muted", "volume", "readyState", "currentTime", "duration"]) {
    try { out[k] = p[k]; } catch (e) { out[k] = `err:${e.message}`; }
  }
  out.shadowChildren = p.shadowRoot ? p.shadowRoot.children.length : "no-shadow";
  const canvas = p.shadowRoot ? p.shadowRoot.querySelector("canvas") : null;
  out.canvas = canvas ? { w: canvas.width, h: canvas.height } : null;
  return out;
});

const runOne = async (tag, contextOpts) => {
  const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"] });
  const ctx = await browser.newContext(contextOpts);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(`[${tag} pageerror]`, String(e).slice(0, 150)));
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(
    () => [...document.querySelectorAll(".desktop .explorer-icon .icon-label")].some((el) => el.textContent.trim() === "Games"),
    { timeout: 30000 },
  );
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const icons = [...document.querySelectorAll(".desktop .explorer-icon")];
    const icon = icons.find((el) => el.querySelector(".icon-label")?.textContent.trim() === "Games");
    if (!icon) throw new Error("Games icon not found; labels: " + icons.map((el) => el.querySelector(".icon-label")?.textContent.trim()).join("|"));
    (icon.querySelector(".icon-image, img, .icon") || icon).click();
  });
  await page.waitForTimeout(1200);
  await page.evaluate(() => {
    const item = [...document.querySelectorAll(".explorer-icon, [class*='file-item'], .file-list-item")].find(
      (el) => el.textContent.trim().startsWith("Helicopter Game"),
    );
    (item.querySelector(".icon-image, img, .icon") || item).click();
  });
  for (const wait of [3000, 5000, 5000]) {
    await page.waitForTimeout(wait);
    console.log(`[${tag}]`, JSON.stringify(await probePlayer(page)));
  }
  // Explicit play() attempt, then wait and re-probe.
  await page.evaluate(() => {
    const p = document.querySelector("ruffle-player");
    if (p && typeof p.play === "function") p.play();
  }).catch((e) => console.log(`[${tag}] play() threw`, String(e).slice(0, 150)));
  await page.waitForTimeout(3000);
  console.log(`[${tag} after play()]`, JSON.stringify(await probePlayer(page)));
  await page.screenshot({ path: `/home/hatch/workspace/helicopter-probe-${tag}.png` });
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
