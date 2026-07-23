# Personal Inventory Miniapp Design

## Goal

Build a personal cloud-based inventory and record system with two fully isolated modes:

- Trade mode: for items that may be bought and sold.
- Home mode: for household item quantity, value, location, and reminder records.

The system includes a React + Taro miniapp for daily entry, a React admin web app for data management, and a visual dashboard for summaries. The backend uses Java, Spring Boot, and a lightweight Spring Cloud architecture.

## Product Scope

This is a personal tool, not an enterprise ERP. The first version should make recording fast, keep the two modes clearly separated, and provide useful summary views.

In scope:

- Login for a small number of users.
- Independent trade and home modes.
- Inventory, purchase, sale, and stock records for trade mode.
- Household item, location, category, value, expiry, and reminder records for home mode.
- Admin data management.
- Visual dashboard for trend, value, warning, and summary data.
- Cloud deployment with Docker Compose.

Out of scope for the first version:

- Complex enterprise permissions.
- Multi-tenant SaaS behavior.
- Full accounting, invoices, or tax workflows.
- Multi-warehouse transfer workflows.
- Shared product library between trade and home modes.

## Architecture

Backend services:

- `gateway-service`: API entry, routing, CORS, and JWT validation.
- `auth-service`: login, user management, roles, and token issuing.
- `record-service`: core business service with isolated `trade` and `home` modules.

The report APIs start inside `record-service`. They can be split into a separate `report-service` later if the data volume or reporting logic grows.

Frontend apps:

- `miniapp-taro`: React + Taro miniapp for mobile daily use.
- `admin-web`: React admin app for management pages and the visual dashboard.

Infrastructure:

- MySQL for primary data.
- Redis as an optional cache and token support service.
- Nginx for HTTPS, static web hosting, and reverse proxy.
- Docker Compose for personal cloud deployment.

## Data Isolation

Trade and home mode data must stay fully isolated.

- They use separate menu entries and user flows.
- They use separate database tables.
- They use separate API paths: `/api/trade/**` and `/api/home/**`.
- There is no product-to-home-item conversion in the first version.
- The only combined view is the summary dashboard, which may show high-level values from both modes.

All user data is scoped by `owner_id` or `user_id`. A small group of accounts can share the same personal space.

## Miniapp UX

The miniapp follows the provided inventory-management reference image:

- Light gray page background.
- White compact cards.
- Soft shadows.
- Blue primary action.
- Rounded cards and icon buttons.
- Bottom tab navigation.
- Dashboard-first mobile experience.

Miniapp pages:

- Mode select: entry cards for Trade Records and Home Items.
- Trade home: inventory value, today's sales, low-stock count, pending inbound count, and recent purchase/sale records.
- Trade inventory: searchable product list, stock warning tags, quick inbound and outbound actions.
- Purchase records: create purchase records with supplier, product, quantity, cost, amount, and note.
- Sale records: create sale records with customer, product, quantity, sale price, cost, amount, and profit.
- Home dashboard: total item count, total estimated value, expiring soon count, restock reminder count, and recent updates.
- Home items: filter by category and location, edit quantity, price, purchase date, expiry date, image, and notes.
- Reminders: low stock, expiry, maintenance, restock, and custom reminders.
- Profile: account info, sync status, backup entry, and future theme settings.

Bottom tabs:

- Trade mode: Home, Inventory, Purchase/Sale, Reports, Profile.
- Home mode: Home, Items, Reminders, Reports, Profile.

## Admin Web UX

The admin web app focuses on management efficiency and visualization.

Pages:

- Login.
- Workspace dashboard with trade and home summary cards.
- Trade product management.
- Purchase order management.
- Sale order management.
- Trade stock record management.
- Supplier and customer management.
- Home item management.
- Home category and location management.
- Reminder management.
- Visual dashboard.
- Small-account user management.

The normal admin UI should stay clean and work-focused. The dashboard can use a darker, more data-screen style while still sharing the same blue accent.

## Visual Dashboard

Dashboard metrics:

- Trade inventory value.
- Sales amount for the last 30 days.
- Profit for the last 30 days.
- Household estimated value.
- Low-stock trade products.
- Expiring or restock-needed home items.

Charts:

- Sales and profit trend line chart.
- Trade inventory value ranking.
- Household category distribution.
- Household location distribution.
- Recent purchase, sale, and household stock records.

Summary cards:

