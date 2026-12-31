package com.nexora.service;

/**
 * Stable action names written to the audit log. Keeping them as constants
 * makes filtering and alerting predictable.
 */
public final class AuditActions {

    private AuditActions() {
    }

    // Authentication
    public static final String LOGIN_SUCCESS = "LOGIN_SUCCESS";
    public static final String LOGIN_FAILED = "LOGIN_FAILED";
    public static final String LOGIN_BLOCKED = "LOGIN_BLOCKED";
    public static final String LOGIN_ROLE_MISMATCH = "LOGIN_ROLE_MISMATCH";
    public static final String TOKEN_REFRESHED = "TOKEN_REFRESHED";
    public static final String LOGOUT = "LOGOUT";
    public static final String LOGOUT_ALL = "LOGOUT_ALL";
    public static final String USER_REGISTERED = "USER_REGISTERED";
    public static final String PASSWORD_CHANGED = "PASSWORD_CHANGED";

    // User management
    public static final String USER_CREATED = "USER_CREATED";
    public static final String USER_ROLE_CHANGED = "USER_ROLE_CHANGED";
    public static final String PASSWORD_RESET = "PASSWORD_RESET";

    // Requests
    public static final String REQUEST_CREATED = "REQUEST_CREATED";
    public static final String REQUEST_ASSIGNED = "REQUEST_ASSIGNED";
    public static final String REQUEST_PRIORITY_CHANGED = "REQUEST_PRIORITY_CHANGED";
    public static final String REQUEST_STATUS_CHANGED = "REQUEST_STATUS_CHANGED";

    // Reference data
    public static final String DEPARTMENT_CREATED = "DEPARTMENT_CREATED";
    public static final String DEPARTMENT_UPDATED = "DEPARTMENT_UPDATED";
    public static final String CATEGORY_CREATED = "CATEGORY_CREATED";
    public static final String CATEGORY_UPDATED = "CATEGORY_UPDATED";
}
