/* ==========================================================================
   main.js — shared shell: navbar, footer, guards, cart/wishlist actions.
   ========================================================================== */

(function () {
  'use strict';

  const user = getStoredUser();
  const token = getToken();
  const page = document.body.dataset.page || '';

  /* ------------------------------------------------------------------------
     Route guards
     ------------------------------------------------------------------------ */

  const requireAuth = document.body.dataset.requireAuth === 'true';

  if (requireAuth && !token) {
    const target = window.location.pathname + window.location.search;
    window.location.replace(`/login.html?redirect=${encodeURIComponent(target)}`);
    return;
  }

  // Customer-only pages are not useful to an admin account.
  if (requireAuth && user && user.role === 'admin') {
    window.location.replace('/admin/dashboard.html');
    return;
  }

  /* ------------------------------------------------------------------------
     Navbar
     ------------------------------------------------------------------------ */

  const NAV_LINKS = [
    { href: '/index.html', label: 'Home', key: 'home' },
    { href: '/products.html', label: 'Shop', key: 'products' },
    { href: '/services.html', label: 'Services', key: 'services' },
    { href: '/about.html', label: 'About', key: 'about' },
    { href: '/contact.html', label: 'Contact', key: 'contact' },
  ];

  function currentNavKey() {
    if (page === 'product-detail') return 'products';
    return page;
  }

  function navLink(link) {
    const active = currentNavKey() === link.key ? 'active' : '';
    return `<a class="${active}" href="${link.href}">${link.label}</a>`;
  }

  function cartIcon() {
    return `<a class="btn-icon cart-link" href="/cart.html" aria-label="Shopping cart">
      ${icon('cart')}
      <span class="count-badge is-empty" data-cart-count>0</span>
    </a>`;
  }

  function wishlistIcon() {
    return `<a class="btn-icon wish-link" href="/wishlist.html" aria-label="Wishlist">
      ${icon('heart')}
      <span class="count-badge is-empty" data-wishlist-count>0</span>
    </a>`;
  }

  function authArea() {
    if (!user || !token) {
      return `<a class="btn btn-ghost btn-sm" href="/login.html">Log in</a>
        <a class="btn btn-primary btn-sm" href="/register.html">Sign up</a>`;
    }

    const primary =
      user.role === 'admin'
        ? `<a class="btn btn-soft btn-sm" href="/admin/dashboard.html">Admin panel</a>`
        : `<a class="btn btn-soft btn-sm" href="/orders.html">My orders</a>`;

    return `${primary}
      <button class="btn-icon" id="logout-btn" type="button" title="Log out" aria-label="Log out">
        ${icon('logout')}
      </button>`;
  }

  function buildNavbar() {
    const showShopIcons = !user || user.role === 'user';
    return `
      <header class="site-header">
        <div class="container nav">
          <a class="brand" href="/index.html" aria-label="NovaCart home">
            <span class="brand-mark">N</span>
            <span>NovaCart</span>
          </a>

          <nav class="nav-links" id="primary-nav" aria-label="Primary">
            ${NAV_LINKS.map(navLink).join('')}
          </nav>

          <div class="nav-actions">
            ${showShopIcons ? cartIcon() : ''}
            ${showShopIcons ? wishlistIcon() : ''}
            <div class="nav-auth">${authArea()}</div>
            <button class="nav-toggle" id="nav-toggle" type="button"
              aria-label="Toggle navigation" aria-expanded="false">
              ${icon('menu')}
            </button>
          </div>
        </div>
      </header>`;
  }

  const navbarHost = document.getElementById('navbar');
  if (navbarHost) navbarHost.innerHTML = buildNavbar();

  const navToggle = document.getElementById('nav-toggle');
  const primaryNav = document.getElementById('primary-nav');
  if (navToggle && primaryNav) {
    navToggle.addEventListener('click', () => {
      const open = primaryNav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(open));
    });
    primaryNav.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => primaryNav.classList.remove('open'));
    });
  }

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      clearSession();
      toast('You have been logged out.', 'info');
      window.setTimeout(() => {
        window.location.href = '/index.html';
      }, 600);
    });
  }

  /* ------------------------------------------------------------------------
     Footer
     ------------------------------------------------------------------------ */

  function buildFooter() {
    const year = new Date().getFullYear();
    return `
      <footer class="site-footer">
        <div class="container">
          <div class="footer-grid">
            <div class="footer-brand">
              <a class="brand" href="/index.html">
                <span class="brand-mark">N</span>
                <span>NovaCart</span>
              </a>
              <p>Everyday essentials, thoughtfully chosen. Quality products with honest prices and delivery you can rely on.</p>
            </div>

            <div class="footer-col">
              <h4>Shop</h4>
              <ul>
                <li><a href="/products.html">All products</a></li>
                <li><a href="/products.html?sort=rating">Top rated</a></li>
                <li><a href="/wishlist.html">Wishlist</a></li>
                <li><a href="/cart.html">Cart</a></li>
              </ul>
            </div>

            <div class="footer-col">
              <h4>Company</h4>
              <ul>
                <li><a href="/about.html">About us</a></li>
                <li><a href="/services.html">Services</a></li>
                <li><a href="/feedback.html">Feedback</a></li>
                <li><a href="/contact.html">Contact</a></li>
              </ul>
            </div>

            <div class="footer-col footer-contact">
              <h4>Get in touch</h4>
              <p><strong>hello@novacart.com</strong></p>
              <p>+1 (555) 014-8820</p>
              <p>48 Market Street, Suite 210<br>Portland, OR 97205</p>
              <p>Mon–Fri, 9:00–18:00</p>
            </div>
          </div>

          <div class="footer-bottom">
            <span>© ${year} NovaCart. Built for demonstration purposes.</span>
            <div class="footer-payments" aria-label="Accepted payment methods">
              <span>COD</span><span>VISA</span><span>MASTERCARD</span>
            </div>
          </div>
        </div>
      </footer>`;
  }

  const footerHost = document.getElementById('footer');
  if (footerHost) footerHost.innerHTML = buildFooter();

  /* ------------------------------------------------------------------------
     Counts in the navbar
     ------------------------------------------------------------------------ */

  function paintCount(selector, count) {
    document.querySelectorAll(selector).forEach((node) => {
      node.textContent = String(count);
      node.classList.toggle('is-empty', !count);
    });
  }

  function setCounts({ cartCount, wishlistCount } = {}) {
    if (typeof cartCount === 'number') paintCount('[data-cart-count]', cartCount);
    if (typeof wishlistCount === 'number') paintCount('[data-wishlist-count]', wishlistCount);
  }

  async function refreshCounts() {
    if (!token || !user || user.role !== 'user') {
      paintCount('[data-cart-count]', 0);
      paintCount('[data-wishlist-count]', 0);
      return;
    }

    try {
      const [cart, wishlist] = await Promise.all([api.get('/cart'), api.get('/wishlist')]);
      setCounts({ cartCount: cart.count, wishlistCount: wishlist.count });
    } catch (error) {
      // A 401 already redirects to the login page; don't spam the console.
    }
  }

  /* ------------------------------------------------------------------------
     Wishlist cache (used to paint heart buttons as active)
     ------------------------------------------------------------------------ */

  const wishlistIds = new Set();
  let wishlistLoaded = false;

  async function loadWishlistIds(force = false) {
    if (!token || !user || user.role !== 'user') return wishlistIds;
    if (wishlistLoaded && !force) return wishlistIds;

    try {
      const data = await api.get('/wishlist');
      wishlistIds.clear();
      data.products.forEach((product) => wishlistIds.add(String(product._id)));
      wishlistLoaded = true;
      paintCount('[data-wishlist-count]', data.count);
    } catch (error) {
      // Ignore; heart buttons simply render inactive.
    }
    return wishlistIds;
  }

  /* ------------------------------------------------------------------------
     Cart + wishlist actions
     ------------------------------------------------------------------------ */

  function redirectToLogin() {
    const target = window.location.pathname + window.location.search;
    window.location.href = `/login.html?redirect=${encodeURIComponent(target)}`;
  }

  async function addToCart(productId, quantity = 1, button = null) {
    if (!token) {
      toast('Please log in to add items to your cart.', 'info');
      window.setTimeout(redirectToLogin, 700);
      return false;
    }

    if (button) setButtonBusy(button, true, 'Adding…');
    try {
      const data = await api.post('/cart', { productId, quantity });
      setCounts({ cartCount: data.count });
      document.dispatchEvent(new CustomEvent('cart:changed', { detail: data }));
      toast(data.message || 'Added to cart.');
      return true;
    } catch (error) {
      toast(error.message, 'error');
      return false;
    } finally {
      if (button) setButtonBusy(button, false);
    }
  }

  async function toggleWishlist(productId, button = null) {
    if (!token) {
      toast('Please log in to save items to your wishlist.', 'info');
      window.setTimeout(redirectToLogin, 700);
      return false;
    }

    const isActive = button ? button.classList.contains('active') : wishlistIds.has(String(productId));

    if (button) setButtonBusy(button, true, '');
    try {
      const data = isActive
        ? await api.del(`/wishlist/${productId}`)
        : await api.post(`/wishlist/${productId}`);

      if (isActive) wishlistIds.delete(String(productId));
      else wishlistIds.add(String(productId));

      if (button) {
        button.classList.toggle('active', !isActive);
        button.setAttribute('aria-pressed', String(!isActive));
      }
      setCounts({ wishlistCount: data.count });
      document.dispatchEvent(new CustomEvent('wishlist:changed', { detail: data }));
      toast(data.message || (isActive ? 'Removed from wishlist.' : 'Saved to wishlist.'));
      return true;
    } catch (error) {
      toast(error.message, 'error');
      return false;
    } finally {
      if (button) setButtonBusy(button, false);
    }
  }

  // Delegated handlers for any card rendered on the storefront.
  document.addEventListener('click', (event) => {
    const cartButton = event.target.closest('[data-add-cart]');
    if (cartButton) {
      event.preventDefault();
      addToCart(cartButton.dataset.addCart, 1, cartButton);
      return;
    }

    const wishButton = event.target.closest('[data-wishlist-id]');
    if (wishButton) {
      event.preventDefault();
      toggleWishlist(wishButton.dataset.wishlistId, wishButton);
    }
  });

  /* ------------------------------------------------------------------------
     Shared render helpers
     ------------------------------------------------------------------------ */

  function renderProductCard(product) {
    const id = String(product._id);
    const stock = Number(product.stock) || 0;
    const rating = Number(product.rating) || 0;
    const reviews = Number(product.numReviews) || 0;
    const active = wishlistIds.has(id);
    const stockClass = stock === 0 ? 'out' : stock <= 5 ? 'low' : '';
    const stockText = stock === 0 ? 'Out of stock' : stock <= 5 ? `Only ${stock} left` : 'In stock';

    return `
      <article class="product-card">
        <div class="product-media">
          <a href="/product-detail.html?id=${encodeURIComponent(id)}" aria-label="View ${escapeHtml(product.name)}">
            <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy">
          </a>
          <div class="product-flags">
            ${product.featured ? '<span class="badge badge-primary">Featured</span>' : ''}
            ${stock === 0 ? '<span class="badge badge-danger">Sold out</span>' : ''}
          </div>
          <button class="wish-toggle ${active ? 'active' : ''}" type="button"
            data-wishlist-id="${id}" aria-pressed="${active}" aria-label="Save ${escapeHtml(product.name)} to wishlist">
            ${icon('heart')}
          </button>
        </div>

        <div class="product-body">
          <span class="product-category">${escapeHtml(product.category)}</span>
          <h3 class="product-title">
            <a href="/product-detail.html?id=${encodeURIComponent(id)}">${escapeHtml(product.name)}</a>
          </h3>
          <div class="rating">
            ${starsHtml(rating)}
            <span>${rating > 0 ? rating.toFixed(1) : 'New'}${reviews ? ` (${reviews})` : ''}</span>
          </div>
          <div class="product-price-row">
            <span class="price">${money(product.price)}</span>
            <span class="stock-note ${stockClass}">${stockText}</span>
          </div>
          <div class="product-actions">
            <button class="btn btn-primary btn-block btn-sm" type="button"
              data-add-cart="${id}" ${stock === 0 ? 'disabled' : ''}>
              ${icon('cart')} ${stock === 0 ? 'Sold out' : 'Add to cart'}
            </button>
          </div>
        </div>
      </article>`;
  }

  function renderEmpty(iconName, title, text, actionHtml = '') {
    return `
      <div class="empty-state">
        <div class="empty-icon">${icon(iconName)}</div>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(text)}</p>
        ${actionHtml}
      </div>`;
  }

  function showSkeletons(container, count = 8) {
    if (!container) return;
    container.innerHTML = Array.from({ length: count })
      .map(() => '<div class="skeleton-card"></div>')
      .join('');
  }

  window.Shop = {
    addToCart,
    toggleWishlist,
    setCounts,
    refreshCounts,
    loadWishlistIds,
    wishlistIds,
    renderProductCard,
    renderEmpty,
    showSkeletons,
    redirectToLogin,
    currentUser: user,
    isLoggedIn: Boolean(token),
  };

  // Paint counts immediately; cards may render before the request resolves.
  refreshCounts();
})();
