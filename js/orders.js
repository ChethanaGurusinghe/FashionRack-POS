/**
 * ELVORA POS — Orders Management (Full CRUD) & Printable Receipt Module
 */
(function (global) {
  'use strict';

  const FashionRack = (global.FashionRack = global.FashionRack || {});
  const { Storage, Utils } = FashionRack;

  const state = {
    search: '',
    statusFilter: 'All',
    dateFilter: '',
    // Draft state for Edit Order modal
    editingOrderId: null,
    originalOrder: null,
    draftItems: [],
    draftStatus: 'Completed',
    draftDiscountType: 'percent',
    draftDiscountValue: '0'
  };

  function getElements() {
    return {
      searchInput: document.getElementById('orders-search'),
      statusFilter: document.getElementById('orders-status-filter'),
      dateFilter: document.getElementById('orders-date-filter'),
      clearDateBtn: document.getElementById('orders-clear-date-btn'),
      tableBody: document.getElementById('orders-table-body'),
      emptyState: document.getElementById('orders-empty-state'),
      // Receipt Modal
      receiptPrintable: document.getElementById('receipt-printable'),
      printReceiptBtn: document.getElementById('print-receipt-btn'),
      // Edit Order Modal
      editTitle: document.getElementById('order-edit-title'),
      editForm: document.getElementById('order-edit-form'),
      editIdInput: document.getElementById('order-edit-id-input'),
      editCustomerSelect: document.getElementById('order-edit-customer'),
      editStatusSelect: document.getElementById('order-edit-status'),
      addProductSelect: document.getElementById('order-add-product-select'),
      addProductBtn: document.getElementById('order-add-product-btn'),
      editItemsBody: document.getElementById('order-edit-items-body'),
      editDiscountType: document.getElementById('order-edit-discount-type'),
      editDiscountValue: document.getElementById('order-edit-discount-value'),
      editSubtotal: document.getElementById('order-edit-subtotal'),
      editDiscountAmt: document.getElementById('order-edit-discount-amt'),
      editTotal: document.getElementById('order-edit-total'),
      editError: document.getElementById('order-edit-error')
    };
  }

  function render() {
    const orders = Storage.getOrders();
    const { tableBody, emptyState, clearDateBtn } = getElements();
    if (!tableBody || !emptyState) return;

    if (clearDateBtn) {
      clearDateBtn.hidden = !state.dateFilter;
    }

    const query = state.search.trim().toLowerCase();
    const filtered = orders.filter((o) => {
      if (state.statusFilter !== 'All' && o.status !== state.statusFilter) return false;
      if (state.dateFilter && Utils.formatDateKey(o.date) !== state.dateFilter) return false;
      if (query) {
        const hay = `${o.id} ${o.customerName} ${o.customerPhone} ${o.customerEmail}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      tableBody.innerHTML = '';
      emptyState.hidden = false;
      emptyState.innerHTML = orders.length === 0
        ? `<h3>No orders recorded yet</h3><p>Complete a sale in the Point of Sale terminal to create your first order.</p>`
        : `<h3>No orders match your filters</h3><p>Try clearing the date filter or changing the status selection.</p>`;
      return;
    }

    emptyState.hidden = true;
    tableBody.innerHTML = filtered
      .map((o) => {
        const totalUnits = (o.items || []).reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
        return `
          <tr>
            <td data-label="Order ID"><code><strong>${Utils.escapeHtml(o.id)}</strong></code></td>
            <td data-label="Date & Time">${Utils.escapeHtml(Utils.formatDateTime(o.date))}</td>
            <td data-label="Customer">
              <div><strong>${Utils.escapeHtml(o.customerName || 'Walk-in Customer')}</strong></div>
              <div class="hint-text">${Utils.escapeHtml(o.customerPhone || '')}</div>
            </td>
            <td data-label="Items" class="tabular-nums">${totalUnits} ${totalUnits === 1 ? 'item' : 'items'}</td>
            <td data-label="Subtotal" class="tabular-nums">${Utils.formatCurrency(o.subtotal)}</td>
            <td data-label="Discount" class="tabular-nums text-gold">-${Utils.formatCurrency(o.discountAmount || 0)}</td>
            <td data-label="Total" class="tabular-nums"><strong>${Utils.formatCurrency(o.total)}</strong></td>
            <td data-label="Status">${Utils.getStatusBadge(o.status)}</td>
            <td data-label="Actions" class="col-actions">
              <div class="row-actions">
                <button type="button" class="btn btn-ghost btn-sm" data-order-action="receipt" data-id="${Utils.escapeHtml(o.id)}" aria-label="View receipt for ${Utils.escapeHtml(o.id)}">Receipt</button>
                <button type="button" class="btn btn-outline btn-sm" data-order-action="edit" data-id="${Utils.escapeHtml(o.id)}" aria-label="Edit order ${Utils.escapeHtml(o.id)}">Edit</button>
                <button type="button" class="btn btn-ghost btn-sm text-danger" data-order-action="delete" data-id="${Utils.escapeHtml(o.id)}" aria-label="Delete order ${Utils.escapeHtml(o.id)}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function openReceiptModal(orderId) {
    const order = Storage.getOrders().find((o) => o.id === orderId);
    if (!order) {
      Utils.showToast('Order not found.', 'error');
      return;
    }

    const { receiptPrintable } = getElements();
    if (!receiptPrintable) return;

    const discountText =
      order.discountType === 'percent' && Number(order.discountValue) > 0
        ? `Discount (${order.discountValue}%)`
        : 'Discount';

    const itemsRows = (order.items || [])
      .map(
        (item) => `
        <tr>
          <td>
            <strong>${Utils.escapeHtml(item.name)}</strong><br>
            <span style="color:#666;font-size:0.72rem;">${Utils.escapeHtml(item.size)} / ${Utils.escapeHtml(item.color)}</span>
          </td>
          <td class="receipt-num">${item.quantity}</td>
          <td class="receipt-num">${Utils.formatCurrency(item.unitPrice)}</td>
          <td class="receipt-num">${Utils.formatCurrency(item.lineTotal)}</td>
        </tr>
      `
      )
      .join('');

    receiptPrintable.innerHTML = `
      <div class="receipt-brand">
        <img src="assets/icons/logo.svg" alt="ELVORA POS Logo" class="receipt-brand-logo" width="44" height="44">
        <h3>ELVORA POS</h3>
        <span class="receipt-demo-tag">Demo Store Receipt</span>
        <p class="receipt-store-info">
          142 Regent Atelier Avenue, Colombo 07 (Demo Address)<br>
          Tel: +94 11 000 0000 &bull; demo@elvorapos.example
        </p>
      </div>

      <div class="receipt-meta">
        <div class="receipt-meta-row"><span>Receipt / Order ID:</span><strong>${Utils.escapeHtml(order.id)}</strong></div>
        <div class="receipt-meta-row"><span>Date &amp; Time:</span><span>${Utils.escapeHtml(Utils.formatDateTime(order.date))}</span></div>
        <div class="receipt-meta-row"><span>Status:</span><span>${Utils.escapeHtml(order.status)}</span></div>
        <div class="receipt-meta-row"><span>Customer:</span><strong>${Utils.escapeHtml(order.customerName || 'Walk-in Customer')}</strong></div>
        ${order.customerPhone && order.customerPhone !== 'N/A' ? `<div class="receipt-meta-row"><span>Phone:</span><span>${Utils.escapeHtml(order.customerPhone)}</span></div>` : ''}
        ${order.customerEmail && order.customerEmail !== 'N/A' ? `<div class="receipt-meta-row"><span>Email:</span><span>${Utils.escapeHtml(order.customerEmail)}</span></div>` : ''}
      </div>

      <table class="receipt-items-table">
        <thead>
          <tr>
            <th scope="col">Item</th>
            <th scope="col" class="receipt-num">Qty</th>
            <th scope="col" class="receipt-num">Price</th>
            <th scope="col" class="receipt-num">Total</th>
          </tr>
        </thead>
        <tbody>
          ${itemsRows}
        </tbody>
      </table>

      <div class="receipt-totals">
        <div class="receipt-total-row">
          <span>Subtotal</span>
          <span>${Utils.formatCurrency(order.subtotal)}</span>
        </div>
        <div class="receipt-total-row">
          <span>${discountText}</span>
          <span>-${Utils.formatCurrency(order.discountAmount || 0)}</span>
        </div>
        <div class="receipt-total-row receipt-grand-row">
          <span>FINAL TOTAL</span>
          <span>${Utils.formatCurrency(order.total)}</span>
        </div>
      </div>

      <div class="receipt-footer">
        <p><strong>Thank you for shopping with ELVORA!</strong></p>
        <p style="margin-top:4px;">Exchanges accepted within 14 days with original tags &amp; receipt.<br>(Simulated academic POS receipt)</p>
      </div>
    `;

    Utils.openDialog('receipt-modal');
  }

  /**
   * Returns maximum stock available for a product while editing `state.originalOrder`,
   * factoring in units currently reserved by the unedited order (if not Cancelled).
   */
  function getMaxEditableStock(productId) {
    const product = Storage.getProducts().find((p) => p.id === productId);
    const storeStock = product ? Math.max(0, Number(product.stock) || 0) : 0;
    const orig = state.originalOrder;
    if (!orig || orig.status === 'Cancelled') return storeStock;

    const origItem = (orig.items || []).find((i) => i.productId === productId);
    const heldQty = origItem ? Number(origItem.quantity) || 0 : 0;
    return storeStock + heldQty;
  }

  function renderOrderEditModalBody() {
    const el = getElements();
    const products = Storage.getProducts();
    const productMap = new Map(products.map((p) => [p.id, p]));

    // Populate Add Product select with items not already in draftItems that have editable stock > 0
    if (el.addProductSelect) {
      const inDraft = new Set(state.draftItems.map((i) => i.productId));
      const availableOptions = products
        .filter((p) => !inDraft.has(p.id) && getMaxEditableStock(p.id) > 0)
        .map(
          (p) =>
            `<option value="${Utils.escapeHtml(p.id)}">${Utils.escapeHtml(p.name)} (${Utils.formatCurrency(p.price)}) — Avail: ${getMaxEditableStock(p.id)}</option>`
        );
      el.addProductSelect.innerHTML = availableOptions.length
        ? `<option value="">Select product to add...</option>${availableOptions.join('')}`
        : `<option value="">No additional products available</option>`;
      el.addProductBtn.disabled = availableOptions.length === 0;
    }

    // Render line items table
    if (el.editItemsBody) {
      if (state.draftItems.length === 0) {
        el.editItemsBody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--ink-muted);">No items in order. Add at least one item to save.</td></tr>`;
      } else {
        el.editItemsBody.innerHTML = state.draftItems
          .map((item) => {
            const existsInCatalog = productMap.has(item.productId);
            const maxAvail = state.draftStatus === 'Cancelled' ? 999 : (existsInCatalog ? getMaxEditableStock(item.productId) : item.quantity);
            const availText = state.draftStatus === 'Cancelled' ? 'Restored' : `${maxAvail}`;
            return `
              <tr>
                <td data-label="Product">
                  <strong>${Utils.escapeHtml(item.name)}</strong>
                  <div class="hint-text">${Utils.escapeHtml(item.size)} / ${Utils.escapeHtml(item.color)}</div>
                </td>
                <td data-label="Unit Price" class="tabular-nums">${Utils.formatCurrency(item.unitPrice)}</td>
                <td data-label="Available" class="tabular-nums">${availText}</td>
                <td data-label="Qty">
                  <input
                    type="number"
                    class="input"
                    style="width:76px;min-block-size:34px;"
                    min="1"
                    max="${maxAvail}"
                    value="${item.quantity}"
                    data-edit-qty="${Utils.escapeHtml(item.productId)}"
                    aria-label="Quantity for ${Utils.escapeHtml(item.name)}"
                  >
                </td>
                <td data-label="Line Total" class="tabular-nums"><strong>${Utils.formatCurrency(item.lineTotal)}</strong></td>
                <td data-label="Remove">
                  <button type="button" class="btn btn-ghost btn-sm text-danger" data-edit-remove="${Utils.escapeHtml(item.productId)}" aria-label="Remove ${Utils.escapeHtml(item.name)}">Remove</button>
                </td>
              </tr>
            `;
          })
          .join('');
      }
    }

    // Recalculate totals preview
    const totals = Utils.calculateOrderTotals(
      state.draftItems,
      state.draftDiscountType,
      state.draftDiscountValue
    );

    if (el.editSubtotal) el.editSubtotal.textContent = Utils.formatCurrency(totals.subtotal);
    if (el.editDiscountAmt) el.editDiscountAmt.textContent = `-${Utils.formatCurrency(totals.discountAmount)}`;
    if (el.editTotal) el.editTotal.textContent = Utils.formatCurrency(totals.total);

    if (el.editError) {
      if (!totals.isValid) {
        el.editError.textContent = totals.error;
        el.editError.hidden = false;
      } else {
        el.editError.hidden = true;
      }
    }
  }

  function openEditModal(orderId) {
    const order = Storage.getOrders().find((o) => o.id === orderId);
    if (!order) {
      Utils.showToast('Order not found.', 'error');
      return;
    }

    const el = getElements();
    state.editingOrderId = order.id;
    state.originalOrder = JSON.parse(JSON.stringify(order));
    state.draftItems = (order.items || []).map((item) => ({ ...item }));
    state.draftStatus = order.status;
    state.draftDiscountType = order.discountType === 'fixed' ? 'fixed' : 'percent';
    state.draftDiscountValue = String(order.discountValue || 0);

    el.editTitle.textContent = `Edit Order — ${order.id}`;
    el.editIdInput.value = order.id;
    el.editStatusSelect.value = order.status;
    el.editDiscountType.value = state.draftDiscountType;
    el.editDiscountValue.value = state.draftDiscountValue;
    el.editError.hidden = true;

    // Populate Customer Select
    const customers = Storage.getCustomers();
    const custOptions = [
      '<option value="WALKIN">Walk-in Customer (Guest)</option>',
      ...customers.map(
        (c) => `<option value="${Utils.escapeHtml(c.id)}">${Utils.escapeHtml(c.fullName)} (${Utils.escapeHtml(c.phone)})</option>`
      )
    ];
    // Preserve deleted customer snapshot option if needed
    if (order.customerId && order.customerId !== 'WALKIN' && !customers.some((c) => c.id === order.customerId)) {
      custOptions.push(
        `<option value="${Utils.escapeHtml(order.customerId)}">${Utils.escapeHtml(order.customerName)} (Archived)</option>`
      );
    }
    el.editCustomerSelect.innerHTML = custOptions.join('');
    el.editCustomerSelect.value = order.customerId || 'WALKIN';

    renderOrderEditModalBody();
    Utils.openDialog('order-edit-modal');
  }

  function handleEditSubmit(event) {
    event.preventDefault();
    const el = getElements();
    const orders = Storage.getOrders();
    const products = Storage.getProducts();
    const customers = Storage.getCustomers();

    const orderIndex = orders.findIndex((o) => o.id === state.editingOrderId);
    if (orderIndex === -1 || !state.originalOrder) {
      Utils.showToast('Original order could not be found.', 'error');
      return;
    }

    if (state.draftItems.length === 0) {
      el.editError.textContent = 'An order must contain at least one product. Delete the order instead if needed.';
      el.editError.hidden = false;
      return;
    }

    const totals = Utils.calculateOrderTotals(
      state.draftItems,
      state.draftDiscountType,
      state.draftDiscountValue
    );
    if (!totals.isValid) {
      el.editError.textContent = totals.error;
      el.editError.hidden = false;
      return;
    }

    // Inventory Consistency Calculation:
    // Old held stock per product (0 if original order was Cancelled)
    const oldHeldMap = new Map();
    if (state.originalOrder.status !== 'Cancelled') {
      (state.originalOrder.items || []).forEach((item) => {
        oldHeldMap.set(item.productId, (oldHeldMap.get(item.productId) || 0) + (Number(item.quantity) || 0));
      });
    }

    // New held stock per product (0 if new status is Cancelled)
    const newStatus = el.editStatusSelect.value;
    const newHeldMap = new Map();
    if (newStatus !== 'Cancelled') {
      for (const item of state.draftItems) {
        const qty = parseInt(item.quantity, 10);
        if (!Number.isInteger(qty) || qty < 1) {
          el.editError.textContent = `Invalid quantity for "${item.name}".`;
          el.editError.hidden = false;
          return;
        }
        newHeldMap.set(item.productId, (newHeldMap.get(item.productId) || 0) + qty);
      }
    }

    // Validate stock availability for every product whose net held quantity increases
    const productMap = new Map(products.map((p) => [p.id, p]));
    for (const [productId, newHeld] of newHeldMap.entries()) {
      const product = productMap.get(productId);
      const oldHeld = oldHeldMap.get(productId) || 0;
      const deltaNeeded = newHeld - oldHeld;
      if (deltaNeeded > 0) {
        if (!product) {
          el.editError.textContent = 'Cannot increase quantity for a product removed from catalog.';
          el.editError.hidden = false;
          return;
        }
        const currentStock = Number(product.stock) || 0;
        if (deltaNeeded > currentStock) {
          el.editError.textContent = `Insufficient stock for "${product.name}". Maximum allowed quantity is ${currentStock + oldHeld}.`;
          el.editError.hidden = false;
          return;
        }
      }
    }

    // Apply stock adjustments: stock += (oldHeld - newHeld)
    const updatedProducts = products.map((p) => {
      const oldHeld = oldHeldMap.get(p.id) || 0;
      const newHeld = newHeldMap.get(p.id) || 0;
      const diff = oldHeld - newHeld;
      if (diff === 0) return p;
      return {
        ...p,
        stock: Math.max(0, (Number(p.stock) || 0) + diff)
      };
    });

    // Resolve customer details
    const selectedCustId = el.editCustomerSelect.value;
    let custSnapshot = {
      customerId: state.originalOrder.customerId,
      customerName: state.originalOrder.customerName,
      customerPhone: state.originalOrder.customerPhone,
      customerEmail: state.originalOrder.customerEmail,
      customerAddress: state.originalOrder.customerAddress
    };

    if (selectedCustId === 'WALKIN') {
      custSnapshot = {
        customerId: 'WALKIN',
        customerName: 'Walk-in Customer',
        customerPhone: 'N/A',
        customerEmail: 'N/A',
        customerAddress: 'In-Store Purchase'
      };
    } else {
      const foundCust = customers.find((c) => c.id === selectedCustId);
      if (foundCust) {
        custSnapshot = {
          customerId: foundCust.id,
          customerName: foundCust.fullName,
          customerPhone: foundCust.phone,
          customerEmail: foundCust.email,
          customerAddress: foundCust.address
        };
      }
    }

    const discountValNum = Math.max(0, Number(state.draftDiscountValue) || 0);
    orders[orderIndex] = {
      ...state.originalOrder,
      ...custSnapshot,
      items: state.draftItems.map((i) => ({ ...i })),
      subtotal: totals.subtotal,
      discountType: discountValNum > 0 ? state.draftDiscountType : 'none',
      discountValue: discountValNum,
      discountAmount: totals.discountAmount,
      total: totals.total,
      status: newStatus
    };

    Storage.saveProducts(updatedProducts);
    Storage.saveOrders(orders);

    Utils.closeDialog('order-edit-modal');
    Utils.showToast(`Order ${state.editingOrderId} updated and inventory synced.`, 'success');
    if (FashionRack.App) FashionRack.App.refreshAllViews();
  }

  function deleteOrder(orderId) {
    const orders = Storage.getOrders();
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;

    const totalUnits = (order.items || []).reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
    const restoreNote =
      order.status !== 'Cancelled'
        ? ` This will restore ${totalUnits} item(s) back to product inventory.`
        : '';

    Utils.confirmAction({
      title: 'Delete Order',
      message: `Are you sure you want to delete order ${order.id} (${Utils.formatCurrency(order.total)})?${restoreNote}`,
      confirmLabel: 'Delete Order',
      onConfirm: () => {
        if (order.status !== 'Cancelled') {
          const products = Storage.getProducts();
          const restoreMap = new Map();
          (order.items || []).forEach((item) => {
            restoreMap.set(item.productId, (restoreMap.get(item.productId) || 0) + (Number(item.quantity) || 0));
          });
          const updatedProducts = products.map((p) => {
            const qty = restoreMap.get(p.id);
            return qty ? { ...p, stock: (Number(p.stock) || 0) + qty } : p;
          });
          Storage.saveProducts(updatedProducts);
        }

        const remainingOrders = Storage.getOrders().filter((o) => o.id !== orderId);
        Storage.saveOrders(remainingOrders);
        Utils.showToast(`Order ${orderId} deleted.`, 'success');
        if (FashionRack.App) FashionRack.App.refreshAllViews();
      }
    });
  }

  function init() {
    const el = getElements();

    if (el.searchInput) {
      el.searchInput.addEventListener('input', (e) => {
        state.search = e.target.value;
        render();
      });
    }
    if (el.statusFilter) {
      el.statusFilter.addEventListener('change', (e) => {
        state.statusFilter = e.target.value;
        render();
      });
    }
    if (el.dateFilter) {
      el.dateFilter.addEventListener('change', (e) => {
        state.dateFilter = e.target.value;
        render();
      });
    }
    if (el.clearDateBtn) {
      el.clearDateBtn.addEventListener('click', () => {
        state.dateFilter = '';
        if (el.dateFilter) el.dateFilter.value = '';
        render();
      });
    }

    if (el.tableBody) {
      el.tableBody.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-order-action]');
        if (!btn) return;
        const action = btn.getAttribute('data-order-action');
        const id = btn.getAttribute('data-id');
        if (action === 'receipt') openReceiptModal(id);
        else if (action === 'edit') openEditModal(id);
        else if (action === 'delete') deleteOrder(id);
      });
    }

    if (el.printReceiptBtn) {
      el.printReceiptBtn.addEventListener('click', () => {
        global.print();
      });
    }

    // Edit Order Modal interactive handlers
    if (el.editStatusSelect) {
      el.editStatusSelect.addEventListener('change', (e) => {
        state.draftStatus = e.target.value;
        renderOrderEditModalBody();
      });
    }

    if (el.editDiscountType) {
      el.editDiscountType.addEventListener('change', (e) => {
        state.draftDiscountType = e.target.value;
        renderOrderEditModalBody();
      });
    }

    if (el.editDiscountValue) {
      el.editDiscountValue.addEventListener('input', (e) => {
        state.draftDiscountValue = e.target.value;
        renderOrderEditModalBody();
      });
    }

    if (el.addProductBtn) {
      el.addProductBtn.addEventListener('click', () => {
        const productId = el.addProductSelect.value;
        if (!productId) return;
        const product = Storage.getProducts().find((p) => p.id === productId);
        if (!product) return;
        state.draftItems.push({
          productId: product.id,
          sku: product.sku,
          name: product.name,
          size: product.size,
          color: product.color,
          unitPrice: Utils.roundMoney(Number(product.price)),
          quantity: 1,
          lineTotal: Utils.roundMoney(Number(product.price))
        });
        renderOrderEditModalBody();
      });
    }

    if (el.editItemsBody) {
      el.editItemsBody.addEventListener('change', (e) => {
        const qtyInput = e.target.closest('[data-edit-qty]');
        if (!qtyInput) return;
        const productId = qtyInput.getAttribute('data-edit-qty');
        const item = state.draftItems.find((i) => i.productId === productId);
        if (!item) return;

        let nextQty = parseInt(qtyInput.value, 10);
        if (!Number.isFinite(nextQty) || nextQty < 1) nextQty = 1;

        if (state.draftStatus !== 'Cancelled') {
          const maxStock = getMaxEditableStock(productId);
          if (nextQty > maxStock) {
            nextQty = maxStock;
            Utils.showToast(`Maximum available stock for "${item.name}" is ${maxStock}.`, 'warn');
          }
        }

        item.quantity = nextQty;
        item.lineTotal = Utils.roundMoney(item.unitPrice * nextQty);
        renderOrderEditModalBody();
      });

      el.editItemsBody.addEventListener('click', (e) => {
        const remBtn = e.target.closest('[data-edit-remove]');
        if (!remBtn) return;
        const productId = remBtn.getAttribute('data-edit-remove');
        state.draftItems = state.draftItems.filter((i) => i.productId !== productId);
        renderOrderEditModalBody();
      });
    }

    if (el.editForm) {
      el.editForm.addEventListener('submit', handleEditSubmit);
    }
  }

  FashionRack.Orders = {
    init,
    render,
    openReceiptModal,
    openEditModal
  };
})(window);
