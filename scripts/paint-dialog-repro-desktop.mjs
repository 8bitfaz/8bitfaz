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
  viewport: { width: 1280, height: 800 },
  hasTouch: false,
  isMobile: false,
  deviceScaleFactor: 1,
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

// Dismiss jsPaint's update-check window ("Paint" / "JS Paint Version") if it appeared;
// it can overlap the main Paint window's X button in this offline sandbox.
await page.evaluate(() => {
  const about = [...document.querySelectorAll('.window')].find(
    (w) => (w.querySelector('.window-title')?.textContent.trim() || '') === 'Paint'
      && (w.textContent || '').includes('JS Paint Version'),
  );
  about?.querySelector('.window-close-button')?.click();
});
await page.waitForTimeout(500);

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
await page.evaluate(() => {
  const win = [...document.querySelectorAll('.window')].find(
    (w) => (w.querySelector('.window-title')?.textContent.trim() || '').includes('untitled'),
  );
  window.__closeFired = false;
  win.addEventListener('close', () => { window.__closeFired = true; }, { once: true });
  // also count clicks on the X button
  window.__xClicks = 0;
  win.querySelector('.window-close-button').addEventListener('click', () => { window.__xClicks++; });
});
console.log('click point:', JSON.stringify(pt), 'el at point:', await page.evaluate((pt) => {
  const el = document.elementFromPoint(pt.x, pt.y);
  return el ? (el.className + ' | ' + (el.closest('.window')?.querySelector('.window-title')?.textContent.trim() || '')) : null;
}, pt));
await page.mouse.click(pt.x, pt.y);
await page.waitForTimeout(1000);
console.log('close event fired:', await page.evaluate(() => window.__closeFired), 'X clicks:', await page.evaluate(() => window.__xClicks));
console.log('1s after click:', JSON.stringify(await page.evaluate(() => {
  return [...document.querySelectorAll('.window')].map((w) => ({
    title: w.querySelector('.window-title')?.textContent.trim(),
    z: getComputedStyle(w).zIndex,
    text: (w.textContent || '').slice(0, 40),
  }));
})));
await page.waitForTimeout(2000);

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
await page.screenshot({ path: '/tmp/paint-dialog-desktop.png' });
await browser.close();
