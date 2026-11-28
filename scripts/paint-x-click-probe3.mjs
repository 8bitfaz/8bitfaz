// Controlled test: v1 sequence (move/down/100ms/up) + taskbar dance only.
// Does the X click still fire?
import { chromium } from 'playwright';

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, hasTouch: false, isMobile: false });
const page = await context.newPage();
page.on('pageerror', (e) => console.log('PAGEEXCEPTION:', String(e).slice(0, 150)));
await page.goto('http://localhost:8931/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForSelector('.desktop', { timeout: 60000 });
await page.waitForTimeout(3000);

await page.evaluate(() => {
  const icon = [...document.querySelectorAll('.desktop .explorer-icon')].find(
    (el) => el.querySelector('.icon-label')?.textContent.trim() === 'Paint',
  );
  (icon.querySelector('.icon-image, img, .icon') || icon).click();
});
await page.waitForTimeout(4000);

// Draw so saved=false
const canvas = page.locator('.paint-container canvas').first();
const box = await canvas.boundingBox();
await page.mouse.move(box.x + 40, box.y + 60);
await page.mouse.down();
await page.mouse.move(box.x + 140, box.y + 160, { steps: 12 });
await page.mouse.up();
await page.waitForTimeout(500);
console.log('saved:', await page.evaluate(() => window.saved));

// Taskbar dance: focus My World, then Paint
await page.locator('.taskbar-button', { hasText: 'My World' }).first().click({ timeout: 5000 });
await page.waitForTimeout(800);
await page.locator('.taskbar-button', { hasText: 'Paint' }).first().click({ timeout: 5000 });
await page.waitForTimeout(800);

// Dismiss jsPaint update-check window if present
await page.evaluate(() => {
  const about = [...document.querySelectorAll('.window')].find(
    (w) => (w.querySelector('.window-title')?.textContent.trim() || '') === 'Paint'
      && (w.textContent || '').includes('JS Paint Version'),
  );
  about?.querySelector('.window-close-button')?.click();
});
await page.waitForTimeout(500);

const pt = await page.evaluate(() => {
  const win = [...document.querySelectorAll('.window')].find(
    (w) => (w.querySelector('.window-title')?.textContent.trim() || '').includes('untitled'),
  );
  const btn = win?.querySelector('.window-close-button');
  const r = btn.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
});
console.log('X center:', JSON.stringify(pt), 'el at point:', await page.evaluate((pt) => {
  const el = document.elementFromPoint(pt.x, pt.y);
  return el ? el.className : null;
}, pt));

await page.evaluate(() => {
  window.__events = [];
  const win = [...document.querySelectorAll('.window')].find(
    (w) => (w.querySelector('.window-title')?.textContent.trim() || '').includes('untitled'),
  );
  const btn = win.querySelector('.window-close-button');
  for (const t of ['pointerdown', 'mousedown', 'mouseup', 'click', 'pointerup']) {
    btn.addEventListener(t, () => window.__events.push('btn:' + t), true);
  }
  document.addEventListener('click', (e) => window.__events.push('doc-click:' + (e.target.className || e.target.tagName)), true);
});

// v1 sequence: move, down, wait 100ms, up
await page.mouse.move(pt.x, pt.y);
await page.mouse.down();
await page.waitForTimeout(100);
console.log('after down:', JSON.stringify(await page.evaluate(() => ({
  events: window.__events,
  elAtPoint: (() => { const el = document.elementFromPoint(840, 43.5); return el ? el.className : null; })(),
  active: document.activeElement?.className || document.activeElement?.tagName,
}))));
await page.mouse.up();
await page.waitForTimeout(300);
console.log('after up:', JSON.stringify(await page.evaluate(() => window.__events)));
await page.waitForTimeout(2500);
console.log('windows now:', JSON.stringify(await page.evaluate(() =>
  [...document.querySelectorAll('.window')].map((w) => ({
    title: w.querySelector('.window-title')?.textContent.trim(),
    z: getComputedStyle(w).zIndex,
    hasSave: (w.textContent || '').includes('Save changes'),
  })),
)));
await page.screenshot({ path: '/tmp/paint-dialog-desktop.png' });
await browser.close();
