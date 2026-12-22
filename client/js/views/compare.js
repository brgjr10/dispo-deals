const COMPARE_STORAGE_KEY = 'compareSelection';
const MAX_COMPARE_PRODUCTS = 2;

// Use global compareSelection from dashboard.html, initialize if needed
if (!window.compareSelection) {
  window.compareSelection = new Set();
}

let isPanelOpen = false;
let dragState = {
  startY: 0,
  currentY: 0,
  isDragging: false,
  panelHeight: 0
};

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

function loadCompareState() {
  try {
    const stored = sessionStorage.getItem(COMPARE_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        window.compareSelection = new Set(parsed.slice(0, MAX_COMPARE_PRODUCTS));
      }
    }
  } catch (e) {
    console.warn('Failed to load compare state:', e);
  }
}

function saveCompareState() {
  try {
    sessionStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify([...window.compareSelection]));
  } catch (e) {
    console.warn('Failed to save compare state:', e);
  }
}

function isMobile() {
  return window.innerWidth < 768;
}

function getPanelElement() {
  return document.getElementById('comparePanel');
}

function getDragHandle() {
  const panel = getPanelElement();
  return panel?.querySelector('.compare-drag-handle');
}

function getCompareGrid() {
  return document.getElementById('compareGrid');
}

function ensureDragHandle() {
  const panel = getPanelElement();
  if (!panel) return null;
  let handle = panel.querySelector('.compare-drag-handle');
  if (!handle) {
    handle = document.createElement('div');
    handle.className = 'compare-drag-handle';
    handle.setAttribute('role', 'button');
    handle.setAttribute('tabindex', '0');
    handle.setAttribute('aria-label', 'Drag to close compare panel');
    panel.insertBefore(handle, panel.firstChild);
  }
  return handle;
}

function updateCompareCount() {
  const countEl = document.getElementById('compareCount');
  const toggle = document.getElementById('compareToggle');
  if (countEl) countEl.textContent = window.compareSelection.size;
  if (toggle) {
    toggle.style.display = window.compareSelection.size > 0 ? 'inline-flex' : 'none';
    // Update button text without destroying the #compareCount span
    const prefix = toggle.getAttribute('aria-pressed') === 'true' ? 'Close' : '';
    const countText = window.compareSelection.size;
    // Find the text node before the span and update it
    let textNode = null;
    for (const node of toggle.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) {
        textNode = node;
        break;
      }
    }
    const newText = `Compare (${countText})${prefix ? ' ' + prefix : ''}`;
    if (textNode) {
      textNode.textContent = newText;
    } else {
      // Fallback: recreate structure
      toggle.innerHTML = `${newText} <span id="compareCount">${countText}</span>`;
    }
    if (toggle.getAttribute('aria-pressed') === 'true') {
      toggle.setAttribute('aria-label', `Close compare panel (${countText} selected)`);
    } else {
      toggle.setAttribute('aria-label', `Open compare panel (${countText} selected)`);
    }
  }
}

function updateCompareCheckboxes() {
  document.querySelectorAll('.compare-checkbox').forEach(cb => {
    const hash = cb.getAttribute('data-deal-hash');
    cb.checked = window.compareSelection.has(hash);
    const card = cb.closest('.deal-row-clickable, .product-card');
    if (card) card.classList.toggle('selected', window.compareSelection.has(hash));
  });
}

