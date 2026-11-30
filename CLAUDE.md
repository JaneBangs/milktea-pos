# CLAUDE.md: Leaf Lane Milktea POS (handoff for Claude Code)

Read this first. It supersedes `POS_PROJECT_NOTES.md`.

## Who and what
- Owner runs a small milk tea shop (Leaf Lane Milktea, Davao, Philippines; currency PHP, shown as ₱). Beginner developer, **limited/free Claude credits**.
- App: a Loyverse-style POS. Single file `index.html` (HTML + CSS + vanilla JS, about 840 lines, about 83 KB), hosted on GitHub Pages (repo `milktea-pos`), backed by Supabase (free tier). Supabase JS v2 loaded from jsDelivr. No build step, no framework, no localStorage.
- The owner replaces `index.html` on GitHub by hand (Upload files, Commit, hard refresh). Database changes are SQL scripts the owner pastes into the Supabase SQL Editor.

## Working rules (the owner's standing preferences)
1. Make ONLY the requested change. No extra features, no redesign, no unrelated cleanup.
2. After every change: return the complete updated `index.html`, list the exact functions/HTML sections changed, and say whether any SQL/database change was made.
3. Prefer the smallest clean change. Reuse existing functions and data; do not add a second source of truth or extra queries.
4. Never add SQL unless required. If needed, put it in a separate numbered file (`pos_update_N_name.sql`), make it safe to re-run (`if not exists`), never drop, truncate, or recreate tables with data.
5. Verify before handing back: extract the `<script>` block and run `node --check`, and test pure logic with small stubs. There is no test suite.
6. Do not touch sales, COGS, inventory, P&L, or Business Health logic unless the task says so.
7. Keep the existing look (brown accent `#8b5e3c`, `.card`, `.row`, `.tabs`, `.stats`, `.pri` buttons, soft yellow `#fff4d6` notices).

## Deployment and security
- Publishable Supabase key and project URL are in `index.html` (safe by design). **Never** put the `service_role`/secret key in the repo.
- Security is Row Level Security on every table (policy "logged in users only", role `authenticated`). Sign-ups are disabled; one owner account logs in with email and password.
- Several tables are deliberately insert-only (see grants below). Do not widen grants without being asked.

## index.html map
Globals: `db` (supabase client), `$` (getElementById), `P` (peso, commas, 2 decimals), `N` (number with commas), `esc` (HTML escape), `num` (parseFloat or 0), `day(d)` (local `YYYY-MM-DD`), `show(view)` (switches views), `[hidden]{display:none!important}` CSS rule.
Layout: header with ☰ menu opening a slide-out `#drawer` (Sales, Orders, Receipts, Shift, Expenses, Report, Items, Inventory, Log out). Views are `<div id=...>` toggled by `show()`: `sell`, `orders`, `receipts`, `shift`, `expenses`, `report`, `items`, `inv`.
Main functions by area:
- Sales screen: `renderTabs` (category page tabs at bottom), `renderGrid` (photo/color tiles, variants grouped by item name), `tap`, `pick`, `totals`, `renderCart`, `persist` (save/charge; deducts stock via `adjustStock`), saved discounts (`loadDiscounts`, `discSel`).
- Orders/Receipts/Shift: `loadOrders`, `openOrder`, `loadReceipts`, `drawReceipts`, `loadShift`.
- Items: `loadItems`, `renderItems`, `openEditor`, `drawF` (recipe in item form), photo upload to Storage bucket `item-photos`, category manager (`loadCats`, `drawCats`, `allCats`).
- Inventory (`#inv`, tabs Stock / Buy stock / Purchase orders / Recipes / Valuation / Suppliers / History): `loadInv`, `renderInv`, `wireEdit` (shared ingredient/supplier save), `buyView`, `receivePO`, `poView`, `valView`, `recipeView`, `recalcCosts`, `usage`, `adjustStock`, `cupCost`, `use`.
- Expenses: `EXP_CATS`, `PAY_METHODS`, `xOpen`, `loadExp`.
- Report: `fetchSales`, `calc`, `hcalc`, `addc`, `fetchHist`, `fetchExp`, `plCalc`, `calcHealth`, `loadReport`, `drawReport`, `drawPL`, `drawHealth`, `drawBW`, `drawOX`, `chart`, history import (`parseCSV`, `parseDay`, `hPreview`).
Report state object `last`: `rows, hist, from, to, cur, prev, days, pl, plPrev, opexByCat, health, tbl`.
- `last.cur`/`last.prev`: `{gross, refunds, disc, net, cost, orders, profit}` (live sales plus imported history).
- `last.pl` / `last.plPrev`: `{net_sales, cogs, gross_profit, operating_expenses, net_profit}`; `last.pl.partial` is true when a time-of-day filter is on.
- `last.health`: `{gross_margin, cogs_pct, opex_pct, net_margin, avg_daily_sales}`.
- `last.tbl`: per-bucket rows `{k, label, c}` (Days/Weeks/Months).
Order inside `drawReport`: `drawPL(); drawHealth(); drawOX();` run first, then `last.tbl` is built, then `drawBW()` fills the placeholder that `drawHealth()` left.

