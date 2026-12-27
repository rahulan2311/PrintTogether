package com.printtogether.storage;

import com.printtogether.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.io.InputStream;
import java.util.UUID;

/**
 * Wave 4 Stage G: Private S3-compatible object storage adapter (AWS S3 / Cloudflare R2 / MinIO).
 * Activated ONLY when app.storage.provider=s3.
 * Enforces private-bucket-only access (never returns public URLs), UUID storage keys, and
 * fails fast until the AWS SDK v2 / SigV4 signing credentials are provisioned.
 */
@Service
@ConditionalOnProperty(name = "app.storage.provider", havingValue = "s3")
public class S3CompatibleStorageService implements FileStorageService {

    private static final Logger log = LoggerFactory.getLogger(S3CompatibleStorageService.class);

    private final String endpoint;
    private final String bucket;
    private final String region;
    private final String accessKey;
    private final String secretKey;

    public S3CompatibleStorageService(
            @Value("${app.storage.s3.endpoint:}") String endpoint,
            @Value("${app.storage.s3.bucket:}") String bucket,
            @Value("${app.storage.s3.region:ap-south-1}") String region,
            @Value("${app.storage.s3.access-key:}") String accessKey,
            @Value("${app.storage.s3.secret-key:}") String secretKey
    ) {
        this.endpoint = endpoint;
        this.bucket = bucket;
        this.region = region;
        this.accessKey = accessKey;
        this.secretKey = secretKey;
    }

    @Override
    public String store(byte[] content, String extension) {
        ensureConfigured();
        String safeExt = (extension != null && extension.equalsIgnoreCase(".pdf")) ? ".pdf" : ".bin";
        String key = "orders/" + UUID.randomUUID() + safeExt;
        log.warn("S3 adapter requires AWS SDK v2 SigV4 signing dependency before production activation.");
        throw new ApiException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Private S3-compatible storage adapter is configured for key prefix orders/ but awaits AWS SDK v2 setup."
        );
    }

    @Override
    public InputStream load(String storageKey) {
        ensureConfigured();
        throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "S3 storage adapter awaits AWS SDK v2 setup.");
    }

    @Override
    public void delete(String storageKey) {
        ensureConfigured();
        throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "S3 storage adapter awaits AWS SDK v2 setup.");
    }

    @Override
    public boolean isHealthy() {
        return isConfigured();
    }

    @Override
    public String providerName() {
        return "s3";
    }

    private boolean isConfigured() {
        return !endpoint.isBlank() && !bucket.isBlank() && !region.isBlank()
                && !accessKey.isBlank() && !secretKey.isBlank();
    }

    private void ensureConfigured() {
        if (!isConfigured()) {
            throw new ApiException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Private S3 storage credentials/bucket are not configured."
            );
        }
    }
}
