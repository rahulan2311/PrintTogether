package com.printtogether.storage;

import com.printtogether.exception.ApiException;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.encryption.AccessPermission;
import org.apache.pdfbox.pdmodel.encryption.StandardProtectionPolicy;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PdfStorageAndValidationTest {

    @TempDir
    Path tempDir;

    private byte[] createPdfWithPages(int pages) throws Exception {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            for (int i = 0; i < pages; i++) {
                doc.addPage(new PDPage());
            }
            doc.save(out);
            return out.toByteArray();
        }
    }

    private byte[] createEncryptedPdf() throws Exception {
        try (PDDocument doc = new PDDocument(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            doc.addPage(new PDPage());
            AccessPermission ap = new AccessPermission();
            StandardProtectionPolicy policy = new StandardProtectionPolicy("owner123", "user123", ap);
            policy.setEncryptionKeyLength(128);
            doc.protect(policy);
            doc.save(out);
            return out.toByteArray();
        }
    }

    @Test
    void validatesRealPdfMultipartAndExtractsExactPageCount() throws Exception {
        PdfValidationService validator = new PdfValidationService(26_214_400L, 500);
        byte[] pdfBytes = createPdfWithPages(3);
        MockMultipartFile file = new MockMultipartFile("file", "notes.pdf", "application/pdf", pdfBytes);

        ValidatedPdf validated = validator.validate(file);
        assertEquals("notes.pdf", validated.originalFilename());
        assertEquals("application/pdf", validated.contentType());
        assertEquals(3, validated.pageCount());
        assertEquals(pdfBytes.length, validated.sizeBytes());
    }

    @Test
    void rejectsWrongContentTypeEvenWithPdfExtensionAndBytes() throws Exception {
        PdfValidationService validator = new PdfValidationService(26_214_400L, 500);
        byte[] pdfBytes = createPdfWithPages(1);

        MockMultipartFile wrongMime = new MockMultipartFile("file", "notes.pdf", "text/plain", pdfBytes);
        assertThrows(ApiException.class, () -> validator.validate(wrongMime));

        MockMultipartFile missingMime = new MockMultipartFile("file", "notes.pdf", null, pdfBytes);
        assertThrows(ApiException.class, () -> validator.validate(missingMime));
    }

    @Test
    void rejectsEncryptedPdfAndOversizedPdfOver25Mb() throws Exception {
        PdfValidationService validator = new PdfValidationService(26_214_400L, 500);

        byte[] encrypted = createEncryptedPdf();
        MockMultipartFile encryptedFile = new MockMultipartFile("file", "locked.pdf", "application/pdf", encrypted);
        assertThrows(ApiException.class, () -> validator.validate(encryptedFile));

        byte[] oversized = new byte[26_214_401];
        System.arraycopy("%PDF-1.7".getBytes(StandardCharsets.US_ASCII), 0, oversized, 0, 8);
        MockMultipartFile oversizedFile = new MockMultipartFile("file", "huge.pdf", "application/pdf", oversized);
        assertThrows(ApiException.class, () -> validator.validate(oversizedFile));
    }

    @Test
    void rejectsNonPdfAndSpoofedFilesAndCorruptPdf() {
        PdfValidationService validator = new PdfValidationService(5_000_000L, 100);

        assertThrows(ApiException.class, () ->
                validator.validateBytes("image.png", "not a pdf".getBytes(StandardCharsets.UTF_8)));
        assertThrows(ApiException.class, () ->
                validator.validateBytes("fake.pdf", "not actually a pdf".getBytes(StandardCharsets.UTF_8)));
        assertThrows(ApiException.class, () ->
                validator.validateBytes("corrupt.pdf", "%PDF-1.7 broken content".getBytes(StandardCharsets.UTF_8)));
    }

    @Test
    void storesLoadsDeletesAndBlocksPathTraversal() throws Exception {
        LocalFileStorageService storage = new LocalFileStorageService(tempDir.toString());
        byte[] payload = createPdfWithPages(1);

        String key = storage.store(payload, ".pdf");
        assertTrue(key.endsWith(".pdf"));

        try (InputStream in = storage.load(key)) {
            assertArrayEquals(payload, in.readAllBytes());
        }

        storage.delete(key);
        assertThrows(ApiException.class, () -> storage.load(key));
        assertThrows(ApiException.class, () -> storage.load("../secret.pdf"));
        assertThrows(ApiException.class, () -> storage.load("nested/file.pdf"));
    }
}
