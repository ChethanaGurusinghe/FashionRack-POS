/**
 * FashionRack POS — Products Management Module (Full CRUD)
 */
(function (global) {
  'use strict';

  const FashionRack = (global.FashionRack = global.FashionRack || {});
  const { Storage, Utils } = FashionRack;

  const state = {
    search: '',
    category: 'All',
    stockFilter: 'All',
    viewingProductId: null
  };

  function getElements() {
    return {
      searchInput: document.getElementById('products-search'),
      categoryFilter: document.getElementById('products-category-filter'),
      stockFilter: document.getElementById('products-stock-filter'),
      addBtn: document.getElementById('add-product-btn'),
      statsBar: document.getElementById('products-stats-bar'),
      tableBody: document.getElementById('products-table-body'),
      emptyState: document.getElementById('products-empty-state'),
      lowStockBadge: document.getElementById('nav-lowstock-badge'),
      // Modal & Form
      modalTitle: document.getElementById('product-modal-title'),
      form: document.getElementById('product-form'),
      idInput: document.getElementById('product-id-input'),
      skuInput: document.getElementById('product-sku-input'),
      skuError: document.getElementById('product-sku-error'),
      nameInput: document.getElementById('product-name-input'),
      categoryInput: document.getElementById('product-category-input'),
      sizeInput: document.getElementById('product-size-input'),
      colorInput: document.getElementById('product-color-input'),
      priceInput: document.getElementById('product-price-input'),
      stockInput: document.getElementById('product-stock-input'),
      presetSelect: document.getElementById('product-image-preset'),
      imageUrlInput: document.getElementById('product-image-url'),
      imageFileInput: document.getElementById('product-image-file'),
      imagePreview: document.getElementById('product-image-preview'),
      // Detail Modal
      detailBody: document.getElementById('product-detail-body'),
      detailEditBtn: document.getElementById('product-detail-edit-btn')
    };
  }

  function updateLowStockNavBadge(products) {
    const { lowStockBadge } = getElements();
    if (!lowStockBadge) return;
    const lowCount = products.filter((p) => Number(p.stock) <= Utils.LOW_STOCK_THRESHOLD).length;
    if (lowCount > 0) {
      lowStockBadge.textContent = String(lowCount);
      lowStockBadge.hidden = false;
    } else {
      lowStockBadge.hidden = true;
    }
  }

  function renderStatsBar(products) {
    const { statsBar } = getElements();
    if (!statsBar) return;

    const totalItems = products.length;
    const totalUnits = products.reduce((sum, p) => sum + (Number(p.stock) || 0), 0);
    const lowStock = products.filter((p) => Number(p.stock) > 0 && Number(p.stock) <= Utils.LOW_STOCK_THRESHOLD).length;
    const outStock = products.filter((p) => Number(p.stock) <= 0).length;

    statsBar.innerHTML = `
      <span class="mini-stat-chip">Total SKUs: <strong>${totalItems}</strong></span>
      <span class="mini-stat-chip">Total Units: <strong>${totalUnits}</strong></span>
      <span class="mini-stat-chip">Low Stock (&le;${Utils.LOW_STOCK_THRESHOLD}): <strong class="text-gold">${lowStock}</strong></span>
      <span class="mini-stat-chip">Out of Stock: <strong class="text-danger">${outStock}</strong></span>
    `;
  }

  function getFilteredProducts(products) {
    const query = state.search.trim().toLowerCase();
    return products.filter((p) => {
      if (state.category !== 'All' && p.category !== state.category) return false;
      const stock = Number(p.stock) || 0;
      if (state.stockFilter === 'in' && stock <= Utils.LOW_STOCK_THRESHOLD) return false;
      if (state.stockFilter === 'low' && (stock <= 0 || stock > Utils.LOW_STOCK_THRESHOLD)) return false;
      if (state.stockFilter === 'out' && stock > 0) return false;
      if (query) {
        const hay = `${p.name} ${p.sku} ${p.color} ${p.size} ${p.id}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }

  function render() {
    const products = Storage.getProducts();
    updateLowStockNavBadge(products);
    renderStatsBar(products);

    const { tableBody, emptyState } = getElements();
    if (!tableBody || !emptyState) return;

    const filtered = getFilteredProducts(products);
    if (filtered.length === 0) {
      tableBody.innerHTML = '';
      emptyState.hidden = false;
      emptyState.innerHTML = products.length === 0
        ? `<h3>No products in catalog</h3><p>Add your first garment or accessory to start selling.</p><button type="button" class="btn btn-primary btn-sm" id="empty-add-product-btn">+ Add Product</button>`
        : `<h3>No matching products</h3><p>Try adjusting your search query or category/stock filters.</p>`;
      const emptyBtn = document.getElementById('empty-add-product-btn');
      if (emptyBtn) emptyBtn.addEventListener('click', openAddModal);
      return;
    }

    emptyState.hidden = true;
    tableBody.innerHTML = filtered
      .map((p) => {
        const imgSrc = Utils.escapeHtml(Utils.safeImageSrc(p.image));
        return `
          <tr>
            <td data-label="Product">
              <div class="product-cell">
                <img src="${imgSrc}" alt="${Utils.escapeHtml(p.name)}" class="product-thumb" width="50" height="40" onerror="this.onerror=null;this.src='${Utils.FALLBACK_IMAGE}'">
                <div>
                  <div class="product-cell-name">${Utils.escapeHtml(p.name)}</div>
                  <div class="product-cell-id">${Utils.escapeHtml(p.id)}</div>
                </div>
              </div>
            </td>
            <td data-label="SKU"><code>${Utils.escapeHtml(p.sku)}</code></td>
            <td data-label="Category"><span class="badge badge-neutral">${Utils.escapeHtml(p.category)}</span></td>
            <td data-label="Size / Color">${Utils.escapeHtml(p.size)} &bull; ${Utils.escapeHtml(p.color)}</td>
            <td data-label="Price" class="tabular-nums"><strong>${Utils.formatCurrency(p.price)}</strong></td>
            <td data-label="Stock">${Utils.getStockBadge(p.stock)}</td>
            <td data-label="Actions" class="col-actions">
              <div class="row-actions">
                <button type="button" class="btn btn-ghost btn-sm" data-product-action="view" data-id="${Utils.escapeHtml(p.id)}" aria-label="View ${Utils.escapeHtml(p.name)}">View</button>
                <button type="button" class="btn btn-outline btn-sm" data-product-action="edit" data-id="${Utils.escapeHtml(p.id)}" aria-label="Edit ${Utils.escapeHtml(p.name)}">Edit</button>
                <button type="button" class="btn btn-ghost btn-sm text-danger" data-product-action="delete" data-id="${Utils.escapeHtml(p.id)}" aria-label="Delete ${Utils.escapeHtml(p.name)}">Delete</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  function updateImagePreview(src) {
    const { imagePreview } = getElements();
    if (!imagePreview) return;
    imagePreview.src = Utils.safeImageSrc(src);
    imagePreview.onerror = () => {
      imagePreview.onerror = null;
      imagePreview.src = Utils.FALLBACK_IMAGE;
    };
  }

  function openAddModal() {
    const el = getElements();
    if (!el.form) return;
    el.form.reset();
    Utils.clearFormValidation(el.form);
    el.idInput.value = '';
    el.modalTitle.textContent = 'Add New Product';
    el.skuError.textContent = 'Please enter a unique SKU.';
    el.presetSelect.value = 'assets/images/shirt-linen.svg';
    el.imageUrlInput.value = 'assets/images/shirt-linen.svg';
    updateImagePreview('assets/images/shirt-linen.svg');
    Utils.openDialog('product-modal');
    el.skuInput.focus();
  }

  function openEditModal(productId) {
    const products = Storage.getProducts();
    const product = products.find((p) => p.id === productId);
    if (!product) {
      Utils.showToast('Product not found.', 'error');
      return;
    }

    const el = getElements();
    Utils.clearFormValidation(el.form);
    el.modalTitle.textContent = `Edit Product — ${product.id}`;
    el.idInput.value = product.id;
    el.skuInput.value = product.sku;
    el.skuError.textContent = 'Please enter a unique SKU.';
    el.nameInput.value = product.name;
    el.categoryInput.value = product.category;
    el.sizeInput.value = product.size;
    el.colorInput.value = product.color;
    el.priceInput.value = Number(product.price).toFixed(2);
    el.stockInput.value = String(product.stock);
    el.imageUrlInput.value = product.image || Utils.FALLBACK_IMAGE;

    const hasPreset = Array.from(el.presetSelect.options).some((opt) => opt.value === product.image);
    if (hasPreset) el.presetSelect.value = product.image;
    updateImagePreview(product.image);

    Utils.openDialog('product-modal');
    el.nameInput.focus();
  }

  function openViewModal(productId) {
    const products = Storage.getProducts();
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    state.viewingProductId = productId;
    const { detailBody } = getElements();
    const stockQty = Number(product.stock) || 0;
    const inventoryValue = Utils.roundMoney(stockQty * Number(product.price));

    detailBody.innerHTML = `
      <div class="detail-hero">
        <img src="${Utils.escapeHtml(Utils.safeImageSrc(product.image))}" alt="${Utils.escapeHtml(product.name)}" class="detail-hero-img" onerror="this.onerror=null;this.src='${Utils.FALLBACK_IMAGE}'">
        <div>
          <span class="badge badge-gold">${Utils.escapeHtml(product.category)}</span>
          <h3 style="margin-top:8px;font-size:1.15rem;">${Utils.escapeHtml(product.name)}</h3>
          <p class="hint-text" style="margin-top:4px;">Product ID: <code>${Utils.escapeHtml(product.id)}</code> &bull; SKU: <code>${Utils.escapeHtml(product.sku)}</code></p>
          <div style="margin-top:10px;">${Utils.getStockBadge(stockQty)}</div>
        </div>
      </div>
      <dl class="detail-dl">
        <div><dt>Size</dt><dd>${Utils.escapeHtml(product.size)}</dd></div>
        <div><dt>Color</dt><dd>${Utils.escapeHtml(product.color)}</dd></div>
        <div><dt>Unit Price</dt><dd class="tabular-nums">${Utils.formatCurrency(product.price)}</dd></div>
        <div><dt>Stock Value</dt><dd class="tabular-nums">${Utils.formatCurrency(inventoryValue)}</dd></div>
      </dl>
    `;
    Utils.openDialog('product-detail-modal');
  }

  function deleteProduct(productId) {
    const products = Storage.getProducts();
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    Utils.confirmAction({
      title: 'Delete Product',
      message: `Are you sure you want to permanently delete "${product.name}" (${product.sku}) from your inventory?`,
      confirmLabel: 'Delete Product',
      onConfirm: () => {
        const updated = Storage.getProducts().filter((p) => p.id !== productId);
        Storage.saveProducts(updated);
        if (FashionRack.POS && typeof FashionRack.POS.removeProductFromCart === 'function') {
          FashionRack.POS.removeProductFromCart(productId);
        }
        Utils.showToast(`Deleted "${product.name}".`, 'success');
        if (FashionRack.App) FashionRack.App.refreshAllViews();
      }
    });
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    const el = getElements();
    el.skuInput.setCustomValidity('');

    const existingId = el.idInput.value.trim();
    const sku = el.skuInput.value.trim().toUpperCase();
    const products = Storage.getProducts();

    const duplicateSku = products.some(
      (p) => p.sku.trim().toUpperCase() === sku && p.id !== existingId
    );
    if (duplicateSku) {
      el.skuError.textContent = `SKU "${sku}" is already assigned to another product.`;
      el.skuInput.setCustomValidity('Duplicate SKU');
    } else {
      el.skuError.textContent = 'Please enter a unique SKU.';
    }

    if (!Utils.validateForm(el.form)) return;

    const price = Utils.roundMoney(parseFloat(el.priceInput.value));
    const stock = parseInt(el.stockInput.value, 10);
    if (!Number.isFinite(price) || price <= 0 || !Number.isInteger(stock) || stock < 0) {
      Utils.showToast('Please verify price and stock values.', 'error');
      return;
    }

    const imageSrc = el.imageUrlInput.value.trim() || el.presetSelect.value || Utils.FALLBACK_IMAGE;

    if (existingId) {
      const idx = products.findIndex((p) => p.id === existingId);
      if (idx === -1) {
        Utils.showToast('Could not locate product to update.', 'error');
        return;
      }
      products[idx] = {
        ...products[idx],
        sku,
        name: el.nameInput.value.trim(),
        category: el.categoryInput.value,
        size: el.sizeInput.value.trim(),
        color: el.colorInput.value.trim(),
        price,
        stock,
        image: imageSrc
      };
      Storage.saveProducts(products);
      Utils.showToast(`Updated "${products[idx].name}".`, 'success');
    } else {
      const newProduct = {
        id: Storage.generateId('PRD', products),
        sku,
        name: el.nameInput.value.trim(),
        category: el.categoryInput.value,
        size: el.sizeInput.value.trim(),
        color: el.colorInput.value.trim(),
        price,
        stock,
        image: imageSrc
      };
      products.unshift(newProduct);
      Storage.saveProducts(products);
      Utils.showToast(`Added "${newProduct.name}" (${newProduct.sku}).`, 'success');
    }

    Utils.closeDialog('product-modal');
    if (FashionRack.App) FashionRack.App.refreshAllViews();
  }

  function handleImageUpload(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      Utils.showToast('Please select a valid image file.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // Resize uploaded photo to <= 480px wide so LocalStorage stays lightweight
        const maxW = 480;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        const el = getElements();
        el.imageUrlInput.value = dataUrl;
        updateImagePreview(dataUrl);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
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
    if (el.categoryFilter) {
      el.categoryFilter.addEventListener('change', (e) => {
        state.category = e.target.value;
        render();
      });
    }
    if (el.stockFilter) {
      el.stockFilter.addEventListener('change', (e) => {
        state.stockFilter = e.target.value;
        render();
      });
    }
    if (el.addBtn) {
      el.addBtn.addEventListener('click', openAddModal);
    }
    if (el.form) {
      el.form.addEventListener('submit', handleFormSubmit);
    }
    if (el.presetSelect) {
      el.presetSelect.addEventListener('change', (e) => {
        el.imageUrlInput.value = e.target.value;
        updateImagePreview(e.target.value);
      });
    }
    if (el.imageUrlInput) {
      el.imageUrlInput.addEventListener('input', (e) => {
        updateImagePreview(e.target.value);
      });
    }
    if (el.imageFileInput) {
      el.imageFileInput.addEventListener('change', handleImageUpload);
    }
    if (el.detailEditBtn) {
      el.detailEditBtn.addEventListener('click', () => {
        const id = state.viewingProductId;
        Utils.closeDialog('product-detail-modal');
        if (id) openEditModal(id);
      });
    }
    if (el.tableBody) {
      el.tableBody.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-product-action]');
        if (!btn) return;
        const action = btn.getAttribute('data-product-action');
        const id = btn.getAttribute('data-id');
        if (action === 'view') openViewModal(id);
        else if (action === 'edit') openEditModal(id);
        else if (action === 'delete') deleteProduct(id);
      });
    }
  }

  FashionRack.Products = {
    init,
    render,
    openAddModal,
    openEditModal,
    openViewModal
  };
})(window);
