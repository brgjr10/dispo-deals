# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: compare-mobile.spec.js >> Compare Panel - Mobile UX (Bottom Sheet) >> compare checkbox on product cards
- Location: tests/client/compare-mobile.spec.js:191:3

# Error details

```
Error: expect(locator).toHaveClass(expected) failed

Locator: locator('.compare-checkbox input').first().locator('xpath=ancestor::*[contains(@class, "product-card")][1]')
Expected pattern: /selected/
Received string:  "product-card-header"
Timeout: 5000ms

Call log:
  - Expect "toHaveClass" locator('.compare-checkbox input').first().locator('xpath=ancestor::*[contains(@class, "product-card")][1]') with timeout 5000ms
  - waiting for locator('.compare-checkbox input').first().locator('xpath=ancestor::*[contains(@class, "product-card")][1]')
    14 × locator resolved to <div class="product-card-header">…</div>
       - unexpected value "product-card-header"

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
  124 |     await expect(panel).toHaveClass(/open/);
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
> 206 |     await expect(firstCard).toHaveClass(/selected/);
      |                             ^ Error: expect(locator).toHaveClass(expected) failed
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
  225 | 
  226 |   test('panel shows selected products in compare grid', async ({ page }) => {
  227 |     const checkboxes = page.locator('.compare-checkbox');
  228 |     await page.evaluate(() => {
  229 |       const labels = document.querySelectorAll('.compare-checkbox');
  230 |       if (labels[0]) labels[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
  231 |       if (labels[1]) labels[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
  232 |     });
  233 | 
  234 |     const panel = page.locator('#comparePanel');
  235 |     const compareGrid = panel.locator('#compareGrid');
  236 |     await expect(compareGrid).toBeVisible();
  237 | 
  238 |     const compareCards = panel.locator('.compare-card');
  239 |     await expect(compareCards).toHaveCount(2);
  240 | 
  241 |     const firstCompareCard = compareCards.nth(0);
  242 |     await expect(firstCompareCard.locator('.compare-card-name')).toBeVisible();
  243 |     await expect(firstCompareCard.locator('.compare-sale')).toBeVisible();
  244 |     await expect(firstCompareCard.locator('.compare-remove')).toBeVisible();
  245 | 
  246 |     const removeBtn = firstCompareCard.locator('.compare-remove');
  247 |     await removeBtn.click();
  248 | 
  249 |     await expect(compareCards).toHaveCount(1);
  250 | 
  251 |     const compareCountText = await page.locator('#compareToggle').textContent();
  252 |     compareCount = compareCountText.match(/\d+/)?.[0] || '0';
  253 |     expect(compareCount).toBe('1');
  254 |   });
  255 | 
  256 |   test('drag handle is accessible and keyboard operable', async ({ page }) => {
  257 |     await page.evaluate(() => {
  258 |       const label = document.querySelector('.compare-checkbox');
  259 |       if (label) label.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  260 |     });
  261 | 
  262 |     const panel = page.locator('#comparePanel');
  263 |     const dragHandle = panel.locator('.compare-drag-handle');
  264 | 
  265 |     await expect(dragHandle).toHaveAttribute('role', 'button');
  266 |     await expect(dragHandle).toHaveAttribute('tabindex', '0');
  267 |     await expect(dragHandle).toHaveAttribute('aria-label', 'Drag to close compare panel');
  268 | 
  269 |     await dragHandle.focus();
  270 |     await page.keyboard.press('Enter');
  271 |     await page.waitForTimeout(400);
  272 | 
  273 |     await expect(panel).not.toHaveClass(/open/);
  274 |   });
  275 | 
  276 |   test('escape key closes panel without clearing state', async ({ page }) => {
  277 |     const checkboxes = page.locator('.compare-checkbox');
  278 |     await page.evaluate(() => {
  279 |       const labels = document.querySelectorAll('.compare-checkbox');
  280 |       if (labels[0]) labels[0].dispatchEvent(new MouseEvent('click', { bubbles: true }));
  281 |       if (labels[1]) labels[1].dispatchEvent(new MouseEvent('click', { bubbles: true }));
  282 |     });
  283 | 
  284 |     const panel = page.locator('#comparePanel');
  285 |     await expect(panel).toHaveClass(/open/);
  286 | 
  287 |     await page.keyboard.press('Escape');
  288 |     await page.waitForTimeout(400);
  289 | 
  290 |     await expect(panel).not.toHaveClass(/open/);
  291 | 
  292 |     const compareCountText = await page.locator('#compareToggle').textContent();
  293 |     compareCount = compareCountText.match(/\d+/)?.[0] || '0';
  294 |     expect(compareCount).toBe('2');
  295 | 
  296 |     const storedState = await page.evaluate(() => {
  297 |       const stored = sessionStorage.getItem('compareSelection');
  298 |       return stored ? JSON.parse(stored) : [];
  299 |     });
  300 |     expect(storedState).toHaveLength(2);
  301 |   });
  302 | 
  303 |   test('compare toggle button opens and closes panel', async ({ page }) => {
  304 |     const checkboxes = page.locator('.compare-checkbox');
  305 |     await page.evaluate(() => {
  306 |       const labels = document.querySelectorAll('.compare-checkbox');
```