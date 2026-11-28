// Verify the Partnerships handshake icon + Contact menu mail icon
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
await page.waitForTimeout(2500); // My Stuff auto-opens

// Check desktop icons: Partnerships handshake, Freelance still briefcase.
const icons = await page.evaluate(() => {
  const out = {};
  for (const el of document.querySelectorAll(".desktop .icon")) {
    const label = el.querySelector(".icon-label")?.textContent.trim();
    const img = el.querySelector("img");
    if (label) out[label] = { src: img?.getAttribute("src") || "", loaded: img ? img.naturalWidth > 0 : false };
  }
  return out;
});
console.log("DESKTOP ICONS:", JSON.stringify(icons, null, 1));

// Close My Stuff so the desktop icons are visible, then screenshot.
await closeWindow(page, "My Stuff");
await page.waitForTimeout(500);
await page.screenshot({ path: `${WS}partnerships-handshake-desktop.png` });
console.log("handshake shot saved");

// Open the Contact menu and check Get in touch's icon is the Win98 envelope.
await page.locator(".start-button").first().click();
await page.waitForTimeout(1200);
const menu = await page.evaluate(() => {
  const m = document.querySelector(".start-menu");
  if (!m) return { found: false };
  const items = [...m.querySelectorAll(".start-menu-item")].map((li) => ({
    label: li.textContent.trim(),
    icon: li.querySelector("img")?.getAttribute("src") || "",
    loaded: li.querySelector("img") ? li.querySelector("img").naturalWidth > 0 : false,
  }));
  return { found: true, count: items.length, items };
});
console.log("CONTACT MENU:", JSON.stringify(menu, null, 1));
await page.screenshot({ path: `${WS}contact-menu-mail-check-desktop.png` });
console.log("contact menu shot saved");

await browser.close();
console.log("VERIFY DONE");
