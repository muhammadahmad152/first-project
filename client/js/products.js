/* ==========================================================================
   products.js — home page collections, catalog listing and product detail.
   ========================================================================== */

(function () {
  'use strict';

  const page = document.body.dataset.page;

  function categoryTile(category, index) {
    return `
      <a class="category-tile" href="/products.html?category=${encodeURIComponent(category)}">
        <span class="cat-initial">${escapeHtml(category.charAt(0))}</span>
        <h3>${escapeHtml(category)}</h3>
        <span>${index === 0 ? 'Shop the collection' : 'Explore products'} →</span>
      </a>`;
  }

  async function renderGrid(container, fetcher, emptyTitle, emptyText) {
    if (!container) return;
    Shop.showSkeletons(container, 4);
    try {
      const data = await fetcher();
      if (!data.products.length) {
        container.innerHTML = Shop.renderEmpty(
          'box',
          emptyTitle,
          emptyText,
          '<a class="btn btn-primary" href="/products.html">Browse all products</a>'
        );
        return;
      }
      container.innerHTML = data.products.map(Shop.renderProductCard).join('');
    } catch (error) {
      container.innerHTML = Shop.renderEmpty('box', 'Could not load products', error.message);
    }
  }

  /* ------------------------------------------------------------------------
     Home page
     ------------------------------------------------------------------------ */

  async function initHome() {
    const categoryGrid = document.getElementById('category-grid');
    const featuredGrid = document.getElementById('featured-grid');
    const latestGrid = document.getElementById('latest-grid');
    if (!categoryGrid && !featuredGrid && !latestGrid) return;

    await Shop.loadWishlistIds();

    if (categoryGrid) {
      try {
        const data = await api.get('/products/categories/all');
        categoryGrid.innerHTML = data.categories.map(categoryTile).join('');
      } catch (error) {
        categoryGrid.innerHTML = '';
      }
    }

    if (featuredGrid) {
      await renderGrid(
        featuredGrid,
        () => api.get('/products?featured=true&limit=8'),
        'Nothing featured yet',
        'Check back soon for our editors’ picks.'
      );
    }

    if (latestGrid) {
      await renderGrid(
        latestGrid,
        () => api.get('/products?sort=newest&limit=8'),
        'No products yet',
        'The catalogue is being stocked right now.'
      );
    }
  }

  /* ------------------------------------------------------------------------
     Catalog listing
     ------------------------------------------------------------------------ */

  async function initCatalog() {
    const grid = document.getElementById('product-grid');
    if (!grid) return;

    const searchInput = document.getElementById('search-input');
    const categorySelect = document.getElementById('category-filter');
    const sortSelect = document.getElementById('sort-filter');
    const resultCount = document.getElementById('result-count');
    const pagination = document.getElementById('pagination');

    const params = new URLSearchParams(window.location.search);
    const state = {
      search: params.get('search') || '',
      category: params.get('category') || '',
      sort: params.get('sort') || 'newest',
      page: Math.max(1, parseInt(params.get('page'), 10) || 1),
    };

    if (searchInput) searchInput.value = state.search;
    if (sortSelect) sortSelect.value = state.sort;

    await Shop.loadWishlistIds();

    // Populate the category filter, keeping the URL value selected.
    try {
      const data = await api.get('/products/categories/all');
      if (categorySelect) {
        categorySelect.innerHTML =
          '<option value="">All categories</option>' +
          data.categories
            .map(
              (category) =>
                `<option value="${escapeHtml(category)}">${escapeHtml(category)}</option>`
            )
            .join('');
        categorySelect.value = state.category;
      }
    } catch (error) {
      // Filtering still works without the dropdown options.
    }

    function syncUrl() {
      const query = new URLSearchParams();
      if (state.search) query.set('search', state.search);
      if (state.category) query.set('category', state.category);
      if (state.sort && state.sort !== 'newest') query.set('sort', state.sort);
      if (state.page > 1) query.set('page', String(state.page));
      const suffix = query.toString();
      window.history.replaceState({}, '', `/products.html${suffix ? `?${suffix}` : ''}`);
    }

    function pageButtons(totalPages) {
      if (totalPages <= 1) return '';
      const buttons = [];
      const add = (label, target, options = {}) => {
        if (options.ellipsis) {
          buttons.push('<button type="button" disabled>…</button>');
          return;
        }
        buttons.push(
          `<button type="button" data-page="${target}" class="${
            target === state.page ? 'active' : ''
          }" ${options.disabled ? 'disabled' : ''}>${label}</button>`
        );
      };

      add('‹', state.page - 1, { disabled: state.page <= 1 });

      const visible = new Set([1, totalPages, state.page - 1, state.page, state.page + 1]);
      let previous = 0;
      Array.from(visible)
        .filter((value) => value >= 1 && value <= totalPages)
        .sort((a, b) => a - b)
        .forEach((value) => {
          if (value - previous > 1) add('', 0, { ellipsis: true });
          add(String(value), value);
          previous = value;
        });

      add('›', state.page + 1, { disabled: state.page >= totalPages });
      return buttons.join('');
    }

    async function load() {
      Shop.showSkeletons(grid, 8);
      if (pagination) pagination.innerHTML = '';
      if (resultCount) resultCount.textContent = 'Loading products…';

      const query = new URLSearchParams();
      if (state.search) query.set('search', state.search);
      if (state.category) query.set('category', state.category);
      if (state.sort) query.set('sort', state.sort);
      query.set('page', String(state.page));
      query.set('limit', '12');

      try {
        const data = await api.get(`/products?${query.toString()}`);
        state.page = data.page;

        if (!data.products.length) {
          grid.className = '';
          grid.innerHTML = Shop.renderEmpty(
            'search',
            'No products found',
            'Try a different search term, category or sort order.',
            '<button class="btn btn-outline" type="button" id="reset-filters">Clear filters</button>'
          );
          const reset = document.getElementById('reset-filters');
          if (reset) {
            reset.addEventListener('click', () => {
              state.search = '';
              state.category = '';
              state.sort = 'newest';
              state.page = 1;
              if (searchInput) searchInput.value = '';
              if (categorySelect) categorySelect.value = '';
              if (sortSelect) sortSelect.value = 'newest';
              syncUrl();
              load();
            });
          }
        } else {
          grid.className = 'product-grid';
          grid.innerHTML = data.products.map(Shop.renderProductCard).join('');
        }

        if (resultCount) {
          resultCount.innerHTML = `Showing <strong>${data.products.length}</strong> of <strong>${data.total}</strong> products`;
        }
        if (pagination) pagination.innerHTML = pageButtons(data.pages);
        syncUrl();
      } catch (error) {
        grid.innerHTML = Shop.renderEmpty('box', 'Could not load products', error.message);
        if (resultCount) resultCount.textContent = '';
      }
    }

    if (pagination) {
      pagination.addEventListener('click', (event) => {
        const button = event.target.closest('button[data-page]');
        if (!button || button.disabled) return;
        const target = parseInt(button.dataset.page, 10);
        if (!target || target === state.page) return;
        state.page = target;
        load();
        grid.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    if (categorySelect) {
      categorySelect.addEventListener('change', () => {
        state.category = categorySelect.value;
        state.page = 1;
        load();
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener('change', () => {
        state.sort = sortSelect.value;
        state.page = 1;
        load();
      });
    }

    if (searchInput) {
      let timer = null;
      searchInput.addEventListener('input', () => {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => {
          state.search = searchInput.value.trim();
          state.page = 1;
          load();
        }, 400);
      });
      searchInput.addEventListener('keydown', (event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          window.clearTimeout(timer);
          state.search = searchInput.value.trim();
          state.page = 1;
          load();
        }
      });
    }

    load();
  }

  /* ------------------------------------------------------------------------
     Product detail
     ------------------------------------------------------------------------ */

  async function initDetail() {
    const host = document.getElementById('product-detail');
    if (!host) return;

    const id = new URLSearchParams(window.location.search).get('id');
    if (!id || !/^[a-f\d]{24}$/i.test(id)) {
      host.innerHTML = Shop.renderEmpty(
        'box',
        'Product not found',
        'The link appears to be incomplete. Browse the catalogue to find what you need.',
        '<a class="btn btn-primary" href="/products.html">Browse products</a>'
      );
      return;
    }

    host.innerHTML = '<div class="loading-row"><span class="spinner dark"></span> Loading product…</div>';

    await Shop.loadWishlistIds();

    let product;
    try {
      const data = await api.get(`/products/${id}`);
      product = data.product;
    } catch (error) {
      host.innerHTML = Shop.renderEmpty(
        'box',
        'Product not found',
        error.message,
        '<a class="btn btn-primary" href="/products.html">Browse products</a>'
      );
      return;
    }

    const stock = Number(product.stock) || 0;
    const rating = Number(product.rating) || 0;
    const reviews = Number(product.numReviews) || 0;
    const active = Shop.wishlistIds.has(String(product._id));
    const sku = `NV-${String(product._id).slice(-6).toUpperCase()}`;

    document.title = `${product.name} — NovaCart`;

    const categoryCrumb = document.getElementById('detail-breadcrumb-category');
    if (categoryCrumb) {
      categoryCrumb.textContent = product.category;
      categoryCrumb.href = `/products.html?category=${encodeURIComponent(product.category)}`;
    }

    host.innerHTML = `
      <div class="detail-layout">
        <div class="detail-media">
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}">
        </div>

        <div class="detail-info">
          <span class="product-category">${escapeHtml(product.category)}</span>
          <h1>${escapeHtml(product.name)}</h1>

          <div class="detail-meta">
            <span class="rating">${starsHtml(rating)} <span>${rating > 0 ? rating.toFixed(1) : 'New'}${
              reviews ? ` · ${reviews} reviews` : ''
            }</span></span>
            ${
              stock === 0
                ? '<span class="badge badge-danger">Out of stock</span>'
                : stock <= 5
                ? `<span class="badge badge-warning">Only ${stock} left</span>`
                : '<span class="badge badge-success">In stock</span>'
            }
            ${product.featured ? '<span class="badge badge-primary">Featured</span>' : ''}
          </div>

          <div class="detail-price">${money(product.price)} <small>Free shipping over $75</small></div>

          <p class="detail-description">${escapeHtml(product.description)}</p>

          <div class="detail-facts">
            <div class="fact"><span>Availability</span><strong>${
              stock === 0 ? 'Sold out' : `${stock} in stock`
            }</strong></div>
            <div class="fact"><span>Category</span><strong>${escapeHtml(product.category)}</strong></div>
            <div class="fact"><span>SKU</span><strong>${sku}</strong></div>
            <div class="fact"><span>Delivery</span><strong>2–4 business days</strong></div>
          </div>

          <div class="purchase-row">
            <div class="qty-stepper" aria-label="Quantity">
              <button type="button" id="qty-decrease" aria-label="Decrease quantity">−</button>
              <input id="qty-input" type="number" min="1" max="${Math.max(stock, 1)}" value="1"
                ${stock === 0 ? 'disabled' : ''} aria-label="Quantity">
              <button type="button" id="qty-increase" aria-label="Increase quantity">+</button>
            </div>
            <button class="btn btn-primary btn-lg" id="add-to-cart-btn" type="button"
              ${stock === 0 ? 'disabled' : ''}>
              ${icon('cart')} ${stock === 0 ? 'Sold out' : 'Add to cart'}
            </button>
            <button class="btn btn-dark btn-lg" id="buy-now-btn" type="button"
              ${stock === 0 ? 'disabled' : ''}>Buy now</button>
            <button class="btn-icon wish-toggle ${active ? 'active' : ''}" type="button"
              data-wishlist-id="${product._id}" aria-pressed="${active}" aria-label="Save to wishlist">
              ${icon('heart')}
            </button>
          </div>

          <ul class="detail-perks">
            <li>${icon('truck')} Free delivery on orders over $75</li>
            <li>${icon('refresh')} 30-day easy returns</li>
            <li>${icon('shield')} Secure checkout with cash on delivery</li>
          </ul>
        </div>
      </div>`;

    const qtyInput = document.getElementById('qty-input');
    const decrease = document.getElementById('qty-decrease');
    const increase = document.getElementById('qty-increase');
    const addButton = document.getElementById('add-to-cart-btn');
    const buyButton = document.getElementById('buy-now-btn');

    function readQty() {
      const value = Math.floor(Number(qtyInput.value) || 1);
      return Math.min(Math.max(value, 1), Math.max(stock, 1));
    }

    if (decrease) {
      decrease.addEventListener('click', () => {
        qtyInput.value = String(Math.max(1, readQty() - 1));
      });
    }
    if (increase) {
      increase.addEventListener('click', () => {
        qtyInput.value = String(Math.min(Math.max(stock, 1), readQty() + 1));
      });
    }
    if (qtyInput) {
      qtyInput.addEventListener('change', () => {
        qtyInput.value = String(readQty());
      });
    }

    if (addButton) {
      addButton.addEventListener('click', () => {
        Shop.addToCart(product._id, readQty(), addButton);
      });
    }

    if (buyButton) {
      buyButton.addEventListener('click', async () => {
        const ok = await Shop.addToCart(product._id, readQty(), buyButton);
        if (ok) window.location.href = '/checkout.html';
      });
    }

    // Related products.
    const relatedGrid = document.getElementById('related-grid');
    if (relatedGrid) {
      try {
        const data = await api.get(
          `/products?category=${encodeURIComponent(product.category)}&limit=5`
        );
        const related = data.products.filter(
          (item) => String(item._id) !== String(product._id)
        ).slice(0, 4);
        if (related.length) {
          relatedGrid.innerHTML = related.map(Shop.renderProductCard).join('');
        } else {
          relatedGrid.parentElement.classList.add('hidden');
        }
      } catch (error) {
        relatedGrid.parentElement.classList.add('hidden');
      }
    }
  }

  /* ------------------------------------------------------------------------
     Dispatch
     ------------------------------------------------------------------------ */

  if (page === 'home') initHome();
  if (page === 'products') initCatalog();
  if (page === 'product-detail') initDetail();
})();
