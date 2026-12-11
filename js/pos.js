/**
 * FashionRack POS — Point of Sale Cart, Discounts & Checkout Module
 */
(function (global) {
  'use strict';

  const FashionRack = (global.FashionRack = global.FashionRack || {});
  const { Storage, Utils } = FashionRack;

  const state = {
    search: '',
    category: 'All',
    cart: [], // [{ productId, quantity }]
    selectedCustomerId: 'WALKIN',
    discountType: 'percent', // 'percent' | 'fixed'
    discountValue: '0'
  };

  function getElements() {
    return {
      searchInput: document.getElementById('pos-search'),
      categoryBtns: document.querySelectorAll('[data-pos-category]'),
      productGrid: document.getElementById('pos-product-grid'),
      cartBadge: document.getElementById('nav-cart-badge'),
      cartCountLabel: document.getElementById('pos-cart-count-label'),
      clearCartBtn: document.getElementById('pos-clear-cart-btn'),
      customerSelect: document.getElementById('pos-customer-select'),
      newCustomerBtn: document.getElementById('pos-new-customer-btn'),
      cartItemsContainer: document.getElementById('pos-cart-items'),
      discountTypeBtns: document.querySelectorAll('[data-discount-type]'),
      discountInput: document.getElementById('pos-discount-input'),
      discountError: document.getElementById('pos-discount-error'),
      subtotalEl: document.getElementById('pos-subtotal'),
      discountLabelEl: document.getElementById('pos-discount-label'),
      discountAmountEl: document.getElementById('pos-discount-amount'),
      finalTotalEl: document.getElementById('pos-final-total'),
      checkoutBtn: document.getElementById('pos-checkout-btn'),
      mobileCartBar: document.getElementById('pos-mobile-cart-bar'),
      mobileCartCount: document.getElementById('pos-mobile-cart-count'),
      mobileCartTotal: document.getElementById('pos-mobile-cart-total'),
      jumpCartBtn: document.getElementById('pos-jump-cart-btn'),
      cartPanel: document.getElementById('pos-cart-panel')
    };
  }

  function getCartQty(productId) {
    const found = state.cart.find((item) => item.productId === productId);
    return found ? found.quantity : 0;
  }

  function syncCartWithInventory() {
    const products = Storage.getProducts();
    const productMap = new Map(products.map((p) => [p.id, p]));
    state.cart = state.cart
      .filter((item) => {
        const prod = productMap.get(item.productId);
        return prod && Number(prod.stock) > 0;
      })
      .map((item) => {
        const prod = productMap.get(item.productId);
        const maxStock = Number(prod.stock) || 0;
        return {
          productId: item.productId,
          quantity: Math.min(Math.max(1, item.quantity), maxStock)
        };
      });
  }

  function renderCustomerSelect() {
    const { customerSelect } = getElements();
    if (!customerSelect) return;

    const customers = Storage.getCustomers();
    const stillExists =
      state.selectedCustomerId === 'WALKIN' ||
      customers.some((c) => c.id === state.selectedCustomerId);

    if (!stillExists) {
      state.selectedCustomerId = 'WALKIN';
    }

    const options = [
      '<option value="WALKIN">Walk-in Customer (Guest)</option>',
      ...customers.map(
        (c) =>
          `<option value="${Utils.escapeHtml(c.id)}">${Utils.escapeHtml(c.fullName)} (${Utils.escapeHtml(c.phone)})</option>`
      )
    ];

    customerSelect.innerHTML = options.join('');
    customerSelect.value = state.selectedCustomerId;
  }

  function renderCatalog() {
    const { productGrid } = getElements();
    if (!productGrid) return;

    const products = Storage.getProducts();
    const query = state.search.trim().toLowerCase();

    const filtered = products.filter((p) => {
      if (state.category !== 'All' && p.category !== state.category) return false;
      if (query) {
        const hay = `${p.name} ${p.sku} ${p.color} ${p.size}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      productGrid.innerHTML = `
        <div class="panel empty-state" style="grid-column:1 / -1;">
          <h3>No matching garments found</h3>
          <p>Try another category tab or clear your search filter.</p>
        </div>
      `;
      return;
    }

    productGrid.innerHTML = filtered
      .map((p) => {
        const stock = Number(p.stock) || 0;
        const inCart = getCartQty(p.id);
        const remaining = Math.max(0, stock - inCart);
        const isOut = stock <= 0;
        const isMaxed = !isOut && remaining === 0;

        let stockBadge = `<span class="badge badge-success pos-card-stock-tag">${stock} left</span>`;
        if (isOut) {
          stockBadge = `<span class="badge badge-danger pos-card-stock-tag">Out of Stock</span>`;
        } else if (stock <= Utils.LOW_STOCK_THRESHOLD) {
          stockBadge = `<span class="badge badge-warn pos-card-stock-tag">Low: ${stock}</span>`;
        }

        let btnText = 'Add to Cart';
        if (isOut) btnText = 'Unavailable';
        else if (isMaxed) btnText = 'Max in Cart';

        return `
          <article class="pos-card">
            <div class="pos-card-media">
              <img src="${Utils.escapeHtml(Utils.safeImageSrc(p.image))}" alt="${Utils.escapeHtml(p.name)}" loading="lazy" onerror="this.onerror=null;this.src='${Utils.FALLBACK_IMAGE}'">
              <span class="pos-card-category">${Utils.escapeHtml(p.category)}</span>
              ${stockBadge}
            </div>
            <div class="pos-card-body">
              <div class="pos-card-sku">${Utils.escapeHtml(p.sku)}</div>
              <h3 class="pos-card-title">${Utils.escapeHtml(p.name)}</h3>
              <div class="pos-card-attrs">
                <span class="attr-chip">Size: ${Utils.escapeHtml(p.size)}</span>
                <span class="attr-chip">${Utils.escapeHtml(p.color)}</span>
              </div>
              <div class="pos-card-footer">
                <span class="pos-card-price">${Utils.formatCurrency(p.price)}</span>
                <button
                  type="button"
                  class="btn btn-primary btn-sm"
                  data-pos-add="${Utils.escapeHtml(p.id)}"
                  ${isOut || isMaxed ? 'disabled' : ''}
                >
                  ${btnText}
                </button>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  function buildOrderItemsFromCart(products) {
    const productMap = new Map(products.map((p) => [p.id, p]));
    return state.cart
      .map((entry) => {
        const p = productMap.get(entry.productId);
        if (!p) return null;
        const unitPrice = Utils.roundMoney(Number(p.price));
        const quantity = parseInt(entry.quantity, 10) || 1;
        return {
          productId: p.id,
          sku: p.sku,
          name: p.name,
          size: p.size,
          color: p.color,
          image: p.image,
          stock: Number(p.stock) || 0,
          unitPrice,
          quantity,
          lineTotal: Utils.roundMoney(unitPrice * quantity)
        };
      })
      .filter(Boolean);
  }

  function renderCart() {
    const el = getElements();
    const products = Storage.getProducts();
    const items = buildOrderItemsFromCart(products);

    const totalUnits = items.reduce((sum, item) => sum + item.quantity, 0);
    if (el.cartCountLabel) {
      el.cartCountLabel.textContent = `${totalUnits} ${totalUnits === 1 ? 'item' : 'items'} in cart`;
    }
    if (el.cartBadge) {
      if (totalUnits > 0) {
        el.cartBadge.textContent = String(totalUnits);
        el.cartBadge.hidden = false;
      } else {
        el.cartBadge.hidden = true;
      }
    }
    if (el.clearCartBtn) {
      el.clearCartBtn.disabled = items.length === 0;
    }

    if (el.cartItemsContainer) {
      if (items.length === 0) {
        el.cartItemsContainer.innerHTML = `
          <div class="cart-empty">
            <p><strong>Your shopping bag is empty.</strong></p>
            <p style="margin-top:4px;">Select garments from the catalog to begin a transaction.</p>
          </div>
        `;
      } else {
        el.cartItemsContainer.innerHTML = items
          .map((item) => {
            const atMax = item.quantity >= item.stock;
            return `
              <div class="cart-item" data-cart-row="${Utils.escapeHtml(item.productId)}">
                <div class="cart-item-top">
                  <div class="cart-item-info">
                    <img src="${Utils.escapeHtml(Utils.safeImageSrc(item.image))}" alt="" class="thumb-sm" width="42" height="36" onerror="this.onerror=null;this.src='${Utils.FALLBACK_IMAGE}'">
                    <div>
                      <div class="cart-item-name">${Utils.escapeHtml(item.name)}</div>
                      <div class="cart-item-meta">${Utils.formatCurrency(item.unitPrice)} &bull; ${Utils.escapeHtml(item.size)} / ${Utils.escapeHtml(item.color)} &bull; Max ${item.stock}</div>
                    </div>
                  </div>
                  <button type="button" class="icon-btn text-danger" data-cart-remove="${Utils.escapeHtml(item.productId)}" aria-label="Remove ${Utils.escapeHtml(item.name)} from cart">
                    <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                      <path d="M18 6L6 18M6 6l12 12"/>
                    </svg>
                  </button>
                </div>
                <div class="cart-item-bottom">
                  <div class="qty-stepper">
                    <button type="button" class="qty-btn" data-cart-dec="${Utils.escapeHtml(item.productId)}" aria-label="Decrease quantity of ${Utils.escapeHtml(item.name)}" ${item.quantity <= 1 ? 'disabled' : ''}>-</button>
                    <input type="number" class="qty-input" data-cart-qty="${Utils.escapeHtml(item.productId)}" value="${item.quantity}" min="1" max="${item.stock}" aria-label="Quantity for ${Utils.escapeHtml(item.name)}">
                    <button type="button" class="qty-btn" data-cart-inc="${Utils.escapeHtml(item.productId)}" aria-label="Increase quantity of ${Utils.escapeHtml(item.name)}" ${atMax ? 'disabled' : ''}>+</button>
                  </div>
                  <span class="cart-line-total">${Utils.formatCurrency(item.lineTotal)}</span>
                </div>
              </div>
            `;
          })
          .join('');
      }
    }

    // Calculate Subtotal, Discount, Final Total
    const totals = Utils.calculateOrderTotals(items, state.discountType, state.discountValue);

    if (el.subtotalEl) el.subtotalEl.textContent = Utils.formatCurrency(totals.subtotal);
    if (el.discountLabelEl) {
      const val = Number(state.discountValue) || 0;
      if (val > 0 && totals.isValid) {
        el.discountLabelEl.textContent =
          state.discountType === 'percent' ? `Discount (${val}%)` : 'Discount (Fixed)';
      } else {
        el.discountLabelEl.textContent = 'Discount';
      }
    }
    if (el.discountAmountEl) {
      el.discountAmountEl.textContent = `-${Utils.formatCurrency(totals.discountAmount)}`;
    }
    if (el.finalTotalEl) {
      el.finalTotalEl.textContent = Utils.formatCurrency(totals.total);
    }

    if (el.discountError) {
      if (!totals.isValid) {
        el.discountError.textContent = totals.error;
        el.discountError.hidden = false;
      } else {
        el.discountError.textContent = '';
        el.discountError.hidden = true;
      }
    }

    if (el.checkoutBtn) {
      el.checkoutBtn.disabled = items.length === 0 || !totals.isValid;
    }

    if (el.mobileCartBar) {
      el.mobileCartBar.hidden = items.length === 0;
      if (el.mobileCartCount) {
        el.mobileCartCount.textContent = `${totalUnits} ${totalUnits === 1 ? 'item' : 'items'}`;
      }
      if (el.mobileCartTotal) {
        el.mobileCartTotal.textContent = Utils.formatCurrency(totals.total);
      }
    }
  }

  function render() {
    syncCartWithInventory();
    renderCustomerSelect();
    renderCatalog();
    renderCart();
  }

  function addToCart(productId) {
    const products = Storage.getProducts();
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    const available = Number(product.stock) || 0;
    if (available <= 0) {
      Utils.showToast(`"${product.name}" is currently out of stock.`, 'warn');
      return;
    }

    const existing = state.cart.find((item) => item.productId === productId);
    if (existing) {
      if (existing.quantity >= available) {
        Utils.showToast(`Cannot add more "${product.name}". Only ${available} unit(s) in stock.`, 'warn');
        return;
      }
      existing.quantity += 1;
    } else {
      state.cart.push({ productId, quantity: 1 });
    }

    renderCatalog();
    renderCart();
  }

  function updateQuantity(productId, nextQty) {
    const products = Storage.getProducts();
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    const available = Number(product.stock) || 0;
    const item = state.cart.find((entry) => entry.productId === productId);
    if (!item) return;

    let qty = parseInt(nextQty, 10);
    if (!Number.isFinite(qty) || qty < 1) {
      qty = 1;
    }
    if (qty > available) {
      qty = available;
      Utils.showToast(`Adjusted "${product.name}" to available stock (${available}).`, 'warn');
    }

    item.quantity = qty;
    renderCatalog();
    renderCart();
  }

  function removeProductFromCart(productId) {
    state.cart = state.cart.filter((item) => item.productId !== productId);
    renderCatalog();
    renderCart();
  }

  function clearCart() {
    if (state.cart.length === 0) return;
    state.cart = [];
    state.discountValue = '0';
    const { discountInput } = getElements();
    if (discountInput) discountInput.value = '0';
    renderCatalog();
    renderCart();
    Utils.showToast('Shopping cart cleared.', 'info');
  }

  function completeCheckout() {
    const products = Storage.getProducts();
    const customers = Storage.getCustomers();
    const orders = Storage.getOrders();
    const productMap = new Map(products.map((p) => [p.id, p]));

    if (state.cart.length === 0) {
      Utils.showToast('Add at least one item before checking out.', 'warn');
      return;
    }

    // Re-validate stock across all cart lines
    for (const entry of state.cart) {
      const product = productMap.get(entry.productId);
      if (!product) {
        Utils.showToast('One of the items in your cart no longer exists.', 'error');
        render();
        return;
      }
      const stock = Number(product.stock) || 0;
      if (entry.quantity < 1 || entry.quantity > stock) {
        Utils.showToast(`Insufficient stock for "${product.name}". Available: ${stock}.`, 'error');
        render();
        return;
      }
    }

    const orderItems = buildOrderItemsFromCart(products).map((item) => ({
      productId: item.productId,
      sku: item.sku,
      name: item.name,
      size: item.size,
      color: item.color,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      lineTotal: item.lineTotal
    }));

    const totals = Utils.calculateOrderTotals(orderItems, state.discountType, state.discountValue);
    if (!totals.isValid) {
      Utils.showToast(totals.error, 'error');
      return;
    }

    // Resolve Customer Snapshot
    let customerSnapshot = {
      customerId: 'WALKIN',
      customerName: 'Walk-in Customer',
      customerPhone: 'N/A',
      customerEmail: 'N/A',
      customerAddress: 'In-Store Purchase'
    };

    if (state.selectedCustomerId !== 'WALKIN') {
      const cust = customers.find((c) => c.id === state.selectedCustomerId);
      if (cust) {
        customerSnapshot = {
          customerId: cust.id,
          customerName: cust.fullName,
          customerPhone: cust.phone,
          customerEmail: cust.email,
          customerAddress: cust.address
        };
      }
    }

    const year = new Date().getFullYear();
    const orderId = Storage.generateId(`ORD-${year}`, orders);
    const discountValNum = Math.max(0, Number(state.discountValue) || 0);

    const newOrder = {
      id: orderId,
      ...customerSnapshot,
      date: new Date().toISOString(),
      items: orderItems,
      subtotal: totals.subtotal,
      discountType: discountValNum > 0 ? state.discountType : 'none',
      discountValue: discountValNum,
      discountAmount: totals.discountAmount,
      total: totals.total,
      status: 'Completed'
    };

    // Deduct stock from inventory
    const updatedProducts = products.map((p) => {
      const sold = orderItems.find((item) => item.productId === p.id);
      if (!sold) return p;
      return {
        ...p,
        stock: Math.max(0, (Number(p.stock) || 0) - sold.quantity)
      };
    });

    orders.unshift(newOrder);
    Storage.saveProducts(updatedProducts);
    Storage.saveOrders(orders);

    // Clear Cart & Reset Discount
    state.cart = [];
    state.discountValue = '0';
    state.selectedCustomerId = 'WALKIN';
    const { discountInput } = getElements();
    if (discountInput) discountInput.value = '0';

    Utils.showToast(`Order ${orderId} completed (${Utils.formatCurrency(newOrder.total)}).`, 'success');
    if (FashionRack.App) FashionRack.App.refreshAllViews();

    if (FashionRack.Orders && typeof FashionRack.Orders.openReceiptModal === 'function') {
      FashionRack.Orders.openReceiptModal(orderId);
    }
  }

  function init() {
    const el = getElements();

    if (el.searchInput) {
      el.searchInput.addEventListener('input', (e) => {
        state.search = e.target.value;
        renderCatalog();
      });
    }

    el.categoryBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.category = btn.getAttribute('data-pos-category');
        el.categoryBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        renderCatalog();
      });
    });

    if (el.productGrid) {
      el.productGrid.addEventListener('click', (e) => {
        const addBtn = e.target.closest('[data-pos-add]');
        if (!addBtn) return;
        addToCart(addBtn.getAttribute('data-pos-add'));
      });
    }

    if (el.cartItemsContainer) {
      el.cartItemsContainer.addEventListener('click', (e) => {
        const incBtn = e.target.closest('[data-cart-inc]');
        const decBtn = e.target.closest('[data-cart-dec]');
        const remBtn = e.target.closest('[data-cart-remove]');
        if (incBtn) {
          const id = incBtn.getAttribute('data-cart-inc');
          updateQuantity(id, getCartQty(id) + 1);
        } else if (decBtn) {
          const id = decBtn.getAttribute('data-cart-dec');
          updateQuantity(id, getCartQty(id) - 1);
        } else if (remBtn) {
          removeProductFromCart(remBtn.getAttribute('data-cart-remove'));
        }
      });

      el.cartItemsContainer.addEventListener('change', (e) => {
        const qtyInput = e.target.closest('[data-cart-qty]');
        if (!qtyInput) return;
        updateQuantity(qtyInput.getAttribute('data-cart-qty'), qtyInput.value);
      });
    }

    if (el.customerSelect) {
      el.customerSelect.addEventListener('change', (e) => {
        state.selectedCustomerId = e.target.value;
      });
    }

    if (el.newCustomerBtn) {
      el.newCustomerBtn.addEventListener('click', () => {
        if (FashionRack.Customers) {
          FashionRack.Customers.openAddModal((newCust) => {
            state.selectedCustomerId = newCust.id;
            renderCustomerSelect();
          });
        }
      });
    }

    el.discountTypeBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.discountType = btn.getAttribute('data-discount-type');
        el.discountTypeBtns.forEach((b) => {
          const active = b === btn;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', active ? 'true' : 'false');
        });
        renderCart();
      });
    });

    if (el.discountInput) {
      el.discountInput.addEventListener('input', (e) => {
        state.discountValue = e.target.value;
        renderCart();
      });
    }

    if (el.clearCartBtn) {
      el.clearCartBtn.addEventListener('click', clearCart);
    }

    if (el.checkoutBtn) {
      el.checkoutBtn.addEventListener('click', completeCheckout);
    }

    if (el.jumpCartBtn && el.cartPanel) {
      el.jumpCartBtn.addEventListener('click', () => {
        el.cartPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  }

  FashionRack.POS = {
    init,
    render,
    removeProductFromCart
  };
})(window);
