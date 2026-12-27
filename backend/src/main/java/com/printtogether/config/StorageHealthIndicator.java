package com.printtogether.config;

import com.printtogether.storage.FileStorageService;
import org.springframework.boot.actuate.health.Health;
import org.springframework.boot.actuate.health.HealthIndicator;
import org.springframework.stereotype.Component;

/**
 * Wave 4 Stage H: Safe Actuator health indicator for private PDF storage.
 * Exposes only UP/DOWN and provider name — never filesystem paths or credentials.
 */
@Component("privateStorage")
public class StorageHealthIndicator implements HealthIndicator {

    private final FileStorageService fileStorageService;

    public StorageHealthIndicator(FileStorageService fileStorageService) {
        this.fileStorageService = fileStorageService;
    }

    @Override
    public Health health() {
        boolean healthy = fileStorageService.isHealthy();
        return (healthy ? Health.up() : Health.down())
                .withDetail("provider", fileStorageService.providerName())
                .build();
    }
}
