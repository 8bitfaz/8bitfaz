// My Stuff shortened-text verification (production build :8128):
//  - Faz's new verbatim text in place (incl. "draw on Paint", "my art form",
//    "It's the show where I eat food I can't read", Freelance pointer).
//  - 4 FICR + 4 8bitfaz thumbnails; NO Work with me reels, NO email link.
//  - Footer "est. 2025" kept only if the phone window fits without scroll.
//  - Phone 390x700: whole window content visible, no scrolling, window
//    reaches the taskbar. Desktop 1280x800 for comparison.
import { chromium } from "playwright";
import { spawn } from "node:child_process";

const BASE = "http://localhost:8128/";
const WS = "/home/hatch/workspace/";
const browser = await chromium.launch({
  args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
});

const server = spawn("bun", ["run", "preview", "--", "--port", "8128", "--strictPort"], {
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
    const text = about.innerText;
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
    const win = document.querySelector(".window");
    const winBox = win ? win.getBoundingClientRect() : null;
    return {
      found: true,
      scrollHeight: about.scrollHeight,
      clientHeight: about.clientHeight,
      overflows: about.scrollHeight > about.clientHeight + 1,
      sections,
      totalThumbs: thumbs.length,
      thumbs,
      hasFooter: text.includes("est. 2025"),
      hasEmailLink: !!about.querySelector('a[href^="mailto:"]'),
      textChecks: {
        drawOnPaint: text.includes("draw on Paint"),
        myArtForm: text.includes("Making videos is my art form"),
        eatFoodICantRead: text.includes("It\u2019s the show where I eat food I can\u2019t read"),
        hereAreSome: text.includes("Here are some of my Food I Can\u2019t Read videos"),
        freelancePointer: text.includes("click on the Freelance Productions & Consultations icon"),
        noOldLine: !text.includes("my favourite form of art"),
        noWeirdThings: !text.includes("Weird Things on the Internet"),
      },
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
  await page.waitForTimeout(2500); // My Stuff auto-opens
  const r = await checks(page, tag);
  await page.screenshot({ path: `${WS}my-stuff-shortened-${tag}.png` });
  console.log(`[${tag}] shot saved: my-stuff-shortened-${tag}.png`);
  await ctx.close();
  return r;
}

try {
  await waitServer();
  const phone = await session(390, 700, true, "phone");
  const desk = await session(1280, 800, false, "desktop");
  console.log("PHONE FITS WITHOUT SCROLL:", !phone.overflows);
  console.log("PHONE WINDOW BOTTOM:", phone.windowBottom, "viewport:", phone.viewportHeight);
} finally {
  await browser.close();
  server.kill();
}
console.log("done");