- This month's profit.
- Money currently held in trade inventory.
- Household items that are nearly used up.
- Household items that will expire soon.

`admin-web` should use ECharts for the dashboard. The miniapp should start with cards and lightweight summaries rather than complex charts.

## Data Model

Trade tables:

- `trade_product`: name, category, unit, image, cost price, suggested sale price, current stock, warning stock, status.
- `trade_supplier`: name, contact, phone, note.
- `trade_customer`: name, phone, note.
- `trade_purchase_order`: order number, supplier, total amount, date, note.
- `trade_purchase_item`: purchase order, product, quantity, unit price, subtotal.
- `trade_sale_order`: order number, customer, total amount, total cost, profit, date, note.
- `trade_sale_item`: sale order, product, quantity, sale price, cost price, subtotal, profit.
- `trade_stock_record`: stock change type, related document, before quantity, change quantity, after quantity.

Home tables:

- `home_item`: name, category, location, quantity, unit, unit price, estimated value, purchase date, expiry date, image, note.
- `home_category`: name, sort order, status.
- `home_location`: name, sort order, status.
- `home_stock_record`: item, change type, before quantity, change quantity, after quantity, note.
- `home_reminder`: item, reminder type, remind date, status, note.

System tables:

- `sys_user`: username, password hash, nickname, role, status.
- `sys_role`: role code and name. Initial roles are `OWNER` and `MEMBER`.
- `sys_login_log`: user, time, IP, user agent, result.

## API Design

Authentication:

- `POST /api/auth/login`
- `POST /api/auth/logout`
- `GET /api/auth/me`

Trade:

- `GET /api/trade/dashboard`
- `GET /api/trade/products`
- `POST /api/trade/products`
- `PUT /api/trade/products/{id}`
- `DELETE /api/trade/products/{id}`
- `POST /api/trade/purchases`
- `GET /api/trade/purchases`
- `POST /api/trade/sales`
- `GET /api/trade/sales`
- `GET /api/trade/stock-records`

Home:

- `GET /api/home/dashboard`
- `GET /api/home/items`
- `POST /api/home/items`
- `PUT /api/home/items/{id}`
- `DELETE /api/home/items/{id}`
- `GET /api/home/categories`
- `POST /api/home/categories`
- `GET /api/home/locations`
- `POST /api/home/locations`
- `GET /api/home/reminders`
- `POST /api/home/reminders`

Reports:

- `GET /api/report/overview`
- `GET /api/report/trends`
- `GET /api/report/trade-ranking`
- `GET /api/report/home-distribution`

## Business Rules

- Creating a purchase order increases trade product stock and writes a trade stock record.
- Creating a sale order decreases trade product stock and writes a trade stock record.
- Sale profit is calculated from sale price minus product cost price at the time of sale.
- A sale with insufficient stock is rejected in the first version.
- Editing household item quantity writes a home stock record.
- Low-stock reminders are generated from current stock and warning stock.
- Expiry reminders are generated from expiry date and a configurable reminder window.
- Important custom reminders may be stored in `home_reminder`.

## Deployment

The target deployment is a personal cloud server.

Docker Compose services:

- `mysql`
- `redis`
- `gateway-service`
- `auth-service`
- `record-service`
- `admin-web`
- `nginx`

Nginx routing:

- `/api/**` proxies to `gateway-service`.
- `/admin/**` serves `admin-web`.
- The miniapp calls the same HTTPS API domain.

Security:

- JWT authentication.
- BCrypt password hashing.
- HTTPS for admin and API traffic.
- Owner and member roles only in the first version.

Backup:

- Daily MySQL dump.
- Keep the latest 7 to 30 backups.
- Store backup scripts in the deployment directory.

## Testing Strategy

Backend:

- Unit tests for stock changes, sale profit, reminders, and dashboard aggregation.
- Integration tests for purchase and sale creation.
- API tests for authentication and main CRUD endpoints.

Frontend:

- Component tests for key cards, lists, and forms where practical.
- Manual browser verification for admin dashboard and data management pages.
- Miniapp build verification for Taro.

## First Implementation Milestone

Milestone 1 should deliver a runnable skeleton:

- Git repository initialized.
- Backend multi-module Spring Cloud project scaffold.
- Admin React project scaffold.
- Taro React miniapp scaffold.
- Shared UI style tokens inspired by the reference image.
- Login mock or basic auth flow.
- Trade and home dashboard mock data screens.
- Docker Compose skeleton for local/cloud deployment.

