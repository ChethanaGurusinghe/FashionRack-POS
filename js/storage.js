/**
 * FashionRack POS — Persistent Storage, Seed Data & Shared Utilities
 * Uses LocalStorage with safe JSON handling and non-destructive initialization.
 */
(function (global) {
  'use strict';

  const FashionRack = (global.FashionRack = global.FashionRack || {});

  const STORAGE_KEYS = {
    PRODUCTS: 'fashionrack_pos_products',
    CUSTOMERS: 'fashionrack_pos_customers',
    ORDERS: 'fashionrack_pos_orders',
    META: 'fashionrack_pos_meta'
  };

  const FALLBACK_IMAGE = 'assets/images/placeholder-garment.svg';
  const LOW_STOCK_THRESHOLD = 5;

  /**
   * Build ISO date strings relative to today so Dashboard & Reports charts
   * always display rich, realistic recent data on initial setup.
   */
  function daysAgoIso(days, hour = 11, minute = 30) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    d.setHours(hour, minute, 0, 0);
    return d.toISOString();
  }

  function getDemoProducts() {
    return [
      {
        id: 'PRD-1001',
        sku: 'FR-SH-001',
        name: 'Tailored Ivory Linen Shirt',
        category: 'Shirts',
        size: 'M',
        color: 'Ivory',
        price: 78.0,
        stock: 22,
        image: 'assets/images/shirt-linen.svg'
      },
      {
        id: 'PRD-1002',
        sku: 'FR-SH-002',
        name: 'Obsidian Classic Oxford Shirt',
        category: 'Shirts',
        size: 'L',
        color: 'Charcoal',
        price: 84.0,
        stock: 16,
        image: 'assets/images/shirt-oxford.svg'
      },
      {
        id: 'PRD-1003',
        sku: 'FR-SH-003',
        name: 'Champagne Mulberry Silk Blouse',
        category: 'Shirts',
        size: 'S',
        color: 'Champagne',
        price: 118.0,
        stock: 4, // Low stock sample
        image: 'assets/images/shirt-silk.svg'
      },
      {
        id: 'PRD-1004',
        sku: 'FR-SH-004',
        name: 'Atelier Merino Knit Polo',
        category: 'Shirts',
        size: 'M',
        color: 'Olive',
        price: 68.0,
        stock: 19,
        image: 'assets/images/shirt-polo.svg'
      },
      {
        id: 'PRD-1005',
        sku: 'FR-PN-001',
        name: 'Warm Sand Tailored Chinos',
        category: 'Pants',
        size: '32',
        color: 'Warm Beige',
        price: 92.0,
        stock: 14,
        image: 'assets/images/pants-chino.svg'
      },
      {
        id: 'PRD-1006',
        sku: 'FR-PN-002',
        name: 'Onyx Double-Pleated Trousers',
        category: 'Pants',
        size: '34',
        color: 'Black',
        price: 115.0,
        stock: 3, // Low stock sample
        image: 'assets/images/pants-trouser.svg'
      },
      {
        id: 'PRD-1007',
        sku: 'FR-PN-003',
        name: 'Indigo Selvedge Straight Denim',
        category: 'Pants',
        size: '32',
        color: 'Deep Indigo',
        price: 108.0,
        stock: 15,
        image: 'assets/images/pants-denim.svg'
      },
      {
        id: 'PRD-1008',
        sku: 'FR-AC-001',
        name: 'Full-Grain Gold Buckle Belt',
        category: 'Accessories',
        size: 'One Size',
        color: 'Espresso',
        price: 54.0,
        stock: 25,
        image: 'assets/images/acc-belt.svg'
      },
      {
        id: 'PRD-1009',
        sku: 'FR-AC-002',
        name: 'Structured Canvas & Leather Tote',
        category: 'Accessories',
        size: 'One Size',
        color: 'Beige / Chestnut',
        price: 135.0,
        stock: 2, // Low stock sample
        image: 'assets/images/acc-tote.svg'
      },
      {
        id: 'PRD-1010',
        sku: 'FR-AC-003',
        name: 'Gold-Rim Atelier Sunglasses',
        category: 'Accessories',
        size: 'One Size',
        color: 'Obsidian / Gold',
        price: 88.0,
        stock: 11,
        image: 'assets/images/acc-sunglasses.svg'
      },
      {
        id: 'PRD-1011',
        sku: 'FR-AC-004',
        name: 'Brushed Cashmere Gold Scarf',
        category: 'Accessories',
        size: 'One Size',
        color: 'Warm Gold',
        price: 72.0,
        stock: 0, // Out of stock sample for testing POS protection
        image: 'assets/images/acc-scarf.svg'
      }
    ];
  }

  function getDemoCustomers() {
    return [
      {
        id: 'CUS-1001',
        fullName: 'Amaya Fernando',
        phone: '+94 77 412 8830',
        email: 'amaya.fernando@example.com',
        address: '42 Park Street, Colombo 02'
      },
      {
        id: 'CUS-1002',
        fullName: 'Dilantha Jayawardena',
        phone: '+94 71 885 2041',
        email: 'dilantha.j@example.com',
        address: '18 Barnes Place, Colombo 07'
      },
      {
        id: 'CUS-1003',
        fullName: 'Kavindi Wickramasinghe',
        phone: '+94 76 309 1144',
        email: 'kavindi.w@example.com',
        address: '95 Flower Road, Colombo 03'
      },
      {
        id: 'CUS-1004',
        fullName: 'Rohan De Silva',
        phone: '+94 77 920 5567',
        email: 'rohan.ds@example.com',
        address: '7 Horton Place, Colombo 07'
      },
      {
        id: 'CUS-1005',
        fullName: 'Tariq Hassim',
        phone: '+94 75 614 9023',
        email: 'tariq.hassim@example.com',
        address: '214 Galle Road, Mount Lavinia'
      }
    ];
  }

  function getDemoOrders() {
    return [
      {
        id: 'ORD-2026-1001',
        customerId: 'CUS-1001',
        customerName: 'Amaya Fernando',
        customerPhone: '+94 77 412 8830',
        customerEmail: 'amaya.fernando@example.com',
        customerAddress: '42 Park Street, Colombo 02',
        date: daysAgoIso(35, 14, 15),
        items: [
          { productId: 'PRD-1003', sku: 'FR-SH-003', name: 'Champagne Mulberry Silk Blouse', size: 'S', color: 'Champagne', unitPrice: 118.0, quantity: 1, lineTotal: 118.0 },
          { productId: 'PRD-1008', sku: 'FR-AC-001', name: 'Full-Grain Gold Buckle Belt', size: 'One Size', color: 'Espresso', unitPrice: 54.0, quantity: 1, lineTotal: 54.0 }
        ],
        subtotal: 172.0,
        discountType: 'percent',
        discountValue: 10,
        discountAmount: 17.2,
        total: 154.8,
        status: 'Completed'
      },
      {
        id: 'ORD-2026-1002',
        customerId: 'CUS-1002',
        customerName: 'Dilantha Jayawardena',
        customerPhone: '+94 71 885 2041',
        customerEmail: 'dilantha.j@example.com',
        customerAddress: '18 Barnes Place, Colombo 07',
        date: daysAgoIso(18, 16, 40),
        items: [
          { productId: 'PRD-1002', sku: 'FR-SH-002', name: 'Obsidian Classic Oxford Shirt', size: 'L', color: 'Charcoal', unitPrice: 84.0, quantity: 2, lineTotal: 168.0 },
          { productId: 'PRD-1005', sku: 'FR-PN-001', name: 'Warm Sand Tailored Chinos', size: '32', color: 'Warm Beige', unitPrice: 92.0, quantity: 1, lineTotal: 92.0 }
        ],
        subtotal: 260.0,
        discountType: 'fixed',
        discountValue: 20,
        discountAmount: 20.0,
        total: 240.0,
        status: 'Completed'
      },
      {
        id: 'ORD-2026-1003',
        customerId: 'CUS-1003',
        customerName: 'Kavindi Wickramasinghe',
        customerPhone: '+94 76 309 1144',
        customerEmail: 'kavindi.w@example.com',
        customerAddress: '95 Flower Road, Colombo 03',
        date: daysAgoIso(5, 11, 20),
        items: [
          { productId: 'PRD-1009', sku: 'FR-AC-002', name: 'Structured Canvas & Leather Tote', size: 'One Size', color: 'Beige / Chestnut', unitPrice: 135.0, quantity: 1, lineTotal: 135.0 },
          { productId: 'PRD-1010', sku: 'FR-AC-003', name: 'Gold-Rim Atelier Sunglasses', size: 'One Size', color: 'Obsidian / Gold', unitPrice: 88.0, quantity: 1, lineTotal: 88.0 }
        ],
        subtotal: 223.0,
        discountType: 'none',
        discountValue: 0,
        discountAmount: 0,
        total: 223.0,
        status: 'Completed'
      },
      {
        id: 'ORD-2026-1004',
        customerId: 'CUS-1004',
        customerName: 'Rohan De Silva',
        customerPhone: '+94 77 920 5567',
        customerEmail: 'rohan.ds@example.com',
        customerAddress: '7 Horton Place, Colombo 07',
        date: daysAgoIso(3, 15, 5),
        items: [
          { productId: 'PRD-1001', sku: 'FR-SH-001', name: 'Tailored Ivory Linen Shirt', size: 'M', color: 'Ivory', unitPrice: 78.0, quantity: 2, lineTotal: 156.0 },
          { productId: 'PRD-1007', sku: 'FR-PN-003', name: 'Indigo Selvedge Straight Denim', size: '32', color: 'Deep Indigo', unitPrice: 108.0, quantity: 1, lineTotal: 108.0 }
        ],
        subtotal: 264.0,
        discountType: 'percent',
        discountValue: 5,
        discountAmount: 13.2,
        total: 250.8,
        status: 'Completed'
      },
      {
        id: 'ORD-2026-1005',
        customerId: 'CUS-1005',
        customerName: 'Tariq Hassim',
        customerPhone: '+94 75 614 9023',
        customerEmail: 'tariq.hassim@example.com',
        customerAddress: '214 Galle Road, Mount Lavinia',
        date: daysAgoIso(1, 17, 45),
        items: [
          { productId: 'PRD-1004', sku: 'FR-SH-004', name: 'Atelier Merino Knit Polo', size: 'M', color: 'Olive', unitPrice: 68.0, quantity: 2, lineTotal: 136.0 },
          { productId: 'PRD-1006', sku: 'FR-PN-002', name: 'Onyx Double-Pleated Trousers', size: '34', color: 'Black', unitPrice: 115.0, quantity: 1, lineTotal: 115.0 }
        ],
        subtotal: 251.0,
        discountType: 'none',
        discountValue: 0,
        discountAmount: 0,
        total: 251.0,
        status: 'Pending'
      },
      {
        id: 'ORD-2026-1006',
        customerId: 'CUS-1001',
        customerName: 'Amaya Fernando',
        customerPhone: '+94 77 412 8830',
        customerEmail: 'amaya.fernando@example.com',
        customerAddress: '42 Park Street, Colombo 02',
        date: daysAgoIso(0, 10, 15),
        items: [
          { productId: 'PRD-1001', sku: 'FR-SH-001', name: 'Tailored Ivory Linen Shirt', size: 'M', color: 'Ivory', unitPrice: 78.0, quantity: 1, lineTotal: 78.0 },
          { productId: 'PRD-1005', sku: 'FR-PN-001', name: 'Warm Sand Tailored Chinos', size: '32', color: 'Warm Beige', unitPrice: 92.0, quantity: 1, lineTotal: 92.0 }
        ],
        subtotal: 170.0,
        discountType: 'fixed',
        discountValue: 15,
        discountAmount: 15.0,
        total: 155.0,
        status: 'Completed'
      }
    ];
  }

  /**
   * Storage Service
   */
  const Storage = {
    /**
     * Safely read an array collection from LocalStorage.
     * Returns null if key does not exist yet or is malformed.
     */
    readRaw(key) {
      try {
        const raw = global.localStorage.getItem(key);
        if (raw === null) return null;
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : null;
      } catch (err) {
        console.warn(`FashionRack Storage read error for ${key}:`, err);
        return null;
      }
    },

    writeRaw(key, value) {
      try {
        global.localStorage.setItem(key, JSON.stringify(value));
        return true;
      } catch (err) {
        console.error(`FashionRack Storage write error for ${key}:`, err);
        Utils.showToast('Unable to save changes to browser storage (quota or privacy mode).', 'error');
        return false;
      }
    },

    /**
     * Initialize demo records ONLY when storage has never been seeded
     * or when all three data keys are absent/corrupted.
     * Existing user modifications are preserved across page refreshes.
     */
    init() {
      let hasMeta = false;
      try {
        hasMeta = global.localStorage.getItem(STORAGE_KEYS.META) !== null;
      } catch (_) {
        hasMeta = false;
      }

      const existingProducts = this.readRaw(STORAGE_KEYS.PRODUCTS);
      const existingCustomers = this.readRaw(STORAGE_KEYS.CUSTOMERS);
      const existingOrders = this.readRaw(STORAGE_KEYS.ORDERS);

      if (!hasMeta && existingProducts === null && existingCustomers === null && existingOrders === null) {
        this.resetDemoData();
        return;
      }

      // Recover safely if any single key is missing or corrupted
      if (existingProducts === null) this.writeRaw(STORAGE_KEYS.PRODUCTS, getDemoProducts());
      if (existingCustomers === null) this.writeRaw(STORAGE_KEYS.CUSTOMERS, getDemoCustomers());
      if (existingOrders === null) this.writeRaw(STORAGE_KEYS.ORDERS, getDemoOrders());

      if (!hasMeta) {
        try {
          global.localStorage.setItem(
            STORAGE_KEYS.META,
            JSON.stringify({ seededAt: new Date().toISOString(), version: 1 })
          );
        } catch (_) {
          // Ignore meta write failure
        }
      }
    },

    resetDemoData() {
      this.writeRaw(STORAGE_KEYS.PRODUCTS, getDemoProducts());
      this.writeRaw(STORAGE_KEYS.CUSTOMERS, getDemoCustomers());
      this.writeRaw(STORAGE_KEYS.ORDERS, getDemoOrders());
      try {
        global.localStorage.setItem(
          STORAGE_KEYS.META,
          JSON.stringify({ seededAt: new Date().toISOString(), version: 1 })
        );
      } catch (_) {
        // Ignore meta write failure
      }
    },

    getProducts() {
      const list = this.readRaw(STORAGE_KEYS.PRODUCTS);
      return Array.isArray(list) ? list : [];
    },

    saveProducts(products) {
      return this.writeRaw(STORAGE_KEYS.PRODUCTS, products);
    },

    getCustomers() {
      const list = this.readRaw(STORAGE_KEYS.CUSTOMERS);
      return Array.isArray(list) ? list : [];
    },

    saveCustomers(customers) {
      return this.writeRaw(STORAGE_KEYS.CUSTOMERS, customers);
    },

    getOrders() {
      const list = this.readRaw(STORAGE_KEYS.ORDERS);
      return Array.isArray(list) ? list : [];
    },

    saveOrders(orders) {
      return this.writeRaw(STORAGE_KEYS.ORDERS, orders);
    },

    generateId(prefix, existingRecords) {
      const existingIds = new Set((existingRecords || []).map((r) => String(r.id)));
      let maxNum = 1000;
      existingIds.forEach((id) => {
        const match = id.match(/(\d+)$/);
        if (match) {
          const num = parseInt(match[1], 10);
          if (!Number.isNaN(num) && num > maxNum) maxNum = num;
        }
      });

      let nextNum = maxNum + 1;
      let candidate = `${prefix}-${nextNum}`;
      while (existingIds.has(candidate)) {
        nextNum += 1;
        candidate = `${prefix}-${nextNum}`;
      }
      return candidate;
    }
  };

  /**
   * Shared Formatting, Calculation, Validation, and UI Utilities
   */
  let confirmCallback = null;
  let toastTimerCount = 0;

  const Utils = {
    FALLBACK_IMAGE,
    LOW_STOCK_THRESHOLD,

    roundMoney(val) {
      return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
    },

    formatCurrency(amount) {
      const num = Number(amount);
      const safe = Number.isFinite(num) ? num : 0;
      return `$${safe.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })}`;
    },

    formatDateTime(isoString) {
      const d = new Date(isoString);
      if (Number.isNaN(d.getTime())) return 'Invalid date';
      return d.toLocaleString('en-US', {
        year: 'numeric',
        month: 'short',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      });
    },

    formatDateKey(isoString) {
      const d = new Date(isoString);
      if (Number.isNaN(d.getTime())) return '';
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    },

    escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    safeImageSrc(src) {
      const cleaned = String(src || '').trim();
      return cleaned || FALLBACK_IMAGE;
    },

    /**
     * Central discount & order total calculator.
     * Prevents negative values, >100% percentage discounts, and negative totals.
     */
    calculateOrderTotals(items, discountType, discountValueInput) {
      const subtotal = this.roundMoney(
        (items || []).reduce((sum, item) => {
          const price = Math.max(0, Number(item.unitPrice) || 0);
          const qty = Math.max(0, parseInt(item.quantity, 10) || 0);
          return sum + price * qty;
        }, 0)
      );

      const rawDiscount = Number(discountValueInput);
      if (discountValueInput !== '' && discountValueInput !== null && (!Number.isFinite(rawDiscount) || rawDiscount < 0)) {
        return {
          subtotal,
          discountAmount: 0,
          total: subtotal,
          isValid: false,
          error: 'Discount cannot be negative.'
        };
      }

      const discountVal = Number.isFinite(rawDiscount) && rawDiscount > 0 ? rawDiscount : 0;
      let discountAmount = 0;

      if (discountVal === 0 || subtotal === 0) {
        if (discountType === 'percent' && discountVal > 100) {
          return {
            subtotal,
            discountAmount: 0,
            total: subtotal,
            isValid: false,
            error: 'Percentage discount cannot exceed 100%.'
          };
        }
        return {
          subtotal,
          discountAmount: 0,
          total: subtotal,
          isValid: true,
          error: ''
        };
      }

      if (discountType === 'percent') {
        if (discountVal > 100) {
          return {
            subtotal,
            discountAmount: subtotal,
            total: 0,
            isValid: false,
            error: 'Percentage discount cannot exceed 100%.'
          };
        }
        discountAmount = this.roundMoney((subtotal * discountVal) / 100);
      } else if (discountType === 'fixed') {
        if (discountVal > subtotal) {
          return {
            subtotal,
            discountAmount: subtotal,
            total: 0,
            isValid: false,
            error: `Fixed discount cannot exceed subtotal (${this.formatCurrency(subtotal)}).`
          };
        }
        discountAmount = this.roundMoney(discountVal);
      }

      const total = this.roundMoney(Math.max(0, subtotal - discountAmount));
      return {
        subtotal,
        discountAmount,
        total,
        isValid: true,
        error: ''
      };
    },

    getStockBadge(stock) {
      const qty = Number(stock) || 0;
      if (qty <= 0) {
        return '<span class="badge badge-danger">Out of Stock (0)</span>';
      }
      if (qty <= LOW_STOCK_THRESHOLD) {
        return `<span class="badge badge-warn">Low Stock (${qty})</span>`;
      }
      return `<span class="badge badge-success">In Stock (${qty})</span>`;
    },

    getStatusBadge(status) {
      if (status === 'Completed') return '<span class="badge badge-success">Completed</span>';
      if (status === 'Pending') return '<span class="badge badge-warn">Pending</span>';
      if (status === 'Cancelled') return '<span class="badge badge-danger">Cancelled</span>';
      return `<span class="badge badge-neutral">${this.escapeHtml(status)}</span>`;
    },

    showToast(message, type = 'info') {
      const container = document.getElementById('toast-container');
      const announcer = document.getElementById('sr-announcer');
      if (announcer) {
        announcer.textContent = message;
      }
      if (!container) return;

      toastTimerCount += 1;
      const toast = document.createElement('div');
      toast.className = `toast toast-${type}`;
      toast.setAttribute('role', 'status');
      toast.textContent = message;
      container.appendChild(toast);

      setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(8px)';
        toast.style.transition = 'opacity 0.18s ease, transform 0.18s ease';
        setTimeout(() => toast.remove(), 200);
      }, 3600);
    },

    openDialog(dialogId) {
      const dialog = document.getElementById(dialogId);
      if (!dialog) return;
      if (!dialog.open) {
        dialog.showModal();
      }
    },

    closeDialog(dialogId) {
      const dialog = document.getElementById(dialogId);
      if (dialog && dialog.open) {
        dialog.close();
      }
    },

    confirmAction({ title, message, confirmLabel = 'Confirm', danger = true, onConfirm }) {
      const titleEl = document.getElementById('confirm-modal-title');
      const msgEl = document.getElementById('confirm-modal-message');
      const actionBtn = document.getElementById('confirm-modal-action-btn');

      if (titleEl) titleEl.textContent = title;
      if (msgEl) msgEl.textContent = message;
      if (actionBtn) {
        actionBtn.textContent = confirmLabel;
        actionBtn.className = `btn ${danger ? 'btn-danger' : 'btn-primary'}`;
      }

      confirmCallback = onConfirm;
      this.openDialog('confirm-modal');
    },

    initConfirmModal() {
      const actionBtn = document.getElementById('confirm-modal-action-btn');
      if (actionBtn) {
        actionBtn.addEventListener('click', () => {
          const cb = confirmCallback;
          confirmCallback = null;
          this.closeDialog('confirm-modal');
          if (typeof cb === 'function') cb();
        });
      }

      document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.closeDialog(btn.getAttribute('data-close-dialog'));
        });
      });

      // Allow closing modal when clicking directly on the backdrop
      document.querySelectorAll('dialog.modal').forEach((dialog) => {
        dialog.addEventListener('click', (event) => {
          if (event.target === dialog) {
            dialog.close();
          }
        });
      });
    },

    /**
     * Accessible form validation sync (:user-invalid + aria-invalid + aria-describedby)
     */
    initAccessibleFormValidation(form) {
      if (!form) return;

      const linkError = (el, shown) => {
        const errorId = el.dataset.error;
        if (!errorId) return;
        const ids = (el.getAttribute('aria-describedby') || '')
          .split(/\s+/)
          .filter((id) => id && id !== errorId);
        if (shown) ids.push(errorId);
        if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
        else el.removeAttribute('aria-describedby');
      };

      const syncField = (el, forceInvalid = false) => {
        if (!el || !el.matches?.('input, select, textarea')) return;
        if (el.type === 'hidden') return;

        let isUserInvalid = false;
        try {
          isUserInvalid = el.matches(':user-invalid');
        } catch (_) {
          isUserInvalid = !el.validity.valid && el.classList.contains('is-invalid');
        }

        const invalid = forceInvalid ? !el.validity.valid : (isUserInvalid || (el.classList.contains('is-invalid') && !el.validity.valid));
        if (invalid) {
          el.classList.add('is-invalid');
          el.setAttribute('aria-invalid', 'true');
          linkError(el, true);
        } else {
          el.classList.remove('is-invalid');
          el.setAttribute('aria-invalid', 'false');
          linkError(el, false);
        }
      };

      form.querySelectorAll('input, select, textarea').forEach((el) => {
        if (el.type !== 'hidden') el.setAttribute('aria-invalid', 'false');
      });

      form.addEventListener('blur', (e) => syncField(e.target, true), true);
      form.addEventListener('input', (e) => syncField(e.target, false));
      form.addEventListener('change', (e) => syncField(e.target, true), true);
    },

    validateForm(form) {
      let firstInvalid = null;
      const controls = form.querySelectorAll('input, select, textarea');
      controls.forEach((el) => {
        if (el.type === 'hidden') return;
        // Trim whitespace for text inputs before checking validity
        if (typeof el.value === 'string' && el.type !== 'file' && el.tagName !== 'SELECT') {
          el.value = el.value.trim();
        }
        const valid = el.checkValidity();
        if (!valid) {
          el.classList.add('is-invalid');
          el.setAttribute('aria-invalid', 'true');
          if (el.dataset.error) {
            const ids = (el.getAttribute('aria-describedby') || '')
              .split(/\s+/)
              .filter((id) => id && id !== el.dataset.error);
            ids.push(el.dataset.error);
            el.setAttribute('aria-describedby', ids.join(' '));
          }
          if (!firstInvalid) firstInvalid = el;
        } else {
          el.classList.remove('is-invalid');
          el.setAttribute('aria-invalid', 'false');
        }
      });

      if (firstInvalid) {
        firstInvalid.focus();
        return false;
      }
      return true;
    },

    clearFormValidation(form) {
      if (!form) return;
      form.querySelectorAll('input, select, textarea').forEach((el) => {
        if (el.type === 'hidden') return;
        el.setCustomValidity('');
        el.classList.remove('is-invalid');
        el.setAttribute('aria-invalid', 'false');
        if (el.dataset.error) {
          const ids = (el.getAttribute('aria-describedby') || '')
            .split(/\s+/)
            .filter((id) => id && id !== el.dataset.error);
          if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
          else el.removeAttribute('aria-describedby');
        }
      });
    }
  };

  FashionRack.Storage = Storage;
  FashionRack.Utils = Utils;
})(window);
