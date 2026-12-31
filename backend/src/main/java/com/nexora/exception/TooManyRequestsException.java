package com.nexora.exception;

/**
 * Raised when a caller exceeds a rate limit or a login has been temporarily
 * locked after repeated failed attempts. Mapped to HTTP 429 with Retry-After.
 */
public class TooManyRequestsException extends RuntimeException {

    private final long retryAfterSeconds;

    public TooManyRequestsException(String message, long retryAfterSeconds) {
        super(message);
        this.retryAfterSeconds = Math.max(1, retryAfterSeconds);
    }

    public long getRetryAfterSeconds() {
        return retryAfterSeconds;
    }
}
