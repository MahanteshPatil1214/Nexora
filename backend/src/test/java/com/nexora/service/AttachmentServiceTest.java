package com.nexora.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.nexora.dto.AttachmentResponse;
import com.nexora.entity.Attachment;
import com.nexora.entity.Category;
import com.nexora.entity.Department;
import com.nexora.entity.Request;
import com.nexora.entity.RequestStatus;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.exception.BadRequestException;
import com.nexora.exception.ResourceNotFoundException;
import com.nexora.repository.AttachmentRepository;
import com.nexora.repository.RequestRepository;
import com.nexora.repository.UserRepository;
import com.nexora.security.AppUserPrincipal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.access.AccessDeniedException;

@ExtendWith(MockitoExtension.class)
class AttachmentServiceTest {

    @Mock
    private AttachmentRepository attachmentRepository;

    @Mock
    private RequestRepository requestRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private FileStorageService fileStorageService;

    private AttachmentService attachmentService;

    private final User requester = user(10L, "Asha", Role.REQUESTER);
    private final User technician = user(20L, "Ravi", Role.TECHNICIAN);
    private final User otherRequester = user(11L, "Bina", Role.REQUESTER);

    @BeforeEach
    void setUp() {
        attachmentService = new AttachmentService(attachmentRepository, requestRepository, userRepository,
                new RequestAccess(), fileStorageService);
    }

    @Test
    void upload_savesFileAndAttachmentForRequester() {
        Request request = request(requester, technician);
        when(requestRepository.findDetailedById(24L)).thenReturn(Optional.of(request));
        when(userRepository.findById(10L)).thenReturn(Optional.of(requester));
        when(fileStorageService.store(any())).thenReturn(
                new FileStorageService.StoredFile("uuid.png", "photo.png", "image/png", 123L));
        when(attachmentRepository.save(any(Attachment.class))).thenAnswer(invocation -> {
            Attachment attachment = invocation.getArgument(0);
            attachment.setId(7L);
            attachment.setCreatedAt(LocalDateTime.now());
            return attachment;
        });
        var file = new MockMultipartFile("file", "photo.png", "image/png", new byte[]{1, 2, 3});

        AttachmentResponse response = attachmentService.upload(24L, file, principal(requester));

        assertThat(response.id()).isEqualTo(7L);
        assertThat(response.requestId()).isEqualTo(24L);
        assertThat(response.fileName()).isEqualTo("photo.png");
        assertThat(response.contentType()).isEqualTo("image/png");
        assertThat(response.sizeBytes()).isEqualTo(123L);
        assertThat(response.uploadedById()).isEqualTo(10L);
        assertThat(response.uploadedByName()).isEqualTo("Asha");
        assertThat(response.createdAt()).isNotNull();

        ArgumentCaptor<Attachment> captor = ArgumentCaptor.forClass(Attachment.class);
        verify(attachmentRepository).save(captor.capture());
        Attachment saved = captor.getValue();
        assertThat(saved.getStoredPath()).isEqualTo("uuid.png");
        assertThat(saved.getRequest()).isSameAs(request);
        assertThat(saved.getUploadedBy()).isSameAs(requester);
    }

    @Test
    void upload_allowsAssignedTechnician() {
        Request request = request(requester, technician);
        when(requestRepository.findDetailedById(24L)).thenReturn(Optional.of(request));
        when(userRepository.findById(20L)).thenReturn(Optional.of(technician));
        when(fileStorageService.store(any())).thenReturn(
                new FileStorageService.StoredFile("uuid.jpg", "after.jpg", "image/jpeg", 10L));
        when(attachmentRepository.save(any(Attachment.class))).thenAnswer(invocation -> {
            Attachment attachment = invocation.getArgument(0);
            attachment.setId(8L);
            attachment.setCreatedAt(LocalDateTime.now());
            return attachment;
        });
        var file = new MockMultipartFile("file", "after.jpg", "image/jpeg", new byte[]{1});

        AttachmentResponse response = attachmentService.upload(24L, file, principal(technician));

        assertThat(response.uploadedById()).isEqualTo(20L);
        assertThat(response.contentType()).isEqualTo("image/jpeg");
    }

    @Test
    void upload_rejectsOtherRequesterAndUnassignedTechnician() {
        Request request = request(requester, null);
        when(requestRepository.findDetailedById(24L)).thenReturn(Optional.of(request));
        var file = new MockMultipartFile("file", "photo.png", "image/png", new byte[]{1});

        assertThatThrownBy(() -> attachmentService.upload(24L, file, principal(otherRequester)))
                .isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> attachmentService.upload(24L, file, principal(technician)))
                .isInstanceOf(AccessDeniedException.class);