function renderComparePanel() {
  const grid = getCompareGrid();
  if (!grid) return;

  if (window.compareSelection.size === 0) {
    grid.innerHTML = '<div class="compare-empty">Select up to 2 products to compare</div>';
    return;
  }

  const allData = window.allData;
  if (!allData?.products) {
    grid.innerHTML = '<div class="compare-empty">No product data available</div>';
    return;
  }

  const products = allData.products.filter(p => window.compareSelection.has(p.hash));
  grid.innerHTML = products.map(p => {
    const store = allData.stores?.find(s => s.id === p.store_id);
    const imgHtml = p.image_key ? `<img class="compare-img" src="${productImageSrc(p)}" alt="" loading="lazy" decoding="async" data-onerror>` : '';
    const storeHtml = store ? '<div class="compare-store"><img src="' + storeLogoSrc(store) + '" alt="" loading="lazy" decoding="async" data-onerror>' + escapeHtml(store.name) + '</div>' : '';
    return `
      <div class="compare-card" data-hash="${escapeHtml(p.hash)}">
        <div class="compare-card-header">
          <div class="compare-card-name">${escapeHtml(p.name)}</div>
          <button class="compare-remove" data-action="removeFromCompare" data-action-arg="${escapeHtml(p.hash)}" aria-label="Remove">×</button>
        </div>
        ${imgHtml}
        <div class="compare-pricing">
          <div class="compare-sale">$${p.sale_price.toFixed(2)}</div>
          ${p.original_price > p.sale_price ? '<div class="compare-original">$' + p.original_price.toFixed(2) + '</div>' : ''}
          ${p.is_deal ? '<div class="compare-discount">Save ' + p.discount_pct.toFixed(1) + '%</div>' : ''}
        </div>
        <div class="compare-meta">
          ${p.brand ? '<span>' + escapeHtml(p.brand) + '</span>' : ''}
          ${p.thc_pct !== null && p.thc_pct !== undefined ? '<span>THC ' + p.thc_pct + '%</span>' : ''}
          <span>' + escapeHtml(p.category) + '</span>
        </div>
        ${storeHtml}
      </div>
    `;
  }).join('');
}

function setPanelOpen(open) {
  const panel = getPanelElement();
  if (!panel) return;

  isPanelOpen = open;

  if (isMobile()) {
    if (open) {
      panel.classList.add('open');
      panel.classList.remove('u-hidden');
      panel.style.transform = 'translateY(0)';
      document.body.style.overflow = 'hidden';
    } else {
      panel.classList.remove('open');
      panel.style.transform = 'translateY(100%)';
      document.body.style.overflow = '';
      setTimeout(() => {
        if (!isPanelOpen) panel.classList.add('u-hidden');
      }, 300);
    }
  } else {
    if (open) {
      panel.classList.add('open');
      panel.classList.remove('u-hidden');
      panel.style.transform = 'translateX(0)';
    } else {
      panel.classList.remove('open');
      panel.style.transform = 'translateX(100%)';
      setTimeout(() => {
        if (!isPanelOpen) panel.classList.add('u-hidden');
      }, 300);
    }
  }

  const toggle = document.getElementById('compareToggle');
  if (toggle) {
    toggle.setAttribute('aria-pressed', open ? 'true' : 'false');
    if (open) {
      toggle.textContent = `Compare (${window.compareSelection.size}) Close`;
    } else {
      toggle.textContent = `Compare (${window.compareSelection.size})`;
    }
  }

  if (open) {
    renderComparePanel();
    updateCompareCheckboxes();
  }
}

function openComparePanel() {
  if (window.compareSelection.size === 0) return;
  setPanelOpen(true);
}

function closeComparePanel() {
  setPanelOpen(false);
}

function clearCompare() {
  window.compareSelection.clear();
  saveCompareState();
  renderComparePanel();
  updateCompareCount();
  updateCompareCheckboxes();
  if (window.compareSelection.size === 0) {
    closeComparePanel();
  }
}

function addToCompare(deal) {
  if (!deal?.hash) return false;

  if (window.compareSelection.has(deal.hash)) {
    return false;
  }

  if (window.compareSelection.size >= MAX_COMPARE_PRODUCTS) {
    return false;
  }

  window.compareSelection.add(deal.hash);
  saveCompareState();
  updateCompareCount();
  updateCompareCheckboxes();
  renderComparePanel();

  if (!isPanelOpen && window.compareSelection.size > 0) {
    openComparePanel();
  }

  return true;
}

function removeFromCompare(dealId) {
  if (!dealId) return;

  window.compareSelection.delete(dealId);
  saveCompareState();
  updateCompareCount();
  updateCompareCheckboxes();
  renderComparePanel();

  if (window.compareSelection.size === 0) {
    closeComparePanel();
  }
}

