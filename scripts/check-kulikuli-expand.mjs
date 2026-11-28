// Click the 4th FICR thumbnail (Kulikuli DQbr_5pDFCH) and confirm it expands
// into the Instagram embed, then collapses back.
import { chromium } from "playwright";

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await ctx.newPage();
await page.goto("http://localhost:8128/", { waitUntil: "domcontentloaded" });
await page.waitForSelector(".start-button", { state: "visible", timeout: 60000 });
await page.waitForTimeout(2500);
const thumb = page.locator('.faz-about .reel-thumb-wrap[data-reel-id="DQbr_5pDFCH"] .reel-thumb');
await thumb.waitFor({ timeout: 15000 });
await thumb.click();
await page.waitForTimeout(2500);
const expanded = await page.evaluate(() => {
  const w = document.querySelector('.faz-about .reel-thumb-wrap[data-reel-id="DQbr_5pDFCH"]');
  const q = w?.querySelector("blockquote.instagram-media");
  return {
    expanded: w?.classList.contains("expanded"),
    permalink: q?.getAttribute("data-instgrm-permalink") || null,
  };
});
console.log("expand:", JSON.stringify(expanded));
// Collapse again.
await page.locator('.faz-about .reel-thumb-wrap[data-reel-id="DQbr_5pDFCH"] .reel-collapse').click();
await page.waitForTimeout(800);
const back = await page.evaluate(() => {
  const w = document.querySelector('.faz-about .reel-thumb-wrap[data-reel-id="DQbr_5pDFCH"]');
  return { collapsed: !w?.classList.contains("expanded"), thumbBack: !!w?.querySelector(".reel-thumb") };
});
console.log("collapse:", JSON.stringify(back));
await browser.close();
console.log("EXPAND CHECK DONE");
