// Weekly Deals view module - uses global variables from dashboard.html

const IMAGE_PLACEHOLDER = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">' +
  '<rect width="80" height="80" rx="8" fill="#161b22"/>' +
  '<path d="M40 22c6 0 11 5 11 11 0 4-2 7-5 9 3 3 4 6 4 9v7H30v-7c0-3 1-6 4-9-3-2-5-5-5-9 0-6 5-11 11-11z" fill="#3fb950"/>' +
  '</svg>'
);

const DEALS_PER_CATEGORY = 5;

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function storeLogoSrc(store) {
  if (!store || !store.id) return IMAGE_PLACEHOLDER;
  return '/api/logo/' + encodeURIComponent(store.id);
}

function categoryMain(cat) {
  return String(cat || '').split(' · ')[0].trim();
}

function cleanProductName(item) {
  const name = String(item.name || '');
  const cleaned = name
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s*\[[^\]]*\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return { ...item, name: cleaned };
}

function storeName(storeId) {
  const store = (window.allData?.stores || []).find(s => s.id === storeId);
  return store ? store.name : storeId;
}

async function init(container) {
  document.querySelector('[data-action="loadData"]').addEventListener('click', async () => {
    await activate(container);
  });
  
  await activate(container);
}

async function activate(container) {
  const host = document.getElementById('weeklyDealsBody');
  if (!host) return;

  const products = (window.allData?.products || []).filter(p => p.is_deal);
  if (!products.length) {
    host.innerHTML = '<div class="menu-empty">No deals in the catalogue yet.</div>';
    return;
  }

  const byCategory = new Map();
  products.forEach(p => {
    const main = categoryMain(p.category) || 'Other';
    if (!byCategory.has(main)) byCategory.set(main, []);
    byCategory.get(main).push(p);
  });

  const cards = [...byCategory.keys()]
    .sort((a, b) => byCategory.get(b).length - byCategory.get(a).length)
    .map(main => {
      const items = byCategory.get(main)
        .slice()
        .sort((a, b) => (b.discount_pct || 0) - (a.discount_pct || 0))
        .slice(0, DEALS_PER_CATEGORY);

      const rows = items.map((item, index) => {
        const cleaned = cleanProductName(item);
        return `
        <div class="deal-cat-row" data-action="openQuickViewByHash" data-action-arg="${escapeHtml(item.hash)}">
          <span class="deal-rank">${index + 1}</span>
          <span class="deal-cat-main">
            <span class="deal-cat-item-name">${escapeHtml(cleaned.name)}</span>
            <span class="deal-cat-item-meta u-ellipsis">${escapeHtml(item.storeName || storeName(item.store_id))}</span>
          </span>
          <span class="deal-off">-${(item.discount_pct || 0).toFixed(0)}%</span>
        </div>
      `}).join('');

      const total = byCategory.get(main).length;
      return `
        <section class="deal-cat-card">
          <header class="deal-cat-head">
            <span class="deal-cat-name">${escapeHtml(main)}</span>
            <span class="deal-cat-count">${total} ${total === 1 ? 'deal' : 'deals'}</span>
          </header>
          ${rows}
        </section>
      `;
    }).join('');

  host.innerHTML = cards;
}

export { init, activate };
