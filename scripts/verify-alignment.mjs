// Alignment + My Stuff ratio verification (production build :8128):
//  - Measure desktop icon image boxes: Contact Faz vs @8bitfaz (same row)
//    and vs the other column-2 icons — centres should line up after the
//    mail-48.png padding fix.
//  - My Stuff open: 4 FICR + 4 8bitfaz thumbnails.
//  - Screenshots: My Stuff open at desktop 1280x800 and phone 390x700
//    (the phone browser size, NOT full screen).
import { chromium } from "playwright";

const BASE = "http://localhost:8128/";
const WS = "/home/hatch/workspace/";
const browser = await chromium.launch({
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
});

async function measureIcons(page, tag) {
  const r = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll(".desktop .explorer-icon")) {
      const label = el.querySelector(".icon-label")?.textContent?.trim() || "?";
      const img = el.querySelector(".icon img");
      if (!img) continue;
      const b = img.getBoundingClientRect();
      out.push({
        label,
        top: Math.round(b.top),
        height: Math.round(b.height),
        centerY: Math.round(b.top + b.height / 2),
        left: Math.round(b.left),
      });
    }
    return out;
  });
  console.log(`[${tag}] desktop icons:`, JSON.stringify(r, null, 1));
  const byLabel = Object.fromEntries(r.map((x) => [x.label, x]));
  const cf = byLabel["Contact Faz"];
  const faz = byLabel["@8bitfaz"];
  if (cf && faz) {
    console.log(
      `[${tag}] ALIGNMENT: Contact Faz centerY=${cf.centerY} vs @8bitfaz centerY=${faz.centerY} (same row) — diff ${Math.abs(cf.centerY - faz.centerY)}px; heights ${cf.height} vs ${faz.height}`,
    );
  }
  return r;
}

async function myStuffChecks(page, tag) {
  const r = await page.evaluate(() => {
    const about = document.querySelector(".faz-about");
    if (!about) return { found: false };
    const thumbs = [...about.querySelectorAll(".reel-thumb-wrap")].map(
      (t) => t.dataset.reelId,
    );
    const sections = {};
    let current = "intro";
    for (const el of about.querySelectorAll("h2, h3, .reel-thumb-row")) {
      if (el.tagName === "H2" || el.tagName === "H3")
        current = el.textContent.trim();
      else sections[current] = el.querySelectorAll(".reel-thumb-wrap").length;
    }
    return { found: true, sections, totalThumbs: thumbs.length, thumbs };
  });
  console.log(`[${tag}] My Stuff:`, JSON.stringify(r));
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
  await measureIcons(page, tag);
  await page.screenshot({ path: `${WS}my-stuff-phone-ratio-${tag}.png` });
  console.log(`[${tag}] shot saved: my-stuff-phone-ratio-${tag}.png`);
  await ctx.close();
}

await session(1280, 800, false, "desktop");
await session(390, 700, true, "phone");
await browser.close();
console.log("done");
