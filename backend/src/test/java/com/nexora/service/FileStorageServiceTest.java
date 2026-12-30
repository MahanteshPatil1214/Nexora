package com.nexora.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.nexora.exception.BadRequestException;
import com.nexora.exception.PayloadTooLargeException;
import com.nexora.exception.ResourceNotFoundException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.multipart.MultipartFile;

class FileStorageServiceTest {

    private static final byte[] PNG_BYTES = {
            (byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 0x00, 0x00, 0x00, 0x0D
    };
    private static final byte[] JPEG_BYTES = {
            (byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0x00, 0x10, 0x4A, 0x46
    };

    @TempDir
    Path uploadDir;

    private FileStorageService storage;

    @BeforeEach
    void setUp() {
        storage = new FileStorageService(uploadDir.toString(), FileStorageService.MAX_FILE_SIZE_BYTES);
    }

    @Test
    void store_pngGeneratesRandomNameAndKeepsMetadata() throws Exception {
        MultipartFile file = new MockMultipartFile("file", "My Photo.PNG", "image/png", PNG_BYTES);

        FileStorageService.StoredFile stored = storage.store(file);

        assertThat(stored.fileName()).isEqualTo("My Photo.PNG");
        assertThat(stored.contentType()).isEqualTo("image/png");
        assertThat(stored.sizeBytes()).isEqualTo(PNG_BYTES.length);
        assertThat(stored.storedName()).endsWith(".png").doesNotContain("My Photo");
        assertThat(uploadDir.resolve(stored.storedName())).exists();
        assertThat(Files.readAllBytes(uploadDir.resolve(stored.storedName()))).isEqualTo(PNG_BYTES);

        var resource = storage.load(stored.storedName());
        assertThat(resource.exists()).isTrue();
        try (var in = resource.getInputStream()) {
            assertThat(in.readAllBytes()).isEqualTo(PNG_BYTES);
        }
    }

    @Test
    void store_detectsContentFromMagicBytesNotFromNameOrHeader() {
        // A real JPEG renamed to .txt and sent with a text/plain header.
        MultipartFile file = new MockMultipartFile("file", "not-an-image.txt", "text/plain", JPEG_BYTES);

        FileStorageService.StoredFile stored = storage.store(file);

        assertThat(stored.contentType()).isEqualTo("image/jpeg");
        assertThat(stored.storedName()).endsWith(".jpg");
        assertThat(stored.fileName()).isEqualTo("not-an-image.txt");
    }

    @Test
    void store_rejectsNonImageContentEvenWhenDeclaredAsPng() {
        MultipartFile file = new MockMultipartFile("file", "evil.png", "image/png",
                "this is not an image".getBytes());

        assertThatThrownBy(() -> storage.store(file))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("JPG and PNG");

        assertThat(uploadDir.toFile().list()).isNullOrEmpty();
    }

    @Test
    void store_rejectsUnknownContentType() {
        MultipartFile file = new MockMultipartFile("file", "script.js", "image/png",
                "console.log('hi')".getBytes());

        assertThatThrownBy(() -> storage.store(file))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void store_rejectsEmptyAndMissingFiles() {
        MultipartFile empty = new MockMultipartFile("file", "empty.png", "image/png", new byte[0]);

        assertThatThrownBy(() -> storage.store(empty))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("required");
        assertThatThrownBy(() -> storage.store(null))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("required");
    }

    @Test
    void store_rejectsFilesLargerThanFiveMegabytes() {
        assertThat(FileStorageService.MAX_FILE_SIZE_BYTES).isEqualTo(5L * 1024 * 1024);
        byte[] tooLarge = new byte[(int) FileStorageService.MAX_FILE_SIZE_BYTES + 1];
        tooLarge[0] = (byte) 0xFF;
        tooLarge[1] = (byte) 0xD8;
        tooLarge[2] = (byte) 0xFF;
        MultipartFile file = new MockMultipartFile("file", "huge.jpg", "image/jpeg", tooLarge);

        assertThatThrownBy(() -> storage.store(file))
                .isInstanceOf(PayloadTooLargeException.class)
                .hasMessageContaining("5 MB");

        assertThat(uploadDir.toFile().list()).isNullOrEmpty();
    }

    @Test
    void store_acceptsFileExactlyAtTheLimit() {
        byte[] atLimit = new byte[(int) FileStorageService.MAX_FILE_SIZE_BYTES];
        atLimit[0] = (byte) 0xFF;
        atLimit[1] = (byte) 0xD8;
        atLimit[2] = (byte) 0xFF;
        MultipartFile file = new MockMultipartFile("file", "limit.jpg", "image/jpeg", atLimit);

        FileStorageService.StoredFile stored = storage.store(file);

        assertThat(stored.sizeBytes()).isEqualTo(FileStorageService.MAX_FILE_SIZE_BYTES);
        assertThat(uploadDir.resolve(stored.storedName())).exists();
    }

    @Test
    void store_sanitizesOriginalNameAndRespectsSmallerConfiguredLimit() {
        FileStorageService small = new FileStorageService(uploadDir.toString(), 4);
        MultipartFile ok = new MockMultipartFile("file", "..\\..\\folder/pic.png", "image/png", PNG_BYTES);

        assertThatThrownBy(() -> small.store(ok)).isInstanceOf(PayloadTooLargeException.class);

        FileStorageService enough = new FileStorageService(uploadDir.toString(), 1024);
        FileStorageService.StoredFile stored = enough.store(ok);
        assertThat(stored.fileName()).isEqualTo("pic.png");
    }

    @Test
    void load_missingFileThrowsNotFoundAndTraversalIsRejected() {
        assertThatThrownBy(() -> storage.load("missing.png"))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> storage.load("../outside.png"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> storage.load("..\\outside.png"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void delete_removesStoredFile() {
        FileStorageService.StoredFile stored = storage.store(
                new MockMultipartFile("file", "pic.png", "image/png", PNG_BYTES));

        storage.delete(stored.storedName());

        assertThat(uploadDir.resolve(stored.storedName())).doesNotExist();
        // Deleting again or deleting an unknown name is harmless.
        storage.delete(stored.storedName());
        storage.delete("unknown.png");
    }
}
