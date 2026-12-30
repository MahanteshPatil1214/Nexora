package com.nexora.dto;

import com.nexora.entity.RequestStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record StatusUpdateRequest(

        @NotNull(message = "Status is required")
        RequestStatus status,

        @Size(max = 2000, message = "Note must be at most 2000 characters")
        String note
) {
}
