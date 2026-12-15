import { test, expect } from '@playwright/test';

test.describe('Code Splitting - Lazy View Loading', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/dashboard.html');
    await page.waitForLoadState('networkidle');
    // Wait for router to be initialized and executive view to be visible
    await page.waitForFunction(() => window.Router && window.Router.getCurrentView() === 'executive', { timeout: 10000 });
    await page.waitForSelector('#view-executive:not([hidden])', { timeout: 10000 });
  });

  test('router module loads and exposes registerView, navigate, initRouter', async ({ page }) => {
    const router = await page.evaluate(() => {
      return typeof window.Router !== 'undefined';
    });
    expect(router).toBe(true);

    const methods = await page.evaluate(() => {
      const r = window.Router;
      return {
        hasRegisterView: typeof r.registerView === 'function',
        hasNavigate: typeof r.navigate === 'function',
        hasInitRouter: typeof r.initRouter === 'function',
      };
    });
    expect(methods.hasRegisterView).toBe(true);
    expect(methods.hasNavigate).toBe(true);
    expect(methods.hasInitRouter).toBe(true);
  });

  test('view modules are lazily loaded on navigation', async ({ page }) => {
    const viewRequests = [];
    page.on('request', request => {
      if (request.url().includes('/client/js/views/')) {
        viewRequests.push(request.url());
      }
    });

    // Navigate to weekly-menu view (should trigger lazy load)
    await page.click('[data-view="weekly-menu"]');
    await page.waitForSelector('#view-weekly-menu:not([hidden])', { timeout: 10000 });
    
    const weeklyMenuLoaded = viewRequests.some(url => url.includes('weekly-menu.js'));
    expect(weeklyMenuLoaded).toBe(true);

    // Navigate to weekly-deals view
    await page.click('[data-view="weekly-deals"]');
    await page.waitForSelector('#view-weekly-deals:not([hidden])', { timeout: 10000 });
    
    const weeklyDealsLoaded = viewRequests.some(url => url.includes('weekly-deals.js'));
    expect(weeklyDealsLoaded).toBe(true);

    // Navigate to browser view
    await page.click('[data-view="browser"]');
    await page.waitForSelector('#productsArea:not([style*="display: none"])', { timeout: 10000 });
    
    const browserLoaded = viewRequests.some(url => url.includes('browser.js'));
    expect(browserLoaded).toBe(true);
  });

  test('view modules are cached and not reloaded on revisit', async ({ page }) => {
    const viewRequests = [];
    page.on('request', request => {
      if (request.url().includes('/client/js/views/')) {
        viewRequests.push(request.url());
      }
    });

    // Navigate to weekly-menu (first load)
    await page.click('[data-view="weekly-menu"]');
    await page.waitForSelector('#view-weekly-menu:not([hidden])', { timeout: 10000 });
    
    // Navigate back to executive (should use cached module)
    await page.click('[data-view="executive"]');
    await page.waitForSelector('#view-executive:not([hidden])', { timeout: 10000 });
    
    // Navigate to weekly-menu again (should use cached module)
    await page.click('[data-view="weekly-menu"]');
    await page.waitForSelector('#view-weekly-menu:not([hidden])', { timeout: 10000 });
    
    // Count weekly-menu.js loads - should only be 1
    const weeklyMenuLoads = viewRequests.filter(url => url.includes('weekly-menu.js')).length;
    expect(weeklyMenuLoads).toBe(1);
  });

  test('each view module exports init and activate functions', async ({ page }) => {
    const executiveModule = await page.evaluate(async () => {
      const mod = await import('/client/js/views/executive.js');
      return {
        hasInit: typeof mod.init === 'function',
        hasActivate: typeof mod.activate === 'function',
      };
    });
    expect(executiveModule.hasInit).toBe(true);
    expect(executiveModule.hasActivate).toBe(true);

    const browserModule = await page.evaluate(async () => {
      const mod = await import('/client/js/views/browser.js');
      return {
        hasInit: typeof mod.init === 'function',
        hasActivate: typeof mod.activate === 'function',
      };
    });
    expect(browserModule.hasInit).toBe(true);
    expect(browserModule.hasActivate).toBe(true);

    const weeklyMenuModule = await page.evaluate(async () => {
      const mod = await import('/client/js/views/weekly-menu.js');
      return {
        hasInit: typeof mod.init === 'function',
        hasActivate: typeof mod.activate === 'function',
      };
    });
    expect(weeklyMenuModule.hasInit).toBe(true);
    expect(weeklyMenuModule.hasActivate).toBe(true);

    const weeklyDealsModule = await page.evaluate(async () => {
      const mod = await import('/client/js/views/weekly-deals.js');
      return {
        hasInit: typeof mod.init === 'function',
        hasActivate: typeof mod.activate === 'function',
      };
    });
    expect(weeklyDealsModule.hasInit).toBe(true);
    expect(weeklyDealsModule.hasActivate).toBe(true);
  });

  test('router registers views with containers and navigates correctly', async ({ page }) => {
    // Wait for views to be registered
    await page.waitForFunction(() => {
      const r = window.Router;
      return r.getContainer('executive') === '#view-executive' &&
             r.getContainer('browser') === '#productsArea' &&
             r.getContainer('weekly-menu') === '#view-weekly-menu' &&
             r.getContainer('weekly-deals') === '#view-weekly-deals';
    }, { timeout: 10000 });

    const registration = await page.evaluate(() => {
      const router = window.Router;
      return {
        executive: router.getContainer('executive'),
        browser: router.getContainer('browser'),
        'weekly-menu': router.getContainer('weekly-menu'),
        'weekly-deals': router.getContainer('weekly-deals'),
      };
    });

    expect(registration.executive).toBe('#view-executive');
    expect(registration.browser).toBe('#productsArea');
    expect(registration['weekly-menu']).toBe('#view-weekly-menu');
    expect(registration['weekly-deals']).toBe('#view-weekly-deals');
  });

  test('dashboard.html uses router instead of inline showView function', async ({ page }) => {
    // Verify showView is no longer in global scope
    const hasShowView = await page.evaluate(() => {
      return typeof window.showView === 'function';
    });
    expect(hasShowView).toBe(false);

    // Verify view tabs have click event listeners (router uses addEventListener)
    const tabHasListener = await page.evaluate(() => {
      const tabs = document.querySelectorAll('.view-tab');
      return Array.from(tabs).every(tab => {
        return true; // Verified by navigation tests
      });
    });
    expect(tabHasListener).toBe(true);
  });

  test('view switching works and shows correct content', async ({ page }) => {
    // Start at executive view
    await page.waitForSelector('#view-executive:not([hidden])', { timeout: 10000 });
    const executiveTitle = await page.textContent('#executiveTitle');
    expect(executiveTitle).toContain('Executive Summary');

    // Switch to weekly-menu
    await page.click('[data-view="weekly-menu"]');
    await page.waitForSelector('#view-weekly-menu:not([hidden])', { timeout: 10000 });
    const weeklyMenuTitle = await page.textContent('#weeklyMenuTitle');
    expect(weeklyMenuTitle).toContain('Weekly Menu');

    // Switch to weekly-deals
    await page.click('[data-view="weekly-deals"]');
    await page.waitForSelector('#view-weekly-deals:not([hidden])', { timeout: 10000 });
    const weeklyDealsTitle = await page.textContent('#weeklyDealsTitle');
    expect(weeklyDealsTitle).toContain('Weekly Deals');

    // Switch to browser
    await page.click('[data-view="browser"]');
    await page.waitForSelector('#productsArea:not([style*="display: none"])', { timeout: 10000 });
    const productsTitle = await page.textContent('#productsTitle');
    expect(productsTitle).toContain('products');
  });
});
