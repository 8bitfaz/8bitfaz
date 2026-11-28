// Capture window.open args when clicking the @ folders (no network needed).
import { chromium } from "playwright";
import { spawn } from "node:child_process";

const BASE = "http://localhost:8131/";
const browser = await chromium.launch({
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
});
const server = spawn("bun", ["run", "preview", "--", "--port", "8131", "--strictPort"], {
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
  await page.evaluate(() => {
    window.__opened = [];
    const orig = window.open.bind(window);
    window.open = (url, target, features) => {
      window.__opened.push({ url, target, features });
      return null;
    };
  });
  const clickIcon = (label) =>
    page.evaluate((label) => {
      const icon = [...document.querySelectorAll(".desktop .explorer-icon")].find(
        (el) => el.querySelector(".icon-label")?.textContent.trim() === label,
      );
      icon.click();
    }, label);
  await clickIcon("@food.i.cant.read");
  await page.waitForTimeout(500);
  await clickIcon("@8bitfaz");
  await page.waitForTimeout(500);
  const opened = await page.evaluate(() => window.__opened);
  console.log("[window-open-calls]", JSON.stringify(opened, null, 2));
  await ctx.close();
} finally {
  await browser.close();
  server.kill();
}
console.log("DONE");
