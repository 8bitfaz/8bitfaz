// Verify the Contact menu social icons are the MegaCrash pixel art set
// (YouTube Icon1, Facebook Icon3, TikTok Icon4, Instagram Icon8; LinkedIn
// has no MegaCrash icon so it keeps the hand-drawn one) on the production
// build (:8129), desktop 1280x800 and phone 390x700.
import { chromium } from "playwright";

const BASE = "http://localhost:8129/";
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

async function checkMenu(page, shotPath) {
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".start-button", { state: "visible", timeout: 60000 });
  await page.waitForTimeout(6000); // My World auto-opens
  await closeWindow(page, "My World");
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
        src: img ? img.getAttribute("src").split("/").pop() : null,
        wrapperPx: wr ? `${Math.round(wr.width)}x${Math.round(wr.height)}` : null,
        imgRenderedPx: ir ? `${Math.round(ir.width)}x${Math.round(ir.height)}` : null,
        rowHeightPx: Math.round(lr.height),
        loaded: img ? img.naturalWidth > 0 : false,
      };
    });
    return { found: true, count: items.length, items };
  });
  console.log("CONTACT MENU:", JSON.stringify(menu, null, 1));
  await page.screenshot({ path: shotPath });
  console.log("shot saved:", shotPath);
}

// Desktop 1280x800
const ctxD = await browser.newContext({ viewport: { width: 1280, height: 800 } });
await checkMenu(await ctxD.newPage(), `${WS}contact-menu-pixelset-desktop.png`);
await ctxD.close();

// Phone 390x700
const ctxP = await browser.newContext({ viewport: { width: 390, height: 700 } });
await checkMenu(await ctxP.newPage(), `${WS}contact-menu-pixelset-phone.png`);
await ctxP.close();

await browser.close();
console.log("VERIFY DONE");
