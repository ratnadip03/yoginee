import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const BASE_URL = 'http://localhost:5173';
const VIEWPORTS = [320, 360, 390, 414, 768, 1024, 1280, 1440, 1920];
const SCREENSHOT_DIR = path.resolve(
  r_artDir(),
);

function r_artDir() {
  return 'C:/Users/Ramchandra/.gemini/antigravity/brain/68033bdf-cb49-49e9-9eaa-f2cf1ba2bdb5/screenshots';
}

async function run() {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
  });

  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();

  page.on('pageerror', (err) => errors.push(`PageError: ${err.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      errors.push(`ConsoleError: ${msg.text()}`);
    }
  });

  try {
    console.log('1. Checking Storefront Homepage, Assets & Zero Admin Links...');
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Shop by Category');

    // Clear old localStorage from previous test runs once so fresh Yoginee Bhringa seed loads
    await page.evaluate(() => localStorage.clear());
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('text=Yoginee Bhringa Hair Oil');

    // Verify zero /admin links in storefront DOM across home, products, login, cart
    for (const route of ['/', '/products', '/login', '/cart']) {
      await page.goto(`${BASE_URL}${route}`, { waitUntil: 'networkidle' });
      const adminLinks = await page.locator('a[href*="/admin"]').count();
      assert.equal(adminLinks, 0, `Found unexpected /admin link on customer route ${route}`);
    }
    console.log('   ✓ Zero administrator links present on all customer-facing routes');

    // Capture desktop homepage screenshot (1440x900)
    await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(300);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'storefront-desktop-1440.png'), fullPage: false });

    // Responsive overflow check across all 9 required viewports
    for (const w of VIEWPORTS) {
      await page.setViewportSize({ width: w, height: 844 });
      await page.waitForTimeout(150);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth > window.innerWidth + 1,
      );
      assert.equal(overflow, false, `Horizontal overflow detected on homepage at ${w}px`);
      if (w === 390) {
        await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'storefront-mobile-390.png'), fullPage: false });
      }
    }
    console.log('   ✓ Homepage passed all 9 viewports (320px–1920px) with 0 overflow');

    await page.setViewportSize({ width: 1280, height: 800 });

    console.log('2. Testing Product Listing, Product Detail & Cart Drawer...');
    await page.goto(`${BASE_URL}/products`, { waitUntil: 'networkidle' });
    await page.waitForSelector('a:has-text("Yoginee Bhringa Hair Oil (100 ml)")');
    await page.click('a:has-text("Yoginee Bhringa Hair Oil (100 ml)")');
    await page.waitForSelector('text=Select Pack Size');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'product-detail-desktop.png'), fullPage: false });
    await page.click('button:has-text("Add to Cart")');
    await page.waitForSelector('text=Your Cart (1)');
    console.log('   ✓ Yoginee Bhringa Hair Oil detail & Add to Cart drawer verified');

    console.log('3. Testing Checkout Flow...');
    await page.click('button:has-text("Checkout")');
    await page.waitForSelector('text=Delivery Address');
    await page.fill('input[name="name"]', 'Test Buyer');
    await page.fill('input[name="phone"]', '9876543210');
    await page.fill('input[name="houseNumber"]', '12A');
    await page.fill('input[name="street"]', 'MG Road');
    await page.fill('input[name="area"]', 'Indiranagar');
    await page.fill('input[name="city"]', 'Bengaluru');
    await page.fill('input[name="pinCode"]', '560038');
    await page.click('button[type="submit"]:has-text("Place COD Order")');
    await page.waitForSelector('text=Order Placed Successfully');
    const orderNumText = await page.locator('text=/YH\\d+/').first().textContent();
    assert.ok(orderNumText, 'Expected generated order number');
    console.log(`   ✓ Demo Checkout order placed (${orderNumText.trim()})`);

    console.log('4. Testing Customer Cannot Access Admin & Independent /admin/login...');
    // Even if customer is logged in, /admin must remain blocked
    await page.goto(`${BASE_URL}/login`, { waitUntil: 'networkidle' });
    await page.fill('input[name="password"]', 'demo123');
    await page.click('button[type="submit"]');
    await page.waitForSelector('text=Demo Customer');

    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Unauthorized Access');

    await page.goto(`${BASE_URL}/admin/login`, { waitUntil: 'networkidle' });
    const robotsMeta = await page.locator('meta[name="robots"]').getAttribute('content');
    assert.equal(robotsMeta, 'noindex, nofollow', 'Expected noindex meta on /admin/login');
    const storefrontCartOnAdminLogin = await page.locator('button[aria-label="Shopping cart"]').count();
    assert.equal(storefrontCartOnAdminLogin, 0, 'Storefront cart must not appear on /admin/login');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin-login-desktop.png'), fullPage: false });

    await page.fill('input[name="identifier"]', 'admin@yoginee.com');
    await page.fill('input[name="password"]', 'admin123');
    await page.click('button[type="submit"]');
    await page.waitForSelector('text=Dashboard Overview');
    console.log('   ✓ Independent /admin/login, noindex meta, and customer-to-admin guard verified');

    console.log('5. Testing Admin Mobile Viewport (390px) & Dynamic Sync...');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    const adminOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1,
    );
    assert.equal(adminOverflow, false, 'Horizontal overflow detected on admin dashboard at 390px');
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'admin-mobile-390.png'), fullPage: false });
    await page.setViewportSize({ width: 1280, height: 800 });

    await page.goto(`${BASE_URL}/admin/products`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Yoginee Bhringa Hair Oil (100 ml)');
    await page.click('text=Yoginee Bhringa Hair Oil (100 ml)');
    await page.waitForSelector('text=Edit Product');
    await page.fill('input[name="priceRupees"]', '269');
    await page.click('button[type="submit"]:has-text("Save Product Changes")');
    await page.waitForURL('**/admin/products');

    await page.goto(`${BASE_URL}/admin/orders`, { waitUntil: 'networkidle' });
    await page.waitForSelector(`text=${orderNumText.trim()}`);
    await page.click(`text=${orderNumText.trim()}`);
    await page.waitForSelector('text=Update Fulfillment Status');
    await page.selectOption('select', 'confirmed');
    await page.click('button:has-text("Record Status Update")');
    await page.waitForSelector('text=Order Confirmed');

    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('text=Order Confirmed');

    await page.goto(`${BASE_URL}/products`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=₹269');
    console.log('   ✓ Admin product price edit (₹269), order progression & reload persistence verified');

    assert.equal(errors.length, 0, `Unexpected browser errors:\n${errors.join('\n')}`);
    console.log('\nALL PLAYWRIGHT E2E, SECURITY & RESPONSIVE CHECKS PASSED WITH 0 ERRORS!');
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
