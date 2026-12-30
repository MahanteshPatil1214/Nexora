package com.nexora.security;

import org.springframework.security.authentication.AuthenticationCredentialsNotFoundException;
import org.springframework.security.core.Authentication;

/**
 * Helper to read the authenticated principal in controllers.
 */
public final class CurrentUser {

    private CurrentUser() {
    }

    public static AppUserPrincipal require(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof AppUserPrincipal principal)) {
            throw new AuthenticationCredentialsNotFoundException("Authentication is required");
        }
        return principal;
    }
}
