// Browser view module - uses global variables from dashboard.html

const IMAGE_PLACEHOLDER = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80" viewBox="0 0 80 80">' +
  '<rect width="80" height="80" rx="8" fill="#161b22"/>' +
  '<path d="M40 22c6 0 11 5 11 11 0 4-2 7-5 9 3 3 4 6 4 9v7H30v-7c0-3 1-6 4-9-3-2-5-5-5-9 0-6 5-11 11-11z" fill="#3fb950"/>' +
  '</svg>'
);

let virtualList = null;
let debounceTimer = null;

function escapeHtml(text) {
  if (!text) return '';
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

function productImageSrc(product) {
  const key = product && product.image_key;
  if (!key) return IMAGE_PLACEHOLDER;
  return '/api/image/' + key;
}

function storeLogoSrc(store) {
  if (!store || !store.id) return IMAGE_PLACEHOLDER;
  return '/api/logo/' + encodeURIComponent(store.id);
}

function handleImageError(img) {
  if (img.dataset.fallbackApplied) return;
  img.dataset.fallbackApplied = 'true';
  img.src = IMAGE_PLACEHOLDER;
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

function renderProductCard(product) {
  const store = (window.allData?.stores || []).find(s => s.id === product.store_id) || {};
  const isFavorite = window.favorites?.has(product.hash);
  const isCompared = window.compareSelection?.has(product.hash);
  const cleaned = cleanProductName(product);
  const imgSrc = productImageSrc(product);
  const logoSrc = storeLogoSrc(store);
  
  const tags = [];
  if (product.is_deal) tags.push(`<span class="product-tag deal">-${product.discount_pct.toFixed(0)}%</span>`);
  if (product.is_new) tags.push(`<span class="product-tag new">New</span>`);
  if (product.stock === 'in-stock') tags.push(`<span class="product-tag in-stock">In Stock</span>`);
  else if (product.stock === 'out-of-stock') tags.push(`<span class="product-tag out-of-stock">Out of Stock</span>`);
  
  const priceHtml = product.is_deal
    ? `<span class="product-sale">$${product.sale_price.toFixed(2)}</span><span class="product-original">$${product.original_price.toFixed(2)}</span>`
    : `<span class="product-sale">$${product.original_price.toFixed(2)}</span>`;

  const card = document.createElement('article');
  card.className = `product-card ${isCompared ? 'selected' : ''}`;
  card.setAttribute('data-hash', product.hash);
  card.setAttribute('tabindex', '0');
  card.innerHTML = `
    <div class="product-card-header">
      <button class="favorite-btn ${isFavorite ? 'active' : ''}" data-action="toggleFavorite" data-action-arg="${escapeHtml(product.hash)}" aria-label="${isFavorite ? 'Remove from favorites' : 'Add to favorites'}" aria-pressed="${isFavorite}">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="${isFavorite ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path></svg>
      </button>
      <div class="product-store-badge">
        ${logoSrc !== IMAGE_PLACEHOLDER ? `<img src="${escapeHtml(logoSrc)}" loading="lazy" decoding="async" data-onerror="hide">` : ''}
        <span>${escapeHtml(store.name || product.store_id)}</span>
      </div>
      <div class="product-tags" role="list">${tags.map(t => `<span class="product-tag" role="listitem">${t}</span>`).join('')}</div>
      <img class="product-img" src="${escapeHtml(imgSrc)}" alt="" loading="lazy" decoding="async" data-onerror>
      <label class="compare-checkbox" data-action="toggleCompare" data-action-arg="${escapeHtml(product.hash)}" aria-label="${isCompared ? 'Remove from compare' : 'Add to compare'}">
        <input type="checkbox" ${isCompared ? 'checked' : ''} aria-hidden="true">
      </label>
    </div>
    <div class="product-info" style="pointer-events: none;">
      <h3 class="product-name">${escapeHtml(cleaned.name)}</h3>
      <div class="product-meta">
        ${product.category ? `<span>${escapeHtml(product.category)}</span>` : ''}
        ${product.brand ? `<span class="product-brand">${escapeHtml(product.brand)}</span>` : ''}
        ${product.weight ? `<span>${escapeHtml(product.weight)}</span>` : ''}
      </div>
      ${product.strain ? `<div class="product-strain">${product.strain.type ? `<span class="strain-badge strain-${product.strain.type}">${product.strain.type[0].toUpperCase()}</span>` : ''} ${escapeHtml(product.strain.name || '')}</div>` : ''}
      <div class="product-price-row">
        <div class="product-price">${priceHtml}</div>
        <span class="product-store">${escapeHtml(store.name || product.store_id)}</span>
      </div>
    </div>
  `;
  return card;
}


function renderSkeletonCard() {
  const card = document.createElement('article');
  card.className = 'product-skeleton';
  card.innerHTML = `
    <div class="product-skeleton-img"></div>
    <div style="padding:12px">
      <div class="product-skeleton-title"></div>
      <div class="product-skeleton-meta"></div>
      <div class="product-skeleton-title" style="width:60%"></div>
    </div>
  `;
  return card;
}

async function init(container) {
  virtualList = new VirtualList({
    container: '#productGrid',
    renderItem: renderProductCard,
    renderPlaceholder: renderSkeletonCard,
    overscan: 10,
  });
  window.__virtualList = virtualList;

  // Override global applyFilters to use browser.js virtualList
  window.applyFilters = applyFilters;

  // Initial render
  applyFilters();

  document.getElementById('storeFilter').addEventListener('change', e => {
    window.currentFilters.store = e.target.value;
    updateActiveStore(window.currentFilters.store);
    updateFilterSelects();
    setUrlState(window.currentFilters);
    applyFilters();
  });

  document.getElementById('categoryFilter').addEventListener('change', e => {
    window.currentFilters.category = e.target.value;
    updateActiveCategory(window.currentFilters.category);
    updateFilterSelects();
    setUrlState(window.currentFilters);
    applyFilters();
  });

  document.getElementById('brandFilter').addEventListener('change', e => {
    window.currentFilters.brand = e.target.value;
    updateActiveBrand(window.currentFilters.brand);
    updateFilterSelects();
    setUrlState(window.currentFilters);
    applyFilters();
  });

  document.getElementById('strainFilter').addEventListener('change', e => {
    window.currentFilters.strainType = e.target.value;
    updateActiveStrain(window.currentFilters.strainType);
    updateFilterSelects();
    setUrlState(window.currentFilters);
    applyFilters();
  });

  document.getElementById('stockFilter').addEventListener('change', e => {
    window.currentFilters.stock = e.target.value;
    setUrlState(window.currentFilters);
    applyFilters();
  });

  document.getElementById('sortSelect').addEventListener('change', e => {
    window.currentFilters.sort = e.target.value;
    setUrlState(window.currentFilters);
    applyFilters();
  });

  document.getElementById('searchInput').addEventListener('input', e => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      window.currentFilters.search = e.target.value;
      setUrlState(window.currentFilters);
      applyFilters();
    }, 300);
  });

  document.getElementById('dealFilterBtn').addEventListener('click', () => {
    window.currentFilters.dealOnly = false;
    updateFilterControls();
    setUrlState(window.currentFilters);
    applyFilters();
  });

  document.getElementById('dealsOnlyBtn').addEventListener('click', () => {
    window.currentFilters.dealOnly = true;
    updateFilterControls();
    setUrlState(window.currentFilters);
    applyFilters();
  });

  document.getElementById('favoritesOnlyBtn').addEventListener('click', () => {
    window.currentFilters.favoritesOnly = !window.currentFilters.favoritesOnly;
    updateFilterControls();
    setUrlState(window.currentFilters);
    applyFilters();
  });

  document.getElementById('clearFiltersBtn').addEventListener('click', () => {
    window.currentFilters.store = '';
    window.currentFilters.category = '';
    window.currentFilters.brand = '';
    window.currentFilters.strainType = '';
    window.currentFilters.dealOnly = false;
    window.currentFilters.favoritesOnly = false;
    window.currentFilters.stock = 'all';
    window.currentFilters.search = '';
    updateFilterControls();
    updateActiveStore('');
    updateActiveCategory('');
    updateActiveBrand('');
    updateActiveStrain('');
    updateFilterSelects();
    setUrlState(window.currentFilters);
    applyFilters();
  });

  document.getElementById('compareToggle').addEventListener('click', () => {
    if (window.compareSelection?.size > 0) {
      openComparePanel();
    }
  });

  document.querySelector('[data-action="loadData"]').addEventListener('click', loadData);

  document.addEventListener('click', e => {
    const action = e.target.closest('[data-action]');
    if (!action) return;
    const fn = window[action.dataset.action];
    if (typeof fn === 'function') {
      fn(action.dataset.actionArg);
    }
  });

  populateSidebar();
  populateFilters();
  restoreCompareFromUrl();
  renderLandingStats();
}

