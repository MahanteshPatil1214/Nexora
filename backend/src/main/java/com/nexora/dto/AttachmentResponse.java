package com.nexora.dto;

import com.nexora.entity.Attachment;
import java.time.LocalDateTime;

public record AttachmentResponse(
        Long id,
        Long requestId,
        String fileName,
        String contentType,
        Long sizeBytes,
        Long uploadedById,
        String uploadedByName,
        LocalDateTime createdAt
) {

    public static AttachmentResponse from(Attachment attachment) {
        return new AttachmentResponse(
                attachment.getId(),
                attachment.getRequest().getId(),
                attachment.getFileName(),
                attachment.getContentType(),
                attachment.getSizeBytes(),
                attachment.getUploadedBy().getId(),
                attachment.getUploadedBy().getName(),
                attachment.getCreatedAt()
        );
    }
}
