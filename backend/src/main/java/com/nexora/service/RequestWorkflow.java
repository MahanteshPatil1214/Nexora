package com.nexora.service;

import com.nexora.entity.RequestStatus;
import com.nexora.entity.Role;
import java.util.EnumMap;
import java.util.Map;
import java.util.Optional;

/**
 * The status transition table from the Nexora specification:
 *
 * OPEN         -> ASSIGNED     ADMIN
 * OPEN         -> REJECTED     ADMIN (reason required)
 * OPEN         -> CANCELLED    REQUESTER (own request)
 * ASSIGNED     -> IN_PROGRESS  Assigned technician
 * IN_PROGRESS  -> RESOLVED     Assigned technician (resolution notes required)
 * RESOLVED     -> CLOSED       Requester (confirms fix)
 * RESOLVED     -> REOPENED     Requester (reason required)
 * REOPENED     -> ASSIGNED     ADMIN
 *
 * Any other change is not present in the table and is rejected by the service.
 */
public final class RequestWorkflow {

    private static final Map<RequestStatus, Map<RequestStatus, Role>> TRANSITIONS =
            new EnumMap<>(RequestStatus.class);

    static {
        allow(RequestStatus.OPEN, RequestStatus.ASSIGNED, Role.ADMIN);
        allow(RequestStatus.OPEN, RequestStatus.REJECTED, Role.ADMIN);
        allow(RequestStatus.OPEN, RequestStatus.CANCELLED, Role.REQUESTER);
        allow(RequestStatus.ASSIGNED, RequestStatus.IN_PROGRESS, Role.TECHNICIAN);
        allow(RequestStatus.IN_PROGRESS, RequestStatus.RESOLVED, Role.TECHNICIAN);
        allow(RequestStatus.RESOLVED, RequestStatus.CLOSED, Role.REQUESTER);
        allow(RequestStatus.RESOLVED, RequestStatus.REOPENED, Role.REQUESTER);
        allow(RequestStatus.REOPENED, RequestStatus.ASSIGNED, Role.ADMIN);
    }

    private RequestWorkflow() {
    }

    private static void allow(RequestStatus from, RequestStatus to, Role role) {
        TRANSITIONS.computeIfAbsent(from, key -> new EnumMap<>(RequestStatus.class)).put(to, role);
    }

    /**
     * Returns the role allowed to move a request from {@code from} to {@code to},
     * or empty when the transition is not in the table.
     */
    public static Optional<Role> requiredRole(RequestStatus from, RequestStatus to) {
        return Optional.ofNullable(TRANSITIONS.getOrDefault(from, Map.of()).get(to));
    }

    public static boolean isAllowed(RequestStatus from, RequestStatus to) {
        return requiredRole(from, to).isPresent();
    }

    /**
     * Transitions that must carry a note: resolution notes when resolving and
     * a reason when reopening or rejecting. Cancelling needs no note.
     */
    public static boolean requiresNote(RequestStatus to) {
        return to == RequestStatus.RESOLVED
                || to == RequestStatus.REOPENED
                || to == RequestStatus.REJECTED;
    }

    public static String noteRequirementMessage(RequestStatus to) {
        return switch (to) {
            case RESOLVED -> "Resolution notes are required to resolve a request";
            case REOPENED -> "A reason is required to reopen a request";
            case REJECTED -> "A reason is required to reject a request";
            default -> null;
        };
    }
}
