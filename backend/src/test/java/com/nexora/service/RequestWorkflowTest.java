package com.nexora.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.nexora.entity.RequestStatus;
import com.nexora.entity.Role;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class RequestWorkflowTest {

    @Test
    void allowsExactlyTheEightTransitionsFromTheSpecification() {
        List<String> allowed = new ArrayList<>();
        for (RequestStatus from : RequestStatus.values()) {
            for (RequestStatus to : RequestStatus.values()) {
                if (RequestWorkflow.isAllowed(from, to)) {
                    allowed.add(from + "->" + to);
                }
            }
        }

        assertThat(allowed).containsExactlyInAnyOrder(
                "OPEN->ASSIGNED",
                "OPEN->REJECTED",
                "OPEN->CANCELLED",
                "ASSIGNED->IN_PROGRESS",
                "IN_PROGRESS->RESOLVED",
                "RESOLVED->CLOSED",
                "RESOLVED->REOPENED",
                "REOPENED->ASSIGNED"
        );
    }

    @Test
    void requiredRole_matchesTheSpecificationForEachAllowedTransition() {
        assertThat(RequestWorkflow.requiredRole(RequestStatus.OPEN, RequestStatus.ASSIGNED)).contains(Role.ADMIN);
        assertThat(RequestWorkflow.requiredRole(RequestStatus.OPEN, RequestStatus.REJECTED)).contains(Role.ADMIN);
        assertThat(RequestWorkflow.requiredRole(RequestStatus.OPEN, RequestStatus.CANCELLED)).contains(Role.REQUESTER);
        assertThat(RequestWorkflow.requiredRole(RequestStatus.ASSIGNED, RequestStatus.IN_PROGRESS)).contains(Role.TECHNICIAN);
        assertThat(RequestWorkflow.requiredRole(RequestStatus.IN_PROGRESS, RequestStatus.RESOLVED)).contains(Role.TECHNICIAN);
        assertThat(RequestWorkflow.requiredRole(RequestStatus.RESOLVED, RequestStatus.CLOSED)).contains(Role.REQUESTER);
        assertThat(RequestWorkflow.requiredRole(RequestStatus.RESOLVED, RequestStatus.REOPENED)).contains(Role.REQUESTER);
        assertThat(RequestWorkflow.requiredRole(RequestStatus.REOPENED, RequestStatus.ASSIGNED)).contains(Role.ADMIN);
    }

    @Test
    void requiredRole_isEmptyForDisallowedTransition() {
        assertThat(RequestWorkflow.requiredRole(RequestStatus.OPEN, RequestStatus.CLOSED)).isEmpty();
        assertThat(RequestWorkflow.requiredRole(RequestStatus.CLOSED, RequestStatus.OPEN)).isEmpty();
        assertThat(RequestWorkflow.requiredRole(RequestStatus.OPEN, RequestStatus.OPEN)).isEmpty();
    }

    @Test
    void requiresNote_onlyForResolvedReopenedAndRejected() {
        assertThat(RequestWorkflow.requiresNote(RequestStatus.RESOLVED)).isTrue();
        assertThat(RequestWorkflow.requiresNote(RequestStatus.REOPENED)).isTrue();
        assertThat(RequestWorkflow.requiresNote(RequestStatus.REJECTED)).isTrue();

        assertThat(RequestWorkflow.requiresNote(RequestStatus.ASSIGNED)).isFalse();
        assertThat(RequestWorkflow.requiresNote(RequestStatus.IN_PROGRESS)).isFalse();
        assertThat(RequestWorkflow.requiresNote(RequestStatus.CLOSED)).isFalse();
        assertThat(RequestWorkflow.requiresNote(RequestStatus.CANCELLED)).isFalse();
    }

    @Test
    void noteRequirementMessage_describesEachRequiredNote() {
        assertThat(RequestWorkflow.noteRequirementMessage(RequestStatus.RESOLVED)).contains("Resolution notes");
        assertThat(RequestWorkflow.noteRequirementMessage(RequestStatus.REOPENED)).contains("reopen");
        assertThat(RequestWorkflow.noteRequirementMessage(RequestStatus.REJECTED)).contains("reject");
        assertThat(RequestWorkflow.noteRequirementMessage(RequestStatus.CLOSED)).isNull();
    }
}
