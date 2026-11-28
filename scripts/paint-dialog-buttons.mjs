// Verify the Paint save dialog's buttons still behave exactly as before (phone):
// Cancel -> Paint stays open; close again -> dialog -> No -> Paint closes.
import { chromium } from 'playwright';

const openPaintAndDraw = async (page) => {
  await page.evaluate(() => {
    const icon = [...document.querySelectorAll('.desktop .explorer-icon')].find(
      (el) => el.querySelector('.icon-label')?.textContent.trim() === 'Paint',
    );
    (icon.querySelector('.icon-image, img, .icon') || icon).click();
  });
  await page.waitForTimeout(4000);
  const canvas = page.locator('.paint-container canvas').first();
  const box = await canvas.boundingBox();
  await page.mouse.move(box.x + 40, box.y + 60);
  await page.mouse.down();
  await page.mouse.move(box.x + 140, box.y + 160, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(500);
};

const closePaint = async (page) => {
  const pt = await page.evaluate(() => {
    const win = [...document.querySelectorAll('.window')].find(
      (w) => (w.querySelector('.window-title')?.textContent.trim() || '').includes('untitled'),
    );
    const btn = win?.querySelector('.window-close-button');
    if (!btn) return null;
    const r = btn.getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  if (!pt) return false;
  await page.touchscreen.tap(pt.x, pt.y);
  await page.waitForTimeout(2500);
  return true;
};

const dialogPresent = () => page.evaluate(() =>
  !!([...document.querySelectorAll('.window')].find(
    (w) => (w.textContent || '').includes('Save changes'),
  )),
);

const clickDialogButton = async (page, label) => {
  await page.evaluate((label) => {
    const dlg = [...document.querySelectorAll('.window')].find(
      (w) => (w.textContent || '').includes('Save changes'),
    );
    const btn = [...dlg.querySelectorAll('button')].find((b) => b.textContent.trim() === label);
    btn?.click();
  }, label);
  await page.waitForTimeout(1500);
};

const paintOpen = () => page.evaluate(() =>
  !!([...document.querySelectorAll('.window')].find(
    (w) => (w.querySelector('.window-title')?.textContent.trim() || '').includes('untitled'),
  )),
);

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
const context = await browser.newContext({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
const page = await context.newPage();
page.on('pageerror', (e) => console.log('PAGEEXCEPTION:', String(e).slice(0, 150)));
await page.goto('http://localhost:8931/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForSelector('.desktop', { timeout: 60000 });
await page.waitForTimeout(3000);
await page.evaluate(() => {
  const win = [...document.querySelectorAll('.window')].find(
    (w) => (w.querySelector('.window-title')?.textContent.trim() || '').includes('My World'),
  );
  win?.querySelector('.window-close-button')?.click();
});
await page.waitForTimeout(800);

await openPaintAndDraw(page);
console.log('saved after draw:', await page.evaluate(() => window.saved));
await closePaint(page);
console.log('dialog after close:', await dialogPresent());
await clickDialogButton(page, 'Cancel');
console.log('after Cancel -> paint still open:', await paintOpen(), '| dialog present:', await dialogPresent());
await closePaint(page);
console.log('dialog after 2nd close:', await dialogPresent());
await clickDialogButton(page, 'No');
await page.waitForTimeout(1000);
console.log('after No -> paint open:', await paintOpen(), '| dialog present:', await dialogPresent());
await browser.close();
