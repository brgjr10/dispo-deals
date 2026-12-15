import { test, expect } from '@playwright/test';

test.describe('VirtualList', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/tests/client/virtual-list-test.html');
    await page.waitForLoadState('networkidle');
  });

  test('initial render shows ≤50 items', async ({ page }) => {
    await page.waitForSelector('#productGrid .virtual-list__item', { timeout: 10000 });
    
    const items = await page.$$('#productGrid .virtual-list__item');
    expect(items.length).toBeLessThanOrEqual(50);
    expect(items.length).toBeGreaterThan(0);
  });

  test('scroll loads more items', async ({ page }) => {
    await page.waitForSelector('#productGrid .virtual-list__item', { timeout: 10000 });
    
    const initialCount = await page.$$('#productGrid .virtual-list__item');
    
    // Scroll down gradually to trigger IntersectionObserver
    await page.evaluate(() => {
      const container = document.getElementById('productGrid');
      container.scrollTop = 2000;
    });
    
    // Wait for more items to render
    await page.waitForTimeout(500);
    
    const afterScrollCount = await page.$$('#productGrid .virtual-list__item');
    expect(afterScrollCount.length).toBeGreaterThan(initialCount.length);
  });

  test('no layout shift on scroll', async ({ page }) => {
    await page.waitForSelector('#productGrid .virtual-list__item', { timeout: 10000 });
    
    const initialPositions = await page.evaluate(() => {
      const items = document.querySelectorAll('#productGrid .virtual-list__item');
      return Array.from(items).map(item => item.getBoundingClientRect().top);
    });
    
    await page.evaluate(() => {
      const container = document.getElementById('productGrid');
      container.scrollTop = 500;
    });
    
    await page.waitForTimeout(100);
    
    const afterPositions = await page.evaluate(() => {
      const items = document.querySelectorAll('#productGrid .virtual-list__item');
      return Array.from(items).map(item => item.getBoundingClientRect().top);
    });
    
    const minLength = Math.min(initialPositions.length, afterPositions.length);
    for (let i = 0; i < minLength - 1; i++) {
      const initialDiff = initialPositions[i + 1] - initialPositions[i];
      const afterDiff = afterPositions[i + 1] - afterPositions[i];
      expect(Math.abs(initialDiff - afterDiff)).toBeLessThan(5);
    }
  });

  test('content-visibility auto on items', async ({ page }) => {
    await page.waitForSelector('#productGrid .virtual-list__item', { timeout: 10000 });
    
    const hasContentVisibility = await page.evaluate(() => {
      const items = document.querySelectorAll('#productGrid .virtual-list__item');
      return Array.from(items).every(item => 
        window.getComputedStyle(item).contentVisibility === 'auto'
      );
    });
    
    expect(hasContentVisibility).toBe(true);
  });

  test('contain-intrinsic-size on items', async ({ page }) => {
    await page.waitForSelector('#productGrid .virtual-list__item', { timeout: 10000 });
    
    const hasIntrinsicSize = await page.evaluate(() => {
      const items = document.querySelectorAll('#productGrid .virtual-list__item');
      return Array.from(items).every(item => 
        window.getComputedStyle(item).containIntrinsicSize !== 'none'
      );
    });
    
    expect(hasIntrinsicSize).toBe(true);
  });

  test('spacers exist for unrendered items', async ({ page }) => {
    await page.waitForSelector('#productGrid .virtual-list__item', { timeout: 10000 });
    
    const spacers = await page.evaluate(() => {
      const topSpacer = document.querySelector('#productGrid .virtual-list__spacer--top');
      const bottomSpacer = document.querySelector('#productGrid .virtual-list__spacer--bottom');
      return { top: !!topSpacer, bottom: !!bottomSpacer };
    });
    
    expect(spacers.top).toBe(true);
    expect(spacers.bottom).toBe(true);
  });
});
