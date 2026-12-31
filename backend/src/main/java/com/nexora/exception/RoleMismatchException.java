package com.nexora.exception;

/**
 * Raised when valid credentials are used on the sign-in portal of a different
 * role, for example a technician signing in through the student portal.
 */
public class RoleMismatchException extends RuntimeException {

    public RoleMismatchException(String message) {
        super(message);
    }
}
