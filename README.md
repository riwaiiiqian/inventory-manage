# Personal Inventory Manage

个人云端双模式进销存/家庭物品记录系统。

## Modes

- 买卖记录：商品、采购、销售、库存、利润、低库存提醒。
- 家庭物品：物品数量、位置、价格、保质期、补货和维保提醒。

两种模式在页面、接口和数据表上完全隔离，只在可视化总览里做高层汇总。

## Structure

- `backend/`: Java + Spring Boot + Spring Cloud backend.
- `admin-web/`: React admin management app and visualization dashboard.
- `miniapp-taro/`: React + Taro miniapp.
- `deploy/`: Docker Compose and Nginx deployment skeleton.
- `docs/superpowers/specs/`: design spec.
- `docs/superpowers/plans/`: implementation plan.

## Current Milestone

Milestone 1 creates a runnable project skeleton with mock APIs and UI screens.

## Miniapp First

这个项目以小程序为主，后台只是数据管理和可视化大屏。

从根目录启动浏览器预览：

```bash
npm run dev
```

浏览器打开：

```text
http://localhost:10086
```

如果要用微信开发者工具，则运行：

```bash
npm run dev:weapp
```

然后用微信开发者工具打开：

```text
E:\ai project\inventory-manage\miniapp-taro
```

微信开发者工具会读取 `miniapp-taro/project.config.json`，小程序构建产物在 `miniapp-taro/dist`。

## Backend

Maven is expected at either `mvn` on PATH or a local Maven install.

```bash
mvn -f backend/pom.xml clean package
mvn -f backend/pom.xml -pl auth-service spring-boot:run
mvn -f backend/pom.xml -pl record-service spring-boot:run
mvn -f backend/pom.xml -pl gateway-service spring-boot:run
```

Default first-milestone account:

```text
owner / owner123
```

## Admin Web

后台是 PC 管理端和可视化大屏，不是小程序主界面。

```bash
npm run dev:admin
```

Open `http://localhost:5173`.

## Miniapp

```bash
npm run build:miniapp
```

Open the generated `dist` folder in WeChat DevTools.
