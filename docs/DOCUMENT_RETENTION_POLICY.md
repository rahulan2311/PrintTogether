# PrintTogether V1 — Document Retention Policy (Stage B)

## Retention Schedule (Configurable)
| Order Status | Default Retention | Action After Cutoff |
| --- | --- | --- |
| `PAID`, `PROCESSING`, `READY_FOR_PICKUP`, `REFUND_PENDING` | **Never deleted** | Protected by both query filter and runtime status double-guard |
| `COLLECTED` | `7 days` (`app.retention.collected-days`) | Soft-mark `deleted_at`, delete file `afterCommit` |
| `CANCELLED` | `3 days` (`app.retention.cancelled-days`) | Soft-mark `deleted_at`, delete file `afterCommit` |
| `AWAITING_PAYMENT` | `24 hours` (`app.retention.unpaid-hours`) | Soft-mark `deleted_at`, delete file `afterCommit` |

## Safety Mechanisms
- **Dry-run default:** `app.retention.dry-run=true` logs eligible and orphan counts without deleting anything.
- **Disabled by default in dev/test:** `app.retention.enabled=false` unless explicitly enabled.
- **Transaction-safe:** `order_documents.deleted_at` is set inside the DB transaction; physical file removal runs in `TransactionSynchronization.afterCommit()` with 2-attempt retry.
- **Orphan detection:** Compares `FileStorageService.listKeys()` against active DB `storage_key` rows.
- **Zero data leaks:** Logs and `audit_logs` record counts only — never storage paths, filenames, or PDF contents.
- **Schedule:** `0 30 3 * * *` (`Asia/Kolkata`).
