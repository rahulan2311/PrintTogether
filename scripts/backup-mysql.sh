#!/usr/bin/env bash
set -euo pipefail

BACKUP_DIR="${BACKUP_DIR:-/var/backups/printtogether}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date -u +%Y%m%d_%H%M%S)"
OUT_FILE="${BACKUP_DIR}/printtogether_${TIMESTAMP}.sql.gz"

: "${DB_HOST:?DB_HOST required}"
: "${DB_PORT:=3306}"
: "${DB_NAME:?DB_NAME required}"
: "${DB_USERNAME:?DB_USERNAME required}"
: "${DB_PASSWORD:?DB_PASSWORD required}"

mkdir -p "${BACKUP_DIR}"
umask 077

MYSQL_PWD="${DB_PASSWORD}" mysqldump \
  --single-transaction --routines --triggers \
  -h "${DB_HOST}" -P "${DB_PORT}" -u "${DB_USERNAME}" "${DB_NAME}" \
  | gzip -9 > "${OUT_FILE}"

sha256sum "${OUT_FILE}" > "${OUT_FILE}.sha256"

# Optional GPG encryption when BACKUP_GPG_RECIPIENT is configured
if [[ -n "${BACKUP_GPG_RECIPIENT:-}" ]]; then
  gpg --yes --batch --encrypt --recipient "${BACKUP_GPG_RECIPIENT}" "${OUT_FILE}"
  rm -f "${OUT_FILE}"
fi

find "${BACKUP_DIR}" -name "printtogether_*.sql.gz*" -mtime +"${RETENTION_DAYS}" -delete
echo "Backup complete: $(basename "${OUT_FILE}")"
