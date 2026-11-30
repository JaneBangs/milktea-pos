# Leaf Lane Milktea POS

A lightweight point-of-sale (POS) web app built for a small milk tea shop. It runs entirely in the browser as a single HTML page and stores its data in a hosted Supabase (PostgreSQL) database.

## Features

- **Sales screen:** photo or color item tiles grouped by category, item sizes (variants), cart, saved discounts, cash and GCash checkout with change calculation, and dining options.
- **Orders:** save unpaid orders, edit them, then pay or cancel.
- **Receipts:** recent receipts grouped by day, with refunds.
- **Shifts:** starting cash, cash in and out, expected cash, and closing a shift.
- **Items:** add, edit and hide menu items; categories, colors, photos, SKU and barcode; recipes attached to each item.
- **Inventory:** ingredients, suppliers, stock purchases, purchase orders, stock valuation, stock history and low-stock alerts. Stock is deducted automatically when an order is saved.
- **Costing:** cost per cup calculated from recipes and the latest ingredient prices.
- **Expenses:** record, edit and filter business expenses by category and payment method.
- **Reports:** sales summary by date range and time of day, comparison with the previous period, charts, sales by hour, top items, CSV export, a profit and loss summary, and business health indicators.
- **History import:** import daily sales summaries and receipt history from a previous POS system.

## Technology

| Part | Technology |
|---|---|
| Front end | A single `index.html` (HTML, CSS, vanilla JavaScript). No framework, no build step. |
| Hosting | GitHub Pages |
| Database, login and file storage | [Supabase](https://supabase.com) (PostgreSQL, Auth, Storage) |
| Database client | Supabase JavaScript client v2, loaded from the jsDelivr CDN |

## Security model

- **Login:** the app requires an email and password. Public sign-ups are disabled.
- **Access control:** Row Level Security (RLS) and database permissions control access to application data. Access is intended for authenticated users, subject to the policies and permissions configured in Supabase.
- **Insert-only records:** some records, such as stock history and cash movements, can't be edited or deleted from the app.
- **Key in the page:** `index.html` contains only the Supabase project URL and **publishable** key, which are designed to be public. Access is enforced by the database policies above.
- **Secret keys:** service-role or secret keys are never stored in this repository.

## Deployment

The site is served directly from this repository by GitHub Pages.

1. Prepare the updated `index.html` and confirm it is the intended version.
2. In this repository on GitHub, choose **Add file → Upload files**, upload `index.html` to the repository root, and commit.
3. Wait one or two minutes for GitHub Pages to publish the change.
4. Open the site and hard refresh (Ctrl + Shift + R), then log in and check the changed screens.

Database changes are applied separately in the Supabase dashboard (SQL Editor). They are not part of the GitHub Pages deployment.

## Repository contents

| File | Purpose |
|---|---|
| `index.html` | The complete application |
| `README.md` | This file |
