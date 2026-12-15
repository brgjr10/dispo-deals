# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: compare-mobile.spec.js >> Compare Panel - Mobile UX (Bottom Sheet) >> swipe down dismisses panel
- Location: tests/client/compare-mobile.spec.js:116:3

# Error details

```
Error: expect(locator).toHaveClass(expected) failed

Locator: locator('#comparePanel')
Expected pattern: /open/
Received string:  "compare-panel u-hidden"
Timeout: 5000ms

Call log:
  - Expect "toHaveClass" locator('#comparePanel') with timeout 5000ms
  - waiting for locator('#comparePanel')
    5 × locator resolved to <div role="region" id="comparePanel" class="compare-panel" aria-label="Product comparison">…</div>
      - unexpected value "compare-panel"
    9 × locator resolved to <div role="region" id="comparePanel" class="compare-panel u-hidden" aria-label="Product comparison">…</div>
      - unexpected value "compare-panel u-hidden"

```

```yaml
- complementary:
  - heading "Dispo Browser" [level=2]
  - paragraph: Cross-store menu browser
  - navigation: Stores Store 1 0 Store 2 0 Store 3 0
  - navigation:
    - text: Categories Cannabis
    - button "Flower, 10 products, click to filter": Flower 10
  - navigation: Types Sativa 0 Indica 0 Hybrid 0
  - navigation: Brands Brand A 3 Brand B 3 Brand C 2 Brand D 2
- main:
  - navigation "Views":
    - button "Executive Summary": Executive
    - button "Products"
    - button "Weekly menu": Weekly Menu
    - button "Weekly deals": Weekly Deals
  - button "Toggle stores, categories and brands panel" [expanded]
  - heading "All Products" [level=1]
  - searchbox "Search products, brands, categories..."
  - button "Add a Dutchie dispensary by URL"
  - combobox:
    - option "All Stores" [selected]
    - option "Store 1"
    - option "Store 2"
    - option "Store 3"
  - combobox:
    - option "All Categories" [selected]
  - combobox:
    - option "All Brands" [selected]
    - option "Brand A"
    - option "Brand B"
    - option "Brand C"
    - option "Brand D"
  - combobox:
    - option "All Types" [selected]
    - option "Sativa"
    - option "Indica"
    - option "Hybrid"
  - combobox:
    - option "Best discount first" [selected]
    - option "Worst discount first"
    - 'option "Price: Low to high"'
    - 'option "Price: High to low"'
    - 'option "Name: A to Z"'
    - 'option "Name: Z to A"'
    - option "Newest first"
    - option "Oldest first"
    - option "Best discount first"
    - option "Worst discount first"
    - 'option "Price: Low to high"'
    - 'option "Price: High to low"'
    - 'option "Name: A to Z"'
    - 'option "Name: Z to A"'
    - option "Newest first"
    - option "Oldest first"
  - button "All Products":
    - img
    - text: All Products
  - button "Deals Only":
    - img
    - text: Deals Only
  - button "Favorites":
    - img
    - text: Favorites
  - combobox:
    - option "All Stock" [selected]
    - option "In Stock"
    - option "Out of Stock"
  - button "Clear Filters"
  - text: "Filter: Deals only"
  - button "Remove Filter filter": ×
  - text: "favoritesOnly: false"
  - button "Remove favoritesOnly filter": ×
  - text: "Stock: all"
  - button "Remove Stock filter": ×
  - text: "Sort: Best discount first"
  - button "Remove Sort filter": ×
  - text: 10 Total Products 10 On Deal 1 Stores with Deals All products Showing 10 of 10 products
  - button "Refresh"
  - heading "Deal Insights" [level=2]
  - button "Hide" [expanded]
  - article:
    - button "Add to favorites"
    - list:
      - listitem: "-20%"
      - listitem: In Stock
    - heading "Blue Dream" [level=3]
    - text: Flower Brand A $40.00 $50.00
  - article:
    - button "Add to favorites"
    - list:
      - listitem: "-19%"
      - listitem: In Stock
    - heading "Granddaddy Purple" [level=3]
    - text: Flower Brand D $47.00 $58.00
  - article:
    - button "Add to favorites"
    - list:
      - listitem: "-18%"
      - listitem: In Stock
    - heading "OG Kush" [level=3]
    - text: Flower Brand B $45.00 $55.00
  - article:
    - button "Add to favorites"
    - list:
      - listitem: "-18%"
      - listitem: In Stock
    - heading "Jack Herer" [level=3]
    - text: Flower Brand B $41.00 $50.00
  - article:
    - button "Add to favorites"
    - list:
      - listitem: "-18%"
      - listitem: In Stock
    - heading "Northern Lights" [level=3]
    - text: Flower Brand C $44.00 $54.00
  - article:
    - button "Add to favorites"
    - list:
      - listitem: "-18%"
      - listitem: In Stock
    - heading "AK-47" [level=3]
    - text: Flower Brand B $39.00 $48.00
  - article:
    - button "Add to favorites"
    - list:
      - listitem: "-17%"
      - listitem: In Stock
    - heading "Sour Diesel" [level=3]
    - text: Flower Brand A $43.00 $52.00
  - article:
    - button "Add to favorites"
    - list:
      - listitem: "-17%"
      - listitem: In Stock
    - heading "White Widow" [level=3]
    - text: Flower Brand D $42.00 $51.00
  - article:
    - button "Add to favorites"
    - list:
      - listitem: "-17%"
      - listitem: In Stock
    - heading "Pineapple Express" [level=3]
    - text: Flower Brand A $46.00 $56.00
  - article:
    - button "Add to favorites"
    - list:
      - listitem: "-16%"
      - listitem: In Stock
    - heading "Girl Scout Cookies" [level=3]
    - text: Flower Brand C $50.00 $60.00
```

