// Minimal probe: does a real mouse click on Paint's X fire a click event on desktop?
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
  icon.querySelector('.icon-image, img, .icon')?.click() || icon.click();
});
await page.waitForTimeout(4000);
const canvas = page.locator('.paint-container canvas').first();
const box = await canvas.boundingBox();
await page.mouse.move(box.x + 40, box.y + 60);
await page.mouse.down();
await page.mouse.move(box.x + 140, box.y + 160, { steps: 12 });
await page.mouse.up();
await page.waitForTimeout(500);
console.log('saved:', await page.evaluate(() => window.saved));
const mwBtn = page.locator('.taskbar-button', { hasText: 'My World' }).first();
await mwBtn.click({ timeout: 5000 });
await page.waitForTimeout(800);
const paintBtn = page.locator('.taskbar-button', { hasText: 'Paint' }).first();
await paintBtn.click({ timeout: 5000 });
await page.waitForTimeout(800);
console.log('z before X click:', JSON.stringify(await page.evaluate(() => {
  const w = [...document.querySelectorAll('.window')].find(
    (x) => (x.querySelector('.window-title')?.textContent.trim() || '').includes('untitled'),
  );
  return w ? getComputedStyle(w).zIndex : null;
})));

const pt = await page.evaluate(() => {
  const win = [...document.querySelectorAll('.window')].find(
    (w) => (w.querySelector('.window-title')?.textContent.trim() || '').includes('untitled'),
  );
  const btn = win?.querySelector('.window-close-button');
  const r = btn.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
});
console.log('X center:', JSON.stringify(pt));

await page.evaluate(() => {
  window.__events = [];
  const win = [...document.querySelectorAll('.window')].find(
    (w) => (w.querySelector('.window-title')?.textContent.trim() || '').includes('untitled'),
  );
  const btn = win.querySelector('.window-close-button');
  for (const t of ['pointerdown', 'mousedown', 'mouseup', 'click', 'pointerup']) {
    btn.addEventListener(t, () => window.__events.push(t), true);
  }
  document.addEventListener('click', (e) => window.__events.push('doc-click:' + (e.target.className || e.target.tagName)), true);
});

await page.mouse.click(pt.x, pt.y);
await page.waitForTimeout(100);
console.log('after click:', JSON.stringify(await page.evaluate(() => window.__events)));
console.log('after down:', JSON.stringify(await page.evaluate(() => ({
  events: window.__events,
  underPointer: (() => { const el = document.elementFromPoint(...[window.__pt?.x ?? 0, window.__pt?.y ?? 0]); return el?.className || null; })(),
  active: document.activeElement?.className || document.activeElement?.tagName,
}))));
await page.waitForTimeout(2000);
console.log('windows now:', JSON.stringify(await page.evaluate(() =>
  [...document.querySelectorAll('.window')].map((w) => ({
    title: w.querySelector('.window-title')?.textContent.trim(),
    z: getComputedStyle(w).zIndex,
    text: (w.textContent || '').replace(/\s+/g, ' ').slice(0, 120),
  })),
)));
console.log('elements at click point:', JSON.stringify(await page.evaluate((pt) => {
  return document.elementsFromPoint(pt.x, pt.y).slice(0, 6).map((el) => el.className || el.tagName);
}, { x: 840, y: 43.5 })));
console.log('overlay present:', await page.evaluate(() => !!document.querySelector('.modal-overlay')));
await browser.close();