function toggleCompareSelection(hash) {
  if (window.compareSelection.has(hash)) {
    removeFromCompare(hash);
  } else if (window.compareSelection.size < MAX_COMPARE_PRODUCTS) {
    const product = window.allData?.products?.find(p => p.hash === hash);
    if (product) addToCompare(product);
  }
}

function initTouchEvents() {
  const panel = getPanelElement();
  const handle = ensureDragHandle();
  if (!panel || !handle) return;

  let startY = 0;
  let currentY = 0;
  let isDragging = false;

  function handleTouchStart(e) {
    if (!isPanelOpen) return;
    if (!isMobile()) return;

    startY = e.touches[0].clientY;
    currentY = startY;
    isDragging = true;
    panel.style.transition = 'none';
    panel.classList.add('dragging');
  }

  function handleTouchMove(e) {
    if (!isDragging || !isPanelOpen) return;

    currentY = e.touches[0].clientY;
    const deltaY = currentY - startY;

    if (deltaY > 0) {
      e.preventDefault();
      panel.style.transform = `translateY(${deltaY}px)`;
    }
  }

  function handleTouchEnd() {
    if (!isDragging) return;

    isDragging = false;
    panel.classList.remove('dragging');
    panel.style.transition = 'transform 0.3s ease';

    const deltaY = currentY - startY;
    const panelHeight = panel.offsetHeight;
    const threshold = panelHeight * 0.3;

    if (deltaY > threshold) {
      closeComparePanel();
      clearCompare();
    } else {
      setPanelOpen(true);
    }

    currentY = 0;
    startY = 0;
  }

  handle.addEventListener('touchstart', handleTouchStart, { passive: false });
  handle.addEventListener('touchmove', handleTouchMove, { passive: false });
  handle.addEventListener('touchend', handleTouchEnd);
  handle.addEventListener('touchcancel', handleTouchEnd);

  handle.addEventListener('mousedown', (e) => {
    if (!isPanelOpen || isMobile()) return;
    startY = e.clientY;
    isDragging = true;
    panel.style.transition = 'none';
    panel.classList.add('dragging');
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  });

  function handleMouseMove(e) {
    if (!isDragging) return;
    currentY = e.clientY;
    const deltaY = currentY - startY;
    if (deltaY > 0) {
      panel.style.transform = `translateY(${deltaY}px)`;
    }
  }

  function handleMouseUp() {
    if (!isDragging) return;
    isDragging = false;
    panel.classList.remove('dragging');
    panel.style.transition = 'transform 0.3s ease';
    document.removeEventListener('mousemove', handleMouseMove);
    document.removeEventListener('mouseup', handleMouseUp);

    const deltaY = currentY - startY;
    const panelHeight = panel.offsetHeight;
    const threshold = panelHeight * 0.3;

    if (deltaY > threshold) {
      closeComparePanel();
      clearCompare();
    } else {
      setPanelOpen(true);
    }
  }

  handle.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      closeComparePanel();
      clearCompare();
    }
  });
}

function initKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isPanelOpen) {
      closeComparePanel();
    }
    if ((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const activeElement = document.activeElement;
      if (activeElement.tagName !== 'INPUT' && activeElement.tagName !== 'TEXTAREA') {
        const panel = getPanelElement();
        if (panel && !panel.classList.contains('u-hidden')) {
          closeComparePanel();
        } else if (window.compareSelection.size > 0) {
          openComparePanel();
        }
      }
    }
  });
}

function initClickHandlers() {
  document.addEventListener('click', (e) => {
    const action = e.target.closest('[data-action]');
    if (!action) return;

    const fnName = action.dataset.action;
    const arg = action.dataset.actionArg;

    switch (fnName) {
      case 'toggleCompare':
        toggleCompareSelection(arg);
        break;
      case 'removeFromCompare':
        removeFromCompare(arg);
        break;
      case 'clearCompare':
        clearCompare();
        break;
      case 'closeComparePanel':
        closeComparePanel();
        break;
      case 'exportCompare':
        exportCompare(arg);
        break;
      case 'shareCompare':
        shareCompare();
        break;
    }
  });

  const toggleBtn = document.getElementById('compareToggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      if (window.compareSelection.size > 0) {
        if (isPanelOpen) {
          closeComparePanel();
        } else {
          openComparePanel();
        }
      }
    });
  }
}

