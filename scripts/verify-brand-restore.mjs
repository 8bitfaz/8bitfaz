// Brand folders restore verification (production build :8130):
//  A. Desktop labels: @food.i.cant.read (red can) and @8bitfaz (face)
//     present in column 1; plain "8bitfaz" / "Food I Can't Read" absent.
//  B. Single-click each @ folder -> popup to its Instagram profile.
//  C. Phone 390x700 desktop: same label check, screenshot.
import { chromium } from "playwright";
import { spawn } from "node:child_process";

const BASE = "http://localhost:8130/";
const browser = await chromium.launch({
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
});
const server = spawn("bun", ["run", "preview", "--", "--port", "8130", "--strictPort"], {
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

const desktopLabels = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll(".desktop .explorer-icon .icon-label")].map(
      (el) => el.textContent.trim(),
    ),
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
  await page.screenshot({ path: "/home/hatch/workspace/brand-restore-desktop.png" });

  // B. Instagram popups
  const ficrUrl = await clickIcon(page, "@food.i.cant.read");
  log("ficr-popup", ficrUrl);
  await page.waitForTimeout(500);
  const fazUrl = await clickIcon(page, "@8bitfaz");
  log("faz-popup", fazUrl);
  await page.waitForTimeout(500);
  await ctx.close();

  // C. Phone 390x700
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
  log("phone-check", {
    ficr: phoneLabels.includes("@food.i.cant.read"),
    faz: phoneLabels.includes("@8bitfaz"),
    noPlain8bitfaz: !phoneLabels.includes("8bitfaz"),
    noPlainFicr: !phoneLabels.includes("Food I Can't Read"),
  });
  await phone.screenshot({ path: "/home/hatch/workspace/brand-restore-phone.png" });
  await ctx2.close();
} finally {
  await browser.close();
  server.kill();
}
console.log("DONE");
