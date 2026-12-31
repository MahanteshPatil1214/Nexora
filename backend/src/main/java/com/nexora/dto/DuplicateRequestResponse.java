package com.nexora.dto;

import com.nexora.entity.Request;
import com.nexora.entity.RequestStatus;
import java.time.LocalDateTime;

/**
 * Minimal details shown to a student when an active request with the same
 * category and location already exists. Deliberately omits description,
 * contact details and comments of other requesters.
 */
public record DuplicateRequestResponse(
        Long id,
        String requestNo,
        String title,
        RequestStatus status,
        String location,
        LocalDateTime createdAt
) {

    public static DuplicateRequestResponse from(Request request) {
        return new DuplicateRequestResponse(
                request.getId(),
                request.getRequestNo(),
                request.getTitle(),
                request.getStatus(),
                request.getLocation(),
                request.getCreatedAt()
        );
    }
}
