const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({ headless: false });
  const page = await browser.newPage();
  
  page.on('console', msg => console.log('CONSOLE:', msg.type(), msg.text()));
  page.on('pageerror', err => console.log('PAGE ERROR:', err.message));
  
  try {
    await page.goto('http://localhost:4040/dashboard/dashboard.html', { waitUntil: 'domcontentloaded', timeout: 60000 });
    console.log('Page loaded successfully');
    
    const router = await page.evaluate(() => window.Router);
    console.log('Router:', router);
    
    const currentView = await page.evaluate(() => window.Router?.getCurrentView());
    console.log('Current view:', currentView);
  } catch (e) {
    console.log('Error:', e.message);
  }
  
  await browser.close();
})();
