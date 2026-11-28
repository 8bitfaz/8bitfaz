// Fetch poster images for the given reel shortcodes and save them as
// src/assets/reel-thumbs/<id>.jpg — same method as fetch-reel-thumb.mjs
// (og:image or tallest portrait scontent image on the reel page).
import { chromium } from "playwright";
import fs from "node:fs";

const REELS = process.argv.slice(2);
if (REELS.length === 0) {
  console.log("usage: bun /tmp/fetch-thumbs.mjs <reel-id> ...");
  process.exit(1);
}
const OUTDIR = "/home/hatch/workspace/8bitfaz-98-win98web/src/assets/reel-thumbs";

const browser = await chromium.launch({
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
});
const ctx = await browser.newContext({
  userAgent:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  viewport: { width: 1280, height: 800 },
});

for (const REEL of REELS) {
  const OUT = `${OUTDIR}/${REEL}.jpg`;
  if (fs.existsSync(OUT)) {
    console.log(REEL, "already exists, skipping");
    continue;
  }
  const page = await ctx.newPage();
  try {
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
    console.log(REEL, "title:", found.title);
    console.log(REEL, "og:image:", found.og ? found.og.slice(0, 120) : null);
    let url = found.og;
    const portrait = found.imgs
      .filter((i) => i.h > i.w && i.h >= 600)
      .sort((a, b) => b.w * b.h - a.w * a.h)[0];
    if (portrait) url = portrait.src;
    if (!url) {
      console.log(REEL, "NO POSTER FOUND");
      continue;
    }
    console.log(REEL, "downloading:", url.slice(0, 120));
    const res = await ctx.request.get(url);
    if (!res.ok()) {
      console.log(REEL, "download failed:", res.status());
      continue;
    }
    const buf = await res.body();
    fs.writeFileSync(OUT, buf);
    console.log(REEL, "saved", OUT, buf.length, "bytes");
  } catch (e) {
    console.log(REEL, "ERROR:", String(e).slice(0, 200));
  } finally {
    await page.close();
  }
}
await browser.close();
console.log("done");
