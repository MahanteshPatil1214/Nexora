package com.nexora.dto;

import com.nexora.entity.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;

/**
 * Login payload. {@code role} is optional for API clients that do not use a
 * role-specific portal; when present, the account must have that role.
 */
public record LoginRequest(

        @NotBlank(message = "Email is required")
        @Email(message = "Email must be valid")
        String email,

        @NotBlank(message = "Password is required")
        String password,

        Role role
) {

    public LoginRequest(String email, String password) {
        this(email, password, null);
    }
}
