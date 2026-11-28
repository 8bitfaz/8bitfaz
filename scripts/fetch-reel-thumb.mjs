// Fetch the poster image for reel DQbr_5pDFCH from Instagram and save it
// as src/assets/reel-thumbs/DQbr_5pDFCH.jpg (1080x1920-ish portrait poster).
import { chromium } from "playwright-core";
import fs from "node:fs";

const REEL = "DQbr_5pDFCH";
const OUT = new URL(
  `../src/assets/reel-thumbs/${REEL}.jpg`,
  import.meta.url,
).pathname;

const browser = await chromium.launch({
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
});
const ctx = await browser.newContext({
  userAgent:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  viewport: { width: 1280, height: 800 },
});
const page = await ctx.newPage();
await page.goto(`https://www.instagram.com/reel/${REEL}/`, {
  waitUntil: "domcontentloaded",
  timeout: 60000,
});
await page.waitForTimeout(9000);

const found = await page.evaluate(() => {
  const imgs = [...document.querySelectorAll("img")]
    .map((i) => ({ src: i.currentSrc || i.src, w: i.naturalWidth, h: i.naturalHeight }))
    .filter((i) => i.src && (i.src.includes("scontent") || i.src.includes("cdninstagram")));
  const og = document.querySelector('meta[property="og:image"]');
  return { imgs, og: og ? og.getAttribute("content") : null, title: document.title };
});
console.log("title:", found.title);
console.log("og:image:", found.og);
for (const i of found.imgs) console.log("img:", i.w + "x" + i.h, i.src.slice(0, 160));

// Pick the tallest portrait image (reel poster), prefer og:image.
let url = found.og;
const portrait = found.imgs
  .filter((i) => i.h > i.w && i.h >= 600)
  .sort((a, b) => b.w * b.h - a.w * a.h)[0];
if (portrait) url = portrait.src;
if (!url) {
  console.log("NO POSTER FOUND");
  await browser.close();
  process.exit(1);
}
console.log("downloading:", url.slice(0, 160));
const res = await ctx.request.get(url);
if (!res.ok()) {
  console.log("download failed:", res.status());
  await browser.close();
  process.exit(1);
}
const buf = await res.body();
fs.writeFileSync(OUT, buf);
console.log("saved", OUT, buf.length, "bytes");
await browser.close();
