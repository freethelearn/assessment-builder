// Clicks through the whole flow in a headless browser and saves screenshots.
// Usage: node scripts/walkthrough.mjs <base url> <out dir>
// Needs Playwright: npm i -D playwright, or set PLAYWRIGHT to an installed copy.
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');

const base = process.argv[2] || 'http://localhost:4317/';
const out = process.argv[3] || '/tmp';
const browser = await chromium.launch({ headless: true, args: process.env.RESOLVE ? [`--host-resolver-rules=MAP ${process.env.RESOLVE}`] : [] });
const page = await browser.newPage({ viewport: { width: 1360, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
page.on('dialog', (d) => d.accept());

await page.goto(base, { waitUntil: 'networkidle' });
await page.screenshot({ path: `${out}/01-landing.png` });
await page.screenshot({ path: `${out}/01b-landing-full.png`, fullPage: true });
const sampleHref = await page.getAttribute('a:has-text("See the student view")', 'href');

await page.goto(base + 'build/', { waitUntil: 'networkidle' });
await page.click('button[aria-label="Grade 4"]');
await page.waitForTimeout(300);
await page.check('input[aria-label="All of Number and operations, fractions"]');
await page.click('button:has-text("Number and operations, fractions")');
await page.screenshot({ path: `${out}/02-setup.png`, fullPage: true });
await page.click('button:has-text("Build my assessment")');
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/03-review.png` });
await page.screenshot({ path: `${out}/03b-review-full.png`, fullPage: true });
const count = await page.locator('ol > li').count();

// swap the first question, then edit the second
await page.locator('button:has-text("Swap"):not([disabled])').first().click();
await page.locator('button:has-text("Edit")').nth(1).click();
await page.waitForTimeout(200);
await page.screenshot({ path: `${out}/04-editor.png` });
await page.click('button:has-text("Save question")');

await page.click('button:has-text("Finish →")');
await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/05-finish.png`, fullPage: true });
const link = await page.getAttribute('a:has-text("Open student view")', 'href');

await page.goto(link, { waitUntil: 'networkidle' });
await page.screenshot({ path: `${out}/06-take.png` });
// answer every question with the first option available, then finish
const total = await page.locator('nav[aria-label="Questions"] button').count();
for (let k = 0; k < total; k++) {
  const radio = page.locator('main input[type=radio]').first();
  const box = page.locator('main input[type=checkbox]').first();
  const text = page.locator('main input[type=text]').first();
  if (await text.count()) await text.fill('3/4');
  else if (await box.count()) { await box.check(); await page.locator('main input[type=checkbox]').nth(1).check(); }
  else if (await radio.count()) await radio.check();
  if (k === 2) await page.screenshot({ path: `${out}/07-take-q3.png` });
  if (k < total - 1) await page.click('button:has-text("Next")');
}
await page.click('button:has-text("Finish")');
await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/08-results.png` });

let elaOk = 'not run';
await page.goto(base + 'build/', { waitUntil: 'networkidle' });
await page.click('button:has-text("English language arts")');
await page.click('button[aria-label="Grade 5"]');
await page.waitForTimeout(400);
const boxes = page.locator('main label input[type=checkbox]:not([disabled])');
const nb = await boxes.count();
for (let k = 0; k < nb; k++) await boxes.nth(k).check();
await page.screenshot({ path: `${out}/09-ela-setup.png`, fullPage: true });
await page.click('button:has-text("Build my assessment")');
await page.waitForTimeout(400);
await page.screenshot({ path: `${out}/10-ela-review.png` });
await page.click('button:has-text("Finish →")');
await page.waitForTimeout(500);
const elaLink = await page.getAttribute('a:has-text("Open student view")', 'href');
await page.goto(elaLink, { waitUntil: 'networkidle' });
await page.screenshot({ path: `${out}/11-ela-take.png` });
elaOk = 'ok';

console.log(JSON.stringify({ count, total, sample: !!sampleHref, linkLength: link.length, elaLinkLength: elaLink.length, elaOk, errors }, null, 1));
await browser.close();
