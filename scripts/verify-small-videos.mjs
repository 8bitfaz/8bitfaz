// Small videos in Partnerships + Freelance verification (production build :8131):
//  A. Partnerships: 4 small 48px thumbnails in one row (no large stack),
//     intro + email line visible, no data-layout="large" wraps.
//  B. Click a Partnerships thumbnail -> expands to the full Instagram
//     embed block + "Show less"; collapse restores the 48px thumbnail.
//  C. Freelance: 5 small 48px thumbnails, one under each section heading,
//     no two-across grid, no data-layout="grid" wraps; headings + text
//     visible around them.
//  D. Phone 390x700: same checks for both windows; expand one Freelance
//     video on phone.
// Note: the sandbox has no route to instagram.com, so the expanded embed
// renders as the blockquote fallback ("Watch ... on Instagram") instead
// of the live Instagram player; the expand/collapse mechanics and the
// embed block are what this script verifies.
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
const log = (tag, obj) => console.log(`[${tag}]`, JSON.stringify(obj));
const fail = (msg) => { console.log(`[FAIL] ${msg}`); process.exitCode = 1; };

const clickDesktopIcon = async (page, label) => {
  await page.evaluate((label) => {
    const icon = [...document.querySelectorAll(".desktop .explorer-icon")].find(
      (el) => el.querySelector(".icon-label")?.textContent.trim() === label,
    );
    if (!icon) throw new Error(`desktop icon not found: ${label}`);
    (icon.querySelector(".icon-image, img, .icon") || icon).click();
  }, label);
};

const closeAppWindow = async (page, contentClass) => {
  await page.evaluate((contentClass) => {
    const content = document.querySelector(contentClass);
    if (!content) return;
    let node = content;
    while (node && !node.querySelector(":scope > .window-titlebar .window-close-button") && !node.querySelector(":scope .window-close-button")) {
      node = node.parentElement;
    }
    const btn = node
      ? node.querySelector(".window-close-button")
      : document.querySelector(".window-close-button");
    if (btn) btn.click();
  }, contentClass);
  await page.waitForTimeout(500);
};

const thumbInfo = (page, contentClass) =>
  page.evaluate((contentClass) => {
    const root = document.querySelector(contentClass);
    if (!root) return { found: false };
    const imgs = [...root.querySelectorAll(".reel-thumb img")].map((img) => {
      const r = img.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height) };
    });
    const wraps = [...root.querySelectorAll(".reel-thumb-wrap")].map((w) => ({
      id: w.dataset.reelId,
      layout: w.dataset.layout || "row",
      expanded: w.classList.contains("expanded"),
    }));
    return {
      found: true,
      count: imgs.length,
      sizes: imgs,
      wraps,
      hasLargeStack: !!root.querySelector(".reel-thumb-stack"),
      hasGrid: !!root.querySelector(".freelance-video-grid"),
      text: root.innerText.slice(0, 400),
    };
  }, contentClass);

const openApp = async (page, label, contentClass) => {
  await clickDesktopIcon(page, label);
  await page.waitForSelector(contentClass, { state: "visible", timeout: 15000 });
  await page.waitForTimeout(900);
};

