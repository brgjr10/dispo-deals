// Weekly Menu view module - uses global variables from dashboard.html

const IMAGE_PLACEHOLDER = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">' +
  '<rect width="80" height="80" rx="8" fill="#161b22"/>' +
  '<path d="M40 22c6 0 11 5 11 11 0 4-2 7-5 9 3 3 4 6 4 9v7H30v-7c0-3 1-6 4-9-3-2-5-5-5-9 0-6 5-11 11-11z" fill="#3fb950"/>' +
  '</svg>'
);

let cache = null;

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

function formatWeekLabel(isoWeekStart) {
  try {
    const d = new Date(`${isoWeekStart}T00:00:00`);
    const end = new Date(d);
    end.setDate(end.getDate() + 6);
    const fmt = (x) => x.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    return `week of ${fmt(d)} – ${fmt(end)}`;
  } catch (e) {
    return 'this week';
  }
}

async function init(container) {
  const collapseBtn = document.getElementById('collapseAllStoresBtn');
  const expandBtn = document.getElementById('expandAllStoresBtn');
  
  if (collapseBtn) {
    collapseBtn.addEventListener('click', () => toggleAllWeeklyStores(false));
  }
  if (expandBtn) {
    expandBtn.addEventListener('click', () => toggleAllWeeklyStores(true));
  }

  document.querySelector('[data-action="loadData"]').addEventListener('click', async () => {
    cache = null;
    await activate(container);
  });

  await activate(container);
}

async function activate(container) {
  const host = document.getElementById('weeklyMenuBody');
  const sub = document.getElementById('weeklyMenuSub');
  if (!host) return;

  host.innerHTML = '<div class="menu-empty">Loading this week\'s menu…</div>';

  if (!cache) {
    try {
      const response = await fetch('/api/data');
      if (!response.ok) throw new Error('Failed to load the weekly diff');
      cache = await response.json();
    } catch (e) {
      console.error(e);
      host.innerHTML = '<div class="menu-empty">Could not load the weekly menu. Is the API server running?</div>';
      return;
    }
  }

  const diff = cache.weeklyDiff;
  const newItems = ((diff && diff.new_items) || []).map(entry => entry.deal);
  const carryover = ((diff && diff.carryover_items) || []).map(entry => entry.deal);
  
  if (sub) {
    const weekLabel = diff && diff.week_start ? formatWeekLabel(diff.week_start) : 'this week';
    const firstWeek = !(diff && diff.prev_week_start) || carryover.length === 0;
    sub.textContent = firstWeek
      ? `First full week — everything here is new, because there is no earlier menu to compare against.`
      : `Everything that landed on the shelves ${weekLabel}, store by store.`;
  }

  if (!newItems.length) {
    host.innerHTML = '<div class="menu-empty">Nothing new this week yet. The menu will fill in as stores are scraped.</div>';
    return;
  }

  const byStore = new Map();
  newItems.forEach(item => {
    if (!byStore.has(item.store_id)) byStore.set(item.store_id, []);
    byStore.get(item.store_id).push(item);
  });

  const storeById = new Map((window.allData?.stores || []).map(s => [s.id, s]));
  const blocks = [...byStore.keys()].sort().map(storeId => {
    const store = storeById.get(storeId) || { name: storeId, logo_url: '' };
    const items = byStore.get(storeId)
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name));

    const rows = items.map(item => {
      const price = item.is_deal
        ? `<span class="menu-row-price">$${item.original_price.toFixed(2)} $${item.sale_price.toFixed(2)}</span>
           <span class="menu-row-badge">-${item.discount_pct.toFixed(0)}%</span>`
        : `<span class="menu-row-price">$${item.original_price.toFixed(2)}</span>`;
      return `
        <div class="menu-row" data-action="openQuickViewByHash" data-action-arg="${escapeHtml(item.hash)}">
          <span class="menu-row-name">${escapeHtml(item.name)}</span>
          <span class="menu-row-leader" aria-hidden="true">·············</span>
          ${price}
        </div>
      `;
    }).join('');

    return `
      <section class="menu-store">
        <header class="menu-store-head" data-action="toggleWeeklyStore" data-action-arg="${escapeHtml(storeId)}">
          ${store.logo_url ? `<img class="menu-store-logo" src="${escapeHtml(store.logo_url)}" data-onerror="hide">` : ''}
          <span>
            <span class="menu-store-name">${escapeHtml(store.name)}</span>
            <span class="menu-store-meta">${items.length} new ${items.length === 1 ? 'item' : 'items'}</span>
          </span>
          <span class="menu-store-count">New this week</span>
          <svg class="menu-store-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>
        </header>
        <div class="menu-list" id="menu-store-${escapeHtml(storeId)}">${rows}</div>
      </section>
    `;
  }).join('');

  host.innerHTML = blocks;
}

function toggleWeeklyStore(storeId) {
  const list = document.getElementById('menu-store-' + storeId);
  const header = list ? list.previousElementSibling : null;
  if (!list || !header) return;
  const isOpen = list.style.display !== 'none';
  list.style.display = isOpen ? 'none' : 'block';
  header.classList.toggle('collapsed', isOpen);
}

function toggleAllWeeklyStores(expand) {
  document.querySelectorAll('.menu-store .menu-list').forEach(list => {
    const header = list.previousElementSibling;
    if (!header) return;
    list.style.display = expand ? 'block' : 'none';
    header.classList.toggle('collapsed', !expand);
  });
}

export { init, activate, toggleWeeklyStore, toggleAllWeeklyStores, setCache };
function setCache(newCache) {
  cache = newCache;
}
