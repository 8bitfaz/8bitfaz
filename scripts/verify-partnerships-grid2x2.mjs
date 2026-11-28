// Partnerships 2x2 grid verification (production build :8132):
//  A. Partnerships desktop: 4 videos in a 2x2 grid (2 on top, 2 below),
//     medium 2:3 posters filling the tall portrait window — clearly
//     bigger than the 48px row, clearly smaller than the old full-width
//     stack; intro + email line visible; layout "grid2x2".
//  B. Click a thumbnail -> expands to the full Instagram embed block +
//     "Show less" (spanning both columns); collapse restores the grid.
//  C. Freelance untouched: still 5 small 48px thumbnails, layout "row".
//  D. Phone 390x700: same grid checks; expand one video on phone.
// Note: the sandbox has no route to instagram.com, so the expanded embed
// renders as the blockquote fallback ("Watch ... on Instagram") instead
// of the live Instagram player; the expand/collapse mechanics and the
// embed block are what this script verifies.
import { chromium } from "playwright";
import { spawn } from "node:child_process";

const BASE = "http://localhost:8132/";
const browser = await chromium.launch({
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
});
const server = spawn("bun", ["run", "preview", "--", "--port", "8132", "--strictPort"], {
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

const gridInfo = (page, contentClass) =>
  page.evaluate((contentClass) => {
    const root = document.querySelector(contentClass);
    if (!root) return { found: false };
    const grid = root.querySelector(".reel-thumb-grid2x2");
    const imgs = [...root.querySelectorAll(".reel-thumb img")].map((img) => {
      const r = img.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), y: Math.round(r.y) };
    });
    const wraps = [...root.querySelectorAll(".reel-thumb-wrap")].map((w) => ({
      id: w.dataset.reelId,
      layout: w.dataset.layout || "row",
      expanded: w.classList.contains("expanded"),
    }));
    const win = root.closest(".window") || root.parentElement;
    const winRect = win ? win.getBoundingClientRect() : null;
    const gridRect = grid ? grid.getBoundingClientRect() : null;
    return {
      found: true,
      count: imgs.length,
      sizes: imgs,
      wraps,
      hasGrid: !!grid,
      hasRow: !!root.querySelector(".reel-thumb-row"),
      hasLargeStack: !!root.querySelector(".reel-thumb-stack"),
      text: root.innerText.slice(0, 400),
      window: winRect ? { w: Math.round(winRect.width), h: Math.round(winRect.height) } : null,
      grid: gridRect ? { w: Math.round(gridRect.width), h: Math.round(gridRect.height) } : null,
    };
  }, contentClass);

const desktopIconSizes = (page) =>
  page.evaluate(() => {
    const out = {};
    document.querySelectorAll(".desktop .explorer-icon").forEach((el) => {
      const label = el.querySelector(".icon-label")?.textContent.trim();
      const img = el.querySelector(".icon img.icon-32");
      if (!label || !img) return;
      const r = img.getBoundingClientRect();
      out[label] = { w: Math.round(r.width), h: Math.round(r.height), path: el.getAttribute("data-path") };
    });
    return out;
  });

const checkDesktopIcons = (sizes, tag) => {
  log(`${tag}-icons`, sizes);
  const expect = {
    "Partnerships": 68,
    "Contact Faz": 68,
    "@food.i.cant.read": 55,
    "@8bitfaz": 55,
    "Games": null, // uniform rule: 42 desktop, 48 phone
    "My World": null,
  };
  for (const [label, h] of Object.entries(expect)) {
    const got = sizes[label];
    if (!got) fail(`${tag}: desktop icon missing: ${label}`);
    if (h !== null && got.h !== h) fail(`${tag}: ${label} icon height ${got.h}, expected ${h}`);
  }
};

const openApp = async (page, label, contentClass) => {
  await clickDesktopIcon(page, label);
  await page.waitForSelector(contentClass, { state: "visible", timeout: 15000 });
  await page.waitForTimeout(900);
};

