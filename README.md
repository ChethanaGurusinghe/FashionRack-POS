# ELVORA POS — Clothing Store Point of Sale System

A responsive, browser-based Point of Sale (POS) and retail inventory management application designed for a modern clothing boutique (**ELVORA POS**), built with **HTML5, CSS3, Vanilla JavaScript**, and **LocalStorage** persistence.

Developed as an academic coursework project for the **iCET Certified Developer** program (Internet Technology module).

---

## Features

- **Real-Time Dashboard**
  - Live KPI cards calculated directly from stored data: Total Sales Revenue, Total Orders, Total Products, and Total Customers.
  - 7-day completed sales revenue SVG bar chart.
  - Low-stock inventory alerts (`<= 5` units), recent orders table, and best-selling products ranking.
- **Point of Sale (POS) Terminal**
  - Product catalog with category filtering (**Shirts**, **Pants**, **Accessories**) and live search by garment name, SKU, size, or color.
  - Shopping cart with quantity increment/decrement, direct numeric input, and item removal.
  - Stock protection preventing overselling or adding out-of-stock products.
  - Customer selector with **Walk-in Customer** option and inline **+ New Customer** creation modal.
  - Flexible discounts supporting both **Percentage (%)** and **Fixed Amount ($)** with validation preventing negative totals.
  - Checkout generates a unique Order ID, deducts purchased stock, clears the cart, persists the order, and opens a printable receipt.
- **Products Management (Full CRUD)**
  - Create, view details, edit, and delete products with confirmation.
  - Unique SKU validation, price & stock validation, low-stock badges, search, category filter, and stock-level filter.
  - Studio SVG garment illustrations plus custom image URL or local image upload support.
- **Customer Management (Full CRUD)**
  - Create, view profile + purchase history, edit, and delete customers with confirmation.
  - Form validation for full name, phone number, email address, and street address.
- **Orders Management (Full CRUD)**
  - View all orders with search (Order ID / customer) and filtering by status (`Completed`, `Pending`, `Cancelled`) or date.
  - Edit order customer, status, discount, and line-item quantities with full **inventory consistency** (automatically recalculates stock deltas and blocks insufficient stock changes).
  - Delete orders with confirmation and automatic inventory restoration for active orders.
- **Printable Receipt Generation**
  - Branded ELVORA POS receipt (clearly marked as demo store details) with itemized lines, subtotal, discount, final total, and `@media print` stylesheet that prints only the receipt.
- **Sales Reports & Analytics**
  - Total Revenue, Completed Orders, Average Order Value, Daily Sales (Today), and Monthly Sales (This Month).
  - Daily (7-day) and Monthly (6-month) SVG revenue charts, Category Revenue Breakdown, Best-Selling Products table, and Completed Sales History.
- **Persistent LocalStorage**
  - Initializes curated demo data only on first launch when storage is empty; preserves all user changes across page refreshes and handles malformed storage safely. Includes a **Reset Demo Data** action in the sidebar.

---

## Project Structure

```text
ELVORA-POS/
├── index.html
├── README.md
├── css/
│   ├── style.css
│   └── responsive.css
├── js/
│   ├── storage.js
│   ├── products.js
│   ├── customers.js
│   ├── pos.js
│   ├── orders.js
│   ├── dashboard.js
│   ├── reports.js
│   └── app.js
└── assets/
    ├── icons/
    │   └── logo.svg
    └── images/
        ├── acc-belt.svg
        ├── acc-scarf.svg
        ├── acc-sunglasses.svg
        ├── acc-tote.svg
        ├── pants-chino.svg
        ├── pants-denim.svg
        ├── pants-trouser.svg
        ├── placeholder-garment.svg
        ├── shirt-linen.svg
        ├── shirt-oxford.svg
        ├── shirt-polo.svg
        └── shirt-silk.svg
```

---

## Running Locally

### Option 1: Open Directly in Browser
1. Download or clone the project folder.
2. Double-click `index.html` to open it in Chrome, Edge, Firefox, or Safari.
   - All scripts and local SVG assets work directly over `file://` as well as `http://`.

### Option 2: Run with a Local Development Server (Recommended)
- **VS Code Live Server:** Open the project folder in VS Code and click **Go Live** on `index.html`.
- **Node.js:**
  ```bash
  npx serve .
  ```
- **Python:**
  ```bash
  python -m http.server 8000
  ```
  Then visit `http://localhost:8000`.

---

## Uploading to GitHub

1. Create a new empty repository on GitHub (e.g., `elvora-pos`).
2. Open a terminal in the project root folder and run:
   ```bash
   git init
   git add .
   git commit -m "Initial commit: ELVORA POS clothing store system"
   git branch -M main
   git remote add origin https://github.com/<your-username>/elvora-pos.git
   git push -u origin main
   ```

---

## Deploying with GitHub Pages

1. Open your repository on GitHub.
2. Navigate to **Settings** > **Pages**.
3. Under **Build and deployment**:
   - **Source:** Select **Deploy from a branch**.
   - **Branch:** Select `main` and folder `/ (root)`, then click **Save**.
4. Wait 1–2 minutes for GitHub Actions to publish the site.
5. Your live ELVORA POS site will be available at:
   `https://<your-username>.github.io/elvora-pos/`

---

## Tech Stack Constraints Met

- HTML5 (Semantic landmarks, native `<dialog>` modals, accessible labels & validation)
- CSS3 (Custom properties, Flexbox, CSS Grid, responsive breakpoints, `@media print` receipt stylesheet)
- Vanilla JavaScript (Modular IIFE architecture with zero frameworks or external libraries)
- Browser `localStorage` persistence
