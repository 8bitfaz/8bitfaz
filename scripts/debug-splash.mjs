import { chromium } from "playwright-core";
const browser = await chromium.launch({ args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto("http://localhost:4173/", { waitUntil: "domcontentloaded" });
await page.waitForTimeout(3500);
await page.screenshot({ path: "/tmp/splash-3s.png" });
const splashVisible = await page.evaluate(() => {
  const s = document.querySelector("#splash-screen");
  if (!s) return "no splash element";
  const cs = getComputedStyle(s);
  return `display=${cs.display} visibility=${cs.visibility} opacity=${cs.opacity}`;
});
console.log("splash at 3.5s:", splashVisible);
await browser.close();
