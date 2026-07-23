# Inventory Backend

Lightweight Spring Cloud backend for the personal inventory app.

## Modules

- `gateway-service`: API gateway on port `8080`.
- `auth-service`: authentication mock service on port `8081`.
- `record-service`: trade, home, and report APIs on port `8082`.

## Commands

```bash
mvn clean package
mvn -pl gateway-service spring-boot:run
mvn -pl auth-service spring-boot:run
mvn -pl record-service spring-boot:run
```

First milestone login:

```text
username: owner
password: owner123
```

