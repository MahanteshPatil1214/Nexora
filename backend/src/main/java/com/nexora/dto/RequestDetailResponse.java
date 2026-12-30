package com.nexora.dto;

import com.nexora.entity.Priority;
import com.nexora.entity.Request;
import com.nexora.entity.RequestStatus;
import com.nexora.entity.User;
import java.time.LocalDateTime;

public record RequestDetailResponse(
        Long id,
        String requestNo,
        String title,
        String description,
        String location,
        Long categoryId,
        String categoryName,
        Priority priority,
        RequestStatus status,
        UserSummary createdBy,
        UserSummary assignedTo,
        String resolutionNotes,
        LocalDateTime createdAt,
        LocalDateTime updatedAt,
        LocalDateTime resolvedAt,
        LocalDateTime closedAt
) {

    public record UserSummary(Long id, String name, String email) {

        public static UserSummary from(User user) {
            if (user == null) {
                return null;
            }
            return new UserSummary(user.getId(), user.getName(), user.getEmail());
        }
    }

    public static RequestDetailResponse from(Request request) {
        return new RequestDetailResponse(
                request.getId(),
                request.getRequestNo(),
                request.getTitle(),
                request.getDescription(),
                request.getLocation(),
                request.getCategory().getId(),
                request.getCategory().getName(),
                request.getPriority(),
                request.getStatus(),
                UserSummary.from(request.getCreatedBy()),
                UserSummary.from(request.getAssignedTo()),
                request.getResolutionNotes(),
                request.getCreatedAt(),
                request.getUpdatedAt(),
                request.getResolvedAt(),
                request.getClosedAt()
        );
    }
}
