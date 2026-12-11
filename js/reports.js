/**
 * FashionRack POS — Sales Reports & Analytics Module
 */
(function (global) {
  'use strict';

  const FashionRack = (global.FashionRack = global.FashionRack || {});
  const { Storage, Utils } = FashionRack;

  function getLastNMonthsSeries(completedOrders, months = 6) {
    const byMonth = new Map();
    completedOrders.forEach((o) => {
      const d = new Date(o.date);
      if (Number.isNaN(d.getTime())) return;
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const entry = byMonth.get(key) || { value: 0, count: 0 };
      entry.value = Utils.roundMoney(entry.value + (Number(o.total) || 0));
      entry.count += 1;
      byMonth.set(key, entry);
    });

    const now = new Date();
    const series = [];
    for (let i = months - 1; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short' });
      const stats = byMonth.get(key) || { value: 0, count: 0 };
      series.push({
        key,
        label,
        value: stats.value,
        count: stats.count
      });
    }
    return series;
  }

  function renderCategoryBreakdown(completedOrders, products) {
    const container = document.getElementById('reports-category-breakdown');
    if (!container) return;

    const productMap = new Map(products.map((p) => [p.id, p]));
    const totals = { Shirts: 0, Pants: 0, Accessories: 0 };

    completedOrders.forEach((order) => {
      const orderSub = Number(order.subtotal) || 0;
      const discountRatio = orderSub > 0 ? Math.max(0, (Number(order.total) || 0) / orderSub) : 1;

      (order.items || []).forEach((item) => {
        const cat = productMap.get(item.productId)?.category || 'Accessories';
        const netLine = (Number(item.lineTotal) || 0) * discountRatio;
        totals[cat] = Utils.roundMoney((totals[cat] || 0) + netLine);
      });
    });

    const grandTotal = Object.values(totals).reduce((sum, v) => sum + v, 0);
    if (grandTotal <= 0) {
      container.innerHTML = '<p class="hint-text">No completed sales yet to break down by category.</p>';
      return;
    }

    const categories = ['Shirts', 'Pants', 'Accessories'];
    container.innerHTML = `
      <div class="category-bar-list">
        ${categories
          .map((cat) => {
            const val = totals[cat] || 0;
            const pct = Math.round((val / grandTotal) * 100);
            return `
              <div>
                <div class="category-bar-meta">
                  <span>${cat}</span>
                  <span class="tabular-nums">${Utils.formatCurrency(val)} (${pct}%)</span>
                </div>
                <div class="category-bar-track" aria-hidden="true">
                  <div class="category-bar-fill" style="width:${pct}%"></div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  function render() {
    const orders = Storage.getOrders();
    const products = Storage.getProducts();
    const completed = orders.filter((o) => o.status === 'Completed');

    const totalRevenue = Utils.roundMoney(
      completed.reduce((sum, o) => sum + (Number(o.total) || 0), 0)
    );
    const avgOrder = completed.length > 0 ? Utils.roundMoney(totalRevenue / completed.length) : 0;

    const now = new Date();
    const todayKey = Utils.formatDateKey(now.toISOString());
    const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const dailyOrders = completed.filter((o) => Utils.formatDateKey(o.date) === todayKey);
    const dailyRevenue = Utils.roundMoney(
      dailyOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0)
    );

    const monthlyOrders = completed.filter((o) => Utils.formatDateKey(o.date).startsWith(monthPrefix));
    const monthlyRevenue = Utils.roundMoney(
      monthlyOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0)
    );

    const setEl = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    setEl('rep-total-revenue', Utils.formatCurrency(totalRevenue));
    setEl('rep-completed-orders', String(completed.length));
    setEl('rep-avg-order', `Avg. order: ${Utils.formatCurrency(avgOrder)}`);
    setEl('rep-daily-sales', Utils.formatCurrency(dailyRevenue));
    setEl('rep-daily-count', `${dailyOrders.length} completed orders today`);
    setEl('rep-monthly-sales', Utils.formatCurrency(monthlyRevenue));
    setEl('rep-monthly-count', `${monthlyOrders.length} completed orders this month`);

    if (FashionRack.Dashboard) {
      FashionRack.Dashboard.renderBarChart(
        document.getElementById('reports-daily-chart'),
        FashionRack.Dashboard.getLastNDaysSeries(orders, 7),
        { title: 'Daily completed sales over last 7 days', barClass: 'chart-bar chart-bar-gold' }
      );

      FashionRack.Dashboard.renderBarChart(
        document.getElementById('reports-monthly-chart'),
        getLastNMonthsSeries(completed, 6),
        { title: 'Monthly completed sales over last 6 months', barClass: 'chart-bar' }
      );
    }

    // Best Sellers Table
    const bestBody = document.getElementById('reports-bestsellers-body');
    if (bestBody && FashionRack.Dashboard) {
      const best = FashionRack.Dashboard.getBestSellers(completed, products);
      if (best.length === 0) {
        bestBody.innerHTML = `<tr><td colspan="5" style="text-align:center;color:var(--ink-muted);">No completed product sales recorded yet.</td></tr>`;
      } else {
        bestBody.innerHTML = best
          .slice(0, 8)
          .map(
            (item, idx) => `
            <tr>
              <td data-label="Rank"><span class="rank-pill">${idx + 1}</span></td>
              <td data-label="Product">
                <strong>${Utils.escapeHtml(item.name)}</strong>
                <div class="hint-text"><code>${Utils.escapeHtml(item.sku)}</code></div>
              </td>
              <td data-label="Category"><span class="badge badge-neutral">${Utils.escapeHtml(item.category)}</span></td>
              <td data-label="Units Sold" class="tabular-nums"><strong>${item.units}</strong></td>
              <td data-label="Revenue" class="tabular-nums"><strong>${Utils.formatCurrency(item.revenue)}</strong></td>
            </tr>
          `
          )
          .join('');
      }
    }

    renderCategoryBreakdown(completed, products);

    // Sales History Table
    const historyBody = document.getElementById('reports-history-body');
    if (historyBody) {
      const sorted = [...completed].sort((a, b) => new Date(b.date) - new Date(a.date));
      if (sorted.length === 0) {
        historyBody.innerHTML = `<tr><td colspan="7" style="text-align:center;color:var(--ink-muted);">No completed transactions found.</td></tr>`;
      } else {
        historyBody.innerHTML = sorted
          .map((o) => {
            const units = (o.items || []).reduce((sum, i) => sum + (Number(i.quantity) || 0), 0);
            return `
              <tr>
                <td data-label="Order ID"><code><strong>${Utils.escapeHtml(o.id)}</strong></code></td>
                <td data-label="Date & Time">${Utils.escapeHtml(Utils.formatDateTime(o.date))}</td>
                <td data-label="Customer">${Utils.escapeHtml(o.customerName || 'Walk-in Customer')}</td>
                <td data-label="Items" class="tabular-nums">${units}</td>
                <td data-label="Discount" class="tabular-nums text-gold">-${Utils.formatCurrency(o.discountAmount || 0)}</td>
                <td data-label="Final Total" class="tabular-nums"><strong>${Utils.formatCurrency(o.total)}</strong></td>
                <td data-label="Receipt" class="col-actions">
                  <button type="button" class="btn btn-ghost btn-sm" data-report-receipt="${Utils.escapeHtml(o.id)}">Receipt</button>
                </td>
              </tr>
            `;
          })
          .join('');
      }
    }
  }

  function init() {
    const historyBody = document.getElementById('reports-history-body');
    if (historyBody) {
      historyBody.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-report-receipt]');
        if (!btn) return;
        const id = btn.getAttribute('data-report-receipt');
        if (FashionRack.Orders) FashionRack.Orders.openReceiptModal(id);
      });
    }
  }

  FashionRack.Reports = {
    init,
    render
  };
})(window);
