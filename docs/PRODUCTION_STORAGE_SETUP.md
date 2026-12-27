# PrintTogether V1 — Production Private Storage Setup (Stage G)

**Status:** `IMPLEMENTED — EXTERNAL ACCOUNT SETUP REQUIRED`

## Architecture
- `FileStorageService` abstracts private storage (`store`, `load`, `delete`, `exists`, `listKeys`, `isHealthy`, `providerName`).
- **Dev/Local (`app.storage.provider=local`):** `LocalFileStorageService` stores files outside any webroot using UUID keys and strict path-traversal guards.
- **Production (`app.storage.provider=s3`):** `S3CompatibleStorageService` targets a **private** S3-compatible bucket (Cloudflare R2, AWS S3 Mumbai `ap-south-1`, or Backblaze B2) with server-side downloads only and **no public PDF URLs**.

## Required Setup Before Enabling `s3`
1. Create a private bucket with **Block All Public Access** enabled and server-side encryption (AES-256).
2. Add the AWS SDK v2 S3 dependency (`software.amazon.awssdk:s3`) and wire SigV4 `PutObject`, `GetObject`, `DeleteObject`, `ListObjectsV2` calls inside `S3CompatibleStorageService`.
3. Provision scoped IAM credentials (`GetObject`, `PutObject`, `DeleteObject`, `ListBucket` on `orders/*` prefix only).
4. Set environment variables:
   ```env
   STORAGE_PROVIDER=s3
   STORAGE_S3_ENDPOINT=https://<account>.r2.cloudflarestorage.com
   STORAGE_S3_BUCKET=printtogether-private-pdfs
   STORAGE_S3_REGION=ap-south-1
   STORAGE_S3_ACCESS_KEY=<secret>
   STORAGE_S3_SECRET_KEY=<secret>
   ```
5. Enable bucket lifecycle rules matching [DOCUMENT_RETENTION_POLICY.md](DOCUMENT_RETENTION_POLICY.md).
