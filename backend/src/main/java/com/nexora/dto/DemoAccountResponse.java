package com.nexora.dto;

import com.nexora.entity.Role;

/**
 * One-click demo account exposed to the sign-in pages when demo mode is on.
 */
public record DemoAccountResponse(
        Role role,
        String label,
        String name,
        String email,
        String portal
) {
}
