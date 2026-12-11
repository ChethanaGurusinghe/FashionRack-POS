/**
 * FashionRack POS — Dashboard Analytics & Shared SVG Bar Chart Renderer
 */
(function (global) {
  'use strict';

  const FashionRack = (global.FashionRack = global.FashionRack || {});
  const { Storage, Utils } = FashionRack;

  /**
   * Reusable accessible SVG bar chart renderer used by Dashboard and Reports.
   * @param {HTMLElement} container
   * @param {{ label: string, value: number, count?: number }[]} points
   * @param {object} options
   */
  function renderBarChart(container, points, options = {}) {
    if (!container) return;
    const { title = 'Sales chart', barClass = 'chart-bar' } = options;

    const width = 560;
    const height = 220;
    const padLeft = 52;
    const padRight = 16;
    const padTop = 26;
    const padBottom = 34;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const maxVal = Math.max(10, ...points.map((p) => p.value));
    const niceMax = Math.ceil(maxVal / 50) * 50;
    const stepCount = 4;

    const gridLines = [];
    for (let i = 0; i <= stepCount; i += 1) {
      const ratio = i / stepCount;
      const y = padTop + plotH - ratio * plotH;
      const tickVal = Math.round(niceMax * ratio);
      gridLines.push(`
        <line x1="${padLeft}" y1="${y}" x2="${width - padRight}" y2="${y}" class="chart-grid-line"/>
        <text x="${padLeft - 8}" y="${y + 4}" text-anchor="end" class="chart-axis-text">$${tickVal}</text>
      `);
    }

    const slotW = plotW / Math.max(1, points.length);
    const barW = Math.min(44, slotW * 0.56);

    const bars = points
      .map((pt, idx) => {
        const barH = pt.value > 0 ? Math.max(4, (pt.value / niceMax) * plotH) : 0;
        const x = padLeft + idx * slotW + (slotW - barW) / 2;
        const y = padTop + plotH - barH;
        const labelX = padLeft + idx * slotW + slotW / 2;
        const valueLabel = pt.value > 0 ? `$${Math.round(pt.value)}` : '$0';

        return `
          <g>
            <title>${Utils.escapeHtml(pt.label)}: ${Utils.formatCurrency(pt.value)}${pt.count !== undefined ? ` (${pt.count} orders)` : ''}</title>
            <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="6" class="${barClass}"></rect>
            <text x="${labelX}" y="${Math.max(14, y - 6)}" text-anchor="middle" class="chart-value-text">${valueLabel}</text>
            <text x="${labelX}" y="${height - 10}" text-anchor="middle" class="chart-axis-text">${Utils.escapeHtml(pt.label)}</text>
          </g>
        `;
      })
      .join('');

    container.innerHTML = `
      <svg class="svg-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="${Utils.escapeHtml(title)}">
        <title>${Utils.escapeHtml(title)}</title>
        ${gridLines.join('')}
        <line x1="${padLeft}" y1="${padTop + plotH}" x2="${width - padRight}" y2="${padTop + plotH}" stroke="#CFC4B0"/>
        ${bars}
      </svg>
    `;
  }

  function getLastNDaysSeries(orders, days = 7) {
    const completed = orders.filter((o) => o.status === 'Completed');
    const byDate = new Map();

    completed.forEach((o) => {
      const key = Utils.formatDateKey(o.date);
      if (!key) return;
      const entry = byDate.get(key) || { value: 0, count: 0 };
      entry.value = Utils.roundMoney(entry.value + (Number(o.total) || 0));
      entry.count += 1;
      byDate.set(key, entry);
    });

    const series = [];
    for (let i = days - 1; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = Utils.formatDateKey(d.toISOString());
      const shortLabel = d.toLocaleDateString('en-US', { weekday: 'short' });
      const stats = byDate.get(key) || { value: 0, count: 0 };
      series.push({
        key,
        label: shortLabel,
        value: stats.value,
        count: stats.count
      });
    }
    return series;
  }

  function getBestSellers(orders, products) {
    const productMap = new Map(products.map((p) => [p.id, p]));
    const totals = new Map();

    orders
      .filter((o) => o.status !== 'Cancelled')
      .forEach((o) => {
        (o.items || []).forEach((item) => {
          const current = totals.get(item.productId) || {
            productId: item.productId,
            name: item.name,
            sku: item.sku,
            category: productMap.get(item.productId)?.category || 'Apparel',
            image: productMap.get(item.productId)?.image || Utils.FALLBACK_IMAGE,
            units: 0,
            revenue: 0
          };
          current.units += Number(item.quantity) || 0;
          current.revenue = Utils.roundMoney(current.revenue + (Number(item.lineTotal) || 0));
          totals.set(item.productId, current);
        });
      });

    return Array.from(totals.values()).sort((a, b) => b.units - a.units || b.revenue - a.revenue);
  }

  function render() {
    const products = Storage.getProducts();
    const customers = Storage.getCustomers();
    const orders = Storage.getOrders();

    const completedOrders = orders.filter((o) => o.status === 'Completed');
    const totalRevenue = Utils.roundMoney(
      completedOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0)
    );
    const todayKey = Utils.formatDateKey(new Date().toISOString());
    const todayOrdersCount = orders.filter((o) => Utils.formatDateKey(o.date) === todayKey).length;
    const totalUnits = products.reduce((sum, p) => sum + (Number(p.stock) || 0), 0);

    // KPI Cards
    const revEl = document.getElementById('kpi-revenue');
    const revSubEl = document.getElementById('kpi-revenue-sub');
    const ordEl = document.getElementById('kpi-orders');
    const ordSubEl = document.getElementById('kpi-orders-sub');
    const prodEl = document.getElementById('kpi-products');
    const prodSubEl = document.getElementById('kpi-products-sub');
    const custEl = document.getElementById('kpi-customers');

    if (revEl) revEl.textContent = Utils.formatCurrency(totalRevenue);
    if (revSubEl) revSubEl.textContent = `From ${completedOrders.length} completed orders`;
    if (ordEl) ordEl.textContent = String(orders.length);
    if (ordSubEl) ordSubEl.textContent = `${todayOrdersCount} placed today`;
    if (prodEl) prodEl.textContent = String(products.length);
    if (prodSubEl) prodSubEl.textContent = `${totalUnits} total units in stock`;
    if (custEl) custEl.textContent = String(customers.length);

    // 7-Day Sales Overview Chart
    const chartEl = document.getElementById('dashboard-sales-chart');
    renderBarChart(chartEl, getLastNDaysSeries(orders, 7), {
      title: 'Completed sales revenue over the last 7 days',
      barClass: 'chart-bar chart-bar-gold'
    });

    // Low Stock Alerts
    const lowStockEl = document.getElementById('dashboard-low-stock');
    if (lowStockEl) {
      const lowItems = products
        .filter((p) => Number(p.stock) <= Utils.LOW_STOCK_THRESHOLD)
        .sort((a, b) => Number(a.stock) - Number(b.stock));

      if (lowItems.length === 0) {
        lowStockEl.innerHTML = `<p class="hint-text">All products are comfortably stocked above ${Utils.LOW_STOCK_THRESHOLD} units.</p>`;
      } else {
        lowStockEl.innerHTML = `
          <div class="stack-list">
            ${lowItems
              .slice(0, 6)
              .map(
                (p) => `
              <div class="stack-list-item">
                <div class="stack-item-left">
                  <img src="${Utils.escapeHtml(Utils.safeImageSrc(p.image))}" alt="" class="thumb-sm" width="42" height="36" onerror="this.onerror=null;this.src='${Utils.FALLBACK_IMAGE}'">
                  <div style="min-inline-size:0;">
                    <div class="stack-item-title">${Utils.escapeHtml(p.name)}</div>
                    <div class="stack-item-meta">${Utils.escapeHtml(p.sku)} &bull; ${Utils.escapeHtml(p.category)}</div>
                  </div>
                </div>
                ${Utils.getStockBadge(p.stock)}
              </div>
            `
              )
              .join('')}
          </div>
        `;
      }
    }

    // Recent Orders
    const recentEl = document.getElementById('dashboard-recent-orders');
    if (recentEl) {
      const recent = [...orders]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5);

      if (recent.length === 0) {
        recentEl.innerHTML = `<div class="panel-body"><p class="hint-text">No orders yet. Process a sale in Point of Sale.</p></div>`;
      } else {
        recentEl.innerHTML = `
          <table class="data-table">
            <caption class="visually-hidden">Recent orders</caption>
            <thead>
              <tr>
                <th scope="col">Order ID</th>
                <th scope="col">Customer</th>
                <th scope="col">Total</th>
                <th scope="col">Status</th>
                <th scope="col" class="col-actions">Receipt</th>
              </tr>
            </thead>
            <tbody>
              ${recent
                .map(
                  (o) => `
                <tr>
                  <td data-label="Order ID"><code>${Utils.escapeHtml(o.id)}</code></td>
                  <td data-label="Customer">${Utils.escapeHtml(o.customerName || 'Walk-in')}</td>
                  <td data-label="Total" class="tabular-nums"><strong>${Utils.formatCurrency(o.total)}</strong></td>
                  <td data-label="Status">${Utils.getStatusBadge(o.status)}</td>
                  <td data-label="Receipt" class="col-actions">
                    <button type="button" class="btn btn-ghost btn-sm" data-dash-receipt="${Utils.escapeHtml(o.id)}">View</button>
                  </td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        `;
      }
    }

    // Best Selling Products
    const bestEl = document.getElementById('dashboard-best-sellers');
    if (bestEl) {
      const best = getBestSellers(orders, products).slice(0, 5);
      if (best.length === 0) {
        bestEl.innerHTML = `<p class="hint-text">No sales data yet to rank products.</p>`;
      } else {
        bestEl.innerHTML = `
          <div class="stack-list">
            ${best
              .map(
                (item, idx) => `
              <div class="stack-list-item">
                <div class="stack-item-left">
                  <span class="rank-pill">${idx + 1}</span>
                  <div style="min-inline-size:0;">
                    <div class="stack-item-title">${Utils.escapeHtml(item.name)}</div>
                    <div class="stack-item-meta">${item.units} units sold &bull; ${Utils.escapeHtml(item.category)}</div>
                  </div>
                </div>
                <strong class="tabular-nums">${Utils.formatCurrency(item.revenue)}</strong>
              </div>
            `
              )
              .join('')}
          </div>
        `;
      }
    }
  }

  function init() {
    const recentEl = document.getElementById('dashboard-recent-orders');
    if (recentEl) {
      recentEl.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-dash-receipt]');
        if (!btn) return;
        const id = btn.getAttribute('data-dash-receipt');
        if (FashionRack.Orders) FashionRack.Orders.openReceiptModal(id);
      });
    }
  }

  FashionRack.Dashboard = {
    init,
    render,
    renderBarChart,
    getLastNDaysSeries,
    getBestSellers
  };
})(window);
