package com.nexora.service;

import com.nexora.exception.BadRequestException;
import com.nexora.exception.PayloadTooLargeException;
import com.nexora.exception.ResourceNotFoundException;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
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
        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException ex) {
            throw new UncheckedIOException("Failed to read uploaded file", ex);
        }
        ImageType imageType = detectImageType(bytes);
        if (imageType == null) {
            throw new BadRequestException("Only JPG and PNG images are allowed");
        }

        String originalName = sanitizeFilename(file.getOriginalFilename());
        String storedName = UUID.randomUUID() + "." + imageType.extension();
        try {
            Files.createDirectories(root);
            Files.write(resolveSafely(storedName), bytes);
        } catch (IOException ex) {
            throw new UncheckedIOException("Failed to store uploaded file", ex);
        }
        return new StoredFile(storedName, originalName, imageType.contentType(), bytes.length);
    }

    /**
     * Checks the file signature (magic bytes), not the extension or the
     * content type header sent by the browser, so renamed or forged files are
     * rejected.
     */
    private static ImageType detectImageType(byte[] bytes) {
        if (bytes.length >= 3
                && (bytes[0] & 0xFF) == 0xFF
                && (bytes[1] & 0xFF) == 0xD8
                && (bytes[2] & 0xFF) == 0xFF) {
            return ImageType.JPEG;
        }
        if (bytes.length >= 8
                && (bytes[0] & 0xFF) == 0x89
                && bytes[1] == 0x50
                && bytes[2] == 0x4E
                && bytes[3] == 0x47
                && bytes[4] == 0x0D
                && bytes[5] == 0x0A
                && bytes[6] == 0x1A
                && bytes[7] == 0x0A) {
            return ImageType.PNG;
        }
        return null;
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
        // Stored names are generated UUIDs, so any separator is invalid on
        // every platform (including a backslash running on Linux).
        if (storedName == null || storedName.isBlank()
                || storedName.indexOf('/') >= 0 || storedName.indexOf('\\') >= 0) {
            throw new IllegalArgumentException("Invalid file path");
        }
        Path resolved = root.resolve(storedName).normalize();
        if (!resolved.startsWith(root) || resolved.equals(root)) {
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

    private enum ImageType {
        JPEG("jpg", "image/jpeg"),
        PNG("png", "image/png");

        private final String extension;
        private final String contentType;

        ImageType(String extension, String contentType) {
            this.extension = extension;
            this.contentType = contentType;
        }

        String extension() {
            return extension;
        }

        String contentType() {
            return contentType;
        }
    }

    public record StoredFile(String storedName, String fileName, String contentType, long sizeBytes) {
    }
}