## Database (Supabase Postgres). Run order and files
`pos_setup.sql`, `pos_update_1.sql`, `pos_update_2_inventory.sql`, `pos_update_3_recipes.sql`, `pos_update_5_item_form.sql` (there is no update 4), `pos_update_6_photos.sql`, `pos_update_7_shifts.sql`, `pos_update_8_purchase_orders.sql`, `pos_update_9_discounts.sql`, `pos_update_10_history.sql`, `pos_update_11_categories_colors.sql`, `pos_update_12_expenses.sql`.
**Known state problem:** the owner's live database was found missing update 8 (`purchases.status`, `expected_on`, `received_at`), so `loadInv()` fails (`column purchases.status does not exist`). The fix is the re-runnable migration: `alter table public.purchases add column if not exists status text not null default 'received' check (status in ('ordered','received','cancelled')), add column if not exists expected_on date, add column if not exists received_at timestamptz;` then `update public.purchases set received_at = created_at where received_at is null and status = 'received';` and `grant update on public.purchases to authenticated;`. Confirm the owner ran it before debugging inventory.

Tables (all RLS on):
- `items`: id, name, size, category (text), price (nullable = ask at sale), cogs, active, description, sold_by ('each'|'weight'), sku, barcode, image_url, color, created_at.
- `sales`: id, created_at, subtotal, discount, total, payment_type (nullable), cash_received, change_given, voided, created_by, status ('open'|'paid'), paid_at, dining_option, customer_name. Revenue counts by `paid_at`; refunds are `voided = true`.
- `sale_items`: id, sale_id, item_id, item_name, size, qty (numeric), unit_price, unit_cogs. Lines can be deleted only while the sale is `open`. `unit_cogs` is the COGS used in reports.
- `suppliers`, `ingredients` (unit g/ml/pcs, pack_size, pack_price, supplier_id, low_stock, active, brew_g_per_l), `recipe_lines` (item_id, ingredient_id, qty per cup), `purchases` (+ status, expected_on, received_at), `purchase_lines`, `stock_moves` (insert-only ledger, `delta` + or -), view `ingredient_stock` (sum of delta, security_invoker).
- `shifts`, `cash_moves`, `discounts` (kind 'percent'|'amount'), `categories` (name pk, for empty categories), `history_days` (day pk, gross, refunds, discounts, net, cost; imported Loyverse daily totals), `expenses` (expense_date, name, category, amount, payment_method, vendor, reference_no, notes).
- Storage bucket `item-photos` (public read, authenticated write).
Deliberate grant limits: `stock_moves`, `purchases`/`purchase_lines`, `cash_moves`, `shifts` (no delete), `history_days` (no delete) cannot be deleted from the app.

## Update 17: historical receipt line corrections (DONE in production, 2026-11-30)
- **Status:** `pos_update_17_history_corrections_r3.sql` (SHA-256 `C3EE2D520F42CE03DBB0D56233C07CE31E77E0C7E52D2AEABAE1693D6EC6AC3E`) ran successfully **exactly once** on production project **`tixkedgvdzritdqnwpsw`**. Committed 2026-11-30 14:01:47.645969 UTC as `postgres`. **Do not run it again.** Earlier revisions (r1, r2) and verification r1–r4 are superseded; keep every file as is.
- **What changed:**
  - receipt 1-1958, row 21 (Lemon Iced Tea 16oz): qty 35 → 1, price 1 → 35, estimated line COGS 332.85 → 9.51;
  - receipt 1-1972: row 35 (Matcha) price and line total 79 → 89; row 36 (Okinawa) 89 → 79.
  - Receipt totals are unchanged (35 and 168).
