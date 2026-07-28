# Personal Inventory Next Release Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver a usable personal inventory miniapp with separate trading and home-item ledgers, stock operations, and visual summaries.

**Architecture:** Keep trading and home inventory as separate API modules, service models, and UI routes. Trading operations share products and stock movements; home items never enter those tables or dashboard totals. Taro remains the miniapp client and Spring Boot provides REST APIs, with durable storage introduced before release.

**Tech Stack:** Taro + React, Java 8, Spring Boot, Spring Cloud-compatible service boundaries, Maven, MySQL, JUnit.

---

## File Map

- `miniapp-taro/src/pages/index/index.tsx`: current dashboard and quick purchase entry.
- `miniapp-taro/src/pages/index/purchase-utils.js`: pure purchase request helpers.
- `backend/record-service/src/main/java/com/example/inventory/record/api/TradeController.java`: trading REST endpoints.
- `backend/record-service/src/main/java/com/example/inventory/record/trade/`: purchase, product, and stock domain classes.
- `backend/record-service/src/test/java/com/example/inventory/record/trade/`: trading service tests.
- `miniapp-taro/src/pages/trade/`: new trading pages.
- `miniapp-taro/src/pages/home/`: new, isolated home-item pages.
- `backend/record-service/src/main/java/com/example/inventory/record/home/`: home-item API and domain classes.

### Task 1: Stabilize Purchase Inbound

**Files:**
- Modify: `miniapp-taro/src/pages/index/purchase-utils.js`
- Modify: `miniapp-taro/src/pages/index/index.tsx`
- Test: `miniapp-taro/scripts/purchase-utils.test.cjs`

- [ ] Add a failing test for local API fallback and a readable request-domain failure message.
- [ ] Run `node miniapp-taro/scripts/purchase-utils.test.cjs` and confirm it fails before the helper exists.
- [ ] Add `getTradeApiBases()` and `describeTradeRequestError()` to the utility module.
- [ ] Route the dashboard and purchase POST calls through the fallback API bases.
- [ ] Run `node miniapp-taro/scripts/purchase-utils.test.cjs` and `npm --prefix miniapp-taro run build:weapp`.
- [ ] Commit with `fix: improve purchase inbound request errors`.

### Task 2: Trading Inventory List and Purchase History

**Files:**
- Create: `miniapp-taro/src/pages/trade/inventory.tsx`
- Create: `miniapp-taro/src/pages/trade/history.tsx`
- Modify: `miniapp-taro/src/app.config.ts`
- Modify: `backend/record-service/src/main/java/com/example/inventory/record/api/TradeController.java`
- Test: `backend/record-service/src/test/java/com/example/inventory/record/trade/PurchaseServiceTest.java`

- [ ] Add a failing service test that verifies products are returned with current stock and latest purchase data.
- [ ] Add `GET /api/trade/products` sorting by latest inbound time and `GET /api/trade/purchases` pagination parameters.
- [ ] Create the inventory page with product name, model, stock quantity, cost price, and stock value.
- [ ] Create the purchase history page with product, model, quantity, unit cost, total amount, supplier, and time.
- [ ] Link dashboard "view" actions to both pages.
- [ ] Run the focused Maven test and `npm --prefix miniapp-taro run build:weapp`.
- [ ] Commit with `feat: add trading inventory and purchase history`.

### Task 3: Sales Outbound and Profit Summary

**Files:**
- Create: `backend/record-service/src/main/java/com/example/inventory/record/trade/SaleRequest.java`
- Create: `backend/record-service/src/main/java/com/example/inventory/record/trade/SaleRecord.java`
- Modify: `backend/record-service/src/main/java/com/example/inventory/record/trade/PurchaseService.java`
- Modify: `backend/record-service/src/main/java/com/example/inventory/record/api/TradeController.java`
- Create: `miniapp-taro/src/pages/trade/sale.tsx`
- Test: `backend/record-service/src/test/java/com/example/inventory/record/trade/PurchaseServiceTest.java`

