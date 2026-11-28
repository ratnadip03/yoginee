import { execFileSync } from 'node:child_process';
import { chromium } from 'playwright-core';

const APP_URL = 'http://localhost:5173';

function wslPhp(code) {
  return execFileSync(
    'wsl',
    ['-d', 'Ubuntu', '-e', 'bash', '-c', `cd /mnt/e/Projects/yoginee-healthcare/backend && php -r '${code}'`],
    { encoding: 'utf8' },
  ).trim();
}

async function run() {
  const setupJson = wslPhp(`
    require "vendor/autoload.php";
    $app = require "bootstrap/app.php";
    $app->make(Illuminate\\Contracts\\Console\\Kernel::class)->bootstrap();
    $cat = App\\Models\\Category::first();
    $out = [];
    for ($i = 1; $i <= 30; $i++) {
      $p = App\\Models\\Product::create([
        "category_id" => $cat->id,
        "name" => "[Bench] Herb Oil " . $i,
        "slug" => "bench-herb-" . $i . "-" . time(),
        "sku" => "BH-" . $i . "-" . time(),
        "description" => str_repeat("Ayurvedic botanical extract formulation. ", 25),
        "ingredients" => str_repeat("Bhringraj, Amla, Brahmi, Til Oil. ", 15),
        "usage" => str_repeat("Apply evenly onto scalp roots. ", 15),
        "mrp_paise" => 29900,
        "price_paise" => 24900,
        "stock" => 100,
        "low_stock_threshold" => 10,
        "images" => ["/assets/products/yoginee-bhringa-hair-oil-main.webp"],
        "status" => "published",
      ]);
      $v = App\\Models\\ProductVariant::create([
        "product_id" => $p->id,
        "name" => "100 ml",
        "sku" => "BHV-" . $i . "-" . time(),
        "mrp_paise" => 29900,
        "price_paise" => 24900,
        "stock" => 100,
        "is_default" => true,
      ]);
      $out[] = ["productId" => (string)$p->id, "variantId" => (string)$v->id, "slug" => $p->slug];
    }
    echo json_encode($out);
  `);

  const products = JSON.parse(setupJson);
  const browser = await chromium.launch({ channel: 'msedge', headless: true });

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();

    await page.goto(`${APP_URL}/product/${products[0].slug}`, { waitUntil: 'networkidle' });

    const checkpoints = new Set([1, 5, 10, 20, 30]);
    const report = [];

    for (let i = 0; i < products.length; i++) {
      const n = i + 1;
      const item = products[i];

      const timing = await page.evaluate(async ({ productId, variantId }) => {
        const match = document.cookie.match(/(^|; )XSRF-TOKEN=([^;]*)/);
        const xsrf = match ? decodeURIComponent(match[2]) : '';
        const t0 = performance.now();
        const res = await fetch('/api/v1/cart/items', {
          method: 'POST',
          credentials: 'include',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            ...(xsrf ? { 'X-XSRF-TOKEN': xsrf } : {}),
          },
          body: JSON.stringify({ productId, variantId, quantity: 1 }),
        });
        const text = await res.text();
        const postMs = performance.now() - t0;

        const t1 = performance.now();
        const getRes = await fetch('/api/v1/cart', { credentials: 'include', headers: { Accept: 'application/json' } });
        const getText = await getRes.text();
        const getMs = performance.now() - t1;

        return {
          status: res.status,
          postMs: Math.round(postMs * 100) / 100,
          postBytes: text.length,
          getMs: Math.round(getMs * 100) / 100,
          getBytes: getText.length,
        };
      }, item);

      if (checkpoints.has(n)) {
        report.push({ cartItems: n, ...timing });
      }
    }

    await page.goto(`${APP_URL}/product/${products[0].slug}`, { waitUntil: 'networkidle' });
    const requests = [];
    const reqListener = (req) => {
      if (req.url().includes('/api/v1/')) {
        requests.push({ method: req.method(), url: new URL(req.url()).pathname });
      }
    };
    page.on('request', reqListener);

    const uiStart = Date.now();
    await page.click('button.primary-button:has-text("Add to bag")');
    await page.waitForSelector('button.primary-button:has-text("Added to your bag")', { timeout: 10000 });
    const uiFeedbackMs = Date.now() - uiStart;
    await page.waitForTimeout(300);
    page.off('request', reqListener);

    console.log('E2E HTTP Benchmark Report:');
    console.table(report);
    console.log('UI Click -> "Added to your bag" feedback delay (ms):', uiFeedbackMs);
    console.log('API requests triggered by 1 click:', requests);

    await context.close();
  } finally {
    await browser.close();
    const ids = products.map((p) => Number(p.productId)).join(',');
    wslPhp(`
      require "vendor/autoload.php";
      $app = require "bootstrap/app.php";
      $app->make(Illuminate\\Contracts\\Console\\Kernel::class)->bootstrap();
      App\\Models\\Product::whereIn("id", [${ids}])->delete();
    `);
  }
}

run().catch((e) => {
  console.error(e);
  process.exit(1);
});
