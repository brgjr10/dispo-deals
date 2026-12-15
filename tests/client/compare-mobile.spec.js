import { test, expect } from '@playwright/test';

test.describe('Compare Panel - Mobile UX (Bottom Sheet)', () => {
  test.use({ viewport: { width: 375, height: 667 } });

  test.beforeEach(async ({ page }) => {
    // Capture console messages
    page.on('console', msg => console.log('BROWSER CONSOLE:', msg.type(), msg.text()));
    page.on('pageerror', err => console.log('BROWSER ERROR:', err.message));
    
    await page.goto('/dashboard/dashboard.html');
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => window.allData?.products?.length > 0, { timeout: 15000 });
    
    console.log('Data loaded, switching to browser view...');
    
    // Switch to Products (browser) view to see product cards
    const productsTab = page.locator('[data-view="browser"]');
    await productsTab.click();
    
    console.log('Products tab clicked, waiting for view switch...');
    
    // Wait for the browser view to activate and render
    await page.waitForFunction(() => {
      const productsArea = document.getElementById('productsArea');
      const sidebar = document.getElementById('sidebar');
      const header = document.querySelector('.header');
      const grid = document.getElementById('productGrid');
      return productsArea && productsArea.style.display !== 'none' && 
             sidebar && sidebar.style.display !== 'none' &&
             header && header.style.display !== 'none' &&
             grid && grid.children.length > 0;
    }, { timeout: 15000 });
    
    console.log('Browser view activated, waiting for product cards...');
    
    await page.waitForSelector('.product-card', { timeout: 10000 });
    console.log('Product cards visible');

    // Wait for virtual list to stabilize
    await page.waitForFunction(() => {
      const vl = window.__virtualList;
      if (!vl) return false;
      return vl.renderedRange && 
             vl.renderedRange.start !== undefined &&
             vl.renderedRange.end !== undefined;
    }, { timeout: 10000 });
    
    // Additional wait for stability
    await page.waitForTimeout(500);
    console.log("Virtual list stabilized");
  });

  test('opens as bottom sheet on mobile viewport', async ({ page }) => {
    await page.evaluate(() => {
      const label = document.querySelector('.compare-checkbox');
      if (label) label.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    const panel = page.locator('#comparePanel');
    await expect(panel).toBeVisible();

    const panelStyles = await panel.evaluate(el => {
      const style = window.getComputedStyle(el);
      return {
        position: style.position,
        bottom: style.bottom,
        left: style.left,
        right: style.right,
        transform: style.transform,
        maxHeight: style.maxHeight,
        zIndex: style.zIndex,
        overflow: style.overflow,
      };
    });

    expect(panelStyles.position).toBe('fixed');
    expect(panelStyles.bottom).toBe('0px');
    expect(panelStyles.left).toBe('0px');
    expect(parseFloat(panelStyles.maxHeight)).toBeGreaterThan(300);
    expect(panelStyles.zIndex).toBe('200');
    expect(panelStyles.overflow).toBe('auto');
  });

  test('max 2 products can be selected', async ({ page }) => {
    const checkboxes = page.locator('.compare-checkbox');
    const count = await checkboxes.count();
    expect(count).toBeGreaterThanOrEqual(3);
    await page.evaluate(() => {
      const labels = document.querySelectorAll('.compare-checkbox');
      if (labels[0]) labels[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      if (labels[1]) labels[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    let compareCountText = await page.locator('#compareToggle').textContent();
    let compareCount = compareCountText.match(/\d+/)?.[0] || '0';
    expect(compareCount).toBe('2');

    const toggle = page.locator('#compareToggle');
    await expect(toggle).toBeVisible();

    await page.evaluate(() => {
      const labels = document.querySelectorAll('.compare-checkbox');
      if (labels[2]) labels[2].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    compareCountText = await page.locator('#compareToggle').textContent();
    compareCount = compareCountText.match(/\d+/)?.[0] || '0';
    expect(compareCount).toBe('2');

    const panel = page.locator('#comparePanel');
    const compareCards = panel.locator('.compare-card');
    await expect(compareCards).toHaveCount(2);
  });

  test('swipe down dismisses panel', async ({ page }) => {
    await page.evaluate(() => {
      const label = document.querySelector('.compare-checkbox');
      if (label) label.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    const panel = page.locator('#comparePanel');
    await expect(panel).toBeVisible();
    await expect(panel).toHaveClass(/open/);

    const dragHandle = panel.locator('.compare-drag-handle');
    await expect(dragHandle).toBeVisible();

    const panelBox = await panel.boundingBox();
    const handleBox = await dragHandle.boundingBox();

    await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2);
    await page.mouse.down();

    const dragDistance = panelBox.height * 0.5;
    await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2 + dragDistance, { steps: 10 });
    await page.mouse.up();

    await page.waitForTimeout(400);

    await expect(panel).not.toHaveClass(/open/);
  });

  test('dismissing clears compare state', async ({ page }) => {
    const checkboxes = page.locator('.compare-checkbox');
    await page.evaluate(() => {
      const labels = document.querySelectorAll('.compare-checkbox');
      if (labels[0]) labels[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      if (labels[1]) labels[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    let compareCountText = await page.locator('#compareToggle').textContent();
    let compareCount = compareCountText.match(/\d+/)?.[0] || '0';
    expect(compareCount).toBe('2');

    const panel = page.locator('#comparePanel');
    await expect(panel).toBeVisible();

    const dragHandle = panel.locator('.compare-drag-handle');
    const handleBox = await dragHandle.boundingBox();
    const panelBox = await panel.boundingBox();

    await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2);
    await page.mouse.down();
    await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2 + panelBox.height * 0.5, { steps: 10 });
    await page.mouse.up();

    await page.waitForTimeout(400);

    compareCountText = await page.locator('#compareToggle').textContent();
    compareCount = compareCountText.match(/\d+/)?.[0] || '0';
    expect(compareCount).toBe('0');

    await expect(page.locator('#compareToggle')).toBeHidden();

    const storedState = await page.evaluate(() => {
      const stored = sessionStorage.getItem('compareSelection');
      return stored ? JSON.parse(stored) : [];
    });
    expect(storedState).toHaveLength(0);

    const checkboxStates = await page.evaluate(() => {
      return Array.from(document.querySelectorAll('.compare-checkbox')).map(cb => cb.checked);
    });
    expect(checkboxStates.every(checked => !checked)).toBe(true);

    const selectedCards = page.locator('.product-card.selected');
    await expect(selectedCards).toHaveCount(0);
  });

  test('compare checkbox on product cards', async ({ page }) => {
    const checkboxes = page.locator('.compare-checkbox input');
    const count = await checkboxes.count();
    expect(count).toBeGreaterThan(0);

    const firstCheckbox = checkboxes.nth(0);
    const firstCard = firstCheckbox.locator('xpath=ancestor::*[contains(@class, "product-card")][1]');
    await expect(firstCheckbox).not.toBeChecked();
    await expect(firstCard).not.toHaveClass(/selected/);
    await page.evaluate(() => {
      const labels = document.querySelectorAll('.compare-checkbox');
      if (labels[0]) labels[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    await expect(firstCheckbox).toBeChecked();
    await expect(firstCard).toHaveClass(/selected/);

    const cardStyles = await firstCard.evaluate(el => {
      const style = window.getComputedStyle(el);
      return {
        borderColor: style.borderColor,
        boxShadow: style.boxShadow,
      };
    });
    expect(cardStyles.borderColor).toContain('rgb(63, 185, 80)');
    expect(cardStyles.boxShadow).toContain('rgba(63, 185, 80');

    await page.evaluate(() => {
      const labels = document.querySelectorAll('.compare-checkbox');
      if (labels[0]) labels[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });
    await expect(firstCheckbox).not.toBeChecked();
    await expect(firstCard).not.toHaveClass(/selected/);
  });

  test('panel shows selected products in compare grid', async ({ page }) => {
    const checkboxes = page.locator('.compare-checkbox');
    await page.evaluate(() => {
      const labels = document.querySelectorAll('.compare-checkbox');
      if (labels[0]) labels[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      if (labels[1]) labels[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    const panel = page.locator('#comparePanel');
    const compareGrid = panel.locator('#compareGrid');
    await expect(compareGrid).toBeVisible();

    const compareCards = panel.locator('.compare-card');
    await expect(compareCards).toHaveCount(2);

    const firstCompareCard = compareCards.nth(0);
    await expect(firstCompareCard.locator('.compare-card-name')).toBeVisible();
    await expect(firstCompareCard.locator('.compare-sale')).toBeVisible();
    await expect(firstCompareCard.locator('.compare-remove')).toBeVisible();

    const removeBtn = firstCompareCard.locator('.compare-remove');
    await removeBtn.click();

    await expect(compareCards).toHaveCount(1);

    const compareCountText = await page.locator('#compareToggle').textContent();
    compareCount = compareCountText.match(/\d+/)?.[0] || '0';
    expect(compareCount).toBe('1');
  });

  test('drag handle is accessible and keyboard operable', async ({ page }) => {
    await page.evaluate(() => {
      const label = document.querySelector('.compare-checkbox');
      if (label) label.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    const panel = page.locator('#comparePanel');
    const dragHandle = panel.locator('.compare-drag-handle');

    await expect(dragHandle).toHaveAttribute('role', 'button');
    await expect(dragHandle).toHaveAttribute('tabindex', '0');
    await expect(dragHandle).toHaveAttribute('aria-label', 'Drag to close compare panel');

    await dragHandle.focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(400);

    await expect(panel).not.toHaveClass(/open/);
  });

  test('escape key closes panel without clearing state', async ({ page }) => {
    const checkboxes = page.locator('.compare-checkbox');
    await page.evaluate(() => {
      const labels = document.querySelectorAll('.compare-checkbox');
      if (labels[0]) labels[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      if (labels[1]) labels[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    const panel = page.locator('#comparePanel');
    await expect(panel).toHaveClass(/open/);

    await page.keyboard.press('Escape');
    await page.waitForTimeout(400);

    await expect(panel).not.toHaveClass(/open/);

    const compareCountText = await page.locator('#compareToggle').textContent();
    compareCount = compareCountText.match(/\d+/)?.[0] || '0';
    expect(compareCount).toBe('2');

    const storedState = await page.evaluate(() => {
      const stored = sessionStorage.getItem('compareSelection');
      return stored ? JSON.parse(stored) : [];
    });
    expect(storedState).toHaveLength(2);
  });

  test('compare toggle button opens and closes panel', async ({ page }) => {
    const checkboxes = page.locator('.compare-checkbox');
    await page.evaluate(() => {
      const labels = document.querySelectorAll('.compare-checkbox');
      if (labels[0]) labels[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
      if (labels[1]) labels[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
    });

    const toggle = page.locator('#compareToggle');
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');

    await toggle.click();

    const panel = page.locator('#comparePanel');
    await expect(panel).toHaveClass(/open/);
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');

    await toggle.click();
    await expect(panel).not.toHaveClass(/open/);
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  });
});
