# Deployment

This directory contains the first cloud deployment skeleton.

## Services

- MySQL for persistent data.
- Redis for future cache and token support.
- Gateway service on `8080`.
- Auth service on `8081`.
- Record service on `8082`.
- Admin web behind Nginx at `/admin/`.

## Environment

Create a `.env` file in this directory before production deployment:

```bash
MYSQL_ROOT_PASSWORD=change_me
MYSQL_DATABASE=inventory_manage
MYSQL_USER=inventory
MYSQL_PASSWORD=change_me
```

## Start

```bash
docker compose up -d
```

The service images are placeholders for the first milestone. Build and tag backend/admin images before using this compose file on a server.

## Backup

Example daily backup command:

```bash
docker exec inventory-mysql mysqldump -uroot -p"$MYSQL_ROOT_PASSWORD" inventory_manage > backup-$(date +%F).sql
```

