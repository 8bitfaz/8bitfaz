// My World Work-with-me videos at normal size verification (production build :8129):
//  - Work with me row now uses default thumbnail size (48px), same as FICR and 8bitfaz.
//  - Measure each row's thumbnail rendered size; report phone overflow
//    (bleed past the taskbar is acceptable to Faz per the brief).
//  - Phone 390x700, desktop 1280x800.
import { chromium } from "playwright";
import { spawn } from "node:child_process";

const BASE = "http://localhost:8129/";
const WS = "/home/hatch/workspace/";
const browser = await chromium.launch({
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
});

const server = spawn("bun", ["run", "preview", "--", "--port", "8129", "--strictPort"], {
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

async function checks(page, tag) {
  const r = await page.evaluate(() => {
    const about = document.querySelector(".faz-about");
    if (!about) return { found: false };
    const rows = {};
    let current = "intro";
    for (const el of about.querySelectorAll("h2, h3, .reel-thumb-row")) {
      if (el.tagName === "H2" || el.tagName === "H3") {
        current = el.textContent.trim();
      } else {
        const thumbs = [...el.querySelectorAll(".reel-thumb-wrap")];
        const sizes = thumbs.map((t) => {
          const b = t.getBoundingClientRect();
          return `${Math.round(b.width)}x${Math.round(b.height)}`;
        });
        rows[current] = { count: thumbs.length, sizes };
      }
    }
    const win = document.querySelector(".window");
    const winBox = win ? win.getBoundingClientRect() : null;
    return {
      found: true,
      scrollHeight: about.scrollHeight,
      clientHeight: about.clientHeight,
      overflowPx: about.scrollHeight - about.clientHeight,
      overflows: about.scrollHeight > about.clientHeight + 1,
      rows,
      windowBottom: winBox ? Math.round(winBox.bottom) : null,
      viewportHeight: window.innerHeight,
    };
  });
  console.log(`[${tag}]`, JSON.stringify(r, null, 1));
  return r;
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
  await page.waitForSelector(".faz-about", { state: "visible", timeout: 60000 }); // My World auto-opens
  await page.waitForTimeout(800); // let thumbnails settle
  const r = await checks(page, tag);
  await page.screenshot({ path: `${WS}my-world-videos-normal-${tag}.png` });
  console.log(`[${tag}] shot saved: my-world-videos-normal-${tag}.png`);
  await ctx.close();
  return r;
}

try {
  await waitServer();
  const phone = await session(390, 700, true, "phone");
  const desk = await session(1280, 800, false, "desktop");
  console.log("PHONE OVERFLOWS:", phone.overflows, "PX:", phone.overflowPx);
  console.log("PHONE WINDOW BOTTOM:", phone.windowBottom, "viewport:", phone.viewportHeight);
  console.log("DESKTOP OVERFLOWS:", desk.overflows, "PX:", desk.overflowPx);
} finally {
  await browser.close();
  server.kill();
}
console.log("done");
