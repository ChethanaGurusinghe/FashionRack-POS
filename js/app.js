/**
 * ELVORA POS — Application Controller, Router & Responsive Shell
 */
(function (global) {
  'use strict';

  const FashionRack = (global.FashionRack = global.FashionRack || {});
  const { Storage, Utils } = FashionRack;

  const VIEW_META = {
    dashboard: { title: 'Dashboard', breadcrumb: 'Dashboard' },
    pos: { title: 'Point of Sale', breadcrumb: 'Point of Sale' },
    products: { title: 'Products Inventory', breadcrumb: 'Products' },
    customers: { title: 'Customer Directory', breadcrumb: 'Customers' },
    orders: { title: 'Orders Management', breadcrumb: 'Orders' },
    reports: { title: 'Sales Reports', breadcrumb: 'Reports' }
  };

  let activeView = 'dashboard';

  function getElements() {
    return {
      appShell: document.getElementById('app-shell'),
      sidebar: document.getElementById('sidebar'),
      backdrop: document.getElementById('sidebar-backdrop'),
      mobileMenuBtn: document.getElementById('mobile-menu-btn'),
      sidebarCloseBtn: document.getElementById('sidebar-close-btn'),
      sidebarCollapseBtn: document.getElementById('sidebar-collapse-btn'),
      resetDemoBtn: document.getElementById('reset-demo-btn'),
      quickPosBtn: document.getElementById('topbar-quick-pos'),
      navButtons: document.querySelectorAll('.nav-item[data-view]'),
      mainHeading: document.getElementById('main-heading'),
      breadcrumbCurrent: document.getElementById('breadcrumb-current'),
      sections: document.querySelectorAll('.view-section')
    };
  }

  function openMobileDrawer() {
    const { appShell, backdrop, mobileMenuBtn } = getElements();
    if (!appShell) return;
    appShell.classList.add('is-mobile-nav-open');
    if (backdrop) backdrop.hidden = false;
    if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', 'true');
  }

  function closeMobileDrawer() {
    const { appShell, backdrop, mobileMenuBtn } = getElements();
    if (!appShell) return;
    appShell.classList.remove('is-mobile-nav-open');
    if (backdrop) backdrop.hidden = true;
    if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', 'false');
  }

  function navigateTo(viewName, updateHash = true) {
    const target = VIEW_META[viewName] ? viewName : 'dashboard';
    activeView = target;

    const { navButtons, sections, mainHeading, breadcrumbCurrent, quickPosBtn } = getElements();

    sections.forEach((sec) => {
      const isMatch = sec.id === `view-${target}`;
      sec.hidden = !isMatch;
      sec.classList.toggle('is-active', isMatch);
    });

    navButtons.forEach((btn) => {
      const isMatch = btn.getAttribute('data-view') === target;
      btn.classList.toggle('is-active', isMatch);
      if (isMatch) btn.setAttribute('aria-current', 'page');
      else btn.removeAttribute('aria-current');
    });

    const meta = VIEW_META[target];
    if (mainHeading) mainHeading.textContent = meta.title;
    if (breadcrumbCurrent) breadcrumbCurrent.textContent = meta.breadcrumb;
    document.title = `${meta.title} | ELVORA POS`;

    if (quickPosBtn) {
      quickPosBtn.hidden = target === 'pos';
    }

    if (updateHash && global.location.hash !== `#${target}`) {
      try {
        global.history.replaceState(null, '', `#${target}`);
      } catch (_) {
        // Ignore history restrictions on restricted origins
      }
    }

    closeMobileDrawer();
    refreshAllViews();
  }

  function refreshAllViews() {
    if (FashionRack.Products) FashionRack.Products.render();
    if (FashionRack.Customers) FashionRack.Customers.render();
    if (FashionRack.POS) FashionRack.POS.render();
    if (FashionRack.Orders) FashionRack.Orders.render();
    if (FashionRack.Dashboard) FashionRack.Dashboard.render();
    if (FashionRack.Reports) FashionRack.Reports.render();
  }

  function toggleDesktopCollapse() {
    const { appShell, sidebarCollapseBtn } = getElements();
    if (!appShell) return;
    const collapsed = appShell.classList.toggle('is-sidebar-collapsed');
    if (sidebarCollapseBtn) {
      sidebarCollapseBtn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      sidebarCollapseBtn.setAttribute('aria-label', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
    }
  }

  function handleResetDemoData() {
    Utils.confirmAction({
      title: 'Reset Demo Data',
      message: 'This will restore the initial sample products, customers, and orders in LocalStorage. Any custom edits will be replaced.',
      confirmLabel: 'Reset Data',
      danger: true,
      onConfirm: () => {
        Storage.resetDemoData();
        if (FashionRack.POS) {
          // Reload fresh state cleanly
          location.reload();
        } else {
          refreshAllViews();
        }
      }
    });
  }

  function init() {
    // 1. Initialize LocalStorage (seeds demo records only when empty)
    Storage.init();

    // 2. Initialize Modal & Utility Listeners
    Utils.initConfirmModal();

    // 3. Initialize Modules
    if (FashionRack.Products) FashionRack.Products.init();
    if (FashionRack.Customers) FashionRack.Customers.init();
    if (FashionRack.POS) FashionRack.POS.init();
    if (FashionRack.Orders) FashionRack.Orders.init();
    if (FashionRack.Dashboard) FashionRack.Dashboard.init();
    if (FashionRack.Reports) FashionRack.Reports.init();

    const el = getElements();

    // Navigation buttons
    el.navButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        navigateTo(btn.getAttribute('data-view'));
      });
    });

    // Brand link & inline cross-view buttons
    document.querySelectorAll('[data-nav-link], [data-goto-view]').forEach((trigger) => {
      trigger.addEventListener('click', (e) => {
        e.preventDefault();
        const target = trigger.getAttribute('data-nav-link') || trigger.getAttribute('data-goto-view');
        if (target) navigateTo(target);
      });
    });

    if (el.quickPosBtn) {
      el.quickPosBtn.addEventListener('click', () => navigateTo('pos'));
    }

    // Mobile drawer controls
    if (el.mobileMenuBtn) {
      el.mobileMenuBtn.addEventListener('click', openMobileDrawer);
    }
    if (el.sidebarCloseBtn) {
      el.sidebarCloseBtn.addEventListener('click', closeMobileDrawer);
    }
    if (el.backdrop) {
      el.backdrop.addEventListener('click', closeMobileDrawer);
    }
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMobileDrawer();
    });

    if (el.sidebarCollapseBtn) {
      el.sidebarCollapseBtn.addEventListener('click', toggleDesktopCollapse);
    }

    if (el.resetDemoBtn) {
      el.resetDemoBtn.addEventListener('click', handleResetDemoData);
    }

    // Hash routing support
    const initialHash = global.location.hash.replace('#', '').toLowerCase();
    navigateTo(VIEW_META[initialHash] ? initialHash : 'dashboard', false);

    global.addEventListener('hashchange', () => {
      const nextHash = global.location.hash.replace('#', '').toLowerCase();
      if (VIEW_META[nextHash] && nextHash !== activeView) {
        navigateTo(nextHash, false);
      }
    });
  }

  FashionRack.App = {
    init,
    navigateTo,
    refreshAllViews
  };

  document.addEventListener('DOMContentLoaded', init);
})(window);
