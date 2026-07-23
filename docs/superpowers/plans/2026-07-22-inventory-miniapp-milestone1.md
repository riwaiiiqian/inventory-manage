# Inventory Miniapp Milestone 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a runnable first skeleton for a personal cloud inventory system with isolated trade and home modes.

**Architecture:** Use a lightweight Spring Cloud backend with gateway, auth, and record services. Add a React admin web app for management and visualization, plus a React + Taro miniapp for daily mobile recording. Keep first milestone data in mock APIs and focused UI screens so the full project shape is visible quickly.

**Tech Stack:** Java 17, Spring Boot 3, Spring Cloud 2023, Maven, React, TypeScript, Vite, Taro, ECharts, Docker Compose.

---

## File Structure

- `backend/pom.xml`: Maven parent for Spring Cloud backend modules.
- `backend/gateway-service`: Spring Cloud Gateway entry service.
- `backend/auth-service`: login and user profile service.
- `backend/record-service`: trade, home, and report mock APIs.
- `admin-web`: React + TypeScript management app and dashboard.
- `miniapp-taro`: React + Taro miniapp UI skeleton.
- `deploy/docker-compose.yml`: cloud deployment skeleton.
- `deploy/nginx/default.conf`: API and admin reverse proxy skeleton.
- `docs/superpowers/specs/2026-07-22-inventory-miniapp-design.md`: approved design spec.

## Task 1: Backend Parent And Shared Configuration

**Files:**
- Create: `backend/pom.xml`
- Create: `backend/README.md`

- [ ] **Step 1: Create Maven parent**

Create `backend/pom.xml` with modules `gateway-service`, `auth-service`, and `record-service`. Use Java 17, Spring Boot 3.2.5, and Spring Cloud 2023.0.1.

- [ ] **Step 2: Document backend startup**

Create `backend/README.md` with commands:

```bash
mvn clean package
mvn -pl gateway-service spring-boot:run
mvn -pl auth-service spring-boot:run
mvn -pl record-service spring-boot:run
```

- [ ] **Step 3: Verify parent model**

Run:

```bash
mvn -f backend/pom.xml help:effective-pom -DskipTests
```

Expected: Maven resolves the parent and modules without XML errors.

## Task 2: Gateway Service

**Files:**
- Create: `backend/gateway-service/pom.xml`
- Create: `backend/gateway-service/src/main/java/com/example/inventory/gateway/GatewayApplication.java`
- Create: `backend/gateway-service/src/main/resources/application.yml`

- [ ] **Step 1: Add gateway dependencies**

Use Spring Cloud Gateway and Actuator.

- [ ] **Step 2: Add routes**

Route `/api/auth/**` to `http://localhost:8081`, and `/api/trade/**`, `/api/home/**`, `/api/report/**` to `http://localhost:8082`.

- [ ] **Step 3: Verify startup**

Run:

```bash
mvn -f backend/pom.xml -pl gateway-service spring-boot:run
```

Expected: service starts on port `8080`.

## Task 3: Auth Service

**Files:**
- Create: `backend/auth-service/pom.xml`
- Create: `backend/auth-service/src/main/java/com/example/inventory/auth/AuthApplication.java`
- Create: `backend/auth-service/src/main/java/com/example/inventory/auth/api/AuthController.java`
- Create: `backend/auth-service/src/main/java/com/example/inventory/auth/api/dto/LoginRequest.java`
- Create: `backend/auth-service/src/main/java/com/example/inventory/auth/api/dto/LoginResponse.java`
- Create: `backend/auth-service/src/main/resources/application.yml`

- [ ] **Step 1: Add auth API**

Implement `POST /api/auth/login` with a first-milestone fixed account:

```text
username: owner
password: owner123
```

Return a mock JWT-like token and user profile.

- [ ] **Step 2: Add current user API**

Implement `GET /api/auth/me`, returning the owner profile.

- [ ] **Step 3: Verify auth**

Run:

```bash
curl -X POST http://localhost:8081/api/auth/login -H "Content-Type: application/json" -d "{\"username\":\"owner\",\"password\":\"owner123\"}"
```

Expected: JSON contains `token`, `nickname`, and role `OWNER`.

## Task 4: Record Service Mock Business APIs

