/**
 * FashionRack POS — Customer Management Module (Full CRUD)
 */
(function (global) {
  'use strict';

  const FashionRack = (global.FashionRack = global.FashionRack || {});
  const { Storage, Utils } = FashionRack;

  const state = {
    search: '',
    viewingCustomerId: null,
    afterCreateCallback: null
  };

  function getElements() {
    return {
      searchInput: document.getElementById('customers-search'),
      addBtn: document.getElementById('add-customer-btn'),
      tableBody: document.getElementById('customers-table-body'),
      emptyState: document.getElementById('customers-empty-state'),
      // Modal & Form
      modalTitle: document.getElementById('customer-modal-title'),
      form: document.getElementById('customer-form'),
      idInput: document.getElementById('customer-id-input'),
      nameInput: document.getElementById('customer-name-input'),
      phoneInput: document.getElementById('customer-phone-input'),
      emailInput: document.getElementById('customer-email-input'),
      addressInput: document.getElementById('customer-address-input'),
      // Detail Modal
      detailBody: document.getElementById('customer-detail-body'),
      detailEditBtn: document.getElementById('customer-detail-edit-btn')
    };
  }

  function getCustomerMetrics(orders) {
    const map = new Map();
    orders.forEach((order) => {
      if (!order.customerId) return;
      const entry = map.get(order.customerId) || { count: 0, spent: 0 };
      entry.count += 1;
      if (order.status === 'Completed') {
        entry.spent = Utils.roundMoney(entry.spent + (Number(order.total) || 0));
      }
      map.set(order.customerId, entry);
    });
    return map;
  }

  function render() {
    const customers = Storage.getCustomers();
    const orders = Storage.getOrders();
    const metrics = getCustomerMetrics(orders);
    const { tableBody, emptyState } = getElements();
    if (!tableBody || !emptyState) return;

    const query = state.search.trim().toLowerCase();
    const filtered = customers.filter((c) => {
      if (!query) return true;
      const hay = `${c.id} ${c.fullName} ${c.phone} ${c.email} ${c.address}`.toLowerCase();
      return hay.includes(query);
    });

    if (filtered.length === 0) {
      tableBody.innerHTML = '';
      emptyState.hidden = false;
      emptyState.innerHTML = customers.length === 0
        ? `<h3>No registered customers</h3><p>Add customer profiles to track purchases and print personalized receipts.</p><button type="button" class="btn btn-primary btn-sm" id="empty-add-customer-btn">+ Add Customer</button>`
        : `<h3>No matching customers</h3><p>Try searching by a different name, phone number, email, or customer ID.</p>`;
      const emptyBtn = document.getElementById('empty-add-customer-btn');
      if (emptyBtn) emptyBtn.addEventListener('click', () => openAddModal());
      return;
    }

    emptyState.hidden = true;
    tableBody.innerHTML = filtered
      .map((c) => {
        const stats = metrics.get(c.id) || { count: 0, spent: 0 };
        return `
          <tr>
            <td data-label="Customer ID"><code>${Utils.escapeHtml(c.id)}</code></td>
            <td data-label="Full Name"><strong>${Utils.escapeHtml(c.fullName)}</strong></td>
            <td data-label="Phone">${Utils.escapeHtml(c.phone)}</td>
            <td data-label="Email">${Utils.escapeHtml(c.email)}</td>
            <td data-label="Address">${Utils.escapeHtml(c.address)}</td>
            <td data-label="Orders / Spent" class="tabular-nums">
              <strong>${stats.count}</strong> orders &bull; ${Utils.formatCurrency(stats.spent)}
            </td>
            <td data-label="Actions" class="col-actions">
              <div class="row-actions">
                <button type="button" class="btn btn-ghost btn-sm" data-customer-action="view" data-id="${Utils.escapeHtml(c.id)}" aria-label="View ${Utils.escapeHtml(c.fullName)}">View</button>
                <button type="button" class="btn btn-outline btn-sm" data-customer-action="edit" data-id="${Utils.escapeHtml(c.id)}" aria-label="Edit ${Utils.escapeHtml(c.fullName)}">Edit</button>
                <button type="button" class="btn btn-ghost btn-sm text-danger" data-customer-action="delete" data-id="${Utils.escapeHtml(c.id)}" aria-label="Delete ${Utils.escapeHtml(c.fullName)}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function openAddModal(onCreated) {
    const el = getElements();
    if (!el.form) return;
    el.form.reset();
    Utils.clearFormValidation(el.form);
    el.idInput.value = '';
    el.modalTitle.textContent = 'Add New Customer';
    state.afterCreateCallback = typeof onCreated === 'function' ? onCreated : null;
    Utils.openDialog('customer-modal');
    el.nameInput.focus();
  }

  function openEditModal(customerId) {
    const customers = Storage.getCustomers();
    const customer = customers.find((c) => c.id === customerId);
    if (!customer) {
      Utils.showToast('Customer not found.', 'error');
      return;
    }

    const el = getElements();
    Utils.clearFormValidation(el.form);
    state.afterCreateCallback = null;
    el.modalTitle.textContent = `Edit Customer — ${customer.id}`;
    el.idInput.value = customer.id;
    el.nameInput.value = customer.fullName;
    el.phoneInput.value = customer.phone;
    el.emailInput.value = customer.email;
    el.addressInput.value = customer.address;

    Utils.openDialog('customer-modal');
    el.nameInput.focus();
  }

  function openViewModal(customerId) {
    const customers = Storage.getCustomers();
    const customer = customers.find((c) => c.id === customerId);
    if (!customer) return;

    state.viewingCustomerId = customerId;
    const orders = Storage.getOrders().filter((o) => o.customerId === customerId);
    const totalSpent = orders
      .filter((o) => o.status === 'Completed')
      .reduce((sum, o) => sum + (Number(o.total) || 0), 0);

    const { detailBody } = getElements();
    const recentOrdersHtml = orders.length
      ? orders
          .slice(0, 5)
          .map(
            (o) => `
          <div class="stack-list-item">
            <div>
              <div class="stack-item-title"><code>${Utils.escapeHtml(o.id)}</code> &bull; ${Utils.formatCurrency(o.total)}</div>
              <div class="stack-item-meta">${Utils.formatDateTime(o.date)}</div>
            </div>
            ${Utils.getStatusBadge(o.status)}
          </div>
        `
          )
          .join('')
      : '<p class="hint-text">No orders recorded for this customer yet.</p>';

    detailBody.innerHTML = `
      <dl class="detail-dl" style="margin-bottom:16px;">
        <div><dt>Customer ID</dt><dd><code>${Utils.escapeHtml(customer.id)}</code></dd></div>
        <div><dt>Full Name</dt><dd>${Utils.escapeHtml(customer.fullName)}</dd></div>
        <div><dt>Phone Number</dt><dd>${Utils.escapeHtml(customer.phone)}</dd></div>
        <div><dt>Email Address</dt><dd>${Utils.escapeHtml(customer.email)}</dd></div>
        <div style="grid-column:1 / -1;"><dt>Address</dt><dd>${Utils.escapeHtml(customer.address)}</dd></div>
        <div><dt>Total Orders</dt><dd>${orders.length}</dd></div>
        <div><dt>Completed Spend</dt><dd class="tabular-nums">${Utils.formatCurrency(totalSpent)}</dd></div>
      </dl>
      <h3 class="subsection-title" style="margin-bottom:10px;">Recent Purchases</h3>
      <div class="stack-list">${recentOrdersHtml}</div>
    `;
    Utils.openDialog('customer-detail-modal');
  }

  function deleteCustomer(customerId) {
    const customers = Storage.getCustomers();
    const customer = customers.find((c) => c.id === customerId);
    if (!customer) return;

    Utils.confirmAction({
      title: 'Delete Customer',
      message: `Are you sure you want to remove "${customer.fullName}" (${customer.id})? Existing order records will keep their snapshot details.`,
      confirmLabel: 'Delete Customer',
      onConfirm: () => {
        const updated = Storage.getCustomers().filter((c) => c.id !== customerId);
        Storage.saveCustomers(updated);
        Utils.showToast(`Removed customer "${customer.fullName}".`, 'success');
        if (FashionRack.App) FashionRack.App.refreshAllViews();
      }
    });
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    const el = getElements();
    if (!Utils.validateForm(el.form)) return;

    const existingId = el.idInput.value.trim();
    const customers = Storage.getCustomers();
    const payload = {
      fullName: el.nameInput.value.trim(),
      phone: el.phoneInput.value.trim(),
      email: el.emailInput.value.trim(),
      address: el.addressInput.value.trim()
    };

    if (existingId) {
      const idx = customers.findIndex((c) => c.id === existingId);
      if (idx === -1) {
        Utils.showToast('Could not locate customer to update.', 'error');
        return;
      }
      customers[idx] = { ...customers[idx], ...payload };
      Storage.saveCustomers(customers);
      Utils.showToast(`Updated "${payload.fullName}".`, 'success');
    } else {
      const newCustomer = {
        id: Storage.generateId('CUS', customers),
        ...payload
      };
      customers.unshift(newCustomer);
      Storage.saveCustomers(customers);
      Utils.showToast(`Added customer "${newCustomer.fullName}".`, 'success');

      if (typeof state.afterCreateCallback === 'function') {
        const cb = state.afterCreateCallback;
        state.afterCreateCallback = null;
        cb(newCustomer);
      }
    }

    Utils.closeDialog('customer-modal');
    if (FashionRack.App) FashionRack.App.refreshAllViews();
  }

  function init() {
    const el = getElements();
    Utils.initAccessibleFormValidation(el.form);

    if (el.searchInput) {
      el.searchInput.addEventListener('input', (e) => {
        state.search = e.target.value;
        render();
      });
    }
    if (el.addBtn) {
      el.addBtn.addEventListener('click', () => openAddModal());
    }
    if (el.form) {
      el.form.addEventListener('submit', handleFormSubmit);
    }
    if (el.detailEditBtn) {
      el.detailEditBtn.addEventListener('click', () => {
        const id = state.viewingCustomerId;
        Utils.closeDialog('customer-detail-modal');
        if (id) openEditModal(id);
      });
    }
    if (el.tableBody) {
      el.tableBody.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-customer-action]');
        if (!btn) return;
        const action = btn.getAttribute('data-customer-action');
        const id = btn.getAttribute('data-id');
        if (action === 'view') openViewModal(id);
        else if (action === 'edit') openEditModal(id);
        else if (action === 'delete') deleteCustomer(id);
      });
    }
  }

  FashionRack.Customers = {
    init,
    render,
    openAddModal,
    openEditModal,
    openViewModal
  };
})(window);
