const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('CONSOLE:', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
  page.on('requestfailed', req => console.log('REQUEST FAILED:', req.url(), req.failure()));
  page.on('response', res => {
    if (res.status() === 404) {
      console.log('404 RESPONSE:', res.url());
    }
  });
  
  try {
    console.log('Navigating...');
    await page.goto('http://localhost:4040/dashboard/dashboard.html', { waitUntil: 'networkidle', timeout: 60000 });
    console.log('Page loaded');
    
    await page.waitForFunction(() => window.allData?.products?.length > 0, { timeout: 15000 });
    console.log('Data loaded');
    
    const productsTab = page.locator('[data-view="browser"]');
    await productsTab.click();
    console.log('Products tab clicked');
    
    await page.waitForSelector('.product-card', { timeout: 10000 });
    console.log('Product cards visible');
    
    const checkbox = page.locator('.compare-checkbox').first();
    await checkbox.click();
    console.log('Checkbox clicked');
    
    const panel = page.locator('#comparePanel');
    await expect(panel).toBeVisible();
    console.log('Panel visible');
    
  } catch (e) {
    console.log('Error:', e.message);
  }
  
  await browser.close();
})();
