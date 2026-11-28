import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const REF_URL = 'http://localhost:3000';
const APP_URL = 'http://localhost:5173';
const COMP_VIEWPORTS = [
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'laptop-1366', width: 1366, height: 768 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'small-320', width: 320, height: 700 },
];
const SCREENSHOT_DIR =
  'C:/Users/Ramchandra/.gemini/antigravity/brain/68033bdf-cb49-49e9-9eaa-f2cf1ba2bdb5/screenshots/compare';

async function getMetrics(page) {
  return page.evaluate(() => {
    const header = document.querySelector('.site-header');
    const hero = document.querySelector('.hero');
    const h1 = document.querySelector('h1');
    const btn = document.querySelector('.primary-button');
    const footer = document.querySelector('.site-footer');
    const ann = document.querySelector('.announcement');
    const rootEl = document.querySelector('.horizons-storefront') || document.body;
    return {
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      bg: getComputedStyle(rootEl).backgroundColor,
      annHeight: ann ? Math.round(ann.getBoundingClientRect().height) : 0,
      headerHeight: header ? Math.round(header.getBoundingClientRect().height) : 0,
      heroHeight: hero ? Math.round(hero.getBoundingClientRect().height) : 0,
      h1Font: h1 ? getComputedStyle(h1).fontFamily : '',
      h1Size: h1 ? getComputedStyle(h1).fontSize : '',
      btnHeight: btn ? Math.round(btn.getBoundingClientRect().height) : 0,
      btnBg: btn ? getComputedStyle(btn).backgroundColor : '',
      footerHeight: footer ? Math.round(footer.getBoundingClientRect().height) : 0,
    };
  });
}

