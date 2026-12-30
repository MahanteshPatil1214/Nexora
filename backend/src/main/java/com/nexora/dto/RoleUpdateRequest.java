package com.nexora.dto;

import com.nexora.entity.Role;
import jakarta.validation.constraints.NotNull;

public record RoleUpdateRequest(

        @NotNull(message = "Role is required")
        Role role
) {
}
