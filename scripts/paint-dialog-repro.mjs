// Repro: Paint "Save changes?" dialog stacking on a phone viewport (390x700, touch).
// Opens Paint, draws a stroke, closes it, then inspects window z-indexes.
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
      (w) => w.querySelector('.window-title')?.textContent.trim().includes(title),
    );
    win?.querySelector('.window-close-button')?.click();
  }, title);
};

const dumpWindows = (page) => page.evaluate(() => {
  const wins = [...document.querySelectorAll('.window')].map((w) => {
    const r = w.getBoundingClientRect();
    return {
      title: w.querySelector('.window-title')?.textContent.trim(),
      z: getComputedStyle(w).zIndex,
      inlineZ: w.style.zIndex,
      rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
    };
  });
  const dlg = [...document.querySelectorAll('.window')].find((w) => (w.textContent || '').includes('Save changes'));
  let hit = null;
  if (dlg) {
    const r = dlg.getBoundingClientRect();
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
    const el = document.elementFromPoint(cx, cy);
    hit = { point: [Math.round(cx), Math.round(cy)], topElement: el ? `${el.tagName}.${String(el.className).slice(0, 50)}` : null, insideDialog: dlg.contains(el) };
  }
  return { wins, dialogFound: !!dlg, hit };
});

const browser = await chromium.launch({
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'],
});
const context = await browser.newContext({
  viewport: { width: 390, height: 700 },
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 2,
});
const page = await context.newPage();
page.on('pageerror', (e) => console.log('PAGEEXCEPTION:', String(e).slice(0, 200)));
await page.goto('http://localhost:8931/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForSelector('.desktop', { timeout: 60000 });
await page.waitForTimeout(3000);

// Close the auto-opened My World window so Paint is the only window
await closeWindowByTitle(page, 'My World');
await page.waitForTimeout(800);

// Launch Paint (single click opens icons, round 3)
await clickDesktopIcon(page, 'Paint');
await page.waitForTimeout(4000);
const paintOk = await page.evaluate(() => !!document.querySelector('.paint-container'));
console.log('Paint open:', paintOk);

// Draw a stroke on the canvas
const canvas = page.locator('.paint-container canvas').first();
const box = await canvas.boundingBox();
console.log('Canvas box:', JSON.stringify(box));
if (box) {
  await page.mouse.move(box.x + 40, box.y + 60);
  await page.mouse.down();
  await page.mouse.move(box.x + 140, box.y + 160, { steps: 12 });
  await page.mouse.up();
}
await page.waitForTimeout(500);
console.log('window.saved after drawing:', await page.evaluate(() => window.saved));

console.log('Before close:', JSON.stringify(await dumpWindows(page)));

// Tap the Paint window's X button (real touch tap, like Faz on his phone)
const xBtn = page.evaluate(() => {
  const win = [...document.querySelectorAll('.window')].find(
    (w) => (w.querySelector('.window-title')?.textContent.trim() || '').includes('Paint'),
  );
  const btn = win?.querySelector('.window-close-button');
  if (!btn) return null;
  const r = btn.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
});
const pt = await xBtn;
console.log('X button at:', JSON.stringify(pt));
if (pt) await page.touchscreen.tap(pt.x, pt.y);
await page.waitForTimeout(3500);

console.log('After close:', JSON.stringify(await dumpWindows(page), null, 1));
await page.screenshot({ path: '/tmp/paint-dialog-phone.png' });
await browser.close();
