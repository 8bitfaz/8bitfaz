// Verify the Contact menu icons are visibly smaller (24px render, was 32px)
// on the production build (:8128), desktop 1280x800.
import { chromium } from "playwright";

const BASE = "http://localhost:8128/";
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
await page.waitForTimeout(6000); // My Stuff auto-opens

// Close My Stuff for a clean desktop, then open the Contact menu.
await closeWindow(page, "My Stuff");
await page.waitForTimeout(2000);
await page.locator(".start-button").first().click();
await page.waitForTimeout(1200);

const menu = await page.evaluate(() => {
  const m = document.querySelector(".start-menu");
  if (!m) return { found: false };
  const items = [...m.querySelectorAll(".start-menu-item")].map((li) => {
    const wrap = li.querySelector(".start-menu-icon-wrapper");
    const img = li.querySelector("img");
    const wr = wrap?.getBoundingClientRect();
    const ir = img?.getBoundingClientRect();
    const lr = li.getBoundingClientRect();
    return {
      label: li.textContent.trim(),
      wrapperPx: wr ? `${Math.round(wr.width)}x${Math.round(wr.height)}` : null,
      imgRenderedPx: ir ? `${Math.round(ir.width)}x${Math.round(ir.height)}` : null,
      rowHeightPx: Math.round(lr.height),
      loaded: img ? img.naturalWidth > 0 : false,
    };
  });
  return { found: true, count: items.length, items };
});
console.log("CONTACT MENU:", JSON.stringify(menu, null, 1));

// Full desktop screenshot with the menu open.
await page.screenshot({ path: `${WS}contact-menu-smaller-desktop.png` });
console.log("desktop shot saved");

// Zoomed crop: clip the top 4 menu rows from the menu element box.
const box = await page.evaluate(() => {
  const m = document.querySelector(".start-menu");
  if (!m) return null;
  const r = m.getBoundingClientRect();
  return { x: r.x, y: r.y, width: r.width, height: r.height };
});
if (box) {
  const clipH = Math.min(box.height, 4 * 26 + 12);
  await page.screenshot({
    path: "/tmp/contact-menu-smaller-crop-raw.png",
    clip: { x: box.x, y: box.y, width: box.width, height: clipH },
  });
  console.log("crop raw saved", JSON.stringify({ box, clipH }));
}

await browser.close();
console.log("VERIFY DONE");
