package com.printtogether.storage;

/**
 * Result of validating an uploaded PDF before persisting it to private storage.
 */
public record ValidatedPdf(
        String originalFilename,
        String contentType,
        long sizeBytes,
        int pageCount,
        byte[] content
) {
}
