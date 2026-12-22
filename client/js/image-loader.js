export function generateLQIP(color) {
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 40 40">
      <rect width="40" height="40" fill="${color}"/>
    </svg>
  `.trim();
  
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function loadImage(imgEl, src, lqip, { highPriority = false } = {}) {
  if (!imgEl || !src) return;
  
  const container = imgEl.closest('.deal-card-header');
  if (container && lqip) {
    let placeholder = container.querySelector('.lqip-placeholder');
    if (!placeholder) {
      placeholder = document.createElement('div');
      placeholder.className = 'lqip-placeholder';
      placeholder.style.backgroundImage = `url("${lqip}")`;
      placeholder.style.backgroundSize = 'cover';
      placeholder.style.backgroundPosition = 'center';
      container.insertBefore(placeholder, imgEl);
    }
  }
  
  imgEl.dataset.src = src;
  imgEl.src = '#placeholder';
  
  if (highPriority) {
    imgEl.setAttribute('fetchpriority', 'high');
  } else {
    imgEl.setAttribute('loading', 'lazy');
  }
  
  imgEl.setAttribute('decoding', 'async');
  
  const loadImage = () => {
    imgEl.src = src;
    
    imgEl.onload = () => {
      imgEl.classList.add('loaded');
      const placeholder = container?.querySelector('.lqip-placeholder');
      if (placeholder) {
        placeholder.style.opacity = '0';
        setTimeout(() => placeholder.remove(), 300);
      }
    };
    
    imgEl.onerror = () => {
      // On error, keep the LQIP placeholder visible as fallback
      // Don't add 'loaded' class, don't remove placeholder
      imgEl.style.display = 'none';
    };
  };
  
  if ('loading' in HTMLImageElement.prototype) {
    loadImage();
  } else {
    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          loadImage();
          obs.unobserve(imgEl);
        }
      });
    }, { rootMargin: '100px' });
    observer.observe(imgEl);
  }
}

export function initializeDealImages(deals, containerSelector = '#productGrid') {
  const container = document.querySelector(containerSelector);
  if (!container) return;
  
  const images = container.querySelectorAll('.deal-image');
  images.forEach((img, index) => {
    const deal = deals[index];
    if (!deal) return;
    
    const src = img.dataset.src || `/api/image/${deal.image_key}`;
    const lqip = img.dataset.lqip || (deal.dominant_color ? generateLQIP(deal.dominant_color) : '');
    const highPriority = index < 4;
    
    loadImage(img, src, lqip, { highPriority });
  });
}
