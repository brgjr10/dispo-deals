// Executive view module - uses global variables from dashboard.html

const IMAGE_PLACEHOLDER = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">' +
  '<rect width="80" height="80" rx="8" fill="#161b22"/>' +
  '<path d="M40 22c6 0 11 5 11 11 0 4-2 7-5 9 3 3 4 6 4 9v7H30v-7c0-3 1-6 4-9-3-2-5-5-5-9 0-6 5-11 11-11z" fill="#3fb950"/>' +
  '</svg>'
);

let weeklyMenuCache = null;

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

function storeLogoSrc(store) {
  if (!store || !store.id) return '';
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

function renderExecutive() {
  const products = window.allData?.products || [];
  const stores = window.allData?.stores || [];
  const deals = products.filter(p => p.is_deal);
  const brands = new Set(products.map(p => p.brand).filter(Boolean));

  setText('kpiTotalProducts', products.length.toLocaleString());
  setText('kpiActiveDeals', deals.length.toLocaleString());
  setText('kpiBestDiscount', deals.length ? '-' + Math.max(...deals.map(d => d.discount_pct || 0)).toFixed(0) + '%' : '—');
  setText('kpiStores', stores.length);
  setText('kpiNewThisWeek', '—');

  const meta = document.getElementById('executiveMeta');
  if (meta) {
    const pct = products.length ? Math.round((deals.length / products.length) * 100) : 0;
    meta.textContent = `${products.length.toLocaleString()} products · ${stores.length} stores · ${deals.length.toLocaleString()} deals (${pct}%)`;
  }

  const topDeals = deals
    .slice()
    .sort((a, b) => (b.discount_pct || 0) - (a.discount_pct || 0))
    .slice(0, 10);
  const topDealsGrid = document.getElementById('topDealsGrid');
  if (topDealsGrid) {
    topDealsGrid.innerHTML = topDeals.map(deal => {
      const store = stores.find(s => s.id === deal.store_id) || {};
      return `
        <article class="top-deal-card" data-action="openQuickViewByHash" data-action-arg="${escapeHtml(deal.hash)}">
          <header class="top-deal-header">
            <span class="top-deal-name">${escapeHtml(deal.name)}</span>
            <span class="top-deal-discount">-${(deal.discount_pct || 0).toFixed(0)}%</span>
          </header>
          <div class="top-deal-meta">
            ${deal.category ? `<span>${escapeHtml(deal.category)}</span>` : ''}
            ${deal.brand ? `<span>${escapeHtml(deal.brand)}</span>` : ''}
            ${deal.weight ? `<span>${escapeHtml(deal.weight)}</span>` : ''}
          </div>
          <div class="top-deal-price">
            <span class="top-deal-sale">$${deal.sale_price.toFixed(2)}</span>
            <span class="top-deal-original">$${deal.original_price.toFixed(2)}</span>
          </div>
          <div class="top-deal-store">
            ${store.logo_url ? `<img src="${escapeHtml(store.logo_url)}" loading="lazy" decoding="async" data-onerror="hide">` : ''}
            <span>${escapeHtml(store.name || deal.store_id)}</span>
          </div>
        </article>
      `;
    }).join('');
  }

  const newWeekGrid = document.getElementById('newWeekGrid');
  if (newWeekGrid && weeklyMenuCache && weeklyMenuCache.weeklyDiff) {
    const diff = weeklyMenuCache.weeklyDiff;
    const newItems = ((diff && diff.new_items) || []).map(entry => entry.deal).slice(0, 8);
    if (newItems.length) {
      newWeekGrid.innerHTML = newItems.map(item => {
        const store = stores.find(s => s.id === item.store_id) || {};
        return `
          <article class="new-week-card" data-action="openQuickViewByHash" data-action-arg="${escapeHtml(item.hash)}">
            <div class="new-week-store">
              ${store.logo_url ? `<img src="${escapeHtml(store.logo_url)}" loading="lazy" decoding="async" data-onerror="hide">` : ''}
              <span>${escapeHtml(store.name || item.store_id)}</span>
            </div>
            <span class="new-week-name">${escapeHtml(item.name)}</span>
            <div class="new-week-price">
              ${item.is_deal ? `
                <span class="new-week-sale">$${item.sale_price.toFixed(2)}</span>
                <span class="new-week-original">$${item.original_price.toFixed(2)}</span>
                <span class="new-week-discount">-${(item.discount_pct || 0).toFixed(0)}%</span>
              ` : `<span class="new-week-sale">$${item.original_price.toFixed(2)}</span>`}
            </div>
          </article>
        `;
      }).join('');
    } else {
      newWeekGrid.innerHTML = '<div class="menu-empty">No new items this week yet.</div>';
    }
  } else if (newWeekGrid) {
    newWeekGrid.innerHTML = '<div class="menu-empty">Loading weekly data…</div>';
  }

  renderCategoryRankings();
  renderBrandRankings();
  renderStoreRankings();
  renderStoreComparison();
}

function renderCategoryRankings() {
  const products = window.allData?.products || [];
  const deals = products.filter(p => p.is_deal);
  const metric = document.getElementById('catRankMetric')?.value || 'avg';
  
  const byCat = new Map();
  deals.forEach(p => {
    const main = categoryMain(p.category) || 'Other';
    if (!byCat.has(main)) byCat.set(main, []);
    byCat.get(main).push(p);
  });

  const ranked = [...byCat.entries()].map(([cat, items]) => {
    const discounts = items.map(i => i.discount_pct || 0);
    const avg = discounts.reduce((a,b)=>a+b,0) / discounts.length;
    const best = Math.max(...discounts);
    return { cat, count: items.length, avg, best };
  }).sort((a,b) => metric === 'avg' ? b.avg - a.avg : metric === 'count' ? b.count - a.count : b.best - a.best);

  const ctx = document.getElementById('catRankChart')?.getContext('2d');
  if (ctx) {
    if (window.catRankChartInstance) window.catRankChartInstance.destroy();
    window.catRankChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ranked.slice(0,8).map(r => r.cat),
        datasets: [{
          label: metric === 'avg' ? 'Avg Discount %' : metric === 'count' ? 'Deal Count' : 'Best Discount %',
          data: ranked.slice(0,8).map(r => metric === 'avg' ? r.avg : metric === 'count' ? r.count : r.best),
          backgroundColor: 'rgba(63, 185, 80, 0.7)',
          borderColor: 'rgba(63, 185, 80, 1)',
          borderWidth: 1,
          borderRadius: 4,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, grid: { color: 'rgba(48,54,61,0.3)' } }, x: { grid: { display: false } } }
      }
    });
  }

  const list = document.getElementById('catRankList');
  if (list) {
    list.innerHTML = ranked.slice(0,8).map((r, i) => `
      <div class="rank-item">
        <span class="rank-num">${i+1}</span>
        <span class="rank-name">${escapeHtml(r.cat)}</span>
        <span class="rank-metric">${metric === 'avg' ? r.avg.toFixed(1)+'%' : metric === 'count' ? r.count : r.best.toFixed(0)+'%'}</span>
        <span class="rank-sub">${r.count} deals</span>
      </div>
    `).join('');
  }
}

