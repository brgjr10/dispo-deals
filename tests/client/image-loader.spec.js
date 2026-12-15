import { test, expect } from '@playwright/test';

test.describe('Image Loader', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/tests/client/image-loader-test.html');
    // Don't wait for networkidle - check immediately after navigation
    // The ES module executes and initializes synchronously
    await page.waitForFunction(() => window.imageLoaderReady === true, { timeout: 5000 });
  });

  test('first 4 images have fetchpriority="high"', async ({ page }) => {
    const images = await page.$$('#productGrid .deal-image');
    expect(images.length).toBeGreaterThanOrEqual(4);
    
    for (let i = 0; i < 4; i++) {
      const fetchPriority = await images[i].getAttribute('fetchpriority');
      expect(fetchPriority).toBe('high');
    }
  });

  test('images after first 4 have loading="lazy"', async ({ page }) => {
    const images = await page.$$('#productGrid .deal-image');
    expect(images.length).toBeGreaterThan(4);
    
    for (let i = 4; i < images.length; i++) {
      const loading = await images[i].getAttribute('loading');
      expect(loading).toBe('lazy');
    }
  });

  test('LQIP placeholder present before image loads', async ({ page }) => {
    // Check immediately after initialization, before images load
    const placeholders = await page.$$('#productGrid .lqip-placeholder');
    expect(placeholders.length).toBeGreaterThan(0);
    
    // Each placeholder should have an inline SVG data URI as background
    for (const placeholder of placeholders) {
      const style = await placeholder.getAttribute('style');
      expect(style).toContain('data:image/svg+xml');
    }
  });

  test('CLS < 0.1 after images load', async ({ page }) => {
    await page.waitForSelector('#productGrid .deal-image', { timeout: 10000 });
    
    // Wait for all images to load
    await page.waitForFunction(() => {
      const images = document.querySelectorAll('#productGrid .deal-image');
      return Array.from(images).every(img => img.complete);
    }, { timeout: 10000 });
    
    // Measure CLS using Performance API
    const cls = await page.evaluate(() => {
      return new Promise(resolve => {
        let clsValue = 0;
        const observer = new PerformanceObserver(list => {
          for (const entry of list.getEntries()) {
            if (!entry.hadRecentInput) {
              clsValue += entry.value;
            }
          }
        });
        observer.observe({ type: 'layout-shift', buffered: true });
        
        // Wait a bit to capture any shifts
        setTimeout(() => {
          observer.disconnect();
          resolve(clsValue);
        }, 500);
      });
    });
    
    expect(cls).toBeLessThan(0.1);
  });

  test('image transitions smoothly from LQIP to full image', async ({ page }) => {
    const images = await page.$$('#productGrid .deal-image');
    expect(images.length).toBeGreaterThan(0);
    
    // Check that deal-image has opacity transition
    const hasTransition = await page.evaluate(() => {
      const img = document.querySelector('#productGrid .deal-image');
      const style = window.getComputedStyle(img);
      return style.transition.includes('opacity');
    });
    
    expect(hasTransition).toBe(true);
  });

  test('loaded class applied after image loads', async ({ page }) => {
    await page.waitForSelector('#productGrid .deal-image', { timeout: 10000 });
    
    await page.waitForFunction(() => {
      const images = document.querySelectorAll('#productGrid .deal-image');
      return Array.from(images).every(img => img.classList.contains('loaded'));
    }, { timeout: 10000 });
    
    const allLoaded = await page.evaluate(() => {
      const images = document.querySelectorAll('#productGrid .deal-image');
      return Array.from(images).every(img => img.classList.contains('loaded'));
    });
    
    expect(allLoaded).toBe(true);
  });
});