- [ ] Add a failing test for a sale that reduces stock and records cost, sale amount, and gross profit.
- [ ] Add validation that rejects outbound quantity above current stock.
- [ ] Add `POST /api/trade/sales` and `GET /api/trade/sales`.
- [ ] Add a sales form using existing products, quantity, sale unit price, customer note, and auto-calculated sale total.
- [ ] Update the trading dashboard with today's sales and cumulative gross profit.
- [ ] Run Maven tests and the WeChat build.
- [ ] Commit with `feat: add sales outbound and profit tracking`.

### Task 4: Independent Home-Item Ledger

**Files:**
- Create: `backend/record-service/src/main/java/com/example/inventory/record/home/HomeItem.java`
- Create: `backend/record-service/src/main/java/com/example/inventory/record/home/HomeItemService.java`
- Create: `backend/record-service/src/main/java/com/example/inventory/record/api/HomeItemController.java`
- Create: `miniapp-taro/src/pages/home/list.tsx`
- Create: `miniapp-taro/src/pages/home/editor.tsx`
- Test: `backend/record-service/src/test/java/com/example/inventory/record/home/HomeItemServiceTest.java`

- [ ] Add a failing test for creating a home item with category, location, quantity, unit price, and reminder date.
- [ ] Add home-item create, update, delete, and list endpoints under `/api/home/items`.
- [ ] Build a list page grouped by category and location, with search and low-quantity indicators.
- [ ] Build an editor for item name, category, location, quantity, unit price, purchase date, reminder date, and note.
- [ ] Keep home-item totals out of all `/api/trade/*` responses.
- [ ] Run focused Java tests and the WeChat build.
- [ ] Commit with `feat: add independent home item ledger`.

### Task 5: Separate Visual Dashboards

**Files:**
- Modify: `backend/record-service/src/main/java/com/example/inventory/record/api/TradeController.java`
- Create: `backend/record-service/src/main/java/com/example/inventory/record/api/HomeDashboardController.java`
- Create: `miniapp-taro/src/pages/report/index.tsx`
- Modify: `miniapp-taro/src/pages/index/index.tsx`
- Test: `backend/record-service/src/test/java/com/example/inventory/record/api/TradeDashboardTest.java`

- [ ] Add failing tests for trade summary totals and home-item total value being returned by separate APIs.
- [ ] Add trade trends for purchase amount, sales amount, gross profit, and stock value.
- [ ] Add home-item summaries for total item count, estimated value, category distribution, and expiring reminders.
- [ ] Render each mode as a separate report tab; never aggregate their values together.
- [ ] Run focused tests and both `build:h5` and `build:weapp`.
- [ ] Commit with `feat: add separate trade and home dashboards`.

### Task 6: Durable Storage and Release Readiness

**Files:**
- Modify: `backend/record-service/pom.xml`
- Create: `backend/record-service/src/main/resources/application-mysql.yml`
- Create: `backend/record-service/src/main/resources/db/migration/`
- Modify: all trading and home services to use repositories rather than in-memory lists.
- Modify: `README.md`

- [ ] Add a failing repository integration test proving inbound and outbound records survive a service restart.
- [ ] Add MySQL schema migrations for products, stock movements, purchases, sales, and home items.
- [ ] Replace in-memory collections with repository-backed services while preserving the existing REST response shapes.
- [ ] Document local database setup, backend startup, H5 preview, and WeChat developer-tool settings.
- [ ] Run `mvn -f backend/pom.xml test`, `npm --prefix miniapp-taro run build:h5`, and `npm --prefix miniapp-taro run build:weapp`.
- [ ] Commit with `feat: persist personal inventory data`.

## Coverage Check

- Purchase, inventory, sales, stock, and profit are covered by Tasks 1-3.
- Home items are isolated in Task 4.
- Separate analytics and the requested data dashboard are covered by Task 5.
- Data durability and release verification are covered by Task 6.
