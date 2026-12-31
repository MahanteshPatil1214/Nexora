package com.nexora.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.nexora.entity.Request;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.security.AppUserPrincipal;
import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Path;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import org.junit.jupiter.api.Test;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;

class RequestAccessTest {

    private final RequestAccess requestAccess = new RequestAccess();

    private final User requester = user(10L, Role.REQUESTER);
    private final User otherRequester = user(11L, Role.REQUESTER);
    private final User technician = user(20L, Role.TECHNICIAN);
    private final User otherTechnician = user(21L, Role.TECHNICIAN);
    private final User admin = user(30L, Role.ADMIN);

    @Test
    void adminCanViewAnyRequest() {
        Request request = request(requester, null);

        assertThatCode(() -> requestAccess.checkCanView(request, principal(admin))).doesNotThrowAnyException();
    }

    @Test
    void requesterCanViewOnlyTheirOwnRequest() {
        Request request = request(requester, technician);

        assertThatCode(() -> requestAccess.checkCanView(request, principal(requester))).doesNotThrowAnyException();
        assertThatThrownBy(() -> requestAccess.checkCanView(request, principal(otherRequester)))
                .isInstanceOf(AccessDeniedException.class)
                .hasMessageContaining("permission");
    }

    @Test
    void technicianCanViewOnlyRequestsAssignedToThem() {
        Request assigned = request(requester, technician);
        Request assignedToSomeoneElse = request(requester, otherTechnician);
        Request unassigned = request(requester, null);

        assertThatCode(() -> requestAccess.checkCanView(assigned, principal(technician)))
                .doesNotThrowAnyException();
        assertThatThrownBy(() -> requestAccess.checkCanView(assignedToSomeoneElse, principal(technician)))
                .isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> requestAccess.checkCanView(unassigned, principal(technician)))
                .isInstanceOf(AccessDeniedException.class);
        assertThatThrownBy(() -> requestAccess.checkCanView(assigned, principal(otherRequester)))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    @SuppressWarnings({"unchecked", "rawtypes"})
    void visibilitySpec_forRequesterFiltersByCreatedBy() {
        Specification<Request> spec = requestAccess.visibilitySpec(principal(requester));
        CriteriaBuilder cb = mock(CriteriaBuilder.class);
        CriteriaQuery<Request> query = mock(CriteriaQuery.class);
        Root<Request> root = mock(Root.class);
        Path createdBy = mock(Path.class);
        Path id = mock(Path.class);
        Predicate predicate = mock(Predicate.class);
        when(root.get("createdBy")).thenReturn(createdBy);
        when(createdBy.get("id")).thenReturn(id);
        when(cb.equal(id, 10L)).thenReturn(predicate);

        assertThat(spec.toPredicate(root, query, cb)).isSameAs(predicate);
        verify(cb).equal(id, 10L);
    }

    @Test
    @SuppressWarnings({"unchecked", "rawtypes"})
    void visibilitySpec_forTechnicianFiltersByAssignedTo() {
        Specification<Request> spec = requestAccess.visibilitySpec(principal(technician));
        CriteriaBuilder cb = mock(CriteriaBuilder.class);
        CriteriaQuery<Request> query = mock(CriteriaQuery.class);
        Root<Request> root = mock(Root.class);
        Path assignedTo = mock(Path.class);
        Path id = mock(Path.class);
        Predicate predicate = mock(Predicate.class);
        when(root.get("assignedTo")).thenReturn(assignedTo);
        when(assignedTo.get("id")).thenReturn(id);
        when(cb.equal(id, 20L)).thenReturn(predicate);

        assertThat(spec.toPredicate(root, query, cb)).isSameAs(predicate);
        verify(cb).equal(id, 20L);
    }

    @Test
    @SuppressWarnings({"unchecked", "rawtypes"})
    void visibilitySpec_forAdminAllowsEverything() {
        Specification<Request> spec = requestAccess.visibilitySpec(principal(admin));
        CriteriaBuilder cb = mock(CriteriaBuilder.class);
        CriteriaQuery<Request> query = mock(CriteriaQuery.class);
        Root<Request> root = mock(Root.class);
        Predicate predicate = mock(Predicate.class);
        when(cb.conjunction()).thenReturn(predicate);

        assertThat(spec.toPredicate(root, query, cb)).isSameAs(predicate);
        verify(cb, never()).equal(any(), any());
        verify(root, never()).get(any(String.class));
    }

    private static Request request(User createdBy, User assignedTo) {
        Request request = new Request();
        request.setId(42L);
        request.setCreatedBy(createdBy);
        request.setAssignedTo(assignedTo);
        return request;
    }

    private static User user(Long id, Role role) {
        User user = new User("User " + id, "user" + id + "@example.com", "hash", role);
        user.setId(id);
        user.setActive(true);
        return user;
    }

    private static AppUserPrincipal principal(User user) {
        return new AppUserPrincipal(user);
    }
}