try {
  await waitServer();

  // ---- Desktop 1280x800 ----
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".start-button", { state: "visible", timeout: 60000 });
  await page.waitForSelector(".faz-about", { state: "visible", timeout: 60000 });
  await page.waitForTimeout(1000);
  await page.locator("#about-faz .window-close-button").first().click();
  await page.waitForTimeout(500);

  // A. Partnerships desktop
  await openApp(page, "Partnerships", ".faz-partnerships");
  const pInfo = await thumbInfo(page, ".faz-partnerships");
  log("partnerships-desktop", pInfo);
  if (!pInfo.found) fail("Partnerships window not found");
  if (pInfo.count !== 4) fail(`Partnerships thumbnails: ${pInfo.count}, expected 4`);
  if (pInfo.sizes.some((s) => s.h !== 48 || s.w !== 48)) fail(`Partnerships thumb sizes not 48x48: ${JSON.stringify(pInfo.sizes)}`);
  if (pInfo.hasLargeStack) fail("Partnerships still has the large stack");
  if (pInfo.wraps.some((w) => w.layout !== "row")) fail(`Partnerships wrap layout not row: ${JSON.stringify(pInfo.wraps)}`);
  if (!pInfo.text.includes("Want to work together?")) fail("Partnerships email line missing");
  await page.screenshot({ path: "/home/hatch/workspace/small-videos-partnerships-desktop.png" });

  // B. Expand first Partnerships thumbnail, then collapse
  await page.locator(".faz-partnerships .reel-thumb").first().click();
  await page.waitForTimeout(1800);
  const pExpanded = await page.evaluate(() => {
    const root = document.querySelector(".faz-partnerships");
    const wrap = root.querySelector(".reel-thumb-wrap.expanded");
    return {
      expanded: !!wrap,
      hasEmbed: !!wrap?.querySelector("blockquote.instagram-media"),
      hasCollapse: !!wrap?.querySelector(".reel-collapse"),
      title: wrap?.dataset.reelTitle,
    };
  });
  log("partnerships-expanded", pExpanded);
  if (!pExpanded.expanded || !pExpanded.hasEmbed || !pExpanded.hasCollapse) fail("Partnerships thumbnail did not expand into the embed");
  await page.screenshot({ path: "/home/hatch/workspace/small-videos-partnerships-expanded.png" });
  await page.locator(".faz-partnerships .reel-collapse").first().click();
  await page.waitForTimeout(600);
  const pCollapsed = await thumbInfo(page, ".faz-partnerships");
  log("partnerships-collapsed", { count: pCollapsed.count, sizes: pCollapsed.sizes });
  if (pCollapsed.count !== 4 || pCollapsed.sizes.some((s) => s.h !== 48)) fail("Partnerships did not collapse back to small thumbnails");
  await closeAppWindow(page, ".faz-partnerships");

  // C. Freelance desktop
  await openApp(page, "Freelance Productions and Consultations", ".faz-freelance");
  const fInfo = await thumbInfo(page, ".faz-freelance");
  log("freelance-desktop", fInfo);
  if (!fInfo.found) fail("Freelance window not found");
  if (fInfo.count !== 5) fail(`Freelance thumbnails: ${fInfo.count}, expected 5`);
  if (fInfo.sizes.some((s) => s.h !== 48 || s.w !== 48)) fail(`Freelance thumb sizes not 48x48: ${JSON.stringify(fInfo.sizes)}`);
  if (fInfo.hasGrid) fail("Freelance still has the two-across grid");
  if (fInfo.wraps.some((w) => w.layout !== "row")) fail(`Freelance wrap layout not row: ${JSON.stringify(fInfo.wraps)}`);
  for (const h of ["Moomin", "A View from a Bridge", "Mona Chalabi", "Refugee Week", "Events & Digital Storytelling"]) {
    if (!fInfo.text.includes(h) && !await page.evaluate((h) => document.querySelector(".faz-freelance").innerText.includes(h), h)) fail(`Freelance heading missing: ${h}`);
  }
  await page.screenshot({ path: "/home/hatch/workspace/small-videos-freelance-desktop.png" });
  // Scroll the freelance window to show the lower sections + closing text
  await page.evaluate(() => {
    const el = document.querySelector(".faz-freelance");
    el.scrollTop = el.scrollHeight;
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: "/home/hatch/workspace/small-videos-freelance-desktop-scrolled.png" });
  await closeAppWindow(page, ".faz-freelance");
  await ctx.close();

  // ---- Phone 390x700 ----
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 700 } });
  const phone = await ctx2.newPage();
  await phone.goto(BASE, { waitUntil: "domcontentloaded" });
  await phone.waitForSelector(".start-button", { state: "visible", timeout: 60000 });
  await phone.waitForSelector(".faz-about", { state: "visible", timeout: 60000 });
  await phone.waitForTimeout(1000);
  await phone.locator("#about-faz .window-close-button").first().click();
  await phone.waitForTimeout(500);

  await openApp(phone, "Partnerships", ".faz-partnerships");
  const ppInfo = await thumbInfo(phone, ".faz-partnerships");
  log("partnerships-phone", ppInfo);
  if (ppInfo.count !== 4 || ppInfo.sizes.some((s) => s.h !== 48)) fail(`Phone Partnerships thumbs wrong: ${JSON.stringify(ppInfo)}`);
  await phone.screenshot({ path: "/home/hatch/workspace/small-videos-partnerships-phone.png" });
  await closeAppWindow(phone, ".faz-partnerships");

  await openApp(phone, "Freelance Productions and Consultations", ".faz-freelance");
  const pfInfo = await thumbInfo(phone, ".faz-freelance");
  log("freelance-phone", pfInfo);
  if (pfInfo.count !== 5 || pfInfo.sizes.some((s) => s.h !== 48)) fail(`Phone Freelance thumbs wrong: ${JSON.stringify(pfInfo)}`);
  await phone.screenshot({ path: "/home/hatch/workspace/small-videos-freelance-phone.png" });
  // Expand one Freelance video on phone
  await phone.locator(".faz-freelance .reel-thumb").first().click();
  await phone.waitForTimeout(1800);
  const pfExpanded = await phone.evaluate(() => {
    const wrap = document.querySelector(".faz-freelance .reel-thumb-wrap.expanded");
    return { expanded: !!wrap, hasEmbed: !!wrap?.querySelector("blockquote.instagram-media"), hasCollapse: !!wrap?.querySelector(".reel-collapse") };
  });
  log("freelance-phone-expanded", pfExpanded);
  if (!pfExpanded.expanded || !pfExpanded.hasEmbed) fail("Phone Freelance thumbnail did not expand");
  await phone.screenshot({ path: "/home/hatch/workspace/small-videos-freelance-expanded-phone.png" });
  await ctx2.close();
} finally {
  await browser.close();
  server.kill();
}
console.log("DONE");
