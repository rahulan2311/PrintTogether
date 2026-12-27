package com.printtogether.dto;

import java.time.Instant;

/**
 * Document metadata DTO. Intentionally excludes private storageKey / filesystem path.
 */
public record OrderDocumentDto(
        Long id,
        String originalFilename,
        String contentType,
        long sizeBytes,
        int pageCount,
        Instant createdAt
) {
}
