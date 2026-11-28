// Repro the taskbar mechanism properly: Paint must be UNFOCUSED when its
// taskbar button is tapped -> Paint gets z 1001 via System.incrementZIndex().
// Then close Paint and see where the "Save changes?" dialog lands.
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

const browser = await chromium.launch({ args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu'] });
const context = await browser.newContext({
  viewport: { width: 390, height: 700 },
  hasTouch: true,
  isMobile: true,
  deviceScaleFactor: 2,
});
const page = await context.newPage();
page.on('pageerror', (e) => console.log('PAGEEXCEPTION:', String(e).slice(0, 150)));
await page.goto('http://localhost:8931/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForSelector('.desktop', { timeout: 60000 });
await page.waitForTimeout(3000);

// My World auto-opened at boot; open Paint on top of it
await clickDesktopIcon(page, 'Paint');
await page.waitForTimeout(4000);

// Draw a stroke
const canvas = page.locator('.paint-container canvas').first();
const box = await canvas.boundingBox();
await page.mouse.move(box.x + 40, box.y + 60);
await page.mouse.down();
await page.mouse.move(box.x + 140, box.y + 160, { steps: 12 });
await page.mouse.up();
await page.waitForTimeout(500);
console.log('saved:', await page.evaluate(() => window.saved));

// Focus My World (so Paint is UNFOCUSED), via its taskbar button
const mwBtn = page.locator('.taskbar-button', { hasText: 'My World' }).first();
await mwBtn.click({ timeout: 5000 });
await page.waitForTimeout(800);
console.log('After focusing My World:', JSON.stringify(await page.evaluate(() => {
  const t = (title) => {
    const w = [...document.querySelectorAll('.window')].find(
      (x) => (x.querySelector('.window-title')?.textContent.trim() || '').includes(title),
    );
    return w ? getComputedStyle(w).zIndex : null;
  };
  return { paintZ: t('untitled'), myWorldZ: t('My World'), wmHighest: window.System?.getHighestZIndex?.() };
})));

// Now tap Paint's taskbar button while Paint is unfocused -> z 1001
const paintBtn = page.locator('.taskbar-button', { hasText: 'Paint' }).first();
await paintBtn.click({ timeout: 5000 });
await page.waitForTimeout(800);
console.log('After Paint taskbar tap (unfocused):', JSON.stringify(await page.evaluate(() => {
  const w = [...document.querySelectorAll('.window')].find(
    (x) => (x.querySelector('.window-title')?.textContent.trim() || '').includes('untitled'),
  );
  return { paintZ: w ? getComputedStyle(w).zIndex : null, wmHighest: window.System?.getHighestZIndex?.() };
})));

// Tap Paint's X button
const pt = await page.evaluate(() => {
  const win = [...document.querySelectorAll('.window')].find(
    (w) => (w.querySelector('.window-title')?.textContent.trim() || '').includes('untitled'),
  );
  const btn = win?.querySelector('.window-close-button');
  if (!btn) return null;
  const r = btn.getBoundingClientRect();
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
});
await page.touchscreen.tap(pt.x, pt.y);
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
console.log('After close (Paint raised via taskbar):', JSON.stringify(result, null, 1));
await page.screenshot({ path: '/tmp/paint-dialog-taskbar2.png' });
await browser.close();
