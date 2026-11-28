// My Computer removal + brand icon size verification (production build :8131):
//  A. Desktop labels: @food.i.cant.read and @8bitfaz present; plain
//     "8bitfaz" / "Food I Can't Read" absent; no "My Computer" anywhere
//     in the visible page text.
//  B. Icon heights: brand icons 55px tall, every other desktop icon 42px
//     (desktop viewport); 55px vs 48px on phone.
//  C. Single-click each @ folder -> popup to its Instagram profile.
//  D. Explorer: open Games, type "/" in the address bar + Enter -> must
//     land on Desktop (no root/drives view); status bar has no
//     "My Computer" text.
//  E. Phone 390x700 desktop: same label + height checks, screenshot.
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

const desktopLabels = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll(".desktop .explorer-icon .icon-label")].map(
      (el) => el.textContent.trim(),
    ),
  );

const iconHeights = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll(".desktop .explorer-icon")].map((el) => {
      const img = el.querySelector("img.icon-32") || el.querySelector("img");
      return {
        label: el.querySelector(".icon-label")?.textContent.trim(),
        path: el.getAttribute("data-path"),
        height: img ? Math.round(img.getBoundingClientRect().height) : null,
      };
    }),
  );

const clickIcon = async (page, label) => {
  const popupPromise = page.waitForEvent("popup", { timeout: 15000 }).catch(() => null);
  await page.evaluate((label) => {
    const icon = [...document.querySelectorAll(".desktop .explorer-icon")].find(
      (el) => el.querySelector(".icon-label")?.textContent.trim() === label,
    );
    icon.querySelector(".icon-image, img, .icon")?.click() || icon.click();
  }, label);
  const popup = await popupPromise;
  return popup ? popup.url() : null;
};

try {
  await waitServer();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".start-button", { state: "visible", timeout: 60000 });
  await page.waitForSelector(".faz-about", { state: "visible", timeout: 60000 });
  await page.waitForTimeout(1000);
  await page.locator("#about-faz .window-close-button").first().click();
  await page.waitForTimeout(500);

  // A. Labels + no "My Computer" text anywhere visible
  const labels = await desktopLabels(page);
  log("desktop-labels", labels);
  log("at-folders-present", {
    ficr: labels.includes("@food.i.cant.read"),
    faz: labels.includes("@8bitfaz"),
  });
  log("plain-folders-absent", {
    plain8bitfaz: !labels.includes("8bitfaz"),
    plainFicr: !labels.includes("Food I Can't Read"),
  });
  const bodyText = await page.evaluate(() => document.body.innerText);
  const hasMyComputer = bodyText.includes("My Computer");
  log("no-my-computer-text", !hasMyComputer);
  if (hasMyComputer) fail("page text still contains 'My Computer'");
  if (!labels.includes("@food.i.cant.read") || !labels.includes("@8bitfaz")) fail("@ folders missing");
  if (labels.includes("8bitfaz") || labels.includes("Food I Can't Read")) fail("plain folders present");

  // B. Icon heights on desktop
  const heights = await iconHeights(page);
  log("icon-heights-desktop", heights);
  for (const h of heights) {
    const isBrand = h.path === "/Desktop/@food.i.cant.read" || h.path === "/Desktop/@8bitfaz";
    if (isBrand && h.height !== 55) fail(`brand icon ${h.label} height ${h.height}, expected 55`);
    if (!isBrand && h.height !== 42) fail(`icon ${h.label} height ${h.height}, expected 42`);
  }

  await page.screenshot({ path: "/home/hatch/workspace/no-my-computer-desktop.png" });

  // C. Instagram popups
  const ficrUrl = await clickIcon(page, "@food.i.cant.read");
  log("ficr-popup", ficrUrl);
  await page.waitForTimeout(500);
  const fazUrl = await clickIcon(page, "@8bitfaz");
  log("faz-popup", fazUrl);
  await page.waitForTimeout(500);
  await ctx.close();

  // D. Explorer root redirect: open Games, type "/" in address bar
  const ctxD = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const pageD = await ctxD.newPage();
  await pageD.goto(BASE, { waitUntil: "domcontentloaded" });
  await pageD.waitForSelector(".start-button", { state: "visible", timeout: 60000 });
  await pageD.waitForSelector(".faz-about", { state: "visible", timeout: 60000 });
  await pageD.waitForTimeout(1000);
  await pageD.locator("#about-faz .window-close-button").first().click();
  await pageD.waitForTimeout(500);
  await clickIcon(pageD, "Games");
  await pageD.waitForSelector(".address-bar-input", { state: "visible", timeout: 15000 });
  await pageD.waitForTimeout(1000);
  const addrBefore = await pageD.inputValue(".address-bar-input");
  log("explorer-address-before", addrBefore);
  await pageD.fill(".address-bar-input", "/");
  await pageD.press(".address-bar-input", "Enter");
  await pageD.waitForTimeout(1500);
  const addrAfter = await pageD.inputValue(".address-bar-input");
  log("explorer-address-after-root-nav", addrAfter);
  if (addrAfter !== "Desktop") fail(`after navigating to "/", address bar shows ${JSON.stringify(addrAfter)}, expected "Desktop"`);
  const statusText = await pageD.evaluate(() => {
    const sb = document.querySelector(".status-bar");
    return sb ? sb.innerText : null;
  });
  log("explorer-status-bar", statusText);
  if (statusText && statusText.includes("My Computer")) fail("status bar still shows My Computer");
  const explorerBody = await pageD.evaluate(() => document.body.innerText);
  if (explorerBody.includes("My Computer")) fail("page text contains My Computer after root nav");
  await pageD.screenshot({ path: "/home/hatch/workspace/no-my-computer-explorer-up.png" });
  await ctxD.close();

  // E. Phone 390x700
  const ctx2 = await browser.newContext({ viewport: { width: 390, height: 700 } });
  const phone = await ctx2.newPage();
  await phone.goto(BASE, { waitUntil: "domcontentloaded" });
  await phone.waitForSelector(".start-button", { state: "visible", timeout: 60000 });
  await phone.waitForSelector(".faz-about", { state: "visible", timeout: 60000 });
  await phone.waitForTimeout(1000);
  await phone.locator("#about-faz .window-close-button").first().click();
  await phone.waitForTimeout(500);
  const phoneLabels = await desktopLabels(phone);
  log("phone-labels", phoneLabels);
  const phoneHeights = await iconHeights(phone);
  log("icon-heights-phone", phoneHeights);
  for (const h of phoneHeights) {
    const isBrand = h.path === "/Desktop/@food.i.cant.read" || h.path === "/Desktop/@8bitfaz";
    if (isBrand && h.height !== 55) fail(`phone brand icon ${h.label} height ${h.height}, expected 55`);
    if (!isBrand && h.height !== 48) fail(`phone icon ${h.label} height ${h.height}, expected 48`);
  }
  const phoneText = await phone.evaluate(() => document.body.innerText);
  if (phoneText.includes("My Computer")) fail("phone page text contains My Computer");
  await phone.screenshot({ path: "/home/hatch/workspace/no-my-computer-phone.png" });
  await ctx2.close();
} finally {
  await browser.close();
  server.kill();
}
console.log("DONE");
