package com.nexora.service;

import com.nexora.entity.Request;
import com.nexora.entity.Role;
import com.nexora.security.AppUserPrincipal;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Component;

/**
 * Central place for ownership rules on requests:
 *  - ADMIN can see every request
 *  - TECHNICIAN can see requests assigned to them
 *  - REQUESTER can see only requests they created
 */
@Component
public class RequestAccess {

    public void checkCanView(Request request, AppUserPrincipal user) {
        if (user.getRole() == Role.ADMIN) {
            return;
        }
        if (user.getRole() == Role.TECHNICIAN) {
            if (request.getAssignedTo() != null && request.getAssignedTo().getId().equals(user.getId())) {
                return;
            }
            throw denied();
        }
        if (request.getCreatedBy() != null && request.getCreatedBy().getId().equals(user.getId())) {
            return;
        }
        throw denied();
    }

    /**
     * Specification that limits a request query to the rows the given user may see.
     */
    public Specification<Request> visibilitySpec(AppUserPrincipal user) {
        if (user.getRole() == Role.ADMIN) {
            return (root, query, cb) -> cb.conjunction();
        }
        if (user.getRole() == Role.TECHNICIAN) {
            return (root, query, cb) -> cb.equal(root.get("assignedTo").get("id"), user.getId());
        }
        return (root, query, cb) -> cb.equal(root.get("createdBy").get("id"), user.getId());
    }

    private static AccessDeniedException denied() {
        return new AccessDeniedException("You do not have permission to access this request");
    }
}