# Test source

```ts
  24  |     await page.waitForFunction(() => {
  25  |       const productsArea = document.getElementById('productsArea');
  26  |       const sidebar = document.getElementById('sidebar');
  27  |       const header = document.querySelector('.header');
  28  |       const grid = document.getElementById('productGrid');
  29  |       return productsArea && productsArea.style.display !== 'none' && 
  30  |              sidebar && sidebar.style.display !== 'none' &&
  31  |              header && header.style.display !== 'none' &&
  32  |              grid && grid.children.length > 0;
  33  |     }, { timeout: 15000 });
  34  |     
  35  |     console.log('Browser view activated, waiting for product cards...');
  36  |     
  37  |     await page.waitForSelector('.product-card', { timeout: 10000 });
  38  |     console.log('Product cards visible');
  39  | 
  40  |     // Wait for virtual list to stabilize
  41  |     await page.waitForFunction(() => {
  42  |       const vl = window.__virtualList;
  43  |       if (!vl) return false;
  44  |       return vl.renderedRange && 
  45  |              vl.renderedRange.start !== undefined &&
  46  |              vl.renderedRange.end !== undefined;
  47  |     }, { timeout: 10000 });
  48  |     
  49  |     // Additional wait for stability
  50  |     await page.waitForTimeout(500);
  51  |     console.log("Virtual list stabilized");
  52  |   });
  53  | 
  54  |   test('opens as bottom sheet on mobile viewport', async ({ page }) => {
  55  |     await page.evaluate(() => {
  56  |       const label = document.querySelector('.compare-checkbox');
  57  |       if (label) label.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  58  |     });
  59  | 
  60  |     const panel = page.locator('#comparePanel');
  61  |     await expect(panel).toBeVisible();
  62  | 
  63  |     const panelStyles = await panel.evaluate(el => {
  64  |       const style = window.getComputedStyle(el);
  65  |       return {
  66  |         position: style.position,
  67  |         bottom: style.bottom,
  68  |         left: style.left,
  69  |         right: style.right,
  70  |         transform: style.transform,
  71  |         maxHeight: style.maxHeight,
  72  |         zIndex: style.zIndex,
  73  |         overflow: style.overflow,
  74  |       };
  75  |     });
  76  | 
  77  |     expect(panelStyles.position).toBe('fixed');
  78  |     expect(panelStyles.bottom).toBe('0px');
  79  |     expect(panelStyles.left).toBe('0px');
  80  |     expect(parseFloat(panelStyles.maxHeight)).toBeGreaterThan(300);
  81  |     expect(panelStyles.zIndex).toBe('200');
  82  |     expect(panelStyles.overflow).toBe('auto');
  83  |   });
  84  | 
  85  |   test('max 2 products can be selected', async ({ page }) => {
  86  |     const checkboxes = page.locator('.compare-checkbox');
  87  |     const count = await checkboxes.count();
  88  |     expect(count).toBeGreaterThanOrEqual(3);
  89  |     await page.evaluate(() => {
  90  |       const labels = document.querySelectorAll('.compare-checkbox');
  91  |       if (labels[0]) labels[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
  92  |       if (labels[1]) labels[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
  93  |     });
  94  | 
  95  |     let compareCountText = await page.locator('#compareToggle').textContent();
  96  |     let compareCount = compareCountText.match(/\d+/)?.[0] || '0';
  97  |     expect(compareCount).toBe('2');
  98  | 
  99  |     const toggle = page.locator('#compareToggle');
  100 |     await expect(toggle).toBeVisible();
  101 | 
  102 |     await page.evaluate(() => {
  103 |       const labels = document.querySelectorAll('.compare-checkbox');
  104 |       if (labels[2]) labels[2].dispatchEvent(new MouseEvent('click', { bubbles: true }));
  105 |     });
  106 | 
  107 |     compareCountText = await page.locator('#compareToggle').textContent();
  108 |     compareCount = compareCountText.match(/\d+/)?.[0] || '0';
  109 |     expect(compareCount).toBe('2');
  110 | 
  111 |     const panel = page.locator('#comparePanel');
  112 |     const compareCards = panel.locator('.compare-card');
  113 |     await expect(compareCards).toHaveCount(2);
  114 |   });
  115 | 
  116 |   test('swipe down dismisses panel', async ({ page }) => {
  117 |     await page.evaluate(() => {
  118 |       const label = document.querySelector('.compare-checkbox');
  119 |       if (label) label.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  120 |     });
  121 | 
  122 |     const panel = page.locator('#comparePanel');
  123 |     await expect(panel).toBeVisible();
> 124 |     await expect(panel).toHaveClass(/open/);
      |                         ^ Error: expect(locator).toHaveClass(expected) failed
  125 | 
  126 |     const dragHandle = panel.locator('.compare-drag-handle');
  127 |     await expect(dragHandle).toBeVisible();
  128 | 
  129 |     const panelBox = await panel.boundingBox();
  130 |     const handleBox = await dragHandle.boundingBox();
  131 | 
  132 |     await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2);
  133 |     await page.mouse.down();
  134 | 
  135 |     const dragDistance = panelBox.height * 0.5;
  136 |     await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2 + dragDistance, { steps: 10 });
  137 |     await page.mouse.up();
  138 | 
  139 |     await page.waitForTimeout(400);
  140 | 
  141 |     await expect(panel).not.toHaveClass(/open/);
  142 |   });
  143 | 
  144 |   test('dismissing clears compare state', async ({ page }) => {
  145 |     const checkboxes = page.locator('.compare-checkbox');
  146 |     await page.evaluate(() => {
  147 |       const labels = document.querySelectorAll('.compare-checkbox');
  148 |       if (labels[0]) labels[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
  149 |       if (labels[1]) labels[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
  150 |     });
  151 | 
  152 |     let compareCountText = await page.locator('#compareToggle').textContent();
  153 |     let compareCount = compareCountText.match(/\d+/)?.[0] || '0';
  154 |     expect(compareCount).toBe('2');
  155 | 
  156 |     const panel = page.locator('#comparePanel');
  157 |     await expect(panel).toBeVisible();
  158 | 
  159 |     const dragHandle = panel.locator('.compare-drag-handle');
  160 |     const handleBox = await dragHandle.boundingBox();
  161 |     const panelBox = await panel.boundingBox();
  162 | 
  163 |     await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2);
  164 |     await page.mouse.down();
  165 |     await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2 + panelBox.height * 0.5, { steps: 10 });
  166 |     await page.mouse.up();
  167 | 
  168 |     await page.waitForTimeout(400);
  169 | 
  170 |     compareCountText = await page.locator('#compareToggle').textContent();
  171 |     compareCount = compareCountText.match(/\d+/)?.[0] || '0';
  172 |     expect(compareCount).toBe('0');
  173 | 
  174 |     await expect(page.locator('#compareToggle')).toBeHidden();
  175 | 
  176 |     const storedState = await page.evaluate(() => {
  177 |       const stored = sessionStorage.getItem('compareSelection');
  178 |       return stored ? JSON.parse(stored) : [];
  179 |     });
  180 |     expect(storedState).toHaveLength(0);
  181 | 
  182 |     const checkboxStates = await page.evaluate(() => {
  183 |       return Array.from(document.querySelectorAll('.compare-checkbox')).map(cb => cb.checked);
  184 |     });
  185 |     expect(checkboxStates.every(checked => !checked)).toBe(true);
  186 | 
  187 |     const selectedCards = page.locator('.product-card.selected');
  188 |     await expect(selectedCards).toHaveCount(0);
  189 |   });
  190 | 
  191 |   test('compare checkbox on product cards', async ({ page }) => {
  192 |     const checkboxes = page.locator('.compare-checkbox input');
  193 |     const count = await checkboxes.count();
  194 |     expect(count).toBeGreaterThan(0);
  195 | 
  196 |     const firstCheckbox = checkboxes.nth(0);
  197 |     const firstCard = firstCheckbox.locator('xpath=ancestor::*[contains(@class, "product-card")][1]');
  198 |     await expect(firstCheckbox).not.toBeChecked();
  199 |     await expect(firstCard).not.toHaveClass(/selected/);
  200 |     await page.evaluate(() => {
  201 |       const labels = document.querySelectorAll('.compare-checkbox');
  202 |       if (labels[0]) labels[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
  203 |     });
  204 | 
  205 |     await expect(firstCheckbox).toBeChecked();
  206 |     await expect(firstCard).toHaveClass(/selected/);
  207 | 
  208 |     const cardStyles = await firstCard.evaluate(el => {
  209 |       const style = window.getComputedStyle(el);
  210 |       return {
  211 |         borderColor: style.borderColor,
  212 |         boxShadow: style.boxShadow,
  213 |       };
  214 |     });
  215 |     expect(cardStyles.borderColor).toContain('rgb(63, 185, 80)');
  216 |     expect(cardStyles.boxShadow).toContain('rgba(63, 185, 80');
  217 | 
  218 |     await page.evaluate(() => {
  219 |       const labels = document.querySelectorAll('.compare-checkbox');
  220 |       if (labels[0]) labels[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
  221 |     });
  222 |     await expect(firstCheckbox).not.toBeChecked();
  223 |     await expect(firstCard).not.toHaveClass(/selected/);
  224 |   });
```