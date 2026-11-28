// Icon fixes round 4 verification (production build :8128):
//  - Contact Faz desktop icon is now the real Win98 envelope (MAIL.ICO)
//  - Get in touch menu item uses the native 32px real envelope
//  - Contact menu social icons normalised to 30px longest side
//  - 8bitfaz face icon bigger (48x68) to match the FICR can (48x69)
// Screenshots: desktop 1280x800; phone uses a realistic mobile browser
// viewport, 390x700 (status bar + browser chrome take the rest).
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

async function measureDesktopIcons(page, tag) {
  const r = await page.evaluate(() => {
    const out = {};
    for (const label of ["@food.i.cant.read", "@8bitfaz", "Contact Faz"]) {
      const el = [...document.querySelectorAll(".desktop .icon-label")].find(
        (x) => x.textContent.trim() === label,
      );
      if (!el) {
        out[label] = { found: false };
        continue;
      }
      const icon = el.closest(".desktop-icon") || el.parentElement;
      const img = icon.querySelector("img");
      const br = img.getBoundingClientRect();
      out[label] = {
        found: true,
        src: img.getAttribute("src")?.split("/").pop(),
        natural: [img.naturalWidth, img.naturalHeight],
        rendered: [Math.round(br.width), Math.round(br.height)],
      };
    }
    return out;
  });
  console.log(`[${tag}] desktop icons:`, JSON.stringify(r, null, 1));
}

async function contactChecks(page, tag, shotName) {
  await page.locator(".start-button").first().click();
  await page.waitForTimeout(1200);
  const r = await page.evaluate(() => {
    const menu = document.querySelector(".start-menu");
    if (!menu) return { found: false };
    const items = [...menu.querySelectorAll(".start-menu-item")].map((li) => {
      const img = li.querySelector("img");
      const br = img ? img.getBoundingClientRect() : null;
      return {
        label: li.textContent.trim(),
        src: img?.getAttribute("src")?.split("/").pop() || "",
        loaded: img ? img.naturalWidth > 0 : false,
        natural: img ? [img.naturalWidth, img.naturalHeight] : null,
        rendered: br ? [Math.round(br.width), Math.round(br.height)] : null,
      };
    });
    return { found: true, count: items.length, items };
  });
  console.log(`[${tag}] Contact menu:`, JSON.stringify(r, null, 1));
  await page.screenshot({ path: `${WS}${shotName}` });
  console.log(`[${tag}] shot saved: ${shotName}`);
  await page.locator(".start-button").first().click(); // close
  await page.waitForTimeout(500);
}

async function session(width, height, mobile, tag) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    isMobile: !!mobile,
    hasTouch: !!mobile,
  });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".start-button", { state: "visible", timeout: 60000 });
  await page.waitForTimeout(2500); // My Stuff auto-opens
  await closeWindow(page, "My Stuff");
  if (tag === "desktop") {
    await measureDesktopIcons(page, tag);
    await page.screenshot({ path: `${WS}contact-faz-icon-desktop.png` });
    console.log(`[${tag}] contact-faz-icon shot saved`);
  }
  await contactChecks(
    page,
    tag,
    tag === "desktop"
      ? "contact-menu-sizing-desktop.png"
      : "contact-menu-sizing-phone.png",
  );
  await ctx.close();
}

await session(1280, 800, false, "desktop");
await session(390, 700, true, "phone");
await browser.close();
console.log("ICON ROUND 4 VERIFY DONE");
