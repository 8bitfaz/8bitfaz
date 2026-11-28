// Final pass verification (production build :8128):
//  - My Stuff open: 4 FICR + 4 8bitfaz thumbnails, 4th reel DQbr_5pDFCH present
//  - IE open: tagline gone, meta message present
//  - Contact menu open: 9 items, pixel icons loaded
// Screenshots: desktop 1280x800 + phone 390x844 for each.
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

async function clickDesktopIcon(page, label) {
  await page.locator(".desktop .icon-label", { hasText: label }).first().click();
}

async function myStuffChecks(page, tag) {
  const r = await page.evaluate(() => {
    const about = document.querySelector(".faz-about");
    if (!about) return { found: false };
    const thumbs = [...about.querySelectorAll(".reel-thumb-wrap")].map((t) => t.dataset.reelId);
    const headings = [...about.querySelectorAll("h2, h3")].map((h) => h.textContent.trim());
    // Count per section: walk children in order, split on the section headings.
    const sections = {};
    let current = "intro";
    for (const el of about.querySelectorAll("h2, h3, .reel-thumb-row")) {
      if (el.tagName === "H2" || el.tagName === "H3") current = el.textContent.trim();
      else sections[current] = el.querySelectorAll(".reel-thumb-wrap").length;
    }
    const work = [...about.querySelectorAll("h2, h3")].find((x) =>
      x.textContent.includes("Work with me"),
    );
    const c = about.getBoundingClientRect();
    const wr = work ? work.getBoundingClientRect() : null;
    return {
      found: true,
      headings,
      sections,
      totalThumbs: thumbs.length,
      hasKulikuli: thumbs.includes("DQbr_5pDFCH"),
      ficrIds: thumbs.slice(0, 4),
      workWithMeVisible: wr ? wr.top < c.bottom : false,
      thumbs,
    };
  });
  console.log(`[${tag}] My Stuff:`, JSON.stringify(r));
}

async function ieChecks(page, tag) {
  const r = await page.evaluate(() => {
    const wins = [...document.querySelectorAll(".window")];
    const w = wins.find((x) => x.textContent.includes("browser inside a browser"));
    if (!w) return { found: false };
    const t = w.textContent.replace(/\s+/g, " ");
    return {
      found: true,
      hasMeta: t.includes("browser inside a browser"),
      hasTagline: t.includes("Digital producer"),
      hasScreenshot: !!w.querySelector("img"),
    };
  });
  console.log(`[${tag}] IE:`, JSON.stringify(r));
}

async function contactChecks(page, tag) {
  await page.locator(".start-button").first().click();
  await page.waitForTimeout(1200);
  const r = await page.evaluate(() => {
    const menu = document.querySelector(".start-menu");
    if (!menu) return { found: false };
    const items = [...menu.querySelectorAll(".start-menu-item")].map((li) => ({
      label: li.textContent.trim(),
      icon: li.querySelector("img")?.getAttribute("src") || "",
      loaded: li.querySelector("img") ? li.querySelector("img").naturalWidth > 0 : false,
    }));
    return { found: true, count: items.length, items };
  });
  console.log(`[${tag}] Contact menu:`, JSON.stringify(r, null, 1));
  // Screenshot while open.
  await page.screenshot({ path: `${WS}contact-menu-final-${tag}.png` });
  console.log(`[${tag}] contact-menu shot saved`);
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
  await myStuffChecks(page, tag);
  await page.screenshot({ path: `${WS}desktop-my-stuff-final-${tag}.png` });
  console.log(`[${tag}] my-stuff shot saved`);
  // IE
  await closeWindow(page, "My Stuff");
  await clickDesktopIcon(page, "Internet Explorer");
  await page.waitForTimeout(2500);
  await ieChecks(page, tag);
  await page.screenshot({ path: `${WS}ie-final-${tag}.png` });
  console.log(`[${tag}] ie shot saved`);
  await closeWindow(page, "Internet Explorer");
  // Contact menu
  await contactChecks(page, tag);
  await ctx.close();
}

await session(1280, 800, false, "desktop");
await session(390, 844, true, "phone");
await browser.close();
console.log("FINAL VERIFY DONE");
