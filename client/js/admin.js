/* ==========================================================================
   admin.js — admin authentication gate, sidebar, dashboard and CRUD screens.
   ========================================================================== */

(function () {
  'use strict';

  const adminPage = document.body.dataset.adminPage || '';
  const currentUser = getStoredUser();
  const token = getToken();

  /* ------------------------------------------------------------------------
     Admin login page
     ------------------------------------------------------------------------ */

  if (adminPage === 'login') {
    if (token && currentUser && currentUser.role === 'admin') {
      window.location.replace('/admin/dashboard.html');
      return;
    }

    const form = document.getElementById('admin-login-form');
    if (!form) return;

    const submit = form.querySelector('button[type="submit"]');

    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      let errorBox = form.querySelector('.form-error');
      if (errorBox) errorBox.remove();

      const email = form.email.value.trim();
      const password = form.password.value;
      if (!email || !password) {
        errorBox = document.createElement('div');
        errorBox.className = 'form-error';
        errorBox.textContent = 'Enter your admin email and password.';
        form.prepend(errorBox);
        return;
      }

      setButtonBusy(submit, true, 'Checking…');
      try {
        const data = await api.post('/auth/login', { email, password });
        if (data.user.role !== 'admin') {
          clearSession();
          throw new Error('This account does not have admin access.');
        }
        setSession(data.token, data.user);
        toast('Welcome back, admin.');
        window.setTimeout(() => window.location.assign('/admin/dashboard.html'), 450);
      } catch (error) {
        errorBox = document.createElement('div');
        errorBox.className = 'form-error';
        errorBox.textContent = error.message;
        form.prepend(errorBox);
        setButtonBusy(submit, false);
      }
    });

    return;
  }

  /* ------------------------------------------------------------------------
     Guard + shell
     ------------------------------------------------------------------------ */

  if (!token || !currentUser || currentUser.role !== 'admin') {
    window.location.replace('/admin/login.html');
    return;
  }

  const NAV = [
    { key: 'dashboard', href: '/admin/dashboard.html', label: 'Dashboard', iconName: 'grid' },
    { key: 'products', href: '/admin/products.html', label: 'Products', iconName: 'box' },
    { key: 'customers', href: '/admin/customers.html', label: 'Customers', iconName: 'users' },
    { key: 'orders', href: '/admin/orders.html', label: 'Orders', iconName: 'clipboard' },
    { key: 'feedback', href: '/admin/feedback.html', label: 'Feedback', iconName: 'message' },
  ];

  const sidebar = document.getElementById('admin-sidebar');
  if (sidebar) {
    sidebar.innerHTML = `
      <a class="brand" href="/admin/dashboard.html">
        <span class="brand-mark">N</span>
        <span>NovaCart</span>
      </a>
      <div class="admin-brand-tag">Admin panel</div>

      <nav class="admin-nav" aria-label="Admin navigation">
        <span class="admin-nav-label">Overview</span>
        ${NAV.map(
          (item) => `
          <a href="${item.href}" class="${item.key === adminPage ? 'active' : ''}">
            ${icon(item.iconName)} ${item.label}
          </a>`
        ).join('')}
      </nav>

      <div class="admin-sidebar-foot">
        <a href="/index.html" target="_blank" rel="noopener">
          ${icon('external')} View store
        </a>
        <button type="button" id="admin-logout">
          ${icon('logout')} Log out
        </button>
      </div>`;
  }

  const overlay = document.createElement('div');
  overlay.className = 'admin-overlay';
  document.body.appendChild(overlay);

  const menuButton = document.getElementById('admin-menu-btn');
  if (menuButton && sidebar) {
    const closeMenu = () => {
      sidebar.classList.remove('open');
      overlay.classList.remove('open');
    };

    menuButton.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      overlay.classList.toggle('open');
    });
    overlay.addEventListener('click', closeMenu);
    sidebar.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  }

  document.querySelectorAll('[data-admin-user]').forEach((host) => {
    host.innerHTML = `
      <div class="admin-avatar">${initials(currentUser.name)}</div>
      <div class="admin-user-info">
        <strong>${escapeHtml(currentUser.name)}</strong>
        <span>Administrator</span>
      </div>`;
  });

  const logoutButton = document.getElementById('admin-logout');
  if (logoutButton) {
    logoutButton.addEventListener('click', () => {
      clearSession();
      window.location.href = '/admin/login.html';
    });
  }

  /* ------------------------------------------------------------------------
     Shared helpers
     ------------------------------------------------------------------------ */

  function loadingRow(colspan, text = 'Loading…') {
    return `<tr><td colspan="${colspan}"><div class="loading-row"><span class="spinner dark"></span> ${escapeHtml(text)}</div></td></tr>`;
  }

  function emptyRow(colspan, text) {
    return `<tr><td colspan="${colspan}"><div class="empty-state" style="border:0;padding:36px 10px"><p style="margin:0">${escapeHtml(text)}</p></div></td></tr>`;
  }

  function emptyState(iconName, title, text) {
    return `
      <div class="empty-state">
        <div class="empty-icon">${icon(iconName)}</div>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(text)}</p>
      </div>`;
  }

  function confirmDialog(message, options = {}) {
    const {
      title = 'Please confirm',
      confirmLabel = 'Delete',
      danger = true,
    } = options;

    return new Promise((resolve) => {
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop';
      backdrop.innerHTML = `
        <div class="modal confirm-dialog" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
          <div class="modal-head">
            <div><h2>${escapeHtml(title)}</h2></div>
            <button class="modal-close" type="button" data-cancel aria-label="Close">
              ${icon('close')}
            </button>
          </div>
          <div class="confirm-body">${message}</div>
          <div class="modal-foot">
            <button class="btn btn-outline" type="button" data-cancel>Cancel</button>
            <button class="btn ${danger ? 'btn-danger' : 'btn-primary'}" type="button" data-confirm>
              ${escapeHtml(confirmLabel)}
            </button>
          </div>
        </div>`;

      document.body.appendChild(backdrop);
      document.body.style.overflow = 'hidden';

      const close = (value) => {
        document.body.style.overflow = '';
        backdrop.remove();
        document.removeEventListener('keydown', onKey);
        resolve(value);
      };

      const onKey = (event) => {
        if (event.key === 'Escape') close(false);
      };

      backdrop.querySelectorAll('[data-cancel]').forEach((button) => {
        button.addEventListener('click', () => close(false));
      });
      backdrop.querySelector('[data-confirm]').addEventListener('click', () => close(true));
      backdrop.addEventListener('click', (event) => {
        if (event.target === backdrop) close(false);
      });
      document.addEventListener('keydown', onKey);
    });
  }

  function statusBadge(status) {
    const map = {
      Pending: 'badge-warning',
      Shipped: 'badge-primary',
      Delivered: 'badge-success',
      Cancelled: 'badge-danger',
    };
    return `<span class="badge ${map[status] || 'badge-warning'}">${escapeHtml(status)}</span>`;
  }

  function orderRows(orders, compact = false) {
    return orders
      .map(
        (order) => `
        <tr>
          <td><strong>#${String(order._id).slice(-8).toUpperCase()}</strong></td>
          <td>${escapeHtml(order.user?.name || 'Deleted customer')}</td>
          <td>${formatDate(order.createdAt)}</td>
          ${compact ? '' : `<td>${order.items.reduce((sum, item) => sum + item.quantity, 0)}</td>`}
          <td><strong>${money(order.totalPrice)}</strong></td>
          <td>${statusBadge(order.status)}</td>
        </tr>`
      )
      .join('');
  }

  /* ------------------------------------------------------------------------
     Dashboard
     ------------------------------------------------------------------------ */

  async function initDashboard() {
    const statsHost = document.getElementById('stat-grid');
    const recentHost = document.getElementById('recent-orders');

    if (statsHost) {
      statsHost.innerHTML = `
        <div class="stat-card"><div class="skeleton-card" style="height:52px;width:100%"></div></div>
        <div class="stat-card"><div class="skeleton-card" style="height:52px;width:100%"></div></div>
        <div class="stat-card"><div class="skeleton-card" style="height:52px;width:100%"></div></div>
        <div class="stat-card"><div class="skeleton-card" style="height:52px;width:100%"></div></div>`;
    }

    try {
      const stats = await api.get('/users/stats');

      if (statsHost) {
        statsHost.innerHTML = `
          <div class="stat-card">
            <div><div class="stat-label">Products</div><div class="stat-value">${stats.products}</div><div class="stat-foot">In the catalogue</div></div>
            <span class="stat-icon">${icon('box')}</span>
          </div>
          <div class="stat-card">
            <div><div class="stat-label">Customers</div><div class="stat-value">${stats.customers}</div><div class="stat-foot">Registered accounts</div></div>
            <span class="stat-icon green">${icon('users')}</span>
          </div>
          <div class="stat-card">
            <div><div class="stat-label">Orders</div><div class="stat-value">${stats.orders}</div><div class="stat-foot">${money(stats.revenue)} revenue</div></div>
            <span class="stat-icon amber">${icon('clipboard')}</span>
          </div>
          <div class="stat-card">
            <div><div class="stat-label">Feedback</div><div class="stat-value">${stats.feedback}</div><div class="stat-foot">Messages received</div></div>
            <span class="stat-icon pink">${icon('message')}</span>
          </div>`;
      }

      if (recentHost) {
        if (!stats.recentOrders.length) {
          recentHost.innerHTML = emptyRow(5, 'No orders have been placed yet.');
        } else {
          recentHost.innerHTML = orderRows(stats.recentOrders, true);
        }
      }
    } catch (error) {
      toast(error.message, 'error');
      if (statsHost) statsHost.innerHTML = '';
      if (recentHost) recentHost.innerHTML = emptyRow(5, 'Could not load dashboard data.');
    }
  }

  /* ------------------------------------------------------------------------
     Products
     ------------------------------------------------------------------------ */

  function initProducts() {
    const tbody = document.getElementById('products-tbody');
    const search = document.getElementById('admin-product-search');
    const addButton = document.getElementById('add-product-btn');
    if (!tbody) return;

    let products = [];

    function renderRows() {
      const term = (search?.value || '').trim().toLowerCase();
      const filtered = term
        ? products.filter(
            (product) =>
              product.name.toLowerCase().includes(term) ||
              product.category.toLowerCase().includes(term)
          )
        : products;

      if (!filtered.length) {
        tbody.innerHTML = emptyRow(6, term ? 'No products match that search.' : 'No products yet.');
        return;
      }

      tbody.innerHTML = filtered
        .map(
          (product) => `
          <tr>
            <td>
              <div class="cell-product">
                <img class="product-thumb" src="${escapeHtml(product.image)}" alt="">
                <div>
                  <strong>${escapeHtml(product.name)}</strong>
                  <span>${escapeHtml(product.category)}</span>
                </div>
              </div>
            </td>
            <td><strong>${money(product.price)}</strong></td>
            <td>${product.stock > 0 ? product.stock : '<span class="badge badge-danger">0</span>'}</td>
            <td>${product.featured ? '<span class="badge badge-primary">Featured</span>' : '<span class="row-muted">—</span>'}</td>
            <td>${starsHtml(product.rating)} <span class="row-muted">${product.rating ? product.rating.toFixed(1) : 'New'}</span></td>
            <td>
              <div class="cell-actions">
                <button class="btn-icon" type="button" data-edit-product="${product._id}" title="Edit">
                  ${icon('edit')}
                </button>
                <button class="btn-icon" type="button" data-delete-product="${product._id}" title="Delete">
                  ${icon('trash')}
                </button>
              </div>
            </td>
          </tr>`
        )
        .join('');
    }

    async function loadProducts() {
      tbody.innerHTML = loadingRow(6, 'Loading products…');
      try {
        const data = await api.get('/products?limit=200');
        products = data.products;
        const datalist = document.getElementById('category-options');
        if (datalist) {
          datalist.innerHTML = [...new Set(products.map((product) => product.category))]
            .sort()
            .map((category) => `<option value="${escapeHtml(category)}"></option>`)
            .join('');
        }
        renderRows();
      } catch (error) {
        tbody.innerHTML = emptyRow(6, 'Could not load products.');
        toast(error.message, 'error');
      }
    }

    function openProductModal(product = null) {
      const isEdit = Boolean(product);
      const backdrop = document.createElement('div');
      backdrop.className = 'modal-backdrop';
      backdrop.innerHTML = `
        <div class="modal" role="dialog" aria-modal="true" aria-label="${isEdit ? 'Edit product' : 'Add product'}">
          <div class="modal-head">
            <div>
              <h2>${isEdit ? 'Edit product' : 'Add a product'}</h2>
              <p>${isEdit ? 'Update details, stock or artwork.' : 'Create a new catalogue entry.'}</p>
            </div>
            <button class="modal-close" type="button" data-close aria-label="Close">${icon('close')}</button>
          </div>

          <form id="product-form">
            <div class="modal-body">
              <div class="modal-form-grid">
                <div class="field span-2">
                  <label for="p-name">Product name</label>
                  <input class="input" id="p-name" name="name" required minlength="2" maxlength="120"
                    value="${isEdit ? escapeHtml(product.name) : ''}" placeholder="Aurora Wireless Headphones">
                </div>

                <div class="field span-2">
                  <label for="p-description">Description</label>
                  <textarea class="textarea" id="p-description" name="description" required minlength="10"
                    placeholder="What makes this product worth buying?">${isEdit ? escapeHtml(product.description) : ''}</textarea>
                </div>

                <div class="field">
                  <label for="p-price">Price (USD)</label>
                  <input class="input" id="p-price" name="price" type="number" min="0" step="0.01" required
                    value="${isEdit ? product.price : ''}" placeholder="79.99">
                </div>

                <div class="field">
                  <label for="p-stock">Stock</label>
                  <input class="input" id="p-stock" name="stock" type="number" min="0" step="1" required
                    value="${isEdit ? product.stock : ''}" placeholder="25">
                </div>

                <div class="field">
                  <label for="p-category">Category</label>
                  <input class="input" id="p-category" name="category" list="category-options" required
                    value="${isEdit ? escapeHtml(product.category) : ''}" placeholder="Electronics">
                  <datalist id="category-options"></datalist>
                </div>

                <div class="field">
                  <label for="p-image">Product image</label>
                  <input class="input" id="p-image" name="image" type="file" accept="image/*">
                  <div class="image-preview" id="image-preview">
                    ${
                      isEdit && product.image
                        ? `<img src="${escapeHtml(product.image)}" alt="Current image">`
                        : 'No image selected'
                    }
                  </div>
                </div>

                <div class="field span-2 checkbox-row">
                  <input type="checkbox" id="p-featured" name="featured" ${isEdit && product.featured ? 'checked' : ''}>
                  <label for="p-featured" style="margin:0">Feature this product on the home page</label>
                </div>
              </div>
            </div>

            <div class="modal-foot">
              <button class="btn btn-outline" type="button" data-close>Cancel</button>
              <button class="btn btn-primary" type="submit">${isEdit ? 'Save changes' : 'Create product'}</button>
            </div>
          </form>
        </div>`;

      document.body.appendChild(backdrop);
      document.body.style.overflow = 'hidden';

      const form = backdrop.querySelector('#product-form');
      const submit = form.querySelector('button[type="submit"]');
      const fileInput = form.querySelector('#p-image');
      const preview = backdrop.querySelector('#image-preview');

      const close = () => {
        document.body.style.overflow = '';
        backdrop.remove();
      };

      backdrop.querySelectorAll('[data-close]').forEach((button) => {
        button.addEventListener('click', close);
      });
      backdrop.addEventListener('click', (event) => {
        if (event.target === backdrop) close();
      });
      document.addEventListener('keydown', function onEscape(event) {
        if (event.key === 'Escape') {
          close();
          document.removeEventListener('keydown', onEscape);
        }
      });

      fileInput.addEventListener('change', () => {
        const file = fileInput.files[0];
        if (!file) return;
        preview.innerHTML = `<img src="${URL.createObjectURL(file)}" alt="Selected image">`;
      });

      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (!form.checkValidity()) {
          form.reportValidity();
          return;
        }

        const formData = new FormData();
        formData.append('name', form.name.value.trim());
        formData.append('description', form.description.value.trim());
        formData.append('price', form.price.value);
        formData.append('stock', form.stock.value);
        formData.append('category', form.category.value.trim());
        formData.append('featured', form.featured.checked ? 'true' : 'false');
        if (fileInput.files[0]) formData.append('image', fileInput.files[0]);

        setButtonBusy(submit, true, isEdit ? 'Saving…' : 'Creating…');
        try {
          if (isEdit) {
            await api.upload(`/products/${product._id}`, formData, 'PUT');
            toast('Product updated.');
          } else {
            await api.upload('/products', formData, 'POST');
            toast('Product created.');
          }
          close();
          await loadProducts();
        } catch (error) {
          toast(error.message, 'error');
          setButtonBusy(submit, false);
        }
      });
    }

    tbody.addEventListener('click', async (event) => {
      const editButton = event.target.closest('[data-edit-product]');
      if (editButton) {
        const product = products.find((entry) => entry._id === editButton.dataset.editProduct);
        if (product) openProductModal(product);
        return;
      }

      const deleteButton = event.target.closest('[data-delete-product]');
      if (deleteButton) {
        const product = products.find((entry) => entry._id === deleteButton.dataset.deleteProduct);
        if (!product) return;
        const confirmed = await confirmDialog(
          `Delete <strong>${escapeHtml(product.name)}</strong>? It will also be removed from every cart and wishlist.`,
          { title: 'Delete product', confirmLabel: 'Delete product' }
        );
        if (!confirmed) return;
        try {
          await api.del(`/products/${product._id}`);
          toast('Product deleted.', 'info');
          await loadProducts();
        } catch (error) {
          toast(error.message, 'error');
        }
      }
    });

    if (search) search.addEventListener('input', renderRows);
    if (addButton) addButton.addEventListener('click', () => openProductModal());

    loadProducts();
  }

  /* ------------------------------------------------------------------------
     Customers
     ------------------------------------------------------------------------ */

  async function initCustomers() {
    const tbody = document.getElementById('customers-tbody');
    if (!tbody) return;

    let customers = [];

    async function loadCustomers() {
      tbody.innerHTML = loadingRow(4, 'Loading customers…');
      try {
        const data = await api.get('/users');
        customers = data.customers;
        if (!customers.length) {
          tbody.innerHTML = emptyRow(4, 'No customers have registered yet.');
          return;
        }
        tbody.innerHTML = customers
          .map(
            (customer) => `
            <tr>
              <td>
                <div class="user-cell">
                  <span class="user-avatar">${initials(customer.name)}</span>
                  <div>
                    <strong>${escapeHtml(customer.name)}</strong>
                    <span>${escapeHtml(customer.email)}</span>
                  </div>
                </div>
              </td>
              <td>${formatDate(customer.createdAt)}</td>
              <td><span class="badge badge-primary">Customer</span></td>
              <td>
                <div class="cell-actions">
                  <button class="btn-icon" type="button" data-delete-customer="${customer._id}" title="Delete customer">
                    ${icon('trash')}
                  </button>
                </div>
              </td>
            </tr>`
          )
          .join('');
      } catch (error) {
        tbody.innerHTML = emptyRow(4, 'Could not load customers.');
        toast(error.message, 'error');
      }
    }

    tbody.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-delete-customer]');
      if (!button) return;
      const customer = customers.find((entry) => entry._id === button.dataset.deleteCustomer);
      if (!customer) return;

      const confirmed = await confirmDialog(
        `Delete the account for <strong>${escapeHtml(customer.name)}</strong> (${escapeHtml(
          customer.email
        )})? Their cart and wishlist will be removed. Past orders are retained.`,
        { title: 'Delete customer', confirmLabel: 'Delete account' }
      );
      if (!confirmed) return;

      try {
        await api.del(`/users/${customer._id}`);
        toast('Customer deleted.', 'info');
        await loadCustomers();
      } catch (error) {
        toast(error.message, 'error');
      }
    });

    loadCustomers();
  }

  /* ------------------------------------------------------------------------
     Orders
     ------------------------------------------------------------------------ */

  async function initOrders() {
    const tbody = document.getElementById('orders-tbody');
    if (!tbody) return;

    const filter = document.getElementById('order-status-filter');
    let orders = [];

    function applyFilter() {
      const status = filter?.value || '';
      const rows = tbody.querySelectorAll('tr[data-status]');
      rows.forEach((row) => {
        row.classList.toggle('hidden', Boolean(status) && row.dataset.status !== status);
      });
    }

    async function loadOrders() {
      tbody.innerHTML = loadingRow(7, 'Loading orders…');
      try {
        const data = await api.get('/orders');
        orders = data.orders;

        if (!orders.length) {
          tbody.innerHTML = emptyRow(7, 'No orders yet.');
          return;
        }

        tbody.innerHTML = orders
          .map(
            (order) => `
            <tr data-status="${order.status}">
              <td><strong>#${String(order._id).slice(-8).toUpperCase()}</strong></td>
              <td>
                <div class="user-cell">
                  <span class="user-avatar">${initials(order.user?.name || '?')}</span>
                  <div>
                    <strong>${escapeHtml(order.user?.name || 'Deleted customer')}</strong>
                    <span>${escapeHtml(order.user?.email || '—')}</span>
                  </div>
                </div>
              </td>
              <td>${formatDate(order.createdAt)}</td>
              <td>${order.items.reduce((sum, item) => sum + item.quantity, 0)}</td>
              <td><strong>${money(order.totalPrice)}</strong></td>
              <td>${escapeHtml(order.paymentMethod)}</td>
              <td>
                <select class="status-select status-${order.status}" data-order-status="${order._id}"
                  data-previous="${order.status}" aria-label="Order status">
                  ${['Pending', 'Shipped', 'Delivered', 'Cancelled']
                    .map(
                      (status) =>
                        `<option value="${status}" ${status === order.status ? 'selected' : ''}>${status}</option>`
                    )
                    .join('')}
                </select>
              </td>
            </tr>`
          )
          .join('');
        applyFilter();
      } catch (error) {
        tbody.innerHTML = emptyRow(7, 'Could not load orders.');
        toast(error.message, 'error');
      }
    }

    tbody.addEventListener('change', async (event) => {
      const select = event.target.closest('[data-order-status]');
      if (!select) return;

      const previous = select.dataset.previous;
      const status = select.value;
      select.disabled = true;

      try {
        await api.put(`/orders/${select.dataset.orderStatus}/status`, { status });
        select.className = `status-select status-${status}`;
        select.dataset.previous = status;
        const row = select.closest('tr');
        if (row) row.dataset.status = status;
        toast(`Order marked as ${status}.`);
        applyFilter();
      } catch (error) {
        toast(error.message, 'error');
        if (previous) {
          select.value = previous;
          select.className = `status-select status-${previous}`;
        }
      } finally {
        select.disabled = false;
      }
    });

    if (filter) filter.addEventListener('change', applyFilter);

    loadOrders();
  }

  /* ------------------------------------------------------------------------
     Feedback
     ------------------------------------------------------------------------ */

  async function initFeedback() {
    const host = document.getElementById('feedback-list');
    if (!host) return;

    let feedback = [];

    async function loadFeedback() {
      host.innerHTML = '<div class="loading-row"><span class="spinner dark"></span> Loading feedback…</div>';
      try {
        const data = await api.get('/feedback');
        feedback = data.feedback;

        if (!feedback.length) {
          host.className = '';
          host.innerHTML = emptyState(
            'message',
            'No feedback yet',
            'When customers send feedback it will appear here.'
          );
          return;
        }

        host.className = 'feedback-grid';
        host.innerHTML = feedback
          .map(
            (item) => `
            <article class="feedback-card">
              <div class="feedback-card-head">
                <div>
                  <strong>${escapeHtml(item.name)}</strong>
                  <span>${escapeHtml(item.email)}</span>
                </div>
                ${starsHtml(item.rating)}
              </div>
              <p>“${escapeHtml(item.message)}”</p>
              <div class="feedback-card-foot">
                <span>${formatDate(item.createdAt, true)}</span>
                <button class="btn-icon" type="button" data-delete-feedback="${item._id}" title="Delete feedback">
                  ${icon('trash')}
                </button>
              </div>
            </article>`
          )
          .join('');
      } catch (error) {
        host.className = '';
        host.innerHTML = emptyState('message', 'Could not load feedback', error.message);
        toast(error.message, 'error');
      }
    }

    host.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-delete-feedback]');
      if (!button) return;

      const item = feedback.find((entry) => entry._id === button.dataset.deleteFeedback);
      const confirmed = await confirmDialog(
        `Delete the feedback from <strong>${escapeHtml(item?.name || 'this customer')}</strong>?`,
        { title: 'Delete feedback', confirmLabel: 'Delete' }
      );
      if (!confirmed) return;

      try {
        await api.del(`/feedback/${button.dataset.deleteFeedback}`);
        toast('Feedback deleted.', 'info');
        await loadFeedback();
      } catch (error) {
        toast(error.message, 'error');
      }
    });

    loadFeedback();
  }

  /* ------------------------------------------------------------------------
     Dispatch
     ------------------------------------------------------------------------ */

  if (adminPage === 'dashboard') initDashboard();
  if (adminPage === 'products') initProducts();
  if (adminPage === 'customers') initCustomers();
  if (adminPage === 'orders') initOrders();
  if (adminPage === 'feedback') initFeedback();
})();
