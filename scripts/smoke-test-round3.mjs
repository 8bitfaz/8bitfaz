#!/usr/bin/env node
// Round-3 smoke test against the dev server: single-click open,
// thumbnail expand, Start menu items, IE start page, games folder.
import { chromium } from "playwright-core";

const url = process.argv[2] || "http://localhost:5173/win98-web/";
const results = [];
const check = (name, ok, extra = "") =>
  results.push(`${ok ? "PASS" : "FAIL"} — ${name}${extra ? ` (${extra})` : ""}`);

const browser = await chromium.launch({
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
page.on("pageerror", (e) => results.push(`PAGEERROR — ${e.message}`));
await page.goto(url, { waitUntil: "domcontentloaded" });
await page.waitForSelector(".desktop", { timeout: 60000 });
await page.waitForSelector("text=Welcome to 8bitfaz.com", { timeout: 60000 });
await page.waitForTimeout(1500);

// 1. Desktop order: first four icons top of the desktop
const labels = await page.$$eval(
  ".desktop .explorer-icon .icon-label",
  (els) => els.slice(0, 6).map((e) => e.textContent.trim()),
);
check(
  "desktop top order",
  labels[0] === "My World" &&
    labels[1] === "Food I Can't Read" &&
    labels[2] === "Freelance Productions and Consultations" &&
    labels[3] === "8bitfaz",
  labels.slice(0, 4).join(" | "),
);

// 2. Single-click opens Partnerships window
await page.click('.desktop .explorer-icon[data-name="Partnerships.lnk.json"]');
await page.waitForSelector("text=Some of the brands Faz has worked with", { timeout: 15000 });
check("single-click opens Partnerships", true);
// Bring My World back to the front via its taskbar button.
await page.click('.taskbar-button[for="about-faz"]', { timeout: 5000 });

// 3. Thumbnail expand in My World: click first FICR thumbnail, expect an instagram embed blockquote
await page.click(".faz-about .reel-thumb", { timeout: 15000 });
await page.waitForSelector(".faz-about .instagram-media", { timeout: 20000 });
check("thumbnail expands to Instagram embed", true);
// collapse again
await page.click(".faz-about .reel-collapse", { timeout: 5000 }).catch(() => {});
const thumbBack = await page.$(".faz-about .reel-thumb");
check("thumbnail collapses back", !!thumbBack);

// 4. Start menu: only the social items
await page.click(".start-button");
await page.waitForSelector("#start-menu:not(.hidden)", { timeout: 10000 });
const menuItems = await page.$$eval(
  "#start-menu .start-menu-item span",
  (els) => els.map((e) => e.textContent.trim()),
);
check(
  "start menu has only the 6 social items",
  menuItems.length === 6 &&
    menuItems.includes("Food I Can't Read Instagram") &&
    menuItems.includes("Get in touch") &&
    !menuItems.some((t) => /Programs|Documents|Settings|Shut Down|Log Off/i.test(t)),
  menuItems.join(" | "),
);
await page.keyboard.press("Escape");

// 5. Freelance window via its desktop icon (single click)
await page.click('.desktop .explorer-icon[data-name="Freelance Productions and Consultations"]');
await page.waitForSelector("text=Freelance & Creative Work", { timeout: 15000 });
const watchBtns = await page.$$eval(
  ".faz-freelance button[disabled]",
  (els) => els.map((e) => e.textContent.trim()),
);
check(
  "freelance window opens with 5 disabled Watch video placeholders",
  watchBtns.length === 5 && watchBtns.every((t) => t === "Watch video"),
  `${watchBtns.length} buttons`,
);

// 6. Games folder: open it, check the 6 game shortcuts + credits file
await page.click('.desktop .explorer-icon[data-name="Games"]');
await page.waitForSelector("text=Line Rider", { timeout: 15000 });
const gameLabels = await page.$$eval(
  ".explorer-icon-view .explorer-icon .icon-label",
  (els) => els.map((e) => e.textContent.trim()),
);
check(
  "games folder lists all 6 flash games + credits",
  ["Line Rider", "QWOP (Keyboard needed)", "Helicopter Game", "N (Keyboard needed)", "Bloons", "Fancy Pants (Keyboard needed)", "Game credits"].every((g) =>
    gameLabels.some((l) => l.startsWith(g)),
  ),
  gameLabels.join(" | "),
);

// 7. Internet Explorer start page (screenshot + meta message)
await page.click('.desktop .explorer-icon[data-name="Internet Explorer"]');
await page.waitForFunction(
  () => [...document.querySelectorAll("iframe")].some((i) => (i.src || "").includes("8bitfaz/home.html")),
  null,
  { timeout: 15000 },
);
const ieFrame = page.frames().find((f) => f.url().includes("8bitfaz/home.html"));
await ieFrame.locator("text=very meta").waitFor({ timeout: 15000 });
const shot = await ieFrame.locator("img.shot").count();
check("IE start page shows screenshot + meta message", shot === 1);

console.log(results.join("\n"));
await browser.close();
