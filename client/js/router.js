(function() {
  'use strict';

  console.log('Router IIFE executing');

  const viewCache = new Map();
  const viewContainers = new Map();
  const initializedViews = new Set();
  let currentView = null;
  let isNavigating = false;

  async function loadViewModule(name) {
    if (viewCache.has(name)) {
      return viewCache.get(name);
    }
    try {
      const mod = await import(`./views/${name}.js`);
      viewCache.set(name, mod);
      return mod;
    } catch (error) {
      console.error(`Failed to load view module: ${name}`, error);
      throw error;
    }
  }

  function registerView(name, container) {
    if (typeof container === 'string') {
      viewContainers.set(name, container);
    } else if (container instanceof HTMLElement) {
      viewContainers.set(name, `#${container.id}`);
    } else {
      throw new Error('Container must be a selector string or HTMLElement');
    }
  }

  function getContainer(name) {
    return viewContainers.get(name);
  }

  function getViewContainerElement(name) {
    const selector = viewContainers.get(name);
    if (!selector) return null;
    return document.querySelector(selector);
  }

  function showView(name) {
    const containerEl = getViewContainerElement(name);
    if (!containerEl) {
      console.error(`Container for view "${name}" not found`);
      return;
    }

    document.querySelectorAll('[id^="view-"], #productsArea').forEach(el => {
      if (el !== containerEl) {
        el.hidden = true;
        if (el.style) el.style.display = 'none';
      }
    });

    containerEl.hidden = false;
    if (containerEl.style) containerEl.style.display = '';

    document.querySelectorAll('.view-tab').forEach(tab => {
      const isActive = tab.dataset.view === name;
      tab.classList.toggle('active', isActive);
      tab.setAttribute('aria-current', isActive ? 'page' : 'false');
    });

    const isBrowser = name === 'browser';
    const sidebar = document.getElementById('sidebar');
    const header = document.querySelector('.header');
    const productsArea = document.getElementById('productsArea');
    
    if (sidebar) sidebar.style.display = isBrowser ? '' : 'none';
    if (header) header.style.display = isBrowser ? '' : 'none';
    if (productsArea && productsArea !== containerEl) {
      productsArea.style.display = isBrowser ? '' : 'none';
    }
  }

  async function navigate(name, params = {}) {
    if (isNavigating) return;
    if (!viewContainers.has(name)) {
      console.warn(`View "${name}" not registered`);
      return;
    }
    if (currentView === name) return;

    isNavigating = true;

    const previousView = currentView;
    currentView = name;

    try {
      const mod = await loadViewModule(name);
      
      showView(name);
      
      // Initialize view on first visit
      if (!initializedViews.has(name)) {
        const containerEl = getViewContainerElement(name);
        if (containerEl && typeof mod.init === 'function') {
          await mod.init(containerEl);
        }
        initializedViews.add(name);
      }
      
      if (typeof mod.activate === 'function') {
        const containerEl = getViewContainerElement(name);
        await mod.activate(containerEl, params);
      }
    } catch (error) {
      console.error(`Navigation to "${name}" failed:`, error);
      currentView = previousView;
    } finally {
      isNavigating = false;
    }
  }

  async function initRouter(defaultView = 'executive') {
    if (!viewContainers.has(defaultView)) {
      console.warn(`Default view "${defaultView}" not registered, using first registered view`);
      const firstView = viewContainers.keys().next().value;
      if (firstView) defaultView = firstView;
    }

    const mod = await loadViewModule(defaultView);
    const containerEl = getViewContainerElement(defaultView);
    
    // Show the view first
    showView(defaultView);
    
    if (containerEl && typeof mod.init === 'function') {
      await mod.init(containerEl);
    }
    initializedViews.add(defaultView);

    currentView = defaultView;
    
    document.querySelectorAll('.view-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        navigate(tab.dataset.view);
      });
    });

    return { navigate, registerView, getContainer, initRouter };
  }

  // Export as UMD
  const Router = {
    registerView,
    navigate,
    initRouter,
    getContainer,
    getCurrentView: () => currentView,
  };

  console.log('Router object created:', {
    registerView: typeof Router.registerView,
    navigate: typeof Router.navigate,
    initRouter: typeof Router.initRouter,
    getContainer: typeof Router.getContainer,
    getCurrentView: typeof Router.getCurrentView,
  });

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = Router;
  } else if (typeof define === 'function' && define.amd) {
    define([], () => Router);
  } else {
    window.Router = Router;
    console.log('Router assigned to window.Router');
  }
})();
console.log('Router IIFE completed');
