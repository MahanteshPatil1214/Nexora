package com.nexora.dto;

import com.nexora.entity.Priority;
import jakarta.validation.constraints.NotNull;

public record PriorityUpdateRequest(

        @NotNull(message = "Priority is required")
        Priority priority
) {
}