async function run() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const browser = await chromium.launch({ channel: 'msedge', headless: true });

  const appErrors = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const refPage = await context.newPage();
  const appPage = await context.newPage();

  appPage.on('pageerror', (err) => appErrors.push(`PageError: ${err.message}`));
  appPage.on('console', (msg) => {
    if (msg.type() === 'error') appErrors.push(`ConsoleError: ${msg.text()}`);
  });

  try {
    // Seed clear localStorage on Antigravity app so fresh Horizons banner & product defaults load
    await appPage.goto(APP_URL, { waitUntil: 'networkidle' });
    await appPage.evaluate(() => localStorage.clear());
    await appPage.reload({ waitUntil: 'networkidle' });

    console.log('1. Comparing Horizons Reference (3000) vs Antigravity (5173) across 5 viewports...');
    for (const vp of COMP_VIEWPORTS) {
      await refPage.setViewportSize({ width: vp.width, height: vp.height });
      await appPage.setViewportSize({ width: vp.width, height: vp.height });

      await refPage.goto(REF_URL, { waitUntil: 'networkidle' }).catch(() => {});
      await appPage.goto(APP_URL, { waitUntil: 'networkidle' });
      await refPage.waitForTimeout(300);
      await appPage.waitForTimeout(300);

      const refM = await getMetrics(refPage);
      const appM = await getMetrics(appPage);
      console.log(`   [${vp.name}] REF:`, JSON.stringify(refM));
      console.log(`   [${vp.name}] APP:`, JSON.stringify(appM));

      assert.equal(appM.overflow, false, `Horizontal overflow on Antigravity at ${vp.name}`);
      assert.equal(appM.headerHeight, refM.headerHeight, `Header height mismatch at ${vp.name}`);
      assert.equal(appM.bg, refM.bg, `Background color mismatch at ${vp.name}`);
      assert.equal(appM.btnBg, refM.btnBg, `Primary button color mismatch at ${vp.name}`);

      await refPage.screenshot({
        path: path.join(SCREENSHOT_DIR, `ref-home-${vp.name}.png`),
        fullPage: false,
      });
      await appPage.screenshot({
        path: path.join(SCREENSHOT_DIR, `app-home-${vp.name}.png`),
        fullPage: false,
      });
    }

    // Compare full-page desktop screenshots & inner pages
    await refPage.setViewportSize({ width: 1440, height: 900 });
    await appPage.setViewportSize({ width: 1440, height: 900 });
    for (const p of ['/shop', '/cart', '/info', '/login']) {
      await refPage.goto(`${REF_URL}${p}`, { waitUntil: 'networkidle' }).catch(() => {});
      await appPage.goto(`${APP_URL}${p}`, { waitUntil: 'networkidle' });
      await refPage.waitForTimeout(200);
      await appPage.waitForTimeout(200);
      const tag = p.replace('/', '') || 'home';
      await refPage.screenshot({
        path: path.join(SCREENSHOT_DIR, `ref-${tag}-1440.png`),
        fullPage: true,
      });
      await appPage.screenshot({
        path: path.join(SCREENSHOT_DIR, `app-${tag}-1440.png`),
        fullPage: true,
      });
    }

    await refPage.goto(REF_URL, { waitUntil: 'networkidle' }).catch(() => {});
    await appPage.goto(APP_URL, { waitUntil: 'networkidle' });
    await refPage.screenshot({ path: path.join(SCREENSHOT_DIR, 'ref-home-full-1440.png'), fullPage: true });
    await appPage.screenshot({ path: path.join(SCREENSHOT_DIR, 'app-home-full-1440.png'), fullPage: true });
    console.log('   ✓ Side-by-side screenshots & DOM metrics captured');

    console.log('2. Verifying Zero Admin Links on Public Storefront Routes...');
    for (const r of ['/', '/shop', '/cart', '/info', '/login', '/signup']) {
      await appPage.goto(`${APP_URL}${r}`, { waitUntil: 'networkidle' });
      const adminCount = await appPage.locator('a[href*="/admin"]').count();
      assert.equal(adminCount, 0, `Admin link leaked on ${r}`);
    }
    console.log('   ✓ Zero /admin links on all customer routes');

    console.log('3. Testing Storefront Functional Flows (Product, Variant, Wishlist, Cart, Checkout)...');
    await appPage.goto(`${APP_URL}/shop`, { waitUntil: 'networkidle' });
    await appPage.click('a:has-text("Yoginee Bhringa Hair Oil (100 ml)")');
    await appPage.waitForSelector('button:has-text("Add to bag")');
    await appPage.screenshot({ path: path.join(SCREENSHOT_DIR, 'app-product-detail-1440.png'), fullPage: true });
    await appPage.click('button[aria-label="Save to wishlist"]');
    await appPage.click('button:has-text("Add to bag")');
    await appPage.waitForSelector('text=Your ritual is in the bag.');
    await appPage.click('a:has-text("View bag")');
    await appPage.waitForSelector('text=Order summary');

    // Apply coupon & proceed to checkout
    await appPage.fill('input[placeholder*="Coupon"]', 'WELCOME10');
    await appPage.click('button:has-text("Apply")');
    await appPage.waitForSelector('text=WELCOME10');
    await appPage.click('button:has-text("Continue to checkout")');
    await appPage.waitForSelector('text=Delivery Address');
    await appPage.fill('input[name="name"]', 'Test Buyer');
    await appPage.fill('input[name="phone"]', '9876543210');
    await appPage.fill('input[name="houseNumber"]', '12A');
    await appPage.fill('input[name="street"]', 'MG Road');
    await appPage.fill('input[name="area"]', 'Indiranagar');
    await appPage.fill('input[name="city"]', 'Bengaluru');
    await appPage.fill('input[name="pinCode"]', '560038');
    await appPage.click('button[type="submit"]:has-text("Place COD Order")');
    await appPage.waitForSelector('text=Order Placed Successfully');
    const orderNumText = await appPage.locator('text=/YH\\d+/').first().textContent();
    assert.ok(orderNumText, 'Expected order number');
    console.log(`   ✓ Cart, coupon (WELCOME10), wishlist, and checkout verified (${orderNumText.trim()})`);

    console.log('4. Testing Customer Auth, Wishlist, Account & Admin Portal...');
    await appPage.goto(`${APP_URL}/login`, { waitUntil: 'networkidle' });
    await appPage.fill('input[name="password"]', 'demo123');
    await appPage.click('button[type="submit"]:has-text("Sign in")');
    await appPage.waitForSelector('text=Hello,');
    await appPage.goto(`${APP_URL}/wishlist`, { waitUntil: 'networkidle' });
    await appPage.waitForSelector('text=Yoginee Bhringa Hair Oil');

    // Customer cannot access /admin
    await appPage.goto(`${APP_URL}/admin`, { waitUntil: 'networkidle' });
    await appPage.waitForSelector('text=Unauthorized Access');

    // Independent /admin/login works
    await appPage.goto(`${APP_URL}/admin/login`, { waitUntil: 'networkidle' });
    await appPage.fill('input[name="identifier"]', 'admin@yoginee.com');
    await appPage.fill('input[name="password"]', 'admin123');
    await appPage.click('button[type="submit"]');
    await appPage.waitForSelector('text=Dashboard Overview');
    await appPage.goto(`${APP_URL}/admin/orders`, { waitUntil: 'networkidle' });
    await appPage.waitForSelector(`text=${orderNumText.trim()}`);
    console.log('   ✓ Customer account, wishlist, route guard, and Admin dashboard verified');

    assert.equal(appErrors.length, 0, `Browser errors:\n${appErrors.join('\n')}`);
    console.log('\nALL VISUAL COMPARISON & E2E VERIFICATIONS PASSED WITH 0 ERRORS!');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