function renderBrandRankings() {
  const products = window.allData?.products || [];
  const deals = products.filter(p => p.is_deal);
  const metric = document.getElementById('brandRankMetric')?.value || 'avg';
  
  const byBrand = new Map();
  deals.forEach(p => {
    const brand = p.brand || 'Unknown';
    if (!byBrand.has(brand)) byBrand.set(brand, []);
    byBrand.get(brand).push(p);
  });

  const ranked = [...byBrand.entries()].map(([brand, items]) => {
    const discounts = items.map(i => i.discount_pct || 0);
    const avg = discounts.reduce((a,b)=>a+b,0) / discounts.length;
    const best = Math.max(...discounts);
    return { brand, count: items.length, avg, best };
  }).sort((a,b) => metric === 'avg' ? b.avg - a.avg : metric === 'count' ? b.count - a.count : b.best - a.best);

  const ctx = document.getElementById('brandRankChart')?.getContext('2d');
  if (ctx) {
    if (window.brandRankChartInstance) window.brandRankChartInstance.destroy();
    window.brandRankChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: ranked.slice(0,8).map(r => r.brand),
        datasets: [{
          label: metric === 'avg' ? 'Avg Discount %' : metric === 'count' ? 'Deal Count' : 'Best Discount %',
          data: ranked.slice(0,8).map(r => metric === 'avg' ? r.avg : metric === 'count' ? r.count : r.best),
          backgroundColor: 'rgba(88, 166, 255, 0.7)',
          borderColor: 'rgba(88, 166, 255, 1)',
          borderWidth: 1,
          borderRadius: 4,
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: true, grid: { color: 'rgba(48,54,61,0.3)' } }, x: { grid: { display: false } } }
      }
    });
  }

  const list = document.getElementById('brandRankList');
  if (list) {
    list.innerHTML = ranked.slice(0,8).map((r, i) => `
      <div class="rank-item">
        <span class="rank-num">${i+1}</span>
        <span class="rank-name">${escapeHtml(r.brand)}</span>
        <span class="rank-metric">${metric === 'avg' ? r.avg.toFixed(1)+'%' : metric === 'count' ? r.count : r.best.toFixed(0)+'%'}</span>
        <span class="rank-sub">${r.count} deals</span>
      </div>
    `).join('');
  }
}

