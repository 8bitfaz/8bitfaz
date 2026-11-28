// Desktop verification (normal flow, as Faz uses it on his computer):
// open Paint, draw, click X with the mouse, dialog must be on top.
import { chromium } from 'playwright';

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: false, isMobile: false });
const page = await context.newPage();
page.on('pageerror', (e) => console.log('PAGEEXCEPTION:', String(e).slice(0, 150)));
await page.goto('http://localhost:8931/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForSelector('.desktop', { timeout: 60000 });
await page.waitForTimeout(3000);

// Close auto-opened My World so only Paint is on screen
await page.evaluate(() => {
  const win = [...document.querySelectorAll('.window')].find(
    (w) => (w.querySelector('.window-title')?.textContent.trim() || '').includes('My World'),
  );
  win?.querySelector('.window-close-button')?.click();
});
await page.waitForTimeout(800);

await page.evaluate(() => {
  const icon = [...document.querySelectorAll('.desktop .explorer-icon')].find(
    (el) => el.querySelector('.icon-label')?.textContent.trim() === 'Paint',
  );
  (icon.querySelector('.icon-image, img, .icon') || icon).click();
});
await page.waitForTimeout(4000);

// Dismiss jsPaint's update-check window if it appeared (offline sandbox artifact)
await page.evaluate(() => {
  const about = [...document.querySelectorAll('.window')].find(
    (w) => (w.querySelector('.window-title')?.textContent.trim() || '') === 'Paint'
      && (w.textContent || '').includes('JS Paint Version'),
  );
  about?.querySelector('.window-close-button')?.click();
});
await page.waitForTimeout(500);

const canvas = page.locator('.paint-container canvas').first();
const box = await canvas.boundingBox();
await page.mouse.move(box.x + 40, box.y + 60);
await page.mouse.down();
await page.mouse.move(box.x + 140, box.y + 160, { steps: 12 });
await page.mouse.up();
await page.waitForTimeout(500);
console.log('saved:', await page.evaluate(() => window.saved));

const pt = await page.evaluate(() => {
  const win = [...document.querySelectorAll('.window')].find(
    (w) => (w.querySelector('.window-title')?.textContent.trim() || '').includes('untitled'),
  );
  const btn = win?.querySelector('.window-close-button');
  const r = btn.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
});
await page.mouse.click(pt.x, pt.y);
await page.waitForTimeout(3000);

const result = await page.evaluate(() => {
  const paint = [...document.querySelectorAll('.window')].find(
    (w) => (w.querySelector('.window-title')?.textContent.trim() || '').includes('untitled'),
  );
  const dlg = [...document.querySelectorAll('.window')].find(
    (w) => (w.textContent || '').includes('Save changes'),
  );
  let hit = null;
  if (dlg) {
    const r = dlg.getBoundingClientRect();
    const el = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    hit = { topIsDialog: dlg.contains(el), topClass: el ? String(el.className).slice(0, 60) : null };
  }
  return { paintZ: paint ? getComputedStyle(paint).zIndex : null, dialogZ: dlg ? getComputedStyle(dlg).zIndex : null, dialogFound: !!dlg, hit };
});
console.log('Desktop normal flow:', JSON.stringify(result, null, 1));
await page.screenshot({ path: '/tmp/paint-dialog-desktop.png' });
await browser.close();