const checkGrid = (info, tag) => {
  if (!info.found) fail(`${tag}: window not found`);
  if (info.count !== 4) fail(`${tag}: thumbnails ${info.count}, expected 4`);
  if (!info.hasGrid) fail(`${tag}: no 2x2 grid container`);
  if (info.hasRow || info.hasLargeStack) fail(`${tag}: still has the small row or large stack`);
  if (info.wraps.some((w) => w.layout !== "grid2x2")) fail(`${tag}: wrap layout not grid2x2: ${JSON.stringify(info.wraps)}`);
  // Medium size: clearly bigger than 48px, clearly smaller than the old
  // full-width stack (which was ~window width, ~400px+ wide).
  if (info.sizes.some((s) => s.h <= 100 || s.w <= 100)) fail(`${tag}: cells too small: ${JSON.stringify(info.sizes)}`);
  if (info.sizes.some((s) => s.w > 320)) fail(`${tag}: cells too big (old stack size): ${JSON.stringify(info.sizes)}`);
  // 2 columns x 2 rows: first two share a y, last two share a y, and the
  // second row is below the first.
  const ys = info.sizes.map((s) => s.y);
  const xs = info.sizes.map((s) => s.x);
  if (!(Math.abs(ys[0] - ys[1]) <= 3 && Math.abs(ys[2] - ys[3]) <= 3 && ys[2] > ys[1])) fail(`${tag}: not 2x2 rows: ${JSON.stringify(info.sizes)}`);
  if (!(xs[1] > xs[0] && xs[3] > xs[2] && Math.abs(xs[0] - xs[2]) <= 3 && Math.abs(xs[1] - xs[3]) <= 3)) fail(`${tag}: not 2x2 columns: ${JSON.stringify(info.sizes)}`);
  // Aspect ~2:3 (tall portrait posters).
  const ratio = info.sizes[0].w / info.sizes[0].h;
  if (ratio < 0.55 || ratio > 0.8) fail(`${tag}: cell aspect ${ratio.toFixed(2)} not ~2:3`);
  if (!info.text.includes("Some of the brands I've worked with")) fail(`${tag}: intro line missing`);
  if (!info.text.includes("Want to work together?")) fail(`${tag}: email line missing`);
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

  // Desktop icon sizes: Partnerships + Contact Faz back at v3 68px,
  // @ icons at 55px, the rest on the uniform rule (42px desktop).
  const dIcons = await desktopIconSizes(page);
  checkDesktopIcons(dIcons, "desktop");
  if (dIcons["Games"]?.h !== 42) fail(`desktop: Games icon height ${dIcons["Games"]?.h}, expected 42 (uniform rule)`);
  await page.screenshot({ path: "/home/hatch/workspace/partnerships-grid2x2-desktop-icons.png" });

  // A. Partnerships desktop grid
  await openApp(page, "Partnerships", ".faz-partnerships");
  const pInfo = await gridInfo(page, ".faz-partnerships");
  log("partnerships-desktop", pInfo);
  checkGrid(pInfo, "desktop");
  await page.screenshot({ path: "/home/hatch/workspace/partnerships-grid2x2-desktop.png" });

  // B. Expand first thumbnail, then collapse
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
      spansBoth: wrap?.style.gridColumn === "1 / -1",
    };
  });
  log("partnerships-expanded", pExpanded);
  if (!pExpanded.expanded || !pExpanded.hasEmbed || !pExpanded.hasCollapse) fail("Partnerships thumbnail did not expand into the embed");
  if (!pExpanded.spansBoth) fail("Expanded video does not span both grid columns");
  await page.screenshot({ path: "/home/hatch/workspace/partnerships-grid2x2-expanded.png" });
  await page.locator(".faz-partnerships .reel-collapse").first().click();
  await page.waitForTimeout(600);
  const pCollapsed = await gridInfo(page, ".faz-partnerships");
  log("partnerships-collapsed", { count: pCollapsed.count, sizes: pCollapsed.sizes });
  if (pCollapsed.count !== 4) fail("Partnerships did not collapse back to 4 thumbnails");
  checkGrid(pCollapsed, "desktop-collapsed");
  await closeAppWindow(page, ".faz-partnerships");

  // C. Freelance untouched — still small 48px thumbnails
  await openApp(page, "Freelance Productions and Consultations", ".faz-freelance");
  const fInfo = await page.evaluate(() => {
    const root = document.querySelector(".faz-freelance");
    const imgs = [...root.querySelectorAll(".reel-thumb img")].map((img) => {
      const r = img.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height) };
    });
    const wraps = [...root.querySelectorAll(".reel-thumb-wrap")].map((w) => w.dataset.layout || "row");
    return { count: imgs.length, sizes: imgs, wraps, hasGrid2x2: !!root.querySelector(".reel-thumb-grid2x2") };
  });
  log("freelance-desktop", fInfo);
  if (fInfo.count !== 5) fail(`Freelance thumbnails: ${fInfo.count}, expected 5`);
  // 44x48 measured: the 2px button border takes 4px of the 48px wrap —
  // identical to My World's rows (documented in the small-videos round).
  if (fInfo.sizes.some((s) => s.h !== 48 || s.w < 40 || s.w > 48)) fail(`Freelance thumbs changed size: ${JSON.stringify(fInfo.sizes)}`);
  if (fInfo.wraps.some((l) => l !== "row") || fInfo.hasGrid2x2) fail("Freelance picked up the grid layout");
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

  // Phone icon sizes: Partnerships + Contact Faz at v3 68px, @ icons
  // at 55px, the rest on the uniform phone rule (48px).
  const pIcons = await desktopIconSizes(phone);
  checkDesktopIcons(pIcons, "phone");
  if (pIcons["Games"]?.h !== 48) fail(`phone: Games icon height ${pIcons["Games"]?.h}, expected 48 (uniform phone rule)`);
  await phone.screenshot({ path: "/home/hatch/workspace/partnerships-grid2x2-phone-icons.png" });

  await openApp(phone, "Partnerships", ".faz-partnerships");
  const ppInfo = await gridInfo(phone, ".faz-partnerships");
  log("partnerships-phone", ppInfo);
  checkGrid(ppInfo, "phone");
  await phone.screenshot({ path: "/home/hatch/workspace/partnerships-grid2x2-phone.png" });
  // Expand one on phone
  await phone.locator(".faz-partnerships .reel-thumb").first().click();
  await phone.waitForTimeout(1800);
  const ppExpanded = await phone.evaluate(() => {
    const wrap = document.querySelector(".faz-partnerships .reel-thumb-wrap.expanded");
    return { expanded: !!wrap, hasEmbed: !!wrap?.querySelector("blockquote.instagram-media"), hasCollapse: !!wrap?.querySelector(".reel-collapse") };
  });
  log("partnerships-phone-expanded", ppExpanded);
  if (!ppExpanded.expanded || !ppExpanded.hasEmbed) fail("Phone Partnerships thumbnail did not expand");
  await phone.screenshot({ path: "/home/hatch/workspace/partnerships-grid2x2-expanded-phone.png" });
  await ctx2.close();
} finally {
  await browser.close();
  server.kill();
}
console.log("DONE");
