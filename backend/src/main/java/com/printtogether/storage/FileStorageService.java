package com.printtogether.storage;

import java.io.InputStream;
import java.util.List;

/**
 * Private file storage abstraction (Workstream C + Wave 4 Stage G).
 * Dev uses LocalFileStorageService; prod can swap in S3CompatibleStorageService.
 */
public interface FileStorageService {
    /**
     * Stores validated PDF bytes under a server-generated UUID storage key.
     *
     * @return the opaque storage key (never a user-supplied path)
     */
    String store(byte[] content, String extension);

    InputStream load(String storageKey);

    void delete(String storageKey);

    default boolean exists(String storageKey) {
        return true;
    }

    default List<String> listKeys() {
        return List.of();
    }

    default boolean isHealthy() {
        return true;
    }

    default String providerName() {
        return "generic";
    }
}