async function activate(container, params) {
  const productsArea = document.getElementById('productsArea');
  const sidebar = document.getElementById('sidebar');
  const header = document.querySelector('.header');
  
  if (productsArea) productsArea.style.display = '';
  if (sidebar) sidebar.style.display = '';
  if (header) header.style.display = '';
  
  // Initialize compare.js module for compare panel functionality
  
  // On mobile viewport, bypass virtual list and render directly for reliability
  if (window.innerWidth <= 767) {
    renderMobileFallback();
  } else {
    // Defer render to next frame to allow layout to complete
    const tryRender = (attempt = 0) => {
      requestAnimationFrame(() => {
        const grid = document.getElementById('productGrid');
        const height = grid?.clientHeight || 0;
        console.log('VirtualList activate render attempt', attempt + 1, 'height:', height);
        
        if (height > 50 || attempt >= 5) {
          applyFilters();
          if (height <= 50 && attempt < 5) {
            console.warn('VirtualList container height still small:', height, 'after', attempt + 1, 'attempts');
          }
        } else {
          tryRender(attempt + 1);
        }
      });
    };
    
    tryRender();
  }
}

function renderMobileFallback() {
  const grid = document.getElementById('productGrid');
  if (!grid || !window.allData?.products) return;
  
  // Filter and sort products using global logic
  let products = filterProducts(window.allData.products);
  products = sortProducts(products);
  
  // Clear grid and render directly
  grid.innerHTML = '';
  grid.style.display = 'grid';
  grid.style.gridTemplateColumns = 'repeat(auto-fill, minmax(240px, 1fr))';
  grid.style.gap = '14px';
  grid.style.padding = '14px';
  
  products.forEach(product => {
    const card = renderProductCard(product);
    grid.appendChild(card);
  });
  
  window.updateCompareCheckboxes?.();
  window.updateCompareCount?.();
}

function openComparePanel() {
  const panel = document.getElementById('comparePanel');
  if (panel) panel.classList.remove('u-hidden');
}

export { init, activate, virtualList, openComparePanel };
