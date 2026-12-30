package com.nexora.service;

import com.nexora.dto.AttachmentResponse;
import com.nexora.entity.Attachment;
import com.nexora.entity.Request;
import com.nexora.entity.User;
import com.nexora.exception.BadRequestException;
import com.nexora.exception.ResourceNotFoundException;
import com.nexora.repository.AttachmentRepository;
import com.nexora.repository.RequestRepository;
import com.nexora.repository.UserRepository;
import com.nexora.security.AppUserPrincipal;
import java.util.List;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

@Service
public class AttachmentService {

    private final AttachmentRepository attachmentRepository;
    private final RequestRepository requestRepository;
    private final UserRepository userRepository;
    private final RequestAccess requestAccess;
    private final FileStorageService fileStorageService;

    public AttachmentService(AttachmentRepository attachmentRepository,
                             RequestRepository requestRepository,
                             UserRepository userRepository,
                             RequestAccess requestAccess,
                             FileStorageService fileStorageService) {
        this.attachmentRepository = attachmentRepository;
        this.requestRepository = requestRepository;
        this.userRepository = userRepository;
        this.requestAccess = requestAccess;
        this.fileStorageService = fileStorageService;
    }

    /**
     * Uploads an image for a request. The uploader must be allowed to view
     * the request; the stored file gets a random name on disk.
     */
    @Transactional
    public AttachmentResponse upload(Long requestId, MultipartFile file, AppUserPrincipal principal) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("File is required");
        }
        Request request = requestRepository.findDetailedById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Request not found: " + requestId));
        requestAccess.checkCanView(request, principal);
        User uploader = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        FileStorageService.StoredFile stored = fileStorageService.store(file);
        try {
            Attachment attachment = new Attachment();
            attachment.setRequest(request);
            attachment.setFileName(stored.fileName());
            attachment.setStoredPath(stored.storedName());
            attachment.setContentType(stored.contentType());
            attachment.setSizeBytes(stored.sizeBytes());
            attachment.setUploadedBy(uploader);
            return AttachmentResponse.from(attachmentRepository.save(attachment));
        } catch (RuntimeException ex) {
            // Do not leave orphaned files behind when the database write fails.
            fileStorageService.delete(stored.storedName());
            throw ex;
        }
    }

    /**
     * Lists the attachments of a request for users allowed to view it.
     */
    @Transactional(readOnly = true)
    public List<AttachmentResponse> list(Long requestId, AppUserPrincipal principal) {
        Request request = requestRepository.findDetailedById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Request not found: " + requestId));
        requestAccess.checkCanView(request, principal);
        return attachmentRepository.findByRequestIdOrderByCreatedAtAscIdAsc(requestId).stream()
                .map(AttachmentResponse::from)
                .toList();
    }

    /**
     * Loads an attachment file after checking that the caller may view the
     * request the file belongs to.
     */
    @Transactional(readOnly = true)
    public DownloadedAttachment download(Long attachmentId, AppUserPrincipal principal) {
        Attachment attachment = attachmentRepository.findDetailedById(attachmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Attachment not found: " + attachmentId));
        requestAccess.checkCanView(attachment.getRequest(), principal);
        Resource resource = fileStorageService.load(attachment.getStoredPath());
        return new DownloadedAttachment(attachment.getFileName(), attachment.getContentType(), resource);
    }

    public record DownloadedAttachment(String fileName, String contentType, Resource resource) {
    }
}