**Files:**
- Create: `backend/record-service/pom.xml`
- Create: `backend/record-service/src/main/java/com/example/inventory/record/RecordApplication.java`
- Create: `backend/record-service/src/main/java/com/example/inventory/record/api/TradeController.java`
- Create: `backend/record-service/src/main/java/com/example/inventory/record/api/HomeController.java`
- Create: `backend/record-service/src/main/java/com/example/inventory/record/api/ReportController.java`
- Create: `backend/record-service/src/main/resources/application.yml`

- [ ] **Step 1: Add trade dashboard API**

Implement `GET /api/trade/dashboard` returning cards for inventory value, today sales, low stock, and pending inbound records.

- [ ] **Step 2: Add home dashboard API**

Implement `GET /api/home/dashboard` returning cards for item count, estimated value, expiring soon, and restock reminders.

- [ ] **Step 3: Add report overview API**

Implement `GET /api/report/overview` returning line, bar, pie, and alert mock data for the dashboard.

- [ ] **Step 4: Verify APIs**

Run:

```bash
curl http://localhost:8082/api/trade/dashboard
curl http://localhost:8082/api/home/dashboard
curl http://localhost:8082/api/report/overview
```

Expected: each endpoint returns valid JSON.

## Task 5: Admin Web Skeleton

**Files:**
- Create: `admin-web/package.json`
- Create: `admin-web/index.html`
- Create: `admin-web/src/main.tsx`
- Create: `admin-web/src/App.tsx`
- Create: `admin-web/src/styles.css`
- Create: `admin-web/src/data/mock.ts`

- [ ] **Step 1: Add React Vite project files**

Create a TypeScript React app using Vite scripts: `dev`, `build`, and `preview`.

- [ ] **Step 2: Build admin pages**

Create a login-like header, mode summary cards, trade management section, home management section, and visual dashboard section.

- [ ] **Step 3: Add ECharts dashboard**

Use `echarts-for-react` to render sales/profit trend, inventory ranking, and household distribution.

- [ ] **Step 4: Verify build**

Run:

```bash
cd admin-web
npm install
npm run build
```

Expected: Vite build succeeds and emits `admin-web/dist`.

## Task 6: Miniapp Taro Skeleton

**Files:**
- Create: `miniapp-taro/package.json`
- Create: `miniapp-taro/project.config.json`
- Create: `miniapp-taro/config/index.ts`
- Create: `miniapp-taro/src/app.config.ts`
- Create: `miniapp-taro/src/app.tsx`
- Create: `miniapp-taro/src/app.scss`
- Create: `miniapp-taro/src/pages/index/index.config.ts`
- Create: `miniapp-taro/src/pages/index/index.tsx`
- Create: `miniapp-taro/src/pages/index/index.scss`

- [ ] **Step 1: Add Taro project files**

Create a minimal Taro React app targeting WeChat miniapp builds.

- [ ] **Step 2: Build mode selection and dashboards**

Create a mobile UI with two isolated mode cards, trade dashboard cards, home dashboard cards, recent records, and bottom-tab-like navigation.

- [ ] **Step 3: Apply reference UI style**

Use light gray background, white cards, soft shadows, blue primary actions, compact icons, and rounded mobile card layout.

- [ ] **Step 4: Verify build**

Run:

```bash
cd miniapp-taro
npm install
npm run build:weapp
```

Expected: Taro emits WeChat miniapp build output under `dist`.

## Task 7: Deployment Skeleton

**Files:**
- Create: `deploy/docker-compose.yml`
- Create: `deploy/nginx/default.conf`
- Create: `deploy/README.md`

- [ ] **Step 1: Add Docker Compose**

Create services for MySQL, Redis, gateway, auth, record, admin web, and Nginx.

- [ ] **Step 2: Add Nginx routing**

Route `/api/` to gateway and `/admin/` to admin web.

- [ ] **Step 3: Document cloud deployment**

Document required environment variables, HTTPS certificate placeholder paths, and backup command.

## Self-Review Notes

- Spec coverage: milestone covers backend shell, admin web, miniapp UI, visual dashboard, and deployment skeleton.
- Deferred by design: database persistence, JWT signing, BCrypt password hashing, CRUD forms, and Docker image builds beyond skeleton are for later milestones.
- No Git commit steps are required because GitHub access is currently unavailable and the user asked to ignore Git for now.