        verifyNoInteractions(fileStorageService, attachmentRepository);
    }

    @Test
    void upload_rejectsUnknownRequestAndMissingFile() {
        var file = new MockMultipartFile("file", "photo.png", "image/png", new byte[]{1});

        assertThatThrownBy(() -> attachmentService.upload(24L, null, principal(requester)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("File is required");
        assertThatThrownBy(() -> attachmentService.upload(24L, file, principal(requester)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Request not found");

        verifyNoInteractions(fileStorageService, attachmentRepository);
    }

    @Test
    void upload_deletesStoredFileWhenDatabaseSaveFails() {
        Request request = request(requester, null);
        when(requestRepository.findDetailedById(24L)).thenReturn(Optional.of(request));
        when(userRepository.findById(10L)).thenReturn(Optional.of(requester));
        when(fileStorageService.store(any())).thenReturn(
                new FileStorageService.StoredFile("uuid.png", "photo.png", "image/png", 10L));
        when(attachmentRepository.save(any(Attachment.class))).thenThrow(new IllegalStateException("db down"));
        var file = new MockMultipartFile("file", "photo.png", "image/png", new byte[]{1});

        assertThatThrownBy(() -> attachmentService.upload(24L, file, principal(requester)))
                .isInstanceOf(IllegalStateException.class);

        verify(fileStorageService).delete("uuid.png");
    }

    @Test
    void list_returnsAttachmentsForPermittedUserAndRejectsOthers() {
        Request request = request(requester, technician);
        when(requestRepository.findDetailedById(24L)).thenReturn(Optional.of(request));
        Attachment attachment = attachment(request, 7L, requester, "photo.png");
        when(attachmentRepository.findByRequestIdOrderByCreatedAtAscIdAsc(24L))
                .thenReturn(List.of(attachment));

        List<AttachmentResponse> result = attachmentService.list(24L, principal(technician));

        assertThat(result).hasSize(1);
        assertThat(result.get(0).id()).isEqualTo(7L);
        assertThat(result.get(0).fileName()).isEqualTo("photo.png");
        assertThat(result.get(0).uploadedByName()).isEqualTo("Asha");

        assertThatThrownBy(() -> attachmentService.list(24L, principal(otherRequester)))
                .isInstanceOf(AccessDeniedException.class);

        when(requestRepository.findDetailedById(404L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> attachmentService.list(404L, principal(requester)))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void download_returnsFileForPermittedUser() {
        Request request = request(requester, technician);
        Attachment attachment = attachment(request, 7L, requester, "photo.png");
        attachment.setStoredPath("uuid.png");
        attachment.setContentType("image/png");
        when(attachmentRepository.findDetailedById(7L)).thenReturn(Optional.of(attachment));
        Resource resource = new ByteArrayResource(new byte[]{1, 2, 3});
        when(fileStorageService.load("uuid.png")).thenReturn(resource);

        var downloaded = attachmentService.download(7L, principal(requester));

        assertThat(downloaded.fileName()).isEqualTo("photo.png");
        assertThat(downloaded.contentType()).isEqualTo("image/png");
        assertThat(downloaded.resource()).isSameAs(resource);
    }

    @Test
    void download_checksOwnershipAndExistence() {
        Request request = request(requester, technician);
        Attachment attachment = attachment(request, 7L, requester, "photo.png");
        when(attachmentRepository.findDetailedById(7L)).thenReturn(Optional.of(attachment));

        assertThatThrownBy(() -> attachmentService.download(7L, principal(otherRequester)))
                .isInstanceOf(AccessDeniedException.class);
        verify(fileStorageService, never()).load(any());

        when(attachmentRepository.findDetailedById(404L)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> attachmentService.download(404L, principal(requester)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Attachment not found");
    }

    private static Request request(User creator, User assignee) {
        Department department = new Department("IT");
        department.setId(1L);
        Category category = new Category("Network", department);
        category.setId(3L);
        Request request = new Request();
        request.setId(24L);
        request.setRequestNo("NXR-1024");
        request.setTitle("Projector not working");
        request.setDescription("No display");
        request.setLocation("Lab 2");
        request.setCategory(category);
        request.setPriority(com.nexora.entity.Priority.MEDIUM);
        request.setStatus(RequestStatus.OPEN);
        request.setCreatedBy(creator);
        request.setAssignedTo(assignee);
        request.setCreatedAt(LocalDateTime.now());
        request.setUpdatedAt(LocalDateTime.now());
        return request;
    }

    private static Attachment attachment(Request request, Long id, User uploader, String fileName) {
        Attachment attachment = new Attachment();
        attachment.setId(id);
        attachment.setRequest(request);
        attachment.setUploadedBy(uploader);
        attachment.setFileName(fileName);
        attachment.setStoredPath("uuid.png");
        attachment.setContentType("image/png");
        attachment.setSizeBytes(10L);
        attachment.setCreatedAt(LocalDateTime.now());
        return attachment;
    }

    private static User user(Long id, String name, Role role) {
        User user = new User(name, "user" + id + "@example.com", "hash", role);
        user.setId(id);
        user.setActive(true);
        return user;
    }

    private static AppUserPrincipal principal(User user) {
        return new AppUserPrincipal(user);
    }
}
