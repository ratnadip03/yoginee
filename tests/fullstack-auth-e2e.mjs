import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';

const APP_URL = 'http://localhost:5173';

function wslPhpEval(code) {
  return execFileSync('wsl', ['-d', 'Ubuntu', '-e', 'bash', '-c', `cd /mnt/e/Projects/yoginee-healthcare/backend && php -r '${code}'`], {
    encoding: 'utf8',
  }).trim();
}

async function run() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const errors = [];

  const uniqueSuffix = Date.now().toString().slice(-6);
  const testEmail = `buyer.${uniqueSuffix}@example.com`;
  const testPass = 'YogineeBuyer#2026';
  const adminEmail = `e2e.admin.${uniqueSuffix}@yogineehealthcare.com`;
  const adminPass = `Adm_${uniqueSuffix}_Pass!99`;

  // Provision ephemeral E2E admin in MySQL (deleted at end of test)
  wslPhpEval(
    `require "vendor/autoload.php"; $app = require "bootstrap/app.php"; $app->make(Illuminate\\Contracts\\Console\\Kernel::class)->bootstrap(); $a = new App\\Models\\AdminUser(["name"=>"E2E Admin","email"=>"${adminEmail}","password"=>"${adminPass}"]); $a->role="superadmin"; $a->is_active=true; $a->save();`,
  );

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    page.on('pageerror', (e) => errors.push(`PageError: ${e.message}`));
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Only treat unexpected 4xx/5xx not caused by our intentional negative-test checks as failures
        errors.push(`ConsoleError: ${text}`);
      }
    });

    console.log('1. Checking Storefront Horizons UI, Home nav & zero /admin leaks (Desktop & Mobile)...');
    await page.goto(APP_URL, { waitUntil: 'networkidle' });
    const desktopMetrics = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      headerHeight: Math.round(document.querySelector('.site-header')?.getBoundingClientRect().height ?? 0),
      hasHomeLink: Array.from(document.querySelectorAll('.desktop-nav a')).some((a) => a.textContent?.trim() === 'Home'),
      adminLinks: document.querySelectorAll('a[href*="/admin"]').length,
    }));
    assert.equal(desktopMetrics.overflow, false, 'Desktop horizontal overflow');
    assert.equal(desktopMetrics.headerHeight, 97, 'Horizons desktop header height changed');
    assert.equal(desktopMetrics.hasHomeLink, true, 'Missing Home link in desktop nav');
    assert.equal(desktopMetrics.adminLinks, 0, 'Admin link leaked on homepage');

    // Mobile check
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('.mobile-toggle');
    const mobileHomeCount = await page.locator('.mobile-nav a:has-text("Home")').count();
    assert.equal(mobileHomeCount, 1, 'Missing Home link in mobile nav');
    await page.setViewportSize({ width: 1440, height: 900 });

    // Confirm /login has zero demo hints & has Back to home + Google button
    await page.goto(`${APP_URL}/login`, { waitUntil: 'networkidle' });
    const loginText = await page.textContent('main');
    assert.equal(loginText?.includes('demo123') || false, false, 'Demo password hint still on login page');
    assert.ok(await page.locator('a:has-text("Back to home")').count(), 'Back to home missing on /login');
    assert.ok(await page.locator('button:has-text("Continue with Google")').count(), 'Google button missing on /login');

    // Verify password toggle
    const passInput = page.locator('input[name="password"]');
    assert.equal(await passInput.getAttribute('type'), 'password');
    await page.click('button[aria-label="Toggle password visibility"]');
    assert.equal(await passInput.getAttribute('type'), 'text');

    console.log('2. Testing Registration + Validation + MySQL Persistence across reload...');
    await page.goto(`${APP_URL}/signup`, { waitUntil: 'networkidle' });
    await page.fill('input[name="name"]', 'Kavita Desai');
    await page.fill('input[name="phone"]', '9822334455');
    await page.fill('input[name="email"]', testEmail);
    await page.fill('input[name="password"]', testPass);
    await page.fill('input[name="password_confirmation"]', testPass);
    await page.click('button[type="submit"]');
    await page.waitForSelector('h1:has-text("Hello,")');

    // Reload page -> persists from MySQL session
    await page.reload({ waitUntil: 'networkidle' });
    await page.waitForSelector('h1:has-text("Kavita")');

    // Save address in MySQL
    await page.click('button:has-text("Manage saved addresses")');
    const addrForm = page.locator('form:has(button:has-text("Add address"))');
    await addrForm.locator('input[name="name"]').fill('Kavita Desai');
    await addrForm.locator('input[name="phone"]').fill('9822334455');
    await addrForm.locator('input[name="houseNumber"]').fill('202');
    await addrForm.locator('input[name="street"]').fill('FC Road');
    await addrForm.locator('input[name="area"]').fill('Shivajinagar');
    await addrForm.locator('input[name="city"]').fill('Pune');
    await addrForm.locator('input[name="state"]').fill('Maharashtra');
    await addrForm.locator('input[name="pinCode"]').fill('411004');
    await addrForm.locator('button[type="submit"]').click();
    await page.waitForSelector('text=Shivajinagar');
    await page.reload({ waitUntil: 'networkidle' });
    await page.click('button:has-text("Manage saved addresses")');
    await page.waitForSelector('text=411004');

    console.log('3. Testing Customer RBAC block on /api/v1/admin & /admin...');
    const adminApiStatus = await page.evaluate(async () => {
      const r = await fetch('/api/v1/admin/dashboard', { credentials: 'include' });
      return r.status;
    });
    assert.equal(adminApiStatus, 403, 'Customer should receive 403 on admin endpoint');

    await page.goto(`${APP_URL}/admin`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Unauthorized Access');

    console.log('4. Testing Wishlist, Cart & COD Order Persistence in MySQL...');
    await page.goto(`${APP_URL}/shop`, { waitUntil: 'networkidle' });
    await page.click('a:has-text("Yoginee Bhringa Hair Oil (100 ml)")');
    await page.waitForSelector('button:has-text("Add to bag")');
    await page.click('button[aria-label="Save to wishlist"]');
    await page.click('button:has-text("Add to bag")');
    await page.waitForSelector('a:has-text("View bag")');
    await page.click('a:has-text("View bag")');
    await page.waitForSelector('button:has-text("Continue to checkout")');
    await page.click('button:has-text("Continue to checkout")');
    await page.waitForSelector('button:has-text("Place COD Order")');
    await page.click('button:has-text("Place COD Order")');
    await page.waitForSelector('text=Order Placed Successfully');
    const orderNum = (await page.locator('text=/YH\\d+/').first().textContent())?.trim();
    assert.ok(orderNum, 'Expected created order number');

    await page.goto(`${APP_URL}/wishlist`, { waitUntil: 'networkidle' });
    await page.waitForSelector('text=Yoginee Bhringa Hair Oil');

    console.log('5. Testing Customer Logout from Header dropdown...');
    await page.click('button[aria-label="Customer account menu"]');
    await page.click('button:has-text("Sign out")');
    await page.waitForURL(`${APP_URL}/`);
    await page.reload({ waitUntil: 'networkidle' });
    const meStatusAfterLogout = await page.evaluate(async () => {
      const r = await fetch('/api/v1/auth/me', { credentials: 'include' });
      return r.status;
    });
    assert.equal(meStatusAfterLogout, 401, 'Session should be invalidated after logout');

    console.log('6. Testing Customer Login & Admin Login / Logout / Order visibility...');
    await page.goto(`${APP_URL}/login`, { waitUntil: 'networkidle' });
    await page.fill('input[name="email"]', testEmail);
    await page.fill('input[name="password"]', testPass);
    await page.click('button[type="submit"]');
    await page.waitForSelector('h1:has-text("Kavita")');
    await page.click('button[aria-label="Customer account menu"]');
    await page.click('button:has-text("Sign out")');
    await page.waitForURL(`${APP_URL}/`);

    // Admin login & verify View Store link + real order + Admin logout
    await page.goto(`${APP_URL}/admin/login`, { waitUntil: 'networkidle' });
    await page.fill('input[name="identifier"]', adminEmail);
    await page.fill('input[name="password"]', adminPass);
    await page.click('button[type="submit"]');
    await page.waitForSelector('text=Dashboard Overview');
    assert.ok(await page.locator('a:has-text("View Store")').count(), 'View Store link missing in Admin header');
    await page.goto(`${APP_URL}/admin/orders`, { waitUntil: 'networkidle' });
    await page.waitForSelector(`text=${orderNum}`);
    await page.click('button[aria-label="Administrator logout"]');
    await page.waitForURL(`${APP_URL}/admin/login`);

    console.log('\nFULL-STACK LARAVEL + MYSQL + REACT E2E VERIFIED (' + orderNum + ')!');
    // Filter out expected intentional 401/403 network logs from our explicit RBAC & session-invalidation assertions
    const unexpectedErrors = errors.filter((e) => !e.includes('401 (Unauthorized)') && !e.includes('403 (Forbidden)'));
    assert.equal(unexpectedErrors.length, 0, `Unexpected browser errors:\n${unexpectedErrors.join('\n')}`);
  } finally {
    // Cleanup E2E customer, order & ephemeral admin from local MySQL
    wslPhpEval(
      `require "vendor/autoload.php"; $app = require "bootstrap/app.php"; $app->make(Illuminate\\Contracts\\Console\\Kernel::class)->bootstrap(); App\\Models\\AdminUser::where("email","${adminEmail}")->delete(); $c = App\\Models\\Customer::where("email","${testEmail}")->first(); if($c){ App\\Models\\Order::where("customer_id",$c->id)->delete(); $c->delete(); }`,
    );
    await browser.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
