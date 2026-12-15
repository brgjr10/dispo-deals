const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('CONSOLE:', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
  page.on('request', req => console.log('REQUEST:', req.url()));
  page.on('response', res => console.log('RESPONSE:', res.url(), res.status()));
  
  try {
    console.log('Navigating...');
    await page.goto('http://localhost:4040/dashboard/dashboard.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
    console.log('Page loaded (domcontentloaded)');
    
    await page.waitForLoadState('networkidle', { timeout: 30000 });
    console.log('Network idle');
    
    const router = await page.evaluate(() => window.Router);
    console.log('Router:', typeof router, router ? Object.keys(router) : 'undefined');
    
    const currentView = await page.evaluate(() => window.Router?.getCurrentView?.());
    console.log('Current view:', currentView);
  } catch (e) {
    console.log('Error:', e.message);
  }
  
  await browser.close();
})();