- **Audit:** 7 records in table `history_sale_line_corrections`, one batch `1216fbae-542b-4d25-be45-c1be262edada`. The table is insert-only (triggers block update, delete and truncate); RLS is on, and logged-in users can only read it.
- **Verification:** every AFTER check in `pos_update_17_verification_r5.sql` (SHA-256 `6C0DAE57…6E6FF`) passed. The live POS comparison (V7c, report for 2026-10-01 to 2026-10-31, All day) also passed.
- **Effect:**
  - The official cards, P&L and Business Health are unchanged.
  - Estimated historical COGS for October 2026 went from ₱1,680.85 to **₱1,357.51**, and estimated gross profit from ₱3,882.15 to ₱4,205.49.
  - Top items now show Lemon Iced Tea 16oz 6 / 4 / ₱140, Matcha 16oz ₱712 and Okinawa 16oz ₱790.
- **No app changes:** no application code was changed, nothing was uploaded to GitHub, and nothing was deployed (live build `index.html` SHA-256 `7572CDA5…E38FB`, unchanged).
- **Evidence (read-only, do not modify):**
  - `backups\u17_PGLITE_TEST\`: isolated test, PASS WITH LIMITATIONS.
  - `backups\u17_BEFORE_2026-11-17\`, `backups\u17_PRECHECK_2026-11-30_STOPPED\`, `backups\u17_BEFORE_2026-11-30_REBASELINE\`, `backups\u17_BEFORE_2026-11-30_R5\`, `backups\u17_BEFORE_2026-11-30_FINAL\`: BEFORE evidence.
  - `backups\u17_AFTER_2026-11-30\`: AFTER evidence. Start with `AFTER_results.md`.

## Business rules already decided
- Weights in grams, liquids in ml, packaging in pieces; recipes use the ingredient's own unit. Tea is entered in ml of brewed tea and converted with `brew_g_per_l` (owner's ratio is 30 g per 1.5 L = 20 g per 1000 ml).
- Cost per cup is computed from recipes and the **most recent** purchase price; `recalcCosts()` writes it to `items.cogs`. Items without recipes keep a typed cost.
- Stock is deducted when an order is saved (open or paid). Editing an open order adjusts only the difference; cancelling an open order returns stock; refunding a paid sale does not.
- Net sales = gross - refunds - discounts. COGS comes from `sale_items.unit_cogs` plus `history_days.cost`. Gross profit = net sales - COGS. Net profit = gross profit - operating expenses.
- **Operating expenses exclude the categories "Ingredients / Raw Materials" and "Packaging"** (`INV_EXP_CATS`), so inventory purchases are never counted twice; Equipment counts as an operating expense.
- With a time-of-day filter, imported history and operating expenses are excluded and the P&L is flagged partial.
- Numbers display with thousands commas; CSV exports stay plain numbers.

## Done so far
Sales screen with photo tiles and variants; checkout (cash/GCash); unpaid orders with times; receipts and refunds; shifts and cash management; Items (add, edit, delete/hide, categories, colors, photos, recipe in the form); inventory (ingredients, suppliers, buy stock, purchase orders, valuation, recipes, history, low-stock alerts); automatic stock subtraction and cost per cup; saved discounts; Report (date range, comparison cards, area chart, CSV, hourly sales, top items, import of Loyverse daily history); Expenses tab (E1); P&L section (E2.1, E2.2); operating expense breakdown (E2.3); Business Health: margins, COGS %, OpEx %, net margin, average daily net sales, missing-expense warning, best/lowest sales period (E3.1 to E3.5); fix for the double-click Save error in `wireEdit`.

## Not built yet (owner's wishlist, in rough priority)
1. Rest of the Business Health spec: average daily expenses, expense-to-sales as its own labeled KPI (`opex_pct` already exists), explicit This Month vs Previous Month table for sales, COGS, expenses, gross profit, net profit.
2. E4 Events/bazaars: events table, tag sales to an event on the sales screen, link expenses to events, event profit (for example Kadayawan).
3. E5 Cash flow: beginning cash + sales collected - expenses paid - inventory purchases = ending cash.
4. Expense breakdown as % of sales per category; modifiers on a single drink; item search box; printable receipts; batch production for tea and pearls; CSV import for ingredients; staff logins with employee filters; customers and loyalty; emailed low-stock alerts; offline mode.
Known limits: refunds are attributed to the shift where the sale was paid; Loyverse item-level history is not imported (the `item-sales-summary` files are per-period totals with inconsistent item names).
