package com.nexora.config;

import com.nexora.entity.Role;

/**
 * Canonical accounts seeded by {@link DemoDataSeeder} and used by the
 * one-click demo login. Keep these values aligned with the frontend demo
 * panel and the documentation.
 */
public final class DemoAccounts {

    public static final String STUDENT_EMAIL = "priya.sharma@nexora.local";
    public static final String STUDENT_NAME = "Priya Sharma";
    public static final String TECHNICIAN_EMAIL = "rohan.kulkarni@nexora.local";
    public static final String TECHNICIAN_NAME = "Rohan Kulkarni";
    public static final String ADMIN_EMAIL = "demo.admin@nexora.local";
    public static final String ADMIN_NAME = "Demo College Admin";

    public static final String STUDENT_PORTAL = "student";
    public static final String TECHNICIAN_PORTAL = "technician";
    public static final String ADMIN_PORTAL = "admin";

    private DemoAccounts() {
    }

    public static String emailFor(Role role) {
        return switch (role) {
            case REQUESTER -> STUDENT_EMAIL;
            case TECHNICIAN -> TECHNICIAN_EMAIL;
            case ADMIN -> ADMIN_EMAIL;
        };
    }

    public static String labelFor(Role role) {
        return switch (role) {
            case REQUESTER -> "Student";
            case TECHNICIAN -> "Technician";
            case ADMIN -> "College Admin";
        };
    }

    public static String nameFor(Role role) {
        return switch (role) {
            case REQUESTER -> STUDENT_NAME;
            case TECHNICIAN -> TECHNICIAN_NAME;
            case ADMIN -> ADMIN_NAME;
        };
    }

    public static String portalFor(Role role) {
        return switch (role) {
            case REQUESTER -> STUDENT_PORTAL;
            case TECHNICIAN -> TECHNICIAN_PORTAL;
            case ADMIN -> ADMIN_PORTAL;
        };
    }
}
