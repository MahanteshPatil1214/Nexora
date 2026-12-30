package com.nexora.dto;

import jakarta.validation.constraints.NotNull;

public record AssignRequest(

        @NotNull(message = "Technician is required")
        Long technicianId
) {
}
