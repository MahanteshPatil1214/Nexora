package com.nexora.dto;

import com.nexora.entity.Priority;
import com.nexora.entity.Request;
import com.nexora.entity.RequestStatus;
import com.nexora.entity.User;
import java.time.LocalDateTime;

public record RequestSummaryResponse(
        Long id,
        String requestNo,
        String title,
        String location,
        Long categoryId,
        String categoryName,
        Priority priority,
        RequestStatus status,
        Long createdById,
        String createdByName,
        Long assignedToId,
        String assignedToName,
        LocalDateTime createdAt,
        LocalDateTime updatedAt
) {

    public static RequestSummaryResponse from(Request request) {
        User assignedTo = request.getAssignedTo();
        return new RequestSummaryResponse(
                request.getId(),
                request.getRequestNo(),
                request.getTitle(),
                request.getLocation(),
                request.getCategory().getId(),
                request.getCategory().getName(),
                request.getPriority(),
                request.getStatus(),
                request.getCreatedBy().getId(),
                request.getCreatedBy().getName(),
                assignedTo != null ? assignedTo.getId() : null,
                assignedTo != null ? assignedTo.getName() : null,
                request.getCreatedAt(),
                request.getUpdatedAt()
        );
    }
}
