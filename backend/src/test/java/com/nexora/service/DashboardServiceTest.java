package com.nexora.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.nexora.dto.DashboardResponse;
import com.nexora.dto.PageResponse;
import com.nexora.dto.RequestSummaryResponse;
import com.nexora.entity.RequestStatus;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.security.AppUserPrincipal;
import com.nexora.repository.RequestRepository;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    @Mock
    private RequestRepository requestRepository;

    @Mock
    private RequestService requestService;

    private DashboardService dashboardService;

    @BeforeEach
    void setUp() {
        dashboardService = new DashboardService(requestRepository, requestService);
    }

    @Test
    void requesterDashboardScopesCountsToOwnRequests() {
        when(requestRepository.countByStatusForCreator(10L)).thenReturn(List.of(
                new Object[]{RequestStatus.OPEN, 2L},
                new Object[]{RequestStatus.RESOLVED, 1L}
        ));
        AppUserPrincipal principal = principal(10L, Role.REQUESTER);
        stubRecent(principal);

        DashboardResponse response = dashboardService.dashboard(principal);

        assertThat(response.role()).isEqualTo("REQUESTER");
        assertThat(response.total()).isEqualTo(3);
        assertThat(response.byStatus()).hasSize(RequestStatus.values().length);
        assertThat(response.byStatus().get("OPEN")).isEqualTo(2);
        assertThat(response.byStatus().get("RESOLVED")).isEqualTo(1);
        assertThat(response.byStatus().get("CLOSED")).isZero();
        assertThat(response.recentRequests()).hasSize(1);
        verify(requestRepository).countByStatusForCreator(10L);
        verify(requestRepository, never()).countByStatusForAssignee(any());
        verify(requestRepository, never()).countByStatus();
    }

    @Test
    void technicianDashboardScopesCountsToAssignedRequests() {
        when(requestRepository.countByStatusForAssignee(20L)).thenReturn(List.of(
                new Object[]{RequestStatus.ASSIGNED, 1L},
                new Object[]{RequestStatus.IN_PROGRESS, 2L}
        ));
        AppUserPrincipal principal = principal(20L, Role.TECHNICIAN);
        stubRecent(principal);

        DashboardResponse response = dashboardService.dashboard(principal);

        assertThat(response.role()).isEqualTo("TECHNICIAN");
        assertThat(response.total()).isEqualTo(3);
        assertThat(response.byStatus().get("ASSIGNED")).isEqualTo(1);
        assertThat(response.byStatus().get("IN_PROGRESS")).isEqualTo(2);
        assertThat(response.byStatus().get("OPEN")).isZero();
        verify(requestRepository).countByStatusForAssignee(20L);
        verify(requestRepository, never()).countByStatusForCreator(any());
        verify(requestRepository, never()).countByStatus();
    }

    @Test
    void adminDashboardUsesOrganisationWideCounts() {
        when(requestRepository.countByStatus()).thenReturn(List.<Object[]>of(
                new Object[]{RequestStatus.OPEN, 5L}
        ));
        AppUserPrincipal principal = principal(1L, Role.ADMIN);
        stubRecent(principal);

        DashboardResponse response = dashboardService.dashboard(principal);

        assertThat(response.role()).isEqualTo("ADMIN");
        assertThat(response.total()).isEqualTo(5);
        assertThat(response.byStatus().get("OPEN")).isEqualTo(5);
        assertThat(response.byStatus()).hasSize(RequestStatus.values().length);
        verify(requestRepository).countByStatus();
        verify(requestRepository, never()).countByStatusForCreator(any());
        verify(requestRepository, never()).countByStatusForAssignee(any());
    }

    private void stubRecent(AppUserPrincipal principal) {
        RequestSummaryResponse recent = new RequestSummaryResponse(
                1L, "NXR-1024", "Projector not working", "Lab 2", 2L, "AV Equipment",
                com.nexora.entity.Priority.HIGH, RequestStatus.OPEN,
                principal.getId(), principal.getName(), null, null, null, null);
        when(requestService.list(isNull(), isNull(), isNull(), eq(0), eq(5), eq(principal)))
                .thenReturn(new PageResponse<>(List.of(recent), 0, 5, 1, 1, true, true));
    }

    private static AppUserPrincipal principal(Long id, Role role) {
        User user = new User("User " + id, "user" + id + "@example.com", "hash", role);
        user.setId(id);
        user.setActive(true);
        return new AppUserPrincipal(user);
    }
}
