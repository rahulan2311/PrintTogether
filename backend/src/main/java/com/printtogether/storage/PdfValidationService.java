package com.printtogether.storage;

import com.printtogether.exception.ApiException;
import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

/**
 * Validates uploaded PDFs using extension, size limit, %PDF- magic bytes,
 * and Apache PDFBox parsing to extract the exact server-verified page count.
 */
@Service
public class PdfValidationService {

    private static final byte[] PDF_MAGIC = "%PDF-".getBytes(StandardCharsets.US_ASCII);

    private final long maxFileSizeBytes;
    private final int maxPageCount;

    public PdfValidationService(
            @Value("${app.storage.max-file-size-bytes:26214400}") long maxFileSizeBytes,
            @Value("${app.storage.max-page-count:500}") int maxPageCount
    ) {
        this.maxFileSizeBytes = maxFileSizeBytes;
        this.maxPageCount = maxPageCount;
    }

    public ValidatedPdf validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Uploaded file is empty.");
        }
        String originalFilename = sanitizeFilename(file.getOriginalFilename());
        if (!originalFilename.toLowerCase().endsWith(".pdf")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only PDF files are accepted.");
        }
        String contentType = file.getContentType();
        if (contentType == null || !contentType.split(";", 2)[0].trim().equalsIgnoreCase("application/pdf")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Content-Type must be application/pdf.");
        }
        if (file.getSize() > maxFileSizeBytes) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "PDF exceeds maximum allowed file size.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Could not read uploaded file.");
        }

        return validateBytes(originalFilename, bytes);
    }

    public ValidatedPdf validateBytes(String originalFilename, byte[] bytes) {
        String safeName = sanitizeFilename(originalFilename);
        if (!safeName.toLowerCase().endsWith(".pdf")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Only PDF files are accepted.");
        }
        if (bytes == null || bytes.length == 0) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Uploaded file is empty.");
        }
        if (bytes.length > maxFileSizeBytes) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "PDF exceeds maximum allowed file size.");
        }
        if (!hasPdfMagicBytes(bytes)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "File content is not a valid PDF document.");
        }

        int pageCount;
        try (PDDocument document = Loader.loadPDF(bytes)) {
            if (document.isEncrypted()) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Password-protected PDFs are not supported.");
            }
            pageCount = document.getNumberOfPages();
        } catch (ApiException ex) {
            throw ex;
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Corrupt or unreadable PDF document.");
        }

        if (pageCount < 1) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "PDF must contain at least 1 page.");
        }
        if (pageCount > maxPageCount) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "PDF exceeds maximum allowed page count (" + maxPageCount + ").");
        }

        return new ValidatedPdf(safeName, "application/pdf", bytes.length, pageCount, bytes);
    }

    private boolean hasPdfMagicBytes(byte[] bytes) {
        if (bytes.length < PDF_MAGIC.length) {
            return false;
        }
        byte[] header = Arrays.copyOfRange(bytes, 0, PDF_MAGIC.length);
        return Arrays.equals(header, PDF_MAGIC);
    }

    private String sanitizeFilename(String name) {
        if (name == null || name.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Missing filename.");
        }
        String base = name.replace("\\", "/");
        int lastSlash = base.lastIndexOf('/');
        if (lastSlash >= 0) {
            base = base.substring(lastSlash + 1);
        }
        if (base.isBlank() || base.contains("..")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid filename.");
        }
        return base.trim();
    }
}
