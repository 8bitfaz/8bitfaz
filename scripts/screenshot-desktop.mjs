#!/usr/bin/env node
// Screenshot the running Win98 build's desktop for the Internet
// Explorer start page (public/8bitfaz/desktop-screenshot.png).
import { chromium } from "playwright-core";

const url = "http://localhost:5173/win98-web/";
const out = new URL(
  "../public/8bitfaz/desktop-screenshot.png",
  import.meta.url,
).pathname;

const browser = await chromium.launch({
  // Playwright cache build (downloaded via curl into ~/.cache/ms-playwright).
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
await page.goto(url, { waitUntil: "domcontentloaded" });
// Boot: BIOS terminal log, then the 2s splash, then the desktop + the
// auto-opened My World window.
await page.waitForSelector(".desktop", { timeout: 60000 });
await page.waitForSelector("text=Welcome to 8bitfaz.com", { timeout: 60000 });
await page.waitForTimeout(2500); // let icons/thumbnails settle
const screen = await page.$("#screen");
await screen.screenshot({ path: out });
console.log("saved", out);
await browser.close();
