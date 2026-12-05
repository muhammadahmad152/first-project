/* ==========================================================================
   wishlist.js — saved products, move to cart and remove.
   ========================================================================== */

(function () {
  'use strict';

  const root = document.getElementById('wishlist-root');
  if (!root) return;

  let products = [];
  let busy = false;

  function cardTemplate(product) {
    const id = String(product._id);
    const stock = Number(product.stock) || 0;
    const rating = Number(product.rating) || 0;
    const reviews = Number(product.numReviews) || 0;

    return `
      <article class="product-card">
        <div class="product-media">
          <a href="/product-detail.html?id=${id}" aria-label="View ${escapeHtml(product.name)}">
            <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy">
          </a>
          <div class="product-flags">
            ${stock === 0 ? '<span class="badge badge-danger">Sold out</span>' : ''}
            ${product.featured ? '<span class="badge badge-primary">Featured</span>' : ''}
          </div>
        </div>
        <div class="product-body">
          <span class="product-category">${escapeHtml(product.category)}</span>
          <h3 class="product-title">
            <a href="/product-detail.html?id=${id}">${escapeHtml(product.name)}</a>
          </h3>
          <div class="rating">
            ${starsHtml(rating)}
            <span>${rating > 0 ? rating.toFixed(1) : 'New'}${reviews ? ` (${reviews})` : ''}</span>
          </div>
          <div class="product-price-row">
            <span class="price">${money(product.price)}</span>
            <span class="stock-note ${stock === 0 ? 'out' : stock <= 5 ? 'low' : ''}">
              ${stock === 0 ? 'Out of stock' : stock <= 5 ? `Only ${stock} left` : 'In stock'}
            </span>
          </div>
          <div class="product-actions" style="display:grid;gap:8px">
            <button class="btn btn-primary btn-sm btn-block" type="button"
              data-move-cart="${id}" ${stock === 0 ? 'disabled' : ''}>
              ${icon('cart')} Move to cart
            </button>
            <button class="btn btn-ghost btn-sm btn-block" type="button" data-wishlist-remove="${id}">
              ${icon('trash')} Remove
            </button>
          </div>
        </div>
      </article>`;
  }

  function render() {
    if (!products.length) {
      root.innerHTML = Shop.renderEmpty(
        'heart',
        'Your wishlist is empty',
        'Tap the heart on any product to save it here for later.',
        '<a class="btn btn-primary" href="/products.html">Discover products</a>'
      );
      return;
    }

    root.innerHTML = `<div class="product-grid">${products.map(cardTemplate).join('')}</div>`;
  }

  async function load() {
    Shop.showSkeletons(root, 4);
    try {
      const data = await api.get('/wishlist');
      products = data.products;
      Shop.setCounts({ wishlistCount: data.count });
      render();
    } catch (error) {
      root.innerHTML = Shop.renderEmpty(
        'heart',
        'Could not load your wishlist',
        error.message,
        '<button class="btn btn-primary" type="button" id="retry-wishlist">Try again</button>'
      );
      const retry = document.getElementById('retry-wishlist');
      if (retry) retry.addEventListener('click', load);
    }
  }

  async function moveToCart(productId, button) {
    if (busy) return;
    busy = true;
    setButtonBusy(button, true, 'Moving…');
    try {
      const cart = await api.post('/cart', { productId, quantity: 1 });
      Shop.setCounts({ cartCount: cart.count });
      const wishlist = await api.del(`/wishlist/${productId}`);
      Shop.setCounts({ wishlistCount: wishlist.count });
      Shop.wishlistIds.delete(String(productId));
      toast('Moved to your cart.');
      await load();
    } catch (error) {
      toast(error.message, 'error');
      setButtonBusy(button, false);
    } finally {
      busy = false;
    }
  }

  async function remove(productId, button) {
    if (busy) return;
    busy = true;
    setButtonBusy(button, true, 'Removing…');
    try {
      const data = await api.del(`/wishlist/${productId}`);
      Shop.setCounts({ wishlistCount: data.count });
      Shop.wishlistIds.delete(String(productId));
      toast('Removed from wishlist.', 'info');
      await load();
    } catch (error) {
      toast(error.message, 'error');
      setButtonBusy(button, false);
    } finally {
      busy = false;
    }
  }

  root.addEventListener('click', (event) => {
    const moveButton = event.target.closest('[data-move-cart]');
    if (moveButton) {
      moveToCart(moveButton.dataset.moveCart, moveButton);
      return;
    }

    const removeButton = event.target.closest('[data-wishlist-remove]');
    if (removeButton) {
      remove(removeButton.dataset.wishlistRemove, removeButton);
    }
  });

  load();
})();