function renderStoreRankings() {
  const products = window.allData?.products || [];
  const stores = window.allData?.stores || [];
  const deals = products.filter(p => p.is_deal);
  
  const byStore = new Map();
  deals.forEach(p => {
    if (!byStore.has(p.store_id)) byStore.set(p.store_id, []);
    byStore.get(p.store_id).push(p);
  });

  const ranked = stores.map(s => {
    const items = byStore.get(s.id) || [];
    const discounts = items.map(i => i.discount_pct || 0);
    const avg = discounts.length ? discounts.reduce((a,b)=>a+b,0) / discounts.length : 0;
    const best = discounts.length ? Math.max(...discounts) : 0;
    return { store: s, count: items.length, avg, best, totalProducts: (products.filter(p => p.store_id === s.id)).length };
  }).filter(r => r.count > 0).sort((a,b) => b.avg - a.avg);

  const list = document.getElementById('storeRankList');
  if (list) {
    list.innerHTML = ranked.map((r, i) => `
      <div class="rank-item store-rank-item">
        <span class="rank-num">${i+1}</span>
        <span class="rank-name">
          ${r.store.logo_url ? `<img src="${escapeHtml(r.store.logo_url)}" loading="lazy" decoding="async" data-onerror="hide">` : ''}
          ${escapeHtml(r.store.name)}
        </span>
        <span class="rank-metric">${r.avg.toFixed(1)}% avg</span>
        <span class="rank-sub">${r.count} deals · ${r.totalProducts.toLocaleString()} products</span>
      </div>
    `).join('');
  }
}

function renderStoreComparison() {
  const products = window.allData?.products || [];
  const stores = window.allData?.stores || [];
  const deals = products.filter(p => p.is_deal);
  
  const byStore = new Map();
  deals.forEach(p => {
    if (!byStore.has(p.store_id)) byStore.set(p.store_id, []);
    byStore.get(p.store_id).push(p);
  });

  const grid = document.getElementById('storeCompareGrid');
  if (!grid) return;

  const blocks = stores
    .filter(s => byStore.has(s.id))
    .map(store => {
      const items = byStore.get(store.id)
        .slice()
        .sort((a, b) => (b.discount_pct || 0) - (a.discount_pct || 0))
        .slice(0, 5);

      const rows = items.map(item => {
        const cleaned = cleanProductName(item);
        return `
          <div class="compare-row" data-action="openQuickViewByHash" data-action-arg="${escapeHtml(item.hash)}">
            <span class="compare-name">${escapeHtml(cleaned.name)}</span>
            <span class="compare-price">$${item.sale_price.toFixed(2)}</span>
            <span class="compare-discount">-${(item.discount_pct || 0).toFixed(0)}%</span>
          </div>
        `;
      }).join('');

      return `
        <div class="compare-store-card">
          <header class="compare-store-head">
            ${store.logo_url ? `<img src="${escapeHtml(store.logo_url)}" loading="lazy" data-onerror="hide">` : ''}
            <span>
              <span class="compare-store-name">${escapeHtml(store.name)}</span>
              <span class="compare-store-count">${items.length} top deals</span>
            </span>
          </header>
          <div class="compare-list">${rows}</div>
        </div>
      `;
    }).join('');

  grid.innerHTML = blocks || '<div class="menu-empty">No deals to compare</div>';
}

async function init(container) {
  const catMetric = document.getElementById('catRankMetric');
  if (catMetric) {
    catMetric.addEventListener('change', renderCategoryRankings);
  }
  const brandMetric = document.getElementById('brandRankMetric');
  if (brandMetric) {
    brandMetric.addEventListener('change', renderBrandRankings);
  }
  renderExecutive();
}

async function activate(container, params) {
  renderExecutive();
}

export { init, activate, renderExecutive, setWeeklyMenuCache };
function setWeeklyMenuCache(cache) {
  weeklyMenuCache = cache;
}
