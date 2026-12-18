// Builds an ELA and a math assessment and saves the student copy and answer
// key as PDFs, the way a teacher's "Save as PDF" would.
// Usage: node scripts/printcheck.mjs <base url> <out dir>
// Needs Playwright: npm i -D playwright, or set PLAYWRIGHT to an installed copy.
const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright');

const base = process.argv[2] || 'http://localhost:4317/';
const out = process.argv[3] || '/tmp';
const browser = await chromium.launch({ headless: true });

async function make(subject, grade, pick) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.goto(base + 'build/', { waitUntil: 'networkidle' });
  if (subject === 'ela') await page.click('button:has-text("English language arts")');
  await page.click(`button[aria-label="Grade ${grade}"]`);
  await page.waitForTimeout(300);
  await pick(page);
  await page.click('button:has-text("Build my assessment")');
  await page.waitForTimeout(300);
  await page.click('button:has-text("Finish →")');
  await page.waitForTimeout(300);
  for (const [label, mode] of [['Student copy', 'paper'], ['Answer key', 'key']]) {
    await page.locator(`div:has(> div > div:text("${label}")) button:has-text("Print")`).click();
    await page.waitForTimeout(400);
    await page.emulateMedia({ media: 'print' });
    await page.pdf({ path: `${out}/${subject}-${grade}-${mode}.pdf`, format: 'Letter', printBackground: true });
    await page.emulateMedia({ media: 'screen' });
  }
  await page.close();
}

await make('math', 6, async (p) => {
  await p.check('input[aria-label="All of Ratios and proportional relationships"]');
  await p.check('input[aria-label="All of Expressions and equations"]');
});
await make('ela', 7, async (p) => {
  const boxes = p.locator('main label input[type=checkbox]:not([disabled])');
  const n = await boxes.count();
  for (let k = 0; k < n; k++) await boxes.nth(k).check();
});
console.log('ok');
await browser.close();
