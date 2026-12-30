package com.nexora.service;

import com.nexora.exception.BadRequestException;
import com.nexora.exception.PayloadTooLargeException;
import com.nexora.exception.ResourceNotFoundException;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Locale;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

/**
 * Stores uploaded images on the local filesystem under a configured directory
 * that is outside the web root. Files are renamed to random UUIDs so callers
 * can never choose a path on disk.
 */
@Service
public class FileStorageService {

    public static final long MAX_FILE_SIZE_BYTES = 5L * 1024 * 1024;

    private final Path root;
    private final long maxFileSizeBytes;

    public FileStorageService(@Value("${nexora.uploads.dir:uploads}") String uploadDir,
                              @Value("${nexora.uploads.max-bytes:5242880}") long maxFileSizeBytes) {
        this.root = Paths.get(uploadDir).toAbsolutePath().normalize();
        this.maxFileSizeBytes = maxFileSizeBytes;
    }

    public StoredFile store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("File is required");
        }
        if (file.getSize() > maxFileSizeBytes) {
            throw new PayloadTooLargeException("File size must not exceed 5 MB");
        }
        String originalName = sanitizeFilename(file.getOriginalFilename());
        String extension = extensionOf(originalName);
        String storedName = UUID.randomUUID() + "." + extension;
        try {
            Files.createDirectories(root);
            Path target = resolveSafely(storedName);
            try (var in = file.getInputStream()) {
                Files.copy(in, target);
            }
            String contentType = file.getContentType() != null
                    ? file.getContentType()
                    : "application/octet-stream";
            return new StoredFile(storedName, originalName, contentType, file.getSize());
        } catch (IOException ex) {
            throw new UncheckedIOException("Failed to store uploaded file", ex);
        }
    }

    public Resource load(String storedName) {
        Path path = resolveSafely(storedName);
        if (!Files.isRegularFile(path)) {
            throw new ResourceNotFoundException("File not found: " + storedName);
        }
        try {
            return new UrlResource(path.toUri());
        } catch (IOException ex) {
            throw new UncheckedIOException("Failed to read stored file", ex);
        }
    }

    public void delete(String storedName) {
        try {
            Files.deleteIfExists(resolveSafely(storedName));
        } catch (IOException ignored) {
            // Best-effort cleanup; the database record is the source of truth.
        }
    }

    private Path resolveSafely(String storedName) {
        Path resolved = root.resolve(storedName).normalize();
        if (!resolved.startsWith(root)) {
            throw new IllegalArgumentException("Invalid file path");
        }
        return resolved;
    }

    private static String sanitizeFilename(String original) {
        if (original == null) {
            return "image";
        }
        // Keep only the last path segment and drop control characters.
        String name = original.replace('\\', '/');
        int slash = name.lastIndexOf('/');
        if (slash >= 0) {
            name = name.substring(slash + 1);
        }
        name = name.replaceAll("[\\p{Cntrl}]", "").trim();
        if (name.isEmpty() || name.equals(".") || name.equals("..")) {
            return "image";
        }
        return name.length() > 200 ? name.substring(0, 200) : name;
    }

    private static String extensionOf(String filename) {
        int dot = filename.lastIndexOf('.');
        if (dot >= 0 && dot < filename.length() - 1) {
            String ext = filename.substring(dot + 1).toLowerCase(Locale.ROOT)
                    .replaceAll("[^a-z0-9]", "");
            if (!ext.isEmpty() && ext.length() <= 10) {
                return ext;
            }
        }
        return "bin";
    }

    public record StoredFile(String storedName, String fileName, String contentType, long sizeBytes) {
    }
}
