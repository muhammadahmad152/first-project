/* ==========================================================================
   cart.js — cart page rendering, quantity updates and totals.
   ========================================================================== */

(function () {
  'use strict';

  const root = document.getElementById('cart-root');
  if (!root) return;

  const FREE_SHIPPING = 75;
  const SHIPPING_FLAT = 6.99;

  let cart = { items: [], count: 0, subtotal: 0 };
  let busy = false;

  function shippingFor(subtotal) {
    return subtotal >= FREE_SHIPPING || subtotal === 0 ? 0 : SHIPPING_FLAT;
  }

  function renderEmpty() {
    root.innerHTML = Shop.renderEmpty(
      'cart',
      'Your cart is empty',
      'Looks like you have not added anything yet. Explore the catalogue and find something you love.',
      `<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
        <a class="btn btn-primary" href="/products.html">Start shopping</a>
        <a class="btn btn-outline" href="/wishlist.html">View wishlist</a>
      </div>`
    );
  }

  function rowTemplate(item) {
    const product = item.product;
    const stock = Number(product.stock) || 0;
    const id = String(product._id);

    return `
      <div class="cart-row" data-product-id="${id}">
        <div class="cart-product">
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}">
          <div class="cart-product-info">
            <a href="/product-detail.html?id=${id}">${escapeHtml(product.name)}</a>
            <span>${money(product.price)} each · ${escapeHtml(product.category)}</span>
            ${stock > 0 && stock <= 5 ? `<span class="stock-note low">Only ${stock} left</span>` : ''}
          </div>
        </div>

        <div class="qty-stepper" aria-label="Quantity for ${escapeHtml(product.name)}">
          <button type="button" data-qty-step="-1" ${item.quantity <= 1 ? 'disabled' : ''} aria-label="Decrease quantity">−</button>
          <input type="number" min="1" max="${Math.max(stock, 1)}" value="${item.quantity}"
            data-qty-input aria-label="Quantity">
          <button type="button" data-qty-step="1" ${item.quantity >= stock ? 'disabled' : ''} aria-label="Increase quantity">+</button>
        </div>

        <div class="cart-line-total">${money(item.lineTotal)}</div>

        <button class="cart-remove" type="button" data-remove aria-label="Remove ${escapeHtml(product.name)}">
          ${icon('trash')}
        </button>
      </div>`;
  }

  function render() {
    if (!cart.items.length) {
      renderEmpty();
      return;
    }

    const shipping = shippingFor(cart.subtotal);
    const total = cart.subtotal + shipping;
    const remaining = Math.max(0, FREE_SHIPPING - cart.subtotal);
    const progress = Math.min(100, (cart.subtotal / FREE_SHIPPING) * 100);

    root.innerHTML = `
      <div class="cart-layout">
        <section class="cart-panel" aria-label="Cart items">
          <div class="cart-head">
            <span>Product</span><span>Quantity</span><span>Total</span><span></span>
          </div>
          ${cart.items.map(rowTemplate).join('')}
          <div class="cart-foot">
            <button class="btn btn-ghost btn-sm" type="button" id="clear-cart">
              ${icon('trash')} Clear cart
            </button>
            <a class="btn btn-outline btn-sm" href="/products.html">Continue shopping</a>
          </div>
        </section>

        <aside class="summary-panel" aria-label="Order summary">
          <h2>Order summary</h2>
          <div class="summary-line"><span>Subtotal (${cart.count} item${cart.count === 1 ? '' : 's'})</span><strong>${money(cart.subtotal)}</strong></div>
          <div class="summary-line"><span>Shipping</span><strong>${shipping === 0 ? 'Free' : money(shipping)}</strong></div>

          <div class="free-ship-bar" aria-hidden="true"><span style="width:${progress}%"></span></div>
          <div class="summary-note">
            ${
              remaining > 0
                ? `Add <strong>${money(remaining)}</strong> more to unlock free shipping.`
                : 'You have unlocked free shipping.'
            }
          </div>

          <div class="summary-total"><span>Total</span><span class="amount">${money(total)}</span></div>

          <a class="btn btn-primary btn-block btn-lg" href="/checkout.html" style="margin-top:16px">
            Proceed to checkout
          </a>
          <p class="form-note text-center" style="margin:12px 0 0">Cash on Delivery available at checkout.</p>
        </aside>
      </div>`;

    document.getElementById('clear-cart').addEventListener('click', clearCart);
  }

  async function load() {
    root.innerHTML = '<div class="loading-row"><span class="spinner dark"></span> Loading your cart…</div>';
    try {
      cart = await api.get('/cart');
      Shop.setCounts({ cartCount: cart.count });
      render();
    } catch (error) {
      root.innerHTML = Shop.renderEmpty(
        'cart',
        'Could not load your cart',
        error.message,
        '<button class="btn btn-primary" type="button" id="retry-cart">Try again</button>'
      );
      const retry = document.getElementById('retry-cart');
      if (retry) retry.addEventListener('click', load);
    }
  }

  async function updateQuantity(productId, quantity, input) {
    if (busy) return;
    busy = true;
    if (input) input.disabled = true;
    try {
      cart = await api.put(`/cart/${productId}`, { quantity });
      Shop.setCounts({ cartCount: cart.count });
      render();
    } catch (error) {
      toast(error.message, 'error');
      if (input) input.disabled = false;
      render();
    } finally {
      busy = false;
    }
  }

  async function removeItem(productId) {
    if (busy) return;
    busy = true;
    try {
      cart = await api.del(`/cart/${productId}`);
      Shop.setCounts({ cartCount: cart.count });
      toast('Item removed from your cart.', 'info');
      render();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      busy = false;
    }
  }

  async function clearCart() {
    if (busy) return;
    busy = true;
    try {
      cart = await api.del('/cart');
      Shop.setCounts({ cartCount: 0 });
      toast('Cart cleared.', 'info');
      render();
    } catch (error) {
      toast(error.message, 'error');
    } finally {
      busy = false;
    }
  }

  root.addEventListener('click', (event) => {
    const row = event.target.closest('.cart-row');
    if (!row) return;
    const productId = row.dataset.productId;

    const stepButton = event.target.closest('[data-qty-step]');
    if (stepButton && !stepButton.disabled) {
      const input = row.querySelector('[data-qty-input]');
      const next = Math.max(1, (parseInt(input.value, 10) || 1) + Number(stepButton.dataset.qtyStep));
      updateQuantity(productId, next, input);
      return;
    }

    if (event.target.closest('[data-remove]')) {
      removeItem(productId);
    }
  });

  root.addEventListener('change', (event) => {
    const input = event.target.closest('[data-qty-input]');
    if (!input) return;
    const row = input.closest('.cart-row');
    const quantity = Math.max(1, Math.floor(Number(input.value) || 1));
    updateQuantity(row.dataset.productId, quantity, input);
  });

  load();
})();
