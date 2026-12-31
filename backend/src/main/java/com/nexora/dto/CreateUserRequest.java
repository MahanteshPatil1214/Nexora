package com.nexora.dto;

import com.nexora.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * Payload used by an admin to create a login account for a technician (or
 * another admin). Students register themselves through /api/auth/register.
 */
public record CreateUserRequest(

        @NotBlank(message = "Name is required")
        @Size(min = 2, max = 120, message = "Name must be between 2 and 120 characters")
        String name,

        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        @Size(max = 190, message = "Email must be at most 190 characters")
        String email,

        @NotBlank(message = "Password is required")
        @Size(min = 8, max = 72, message = "Password must be between 8 and 72 characters")
        String password,

        Role role,

        Long departmentId
) {

    public CreateUserRequest(String name, String email, String password, Long departmentId) {
        this(name, email, password, Role.TECHNICIAN, departmentId);
    }
}
