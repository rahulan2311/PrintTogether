# PrintTogether V1 — Backup & Restore Guide (Stage H)

## Scripts Created
- [scripts/backup-mysql.ps1](../scripts/backup-mysql.ps1) — Windows local Docker backup (`mysqldump --single-transaction`) with SHA-256 checksum and 14-day retention.
- [scripts/backup-mysql.sh](../scripts/backup-mysql.sh) — Linux cron backup with gzip compression, SHA-256 checksum, optional GPG encryption (`BACKUP_GPG_RECIPIENT`), and 14-day retention.
- [scripts/verify-restore.sh](../scripts/verify-restore.sh) — Restores into an **isolated** database (`printtogether_restore_verify`), verifies checksum & table row counts, then drops only the temporary verification database.

## Rules
- Never overwrite the active database during restore drills.
- Store encrypted off-site copies in a private bucket separate from application PDFs.
- Run a monthly isolated restore test before declaring backups reliable.
