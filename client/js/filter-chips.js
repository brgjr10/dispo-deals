export class FilterChips {
  constructor(container, { onChange } = {}) {
    this.container = container;
    this.onChange = onChange;
    this.chipMap = new Map();
    this.container.classList.add('filter-chips');
    this.container.setAttribute('aria-live', 'polite');
  }

  update(filters) {
    const newChipDataMap = new Map();

    for (const [key, value] of Object.entries(filters)) {
      if (value === '' || value === undefined || value === null) continue;
      const chipKey = `${key}:${value}`;
      newChipDataMap.set(chipKey, { key, value, label: this.getLabel(key, value) });
    }

    const existingKeys = new Set(this.chipMap.keys());
    const newKeys = new Set(newChipDataMap.keys());

    const toRemove = [...existingKeys].filter(k => !newKeys.has(k));
    const toAdd = [...newKeys].filter(k => !existingKeys.has(k));
    const toUpdate = [...newKeys].filter(k => existingKeys.has(k));

    toRemove.forEach(chipKey => this.removeChip(chipKey));
    toAdd.forEach(chipKey => this.addChip(newChipDataMap.get(chipKey)));
    toUpdate.forEach(chipKey => this.updateChip(chipKey, newChipDataMap.get(chipKey)));

    if (this.chipMap.size === 0) {
      this.container.style.display = 'none';
    } else {
      this.container.style.display = 'flex';
    }
  }

  getLabel(key, value) {
    const labels = {
      search: 'Search',
      store: 'Store',
      category: 'Category',
      brand: 'Brand',
      strainType: 'Type',
      dealOnly: 'Filter',
      stock: 'Stock',
      sort: 'Sort'
    };
    return labels[key] || key;
  }

  getDisplayValue(key, value) {
    if (key === 'dealOnly') return 'Deals only';
    if (key === 'stock') {
      const stockLabels = { 'in-stock': 'In stock', 'out-of-stock': 'Out of stock' };
      return stockLabels[value] || value;
    }
    if (key === 'sort') {
      const sortLabels = {
        'price-asc': 'Price: low-high',
        'price-desc': 'Price: high-low',
        'name-asc': 'Name: A-Z',
        'name-desc': 'Name: Z-A',
        'discount-asc': 'Worst discount first',
        'discount-desc': 'Best discount first'
      };
      return sortLabels[value] || value;
    }
    if (key === 'strainType') {
      const typeLabels = { 'sativa': 'Sativa', 'indica': 'Indica', 'hybrid': 'Hybrid' };
      return typeLabels[value] || value;
    }
    return value;
  }

  createChipElement(chipData) {
    const chip = document.createElement('span');
    chip.className = 'filter-chip';
    chip.dataset.chipKey = `${chipData.key}:${chipData.value}`;
    chip.innerHTML = `
      <span class="chip-label">${this.escapeHtml(chipData.label)}:</span>
      <span class="chip-value">${this.escapeHtml(this.getDisplayValue(chipData.key, chipData.value))}</span>
      <button type="button" class="filter-chip__remove" aria-label="Remove ${this.escapeHtml(chipData.label)} filter" data-chip-key="${chipData.key}:${chipData.value}">&times;</button>
    `;
    chip.style.animation = 'slideInRight 0.2s cubic-bezier(0.16, 1, 0.3, 1) both';
    return chip;
  }

  addChip(chipData) {
    const chip = this.createChipElement(chipData);
    this.container.appendChild(chip);
    this.chipMap.set(`${chipData.key}:${chipData.value}`, chip);

    const removeBtn = chip.querySelector('.filter-chip__remove');
    removeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.handleRemove(chipData.key);
    });
  }

  removeChip(chipKey) {
    const chip = this.chipMap.get(chipKey);
    if (!chip) return;

    chip.style.animation = 'slideOutRight 0.15s cubic-bezier(0.16, 1, 0.3, 1) both';
    chip.addEventListener('animationend', () => {
      chip.remove();
    }, { once: true });

    this.chipMap.delete(chipKey);
  }

  updateChip(chipKey, chipData) {
    const chip = this.chipMap.get(chipKey);
    if (!chip) return;

    const newDisplayValue = this.getDisplayValue(chipData.key, chipData.value);
    const valueEl = chip.querySelector('.chip-value');
    if (valueEl.textContent !== newDisplayValue) {
      valueEl.textContent = newDisplayValue;
      valueEl.style.animation = 'pulse 0.2s ease';
      valueEl.addEventListener('animationend', () => {
        valueEl.style.animation = '';
      }, { once: true });
    }
  }

  handleRemove(key) {
    if (this.onChange) {
      this.onChange(key);
    }
  }

  escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  destroy() {
    this.container.innerHTML = '';
    this.chipMap.clear();
  }
}
