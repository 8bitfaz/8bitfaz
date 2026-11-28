// Instrumented repro: touch-draw in Paint, tap X, poll z-indexes over time.
// Runs the flow 3 times to catch an intermittent stacking race.
import { chromium } from 'playwright';

const clickDesktopIcon = async (page, label) => {
  await page.evaluate((label) => {
    const icon = [...document.querySelectorAll('.desktop .explorer-icon')].find(
      (el) => el.querySelector('.icon-label')?.textContent.trim() === label,
    );
    if (!icon) throw new Error(`desktop icon not found: ${label}`);
    (icon.querySelector('.icon-image, img, .icon') || icon).click();
  }, label);
};

const closeWindowByTitle = async (page, title) => {
  await page.evaluate((title) => {
    const win = [...document.querySelectorAll('.window')].find(
      (w) => (w.querySelector('.window-title')?.textContent.trim() || '').includes(title),
    );
    win?.querySelector('.window-close-button')?.click();
  }, title);
};

async function touchDraw(page, box) {
  const cdp = await page.context().newCDPSession(page);
  const x0 = box.x + 60, y0 = box.y + 80, x1 = box.x + 160, y1 = box.y + 180;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0, id: 1 }] });
  for (let i = 1; i <= 10; i++) {
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + ((x1 - x0) * i) / 10, y: y0 + ((y1 - y0) * i) / 10, id: 1 }] });
    await page.waitForTimeout(30);
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });

for (let run = 1; run <= 3; run++) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 700 },
    hasTouch: true,
    isMobile: true,
    deviceScaleFactor: 2,
  });
  const page = await context.newPage();
  page.on('pageerror', (e) => console.log(`[run ${run}] PAGEEXCEPTION:`, String(e).slice(0, 150)));
  await page.goto('http://localhost:8931/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('.desktop', { timeout: 60000 });
  await page.waitForTimeout(3000);
  await closeWindowByTitle(page, 'My World');
  await page.waitForTimeout(800);
  await clickDesktopIcon(page, 'Paint');
  await page.waitForTimeout(4000);

  const canvas = page.locator('.paint-container canvas').first();
  const box = await canvas.boundingBox();
  await touchDraw(page, box);
  await page.waitForTimeout(500);
  const saved = await page.evaluate(() => window.saved);
  console.log(`[run ${run}] saved after touch-draw:`, saved);

  // Find the Paint X button and tap it with a real touch tap
  const pt = await page.evaluate(() => {
    const win = [...document.querySelectorAll('.window')].find(
      (w) => (w.querySelector('.window-title')?.textContent.trim() || '').includes('Paint'),
    );
    const btn = win?.querySelector('.window-close-button');
    if (!btn) return null;
    const r = btn.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  await page.touchscreen.tap(pt.x, pt.y);

  // Poll z-indexes for 4s
  for (let i = 0; i < 16; i++) {
    await page.waitForTimeout(250);
    const snap = await page.evaluate(() => {
      const paint = [...document.querySelectorAll('.window')].find(
        (w) => (w.querySelector('.window-title')?.textContent.trim() || '').includes('untitled'),
      );
      const dlg = [...document.querySelectorAll('.window')].find(
        (w) => (w.textContent || '').includes('Save changes'),
      );
      const out = { zCounter: window.$Window ? window.$Window.Z_INDEX : 'n/a', paintZ: paint ? getComputedStyle(paint).zIndex : null, dialogZ: dlg ? getComputedStyle(dlg).zIndex : null };
      if (dlg) {
        const r = dlg.getBoundingClientRect();
        const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        out.dialogTopHit = dlg.contains(el);
      }
      return out;
    });
    console.log(`[run ${run}] t=${(i + 1) * 250}ms`, JSON.stringify(snap));
    if (snap.dialogZ !== null && snap.paintZ !== null) break;
  }
  await page.screenshot({ path: `/tmp/paint-dialog-run${run}.png` });
  await context.close();
}
await browser.close();
