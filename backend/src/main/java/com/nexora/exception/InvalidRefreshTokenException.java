package com.nexora.exception;

/**
 * Raised when a refresh token is unknown, expired, revoked or reused. Mapped
 * to HTTP 401 so the client clears its session and asks the user to sign in.
 */
public class InvalidRefreshTokenException extends RuntimeException {

    public InvalidRefreshTokenException(String message) {
        super(message);
    }
}
