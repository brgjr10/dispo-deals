# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: compare-mobile.spec.js >> Compare Panel - Mobile UX (Bottom Sheet) >> dismissing clears compare state
- Location: tests/client/compare-mobile.spec.js:144:3

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: "2"
Received: "0"
```

# Page snapshot

```yaml
- generic [ref=e1]:
  - generic [ref=e2]:
    - complementary [ref=e3]:
      - generic [ref=e4]:
        - heading "Dispo Browser" [level=2] [ref=e5]
        - paragraph [ref=e6]: Cross-store menu browser
      - navigation [ref=e7]:
        - generic [ref=e8]: Stores
        - generic [ref=e9]:
          - generic [ref=e10] [cursor=pointer]:
            - generic [ref=e11]: Store 1
            - generic [ref=e13]: "0"
          - generic [ref=e14] [cursor=pointer]:
            - generic [ref=e15]: Store 2
            - generic [ref=e17]: "0"
          - generic [ref=e18] [cursor=pointer]:
            - generic [ref=e19]: Store 3
            - generic [ref=e21]: "0"
      - navigation [ref=e23]:
        - generic [ref=e24]: Categories
        - generic [ref=e25]:
          - generic [ref=e26]: Cannabis
          - button "Flower, 10 products, click to filter" [ref=e28] [cursor=pointer]:
            - generic [ref=e29]: Flower
            - generic [ref=e32]: "10"
      - navigation [ref=e33]:
        - generic [ref=e34]: Types
        - generic [ref=e35]:
          - generic [ref=e36] [cursor=pointer]:
            - generic [ref=e37]: Sativa
            - generic [ref=e42]: "0"
          - generic [ref=e43] [cursor=pointer]:
            - generic [ref=e44]: Indica
            - generic [ref=e48]: "0"
          - generic [ref=e49] [cursor=pointer]:
            - generic [ref=e50]: Hybrid
            - generic [ref=e59]: "0"
      - navigation [ref=e60]:
        - generic [ref=e61]: Brands
        - generic [ref=e62]:
          - generic [ref=e63] [cursor=pointer]:
            - generic [ref=e64]: Brand A
            - generic [ref=e65]: "3"
          - generic [ref=e66] [cursor=pointer]:
            - generic [ref=e67]: Brand B
            - generic [ref=e68]: "3"
          - generic [ref=e69] [cursor=pointer]:
            - generic [ref=e70]: Brand C
            - generic [ref=e71]: "2"
          - generic [ref=e72] [cursor=pointer]:
            - generic [ref=e73]: Brand D
            - generic [ref=e74]: "2"
    - main [ref=e75]:
      - navigation "Views" [ref=e76]:
        - button "Executive Summary" [ref=e77] [cursor=pointer]:
          - generic [ref=e80]: Executive
        - button "Products" [ref=e81] [cursor=pointer]
        - button "Weekly menu" [ref=e88] [cursor=pointer]:
          - generic [ref=e91]: Weekly Menu
        - button "Weekly deals" [ref=e92] [cursor=pointer]:
          - generic [ref=e95]: Weekly Deals
      - generic [ref=e96]:
        - generic [ref=e97]:
          - generic [ref=e98]:
            - button "Toggle stores, categories and brands panel" [expanded] [ref=e99] [cursor=pointer]
            - heading "All Products" [level=1] [ref=e102]
          - generic [ref=e103]:
            - searchbox "Search products, brands, categories..." [ref=e104]
            - button "Add a Dutchie dispensary by URL" [ref=e105] [cursor=pointer]
            - combobox [ref=e108] [cursor=pointer]:
              - option "All Stores" [selected]
              - option "Store 1"
              - option "Store 2"
              - option "Store 3"
            - combobox [ref=e109] [cursor=pointer]:
              - option "All Categories" [selected]
              - option "Concentrates"
              - option "All Edible"
              - option "Edibles"
              - option "Flower"
              - option "Topicals"
              - option "All Vaporizers"
              - option "Vapes"
            - combobox [ref=e110] [cursor=pointer]:
              - option "All Brands" [selected]
              - option "Brand A"
              - option "Brand B"
              - option "Brand C"
              - option "Brand D"
            - combobox [ref=e111] [cursor=pointer]:
              - option "All Types" [selected]
              - option "Sativa"
              - option "Indica"
              - option "Hybrid"
            - combobox [ref=e112] [cursor=pointer]:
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
        - generic [ref=e113]:
          - generic [ref=e114]:
            - button "All Products" [ref=e115] [cursor=pointer]
            - button "Deals Only" [ref=e118] [cursor=pointer]
          - button "Favorites" [ref=e121] [cursor=pointer]
          - combobox [ref=e125] [cursor=pointer]:
            - option "All Stock" [selected]
            - option "In Stock"
            - option "Out of Stock"
          - button "Clear Filters" [ref=e126] [cursor=pointer]
        - generic [ref=e127]:
          - generic [ref=e128]:
            - generic [ref=e129]: "Filter:"
            - generic [ref=e130]: Deals only
            - button "Remove Filter filter" [ref=e131] [cursor=pointer]: ×
          - generic [ref=e132]:
            - generic [ref=e133]: "favoritesOnly:"
            - generic [ref=e134]: "false"
            - button "Remove favoritesOnly filter" [ref=e135] [cursor=pointer]: ×
          - generic [ref=e136]:
            - generic [ref=e137]: "Stock:"
            - generic [ref=e138]: all
            - button "Remove Stock filter" [ref=e139] [cursor=pointer]: ×
          - generic [ref=e140]:
            - generic [ref=e141]: "Sort:"
            - generic [ref=e142]: Best discount first
            - button "Remove Sort filter" [ref=e143] [cursor=pointer]: ×
      - generic [ref=e144]:
        - generic [ref=e145]:
          - generic [ref=e146]: "10"
          - generic [ref=e147]: Total Products
        - generic [ref=e148]:
          - generic [ref=e149]: "10"
          - generic [ref=e150]: On Deal
        - generic [ref=e151]:
          - generic [ref=e152]: "1"
          - generic [ref=e153]: Stores with Deals
      - generic:
        - generic:
          - generic:
            - generic: All products
            - generic: Showing 10 of 10 products
          - generic:
            - button "Refresh"
        - generic:
          - generic:
            - heading "Deal Insights" [level=2]
            - button "Hide" [expanded]
        - generic [ref=e154]:
          - article [ref=e155] [cursor=pointer]:
            - generic:
              - button "Add to favorites" [ref=e156]
              - list [ref=e160]:
                - listitem [ref=e161]: "-20%"
                - listitem [ref=e162]: In Stock
              - generic "Add to compare" [ref=e163]:
                - checkbox [checked] [aria-hidden] [ref=e164]
            - generic:
              - heading "Blue Dream" [level=3]
              - generic:
                - generic: Flower
                - generic: Brand A
              - generic:
                - generic:
                  - generic: $40.00
                  - generic: $50.00
          - article [ref=e165] [cursor=pointer]:
            - generic:
              - button "Add to favorites" [ref=e166]
              - list [ref=e170]:
                - listitem [ref=e171]: "-19%"
                - listitem [ref=e172]: In Stock
              - generic "Add to compare" [ref=e173]:
                - checkbox [checked] [active] [aria-hidden] [ref=e174]
            - generic:
              - heading "Granddaddy Purple" [level=3]
              - generic:
                - generic: Flower
                - generic: Brand D
              - generic:
                - generic:
                  - generic: $47.00
                  - generic: $58.00
          - article [ref=e175] [cursor=pointer]:
            - generic:
              - button "Add to favorites" [ref=e176]
              - list [ref=e180]:
                - listitem [ref=e181]: "-18%"
                - listitem [ref=e182]: In Stock
              - generic "Add to compare" [ref=e183]:
                - checkbox [aria-hidden] [ref=e184]
            - generic:
              - heading "OG Kush" [level=3]
              - generic:
                - generic: Flower
                - generic: Brand B
              - generic:
                - generic:
                  - generic: $45.00
                  - generic: $55.00
          - article [ref=e185] [cursor=pointer]:
            - generic:
              - button "Add to favorites" [ref=e186]
              - list [ref=e190]:
                - listitem [ref=e191]: "-18%"
                - listitem [ref=e192]: In Stock
              - generic "Add to compare" [ref=e193]:
                - checkbox [aria-hidden] [ref=e194]
            - generic:
              - heading "Jack Herer" [level=3]
              - generic:
                - generic: Flower
                - generic: Brand B
              - generic:
                - generic:
                  - generic: $41.00
                  - generic: $50.00
          - article [ref=e195] [cursor=pointer]:
            - generic:
              - button "Add to favorites" [ref=e196]
              - list [ref=e200]:
                - listitem [ref=e201]: "-18%"
                - listitem [ref=e202]: In Stock
              - generic "Add to compare" [ref=e203]:
                - checkbox [aria-hidden] [ref=e204]
            - generic:
              - heading "Northern Lights" [level=3]
              - generic:
                - generic: Flower
                - generic: Brand C
              - generic:
                - generic:
                  - generic: $44.00
                  - generic: $54.00
          - article [ref=e205] [cursor=pointer]:
            - generic:
              - button "Add to favorites" [ref=e206]
              - list [ref=e210]:
                - listitem [ref=e211]: "-18%"
                - listitem [ref=e212]: In Stock
              - generic "Add to compare" [ref=e213]:
                - checkbox [aria-hidden] [ref=e214]
            - generic:
              - heading "AK-47" [level=3]
              - generic:
                - generic: Flower
                - generic: Brand B
              - generic:
                - generic:
                  - generic: $39.00
                  - generic: $48.00
          - article [ref=e215] [cursor=pointer]:
            - generic:
              - button "Add to favorites" [ref=e216]
              - list [ref=e220]:
                - listitem [ref=e221]: "-17%"
                - listitem [ref=e222]: In Stock
              - generic "Add to compare" [ref=e223]:
                - checkbox [aria-hidden] [ref=e224]
            - generic:
              - heading "Sour Diesel" [level=3]
              - generic:
                - generic: Flower
                - generic: Brand A
              - generic:
                - generic:
                  - generic: $43.00
                  - generic: $52.00
          - article [ref=e225] [cursor=pointer]:
            - generic:
              - button "Add to favorites" [ref=e226]
              - list [ref=e230]:
                - listitem [ref=e231]: "-17%"
                - listitem [ref=e232]: In Stock
              - generic "Add to compare" [ref=e233]:
                - checkbox [aria-hidden] [ref=e234]
            - generic:
              - heading "White Widow" [level=3]
              - generic:
                - generic: Flower
                - generic: Brand D
              - generic:
                - generic:
                  - generic: $42.00
                  - generic: $51.00
          - article [ref=e235] [cursor=pointer]:
            - generic:
              - button "Add to favorites" [ref=e236]
              - list [ref=e240]:
                - listitem [ref=e241]: "-17%"
                - listitem [ref=e242]: In Stock
              - generic "Add to compare" [ref=e243]:
                - checkbox [aria-hidden] [ref=e244]
            - generic:
              - heading "Pineapple Express" [level=3]
              - generic:
                - generic: Flower
                - generic: Brand A
              - generic:
                - generic:
                  - generic: $46.00
                  - generic: $56.00
          - article [ref=e245] [cursor=pointer]:
            - generic:
              - button "Add to favorites" [ref=e246]
              - list [ref=e250]:
                - listitem [ref=e251]: "-16%"
                - listitem [ref=e252]: In Stock
              - generic "Add to compare" [ref=e253]:
                - checkbox [aria-hidden] [ref=e254]
            - generic:
              - heading "Girl Scout Cookies" [level=3]
              - generic:
                - generic: Flower
                - generic: Brand C
              - generic:
                - generic:
                  - generic: $50.00
                  - generic: $60.00
  - region "Product comparison" [ref=e255]:
    - button "Drag to close compare panel" [ref=e256]
    - generic [ref=e257]:
      - heading "Compare Products" [level=3] [ref=e258]
      - generic [ref=e259]:
        - button "CSV" [ref=e260] [cursor=pointer]
        - button "JSON" [ref=e263] [cursor=pointer]
        - button "Share" [ref=e267] [cursor=pointer]
        - button "Clear All" [ref=e274] [cursor=pointer]
        - button "Done" [ref=e275] [cursor=pointer]
    - generic [ref=e276]: Select up to 2 products to compare
```

# Test source

```ts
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
> 154 |     expect(compareCount).toBe('2');
      |                          ^ Error: expect(received).toBe(expected) // Object.is equality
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
```