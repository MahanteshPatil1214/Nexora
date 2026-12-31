package com.nexora.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.nexora.dto.DashboardResponse;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.exception.GlobalExceptionHandler;
import com.nexora.security.AppUserPrincipal;
import com.nexora.service.DashboardService;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

@ExtendWith(MockitoExtension.class)
class DashboardControllerTest {

    @Mock
    private DashboardService dashboardService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new DashboardController(dashboardService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void dashboardReturnsRoleScopedSummaryForRequester() throws Exception {
        when(dashboardService.dashboard(any(AppUserPrincipal.class))).thenReturn(
                new DashboardResponse("REQUESTER", 3, Map.of("OPEN", 2L, "RESOLVED", 1L), List.of()));

        mockMvc.perform(get("/api/dashboard").principal(authentication(10L, Role.REQUESTER)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("REQUESTER"))
                .andExpect(jsonPath("$.total").value(3))
                .andExpect(jsonPath("$.byStatus.OPEN").value(2))
                .andExpect(jsonPath("$.recentRequests").isArray());
    }

    private static Authentication authentication(Long id, Role role) {
        User user = new User("User " + id, "user" + id + "@example.com", "hash", role);
        user.setId(id);
        user.setActive(true);
        AppUserPrincipal principal = new AppUserPrincipal(user);
        return UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.getAuthorities());
    }
}
