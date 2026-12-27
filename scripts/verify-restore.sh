#!/usr/bin/env bash
set -euo pipefail

# Restores a backup into an ISOLATED verification database.
# NEVER run this against the active production database.
BACKUP_FILE="${1:?Usage: verify-restore.sh <backup.sql.gz>}"
VERIFY_DB="printtogether_restore_verify"

: "${DB_HOST:?DB_HOST required}"
: "${DB_PORT:=3306}"
: "${DB_ROOT_USERNAME:?DB_ROOT_USERNAME required}"
: "${DB_ROOT_PASSWORD:?DB_ROOT_PASSWORD required}"

sha256sum -c "${BACKUP_FILE}.sha256"

MYSQL_PWD="${DB_ROOT_PASSWORD}" mysql -h "${DB_HOST}" -P "${DB_PORT}" -u "${DB_ROOT_USERNAME}" \
  -e "DROP DATABASE IF EXISTS \`${VERIFY_DB}\`; CREATE DATABASE \`${VERIFY_DB}\`;"

gunzip -c "${BACKUP_FILE}" | MYSQL_PWD="${DB_ROOT_PASSWORD}" mysql \
  -h "${DB_HOST}" -P "${DB_PORT}" -u "${DB_ROOT_USERNAME}" "${VERIFY_DB}"

MYSQL_PWD="${DB_ROOT_PASSWORD}" mysql -h "${DB_HOST}" -P "${DB_PORT}" -u "${DB_ROOT_USERNAME}" \
  -e "SELECT table_name, table_rows FROM information_schema.tables WHERE table_schema='${VERIFY_DB}' ORDER BY table_name;"

MYSQL_PWD="${DB_ROOT_PASSWORD}" mysql -h "${DB_HOST}" -P "${DB_PORT}" -u "${DB_ROOT_USERNAME}" \
  -e "DROP DATABASE IF EXISTS \`${VERIFY_DB}\`;"

echo "Isolated restore verification PASSED."
