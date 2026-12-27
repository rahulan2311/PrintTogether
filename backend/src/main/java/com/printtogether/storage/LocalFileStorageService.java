package com.printtogether.storage;

import com.printtogether.exception.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;

/**
 * Private local filesystem storage outside any public webroot.
 * Enforces server-generated UUID keys and path-traversal protection.
 */
@Service
@ConditionalOnProperty(name = "app.storage.provider", havingValue = "local", matchIfMissing = true)
public class LocalFileStorageService implements FileStorageService {

    private final Path rootDir;

    public LocalFileStorageService(@Value("${app.storage.local-dir:./uploads}") String localDir) {
        this.rootDir = Path.of(localDir).toAbsolutePath().normalize();
    }

    @Override
    public String store(byte[] content, String extension) {
        String safeExt = (extension != null && extension.equalsIgnoreCase(".pdf")) ? ".pdf" : ".bin";
        String key = UUID.randomUUID() + safeExt;
        Path target = resolveSafePath(key);
        try {
            Files.createDirectories(rootDir);
            Files.write(target, content);
            return key;
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to store document securely.");
        }
    }

    @Override
    public InputStream load(String storageKey) {
        Path target = resolveSafePath(storageKey);
        if (!Files.exists(target) || !Files.isRegularFile(target)) {
            throw new ApiException(HttpStatus.NOT_FOUND, "Document file not found.");
        }
        try {
            return Files.newInputStream(target);
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to read stored document.");
        }
    }

    @Override
    public void delete(String storageKey) {
        Path target = resolveSafePath(storageKey);
        try {
            Files.deleteIfExists(target);
        } catch (IOException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to delete stored document.");
        }
    }

    @Override
    public boolean exists(String storageKey) {
        Path target = resolveSafePath(storageKey);
        return Files.exists(target) && Files.isRegularFile(target);
    }

    @Override
    public List<String> listKeys() {
        if (!Files.exists(rootDir) || !Files.isDirectory(rootDir)) {
            return List.of();
        }
        try (Stream<Path> stream = Files.list(rootDir)) {
            return stream
                    .filter(Files::isRegularFile)
                    .map(p -> p.getFileName().toString())
                    .toList();
        } catch (IOException ex) {
            return List.of();
        }
    }

    @Override
    public boolean isHealthy() {
        try {
            Files.createDirectories(rootDir);
            return Files.isDirectory(rootDir) && Files.isWritable(rootDir);
        } catch (IOException ex) {
            return false;
        }
    }

    @Override
    public String providerName() {
        return "local";
    }

    private Path resolveSafePath(String storageKey) {
        if (storageKey == null || storageKey.isBlank()
                || storageKey.contains("..")
                || storageKey.contains("/")
                || storageKey.contains("\\")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid storage key.");
        }
        Path resolved = rootDir.resolve(storageKey).normalize();
        if (!resolved.startsWith(rootDir)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid storage path.");
        }
        return resolved;
    }
}
