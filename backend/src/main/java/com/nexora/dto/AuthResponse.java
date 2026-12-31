package com.nexora.dto;

public record AuthResponse(
        String token,
        String tokenType,
        long expiresInSeconds,
        String refreshToken,
        long refreshExpiresInSeconds,
        UserResponse user
) {

    /**
     * Backwards-compatible factory without a refresh token (used by older
     * tests and callers that only need the access token shape).
     */
    public static AuthResponse of(String token, long expiresInSeconds, UserResponse user) {
        return new AuthResponse(token, "Bearer", expiresInSeconds, null, 0, user);
    }

    public static AuthResponse of(String token, long expiresInSeconds,
                                  String refreshToken, long refreshExpiresInSeconds,
                                  UserResponse user) {
        return new AuthResponse(token, "Bearer", expiresInSeconds,
                refreshToken, refreshExpiresInSeconds, user);
    }
}