function initResizeHandler() {
  let wasMobile = isMobile();

  window.addEventListener('resize', () => {
    const nowMobile = isMobile();
    if (nowMobile !== wasMobile) {
      wasMobile = nowMobile;
      if (isPanelOpen) {
        const panel = getPanelElement();
        if (panel) {
          panel.style.transition = 'none';
          if (nowMobile) {
            panel.style.transform = 'translateY(0)';
          } else {
            panel.style.transform = 'translateX(0)';
          }
          requestAnimationFrame(() => {
            panel.style.transition = 'transform 0.3s ease';
          });
        }
      }
    }
  });
}

async function init(container) {
  loadCompareState();
  ensureDragHandle();
  initClickHandlers();
  initTouchEvents();
  initKeyboardShortcuts();
  initResizeHandler();

  updateCompareCount();
  updateCompareCheckboxes();
}

async function activate(container, params) {
  updateCompareCount();
  updateCompareCheckboxes();
}

async function exportCompare(format) {
  const allData = window.allData;
  if (!allData?.products) return;

  const products = allData.products.filter(p => window.compareSelection.has(p.hash));
  if (products.length === 0) return;

  const data = products.map(p => {
    const store = allData.stores?.find(s => s.id === p.store_id);
    return {
      name: p.name,
      brand: p.brand,
      category: p.category,
      strain_type: p.strain_type,
      weight: p.weight,
      thc_pct: p.thc_pct,
      cbd_pct: p.cbd_pct,
      sale_price: p.sale_price,
      original_price: p.original_price,
      discount_pct: p.discount_pct,
      in_stock: p.in_stock,
      store: store?.name || p.store_id,
      product_url: p.product_url,
      image_url: p.image_url,
      detected_at: p.detected_at
    };
  });

  if (format === 'csv') {
    const headers = ['Name', 'Brand', 'Category', 'Strain Type', 'Weight', 'THC %', 'CBD %', 'Sale Price', 'Original Price', 'Discount %', 'In Stock', 'Store', 'Product URL', 'Image URL', 'Detected At'];
    const rows = data.map(d => [
      d.name, d.brand || '', d.category, d.strain_type || '', d.weight || '',
      d.thc_pct || '', d.cbd_pct || '', d.sale_price, d.original_price, d.discount_pct,
      d.in_stock ? 'Yes' : 'No', d.store, d.product_url || '', d.image_url || '',
      d.detected_at || ''
    ]);
    const csv = [headers.join(','), ...rows.map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(','))].join('\n');
    downloadFile(csv, 'compare-products.csv', 'text/csv');
  } else if (format === 'json') {
    const json = JSON.stringify(data, null, 2);
    downloadFile(json, 'compare-products.json', 'application/json');
  }
}

function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function shareCompare() {
  const allData = window.allData;
  if (!allData?.products) return;

  const products = allData.products.filter(p => window.compareSelection.has(p.hash));
  if (products.length === 0) return;

  const hashes = products.map(p => p.hash).join(',');
  const shareUrl = `${window.location.origin}${window.location.pathname}?compare=${encodeURIComponent(hashes)}`;

  if (navigator.share) {
    navigator.share({
      title: 'Product Comparison',
      text: `Comparing ${products.length} products`,
      url: shareUrl
    }).catch(err => {
      if (err.name !== 'AbortError') copyToClipboard(shareUrl);
    });
  } else {
    copyToClipboard(shareUrl);
  }
}

function copyToClipboard(text) {
  navigator.clipboard.writeText(text).then(() => {
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = 'Link copied to clipboard';
    document.body.appendChild(toast);
    setTimeout(() => toast.remove(), 3000);
  }).catch(() => {
    const input = document.createElement('input');
    input.value = text;
    document.body.appendChild(input);
    input.select();
    document.execCommand('copy');
    input.remove();
  });
}

export { init, activate, addToCompare, removeFromCompare, openComparePanel, closeComparePanel, clearCompare, toggleCompareSelection, shareCompare, updateCompareCount, updateCompareCheckboxes };
