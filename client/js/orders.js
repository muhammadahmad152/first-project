/* ==========================================================================
   orders.js — checkout form and customer order history.
   ========================================================================== */

(function () {
  'use strict';

  const page = document.body.dataset.page;
  const FREE_SHIPPING = 75;
  const SHIPPING_FLAT = 6.99;

  function shippingFor(subtotal) {
    return subtotal >= FREE_SHIPPING || subtotal === 0 ? 0 : SHIPPING_FLAT;
  }

  /* ------------------------------------------------------------------------
     Checkout
     ------------------------------------------------------------------------ */

  const checkoutRoot = document.getElementById('checkout-root');

  if (page === 'checkout' && checkoutRoot) {
    const user = getStoredUser() || {};

    async function initCheckout() {
      checkoutRoot.innerHTML =
        '<div class="loading-row"><span class="spinner dark"></span> Preparing checkout…</div>';

      let cart;
      try {
        cart = await api.get('/cart');
      } catch (error) {
        checkoutRoot.innerHTML = Shop.renderEmpty(
          'cart',
          'Could not load your cart',
          error.message,
          '<a class="btn btn-primary" href="/cart.html">Back to cart</a>'
        );
        return;
      }

      if (!cart.items.length) {
        checkoutRoot.innerHTML = Shop.renderEmpty(
          'cart',
          'Your cart is empty',
          'Add a few products before heading to checkout.',
          '<a class="btn btn-primary" href="/products.html">Browse products</a>'
        );
        return;
      }

      const shipping = shippingFor(cart.subtotal);
      const total = cart.subtotal + shipping;

      checkoutRoot.innerHTML = `
        <div class="checkout-layout">
          <form class="form-card" id="checkout-form" novalidate>
            <h2>Shipping address</h2>
            <p class="form-sub">Where should we deliver your order?</p>

            <div class="form-grid">
              <div class="field span-2">
                <label for="fullName">Full name</label>
                <input class="input" id="fullName" name="fullName" type="text" autocomplete="name"
                  value="${escapeHtml(user.name || '')}" required minlength="2" placeholder="Alex Morgan">
              </div>

              <div class="field">
                <label for="phone">Phone number</label>
                <input class="input" id="phone" name="phone" type="tel" autocomplete="tel"
                  required placeholder="+1 555 010 2200">
              </div>

              <div class="field">
                <label for="postalCode">Postal code</label>
                <input class="input" id="postalCode" name="postalCode" type="text"
                  autocomplete="postal-code" required placeholder="97205">
              </div>

              <div class="field span-2">
                <label for="address">Street address</label>
                <input class="input" id="address" name="address" type="text"
                  autocomplete="street-address" required placeholder="48 Market Street, Apt 2B">
              </div>

              <div class="field">
                <label for="city">City</label>
                <input class="input" id="city" name="city" type="text" autocomplete="address-level2"
                  required placeholder="Portland">
              </div>

              <div class="field">
                <label for="state">State / region</label>
                <input class="input" id="state" name="state" type="text" autocomplete="address-level1"
                  placeholder="Oregon">
              </div>

              <div class="field span-2">
                <label for="country">Country</label>
                <input class="input" id="country" name="country" type="text" autocomplete="country-name"
                  required value="United States">
              </div>
            </div>

            <h2 style="margin-top:10px">Payment method</h2>
            <p class="form-sub">Pay in cash when your order is delivered.</p>
            <label class="payment-option">
              <input type="radio" name="paymentMethod" value="COD" checked>
              <span>
                <strong>${icon('truck')} Cash on Delivery</strong>
                <span>Pay the courier when your parcel arrives. No card required.</span>
              </span>
            </label>

            <button class="btn btn-primary btn-block btn-lg" type="submit" style="margin-top:22px">
              Place order — ${money(total)}
            </button>
            <p class="form-note text-center" style="margin:12px 0 0">
              By placing this order you agree to our delivery and returns policy.
            </p>
          </form>

          <aside class="checkout-summary" aria-label="Order summary">
            <h2>Your order</h2>
            <div class="summary-items">
              ${cart.items
                .map(
                  (item) => `
                <div class="summary-item">
                  <img src="${escapeHtml(item.product.image)}" alt="${escapeHtml(item.product.name)}">
                  <div class="summary-item-info">
                    <strong>${escapeHtml(item.product.name)}</strong>
                    <span>Qty ${item.quantity} × ${money(item.product.price)}</span>
                  </div>
                  <b>${money(item.lineTotal)}</b>
                </div>`
                )
                .join('')}
            </div>

            <div class="summary-line"><span>Subtotal</span><strong>${money(cart.subtotal)}</strong></div>
            <div class="summary-line"><span>Shipping</span><strong>${shipping === 0 ? 'Free' : money(shipping)}</strong></div>
            <div class="summary-total"><span>Total</span><span class="amount">${money(total)}</span></div>

            <div class="summary-note" style="margin-bottom:0">
              ${icon('shield')} Your details are only used to fulfil this order.
            </div>
          </aside>
        </div>`;

      const form = document.getElementById('checkout-form');
      const submit = form.querySelector('button[type="submit"]');

      form.addEventListener('submit', async (event) => {
        event.preventDefault();

        if (!form.checkValidity()) {
          form.reportValidity();
          return;
        }

        const phone = form.phone.value.trim();
        if (!/^[\d\s()+-]{7,20}$/.test(phone)) {
          toast('Please enter a valid phone number.', 'error');
          form.phone.focus();
          return;
        }

        const shippingAddress = {
          fullName: form.fullName.value.trim(),
          phone,
          address: form.address.value.trim(),
          city: form.city.value.trim(),
          state: form.state.value.trim(),
          postalCode: form.postalCode.value.trim(),
          country: form.country.value.trim(),
        };

        setButtonBusy(submit, true, 'Placing order…');
        try {
          const data = await api.post('/orders', {
            shippingAddress,
            paymentMethod: 'COD',
          });
          Shop.setCounts({ cartCount: 0 });
          toast('Order placed successfully!');
          window.location.assign(`/orders.html?placed=${data.order._id}`);
        } catch (error) {
          toast(error.message, 'error');
          setButtonBusy(submit, false);
        }
      });
    }

    initCheckout();
  }

  /* ------------------------------------------------------------------------
     My orders
     ------------------------------------------------------------------------ */

  const ordersRoot = document.getElementById('orders-root');

  if (page === 'orders' && ordersRoot) {
    const STATUS_CLASS = {
      Pending: 'badge-warning',
      Shipped: 'badge-primary',
      Delivered: 'badge-success',
      Cancelled: 'badge-danger',
    };

    function orderCard(order) {
      const items = order.items || [];
      return `
        <article class="order-card">
          <div class="order-card-head">
            <div>
              <div class="order-id">Order <strong>#${String(order._id).slice(-8).toUpperCase()}</strong></div>
              <div class="order-date">Placed ${formatDate(order.createdAt, true)}</div>
            </div>
            <span class="badge ${STATUS_CLASS[order.status] || 'badge-warning'}">${order.status}</span>
          </div>

          <div class="order-card-body">
            <div class="order-items">
              ${items
                .map(
                  (item) => `
                <div class="order-item">
                  <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}">
                  <div class="order-item-info">
                    <a href="/product-detail.html?id=${item.product}">${escapeHtml(item.name)}</a>
                    <span>Qty ${item.quantity} × ${money(item.price)}</span>
                  </div>
                  <b>${money(item.price * item.quantity)}</b>
                </div>`
                )
                .join('')}
            </div>

            <div class="order-card-foot">
              <div>
                <strong style="color:var(--ink)">Deliver to ${escapeHtml(order.shippingAddress.fullName)}</strong><br>
                ${escapeHtml(order.shippingAddress.address)}, ${escapeHtml(order.shippingAddress.city)}
                ${order.shippingAddress.state ? `, ${escapeHtml(order.shippingAddress.state)}` : ''}
                ${escapeHtml(order.shippingAddress.postalCode)}<br>
                ${escapeHtml(order.shippingAddress.country)} · Cash on Delivery
              </div>
              <div style="text-align:right">
                <span class="row-muted">Total</span><br>
                <span class="order-total">${money(order.totalPrice)}</span>
              </div>
            </div>
          </div>
        </article>`;
    }

    async function renderPlacedBanner() {
      const placedId = new URLSearchParams(window.location.search).get('placed');
      const host = document.getElementById('order-success');
      if (!placedId || !host) return;

      host.innerHTML = '';
      try {
        const data = await api.get(`/orders/${placedId}`);
        const order = data.order;
        host.innerHTML = `
          <div class="order-success">
            <div class="check">${icon('check')}</div>
            <div>
              <h2>Order placed successfully</h2>
              <p>
                Thank you! Order <strong>#${String(order._id).slice(-8).toUpperCase()}</strong>
                for <strong>${money(order.totalPrice)}</strong> is confirmed.
                Pay cash when it arrives.
              </p>
            </div>
          </div>`;
      } catch (error) {
        // The banner is a nice-to-have; the order list below is authoritative.
      }
    }

    async function loadOrders() {
      Shop.showSkeletons(ordersRoot, 2);
      try {
        const data = await api.get('/orders/my');
        if (!data.orders.length) {
          ordersRoot.className = '';
          ordersRoot.innerHTML = Shop.renderEmpty(
            'package',
            'No orders yet',
            'When you place an order it will appear here with delivery updates.',
            '<a class="btn btn-primary" href="/products.html">Start shopping</a>'
          );
          return;
        }
        ordersRoot.className = 'orders-list';
        ordersRoot.innerHTML = data.orders.map(orderCard).join('');
      } catch (error) {
        ordersRoot.className = '';
        ordersRoot.innerHTML = Shop.renderEmpty(
          'package',
          'Could not load orders',
          error.message,
          '<button class="btn btn-primary" type="button" id="retry-orders">Try again</button>'
        );
        document.getElementById('retry-orders').addEventListener('click', loadOrders);
      }
    }

    renderPlacedBanner();
    loadOrders();
  }
})();
