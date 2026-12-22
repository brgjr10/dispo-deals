export class VirtualList {
  constructor(arg1, arg2) {
    let options;
    
    // Support both APIs:
    // Old API: new VirtualList(containerElement, { itemHeight, buffer, renderItem, ... })
    // New API: new VirtualList({ container, itemHeight, buffer, renderItem, ... })
    if (arg1 instanceof HTMLElement) {
      // Old API
      options = arg2 || {};
      options.container = arg1;
    } else {
      // New API
      options = arg1 || {};
    }

    const { container, itemHeight = 320, buffer = 5, renderItem, renderPlaceholder, overscan = 10 } = options;
    
    if (!container) throw new Error('Container element is required');
    if (typeof itemHeight !== 'number' || itemHeight <= 0) throw new Error('itemHeight must be a positive number');
    if (typeof renderItem !== 'function') throw new Error('renderItem must be a function');

    this.container = typeof container === 'string' ? document.querySelector(container) : container;
    if (!this.container) {
      console.error('VirtualList: Container not found for selector:', container);
      console.error('VirtualList: document.readyState:', document.readyState);
      console.error('VirtualList: #productGrid exists:', !!document.getElementById('productGrid'));
      throw new Error('Container element not found: ' + container);
    }
    this.itemHeight = itemHeight;
    this.buffer = buffer;
    this.renderItem = renderItem;
    this.renderPlaceholder = renderPlaceholder;
    this.overscan = overscan;

    this.items = [];
    this.renderedRange = { start: 0, end: 0 };
    this.scrollContainer = null;
    this.observer = null;
    this.rafId = null;
    this.isScrolling = false;
    this.spacerTop = null;
    this.spacerBottom = null;
    this.itemsContainer = null;

    this._initDOM();
    this._bindEvents();
    this._bindResize();
  }

  _bindResize() {
    if (typeof ResizeObserver === 'undefined') return;
    this.resizeObserver = new ResizeObserver(() => {
      this._scheduleRender();
    });
    this.resizeObserver.observe(this.container);
  }

  _initDOM() {
    this.container.classList.add('virtual-list');

    this.spacerTop = document.createElement('div');
    this.spacerTop.className = 'virtual-list__spacer virtual-list__spacer--top';
    this.spacerTop.style.height = '0px';

    this.itemsContainer = document.createElement('div');
    this.itemsContainer.className = 'virtual-list__items';
    this.itemsContainer.setAttribute('role', 'list');

    this.spacerBottom = document.createElement('div');
    this.spacerBottom.className = 'virtual-list__spacer virtual-list__spacer--bottom';
    this.spacerBottom.style.height = '0px';

    this.container.innerHTML = '';
    this.container.appendChild(this.spacerTop);
    this.container.appendChild(this.itemsContainer);
    this.container.appendChild(this.spacerBottom);

    this.scrollContainer = this.container;
  }

  _bindEvents() {
    this._handleScroll = this._handleScroll.bind(this);
    this.scrollContainer.addEventListener('scroll', this._handleScroll, { passive: true });

    this.observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          this._scheduleRender();
        }
      });
    }, {
      root: this.scrollContainer,
      rootMargin: `${this.buffer * this.itemHeight}px`,
      threshold: 0
    });

    this._observeSentinels();
  }

  _observeSentinels() {
    if (!this.observer) return;
    this.observer.disconnect();
    if (this.spacerTop) this.observer.observe(this.spacerTop);
    if (this.spacerBottom) this.observer.observe(this.spacerBottom);
  }

  _handleScroll() {
    if (this.isScrolling) return;
    this.isScrolling = true;

    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.rafId = requestAnimationFrame(() => {
      this._scheduleRender();
      this.isScrolling = false;
    });
  }

  _scheduleRender() {
    this._renderVisibleRange();
  }

  _renderVisibleRange() {
    const scrollTop = this.scrollContainer.scrollTop;
    const containerHeight = this.scrollContainer.clientHeight;
    const totalItems = this.items.length;

    const startIndex = Math.max(0, Math.floor(scrollTop / this.itemHeight) - this.buffer);
    const endIndex = Math.min(totalItems, Math.ceil((scrollTop + containerHeight) / this.itemHeight) + this.buffer);

    if (startIndex === this.renderedRange.start && endIndex === this.renderedRange.end) {
      return;
    }

    this.renderedRange = { start: startIndex, end: endIndex };

    this.spacerTop.style.height = `${startIndex * this.itemHeight}px`;
    this.spacerBottom.style.height = `${(totalItems - endIndex) * this.itemHeight}px`;

    const fragment = document.createDocumentFragment();
    for (let i = startIndex; i < endIndex; i++) {
      const item = this.items[i];
      const element = this.renderItem(item, i);
      if (element instanceof Node) {
        // content-visibility: auto can prevent Playwright from seeing elements as visible
        // element.style.contentVisibility = 'auto';
        element.style.containIntrinsicSize = `0 ${this.itemHeight}px`;
        element.setAttribute('data-virtual-index', String(i));
        fragment.appendChild(element);
      }
    }

    this.itemsContainer.innerHTML = '';
    this.itemsContainer.appendChild(fragment);
  }

  render(items) {
    console.log('VirtualList.render called with', items?.length || 0, 'items');
    console.log('VirtualList container:', this.container);
    console.log('VirtualList container clientHeight:', this.container?.clientHeight);
    console.log('VirtualList scrollContainer:', this.scrollContainer);
    console.log('VirtualList scrollContainer clientHeight:', this.scrollContainer?.clientHeight);
    
    this.items = Array.isArray(items) ? items : [];
    this.renderedRange = { start: 0, end: 0 };
    this._renderVisibleRange();
    this._observeSentinels();
    
    console.log('VirtualList rendered range:', this.renderedRange);
    console.log('VirtualList itemsContainer children:', this.itemsContainer?.children?.length);
  }

  destroy() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.scrollContainer) {
      this.scrollContainer.removeEventListener('scroll', this._handleScroll);
    }
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    this.items = [];
    this.renderedRange = { start: 0, end: 0 };
    if (this.container) {
      this.container.innerHTML = '';
      this.container.classList.remove('virtual-list');
    }
    this.spacerTop = null;
    this.spacerBottom = null;
    this.itemsContainer = null;
    this.scrollContainer = null;
  }
}
