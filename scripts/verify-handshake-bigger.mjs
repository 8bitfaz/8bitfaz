// Verify the bigger Partnerships handshake icon on the production build (:8136).
import { chromium } from "playwright";

const BASE = "http://localhost:8136/";
const WS = "/home/hatch/workspace/";
const browser = await chromium.launch();

async function closeWindow(page, titlePart) {
  await page.evaluate((part) => {
    const w = [...document.querySelectorAll(".window")].find((x) =>
      x.textContent.includes(part),
    );
    if (!w) return;
    const r = w.getBoundingClientRect();
    const btns = [...w.querySelectorAll("button")].filter((b) => {
      const br = b.getBoundingClientRect();
      return br.top >= r.top && br.top < r.top + 32 && br.width > 0;
    });
    btns.sort((a, b) => b.getBoundingClientRect().left - a.getBoundingClientRect().left);
    btns[0]?.click();
  }, titlePart);
  await page.waitForTimeout(800);
}

const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await ctx.newPage();
await page.goto(BASE, { waitUntil: "domcontentloaded" });
await page.waitForSelector(".start-button", { state: "visible", timeout: 60000 });
await page.waitForTimeout(2500); // My World auto-opens

const icons = await page.evaluate(() => {
  const out = {};
  for (const el of document.querySelectorAll(".desktop .icon")) {
    const label = el.querySelector(".icon-label")?.textContent.trim();
    const img = el.querySelector("img");
    if (label) {
      const ir = img?.getBoundingClientRect();
      out[label] = {
        src: (img?.getAttribute("src") || "").split("/").pop(),
        loaded: img ? img.naturalWidth > 0 : false,
        imgTop: ir ? Math.round(ir.top) : null,
        imgHeight: ir ? Math.round(ir.height) : null,
        imgCentreY: ir ? Math.round(ir.top + ir.height / 2) : null,
      };
    }
  }
  return out;
});
console.log("DESKTOP ICONS:", JSON.stringify(icons, null, 1));

await closeWindow(page, "My World");
await page.waitForTimeout(500);
await page.screenshot({ path: `${WS}partnerships-handshake-bigger-desktop.png` });
console.log("bigger handshake shot saved");
await browser.close();
