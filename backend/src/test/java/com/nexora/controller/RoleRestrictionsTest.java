package com.nexora.controller;

import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.nexora.config.SecurityConfig;
import com.nexora.dto.ReportSummaryResponse;
import com.nexora.security.CustomUserDetailsService;
import com.nexora.security.JwtAuthenticationFilter;
import com.nexora.security.JwtService;
import com.nexora.security.RestAccessDeniedHandler;
import com.nexora.security.RestAuthenticationEntryPoint;
import com.nexora.dto.PageResponse;
import com.nexora.service.AuditQueryService;
import com.nexora.service.CategoryService;
import com.nexora.service.DepartmentService;
import com.nexora.service.ReportService;
import com.nexora.service.RequestService;
import com.nexora.service.UserService;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = {
        UserController.class,
        DepartmentController.class,
        CategoryController.class,
        ReportController.class,
        RequestController.class,
        AuditLogController.class
})
@Import({
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        RestAuthenticationEntryPoint.class,
        RestAccessDeniedHandler.class
})
class RoleRestrictionsTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private UserService userService;

    @MockitoBean
    private DepartmentService departmentService;

    @MockitoBean
    private CategoryService categoryService;

    @MockitoBean
    private ReportService reportService;

    @MockitoBean
    private RequestService requestService;

    @MockitoBean
    private AuditQueryService auditQueryService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    void unauthenticatedRequestIsRejectedWith401() throws Exception {
        mockMvc.perform(get("/api/requests"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Authentication is required to access this resource"));
    }

    @Test
    @WithMockUser(roles = "REQUESTER")
    void requesterCannotListUsers() throws Exception {
        mockMvc.perform(get("/api/users")).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "REQUESTER")
    void requesterCannotViewReports() throws Exception {
        mockMvc.perform(get("/api/reports/summary")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/reports/workload")).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "REQUESTER")
    void requesterCannotCreateDepartments() throws Exception {
        mockMvc.perform(post("/api/departments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"IT\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "TECHNICIAN")
    void technicianCannotManageCategories() throws Exception {
        mockMvc.perform(post("/api/categories")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Network\",\"departmentId\":1}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "REQUESTER")
    void requesterCannotViewAuditLogs() throws Exception {
        mockMvc.perform(get("/api/audit-logs")).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "TECHNICIAN")
    void technicianCannotViewAuditLogs() throws Exception {
        mockMvc.perform(get("/api/audit-logs")).andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminCanViewAuditLogs() throws Exception {
        when(auditQueryService.list(isNull(), isNull(), isNull(),
                org.mockito.ArgumentMatchers.eq(0), org.mockito.ArgumentMatchers.eq(25)))
                .thenReturn(new PageResponse<>(List.of(), 0, 25, 0, 0, true, true));

        mockMvc.perform(get("/api/audit-logs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content").isArray());
    }

    @Test
    @WithMockUser(roles = "TECHNICIAN")
    void technicianCannotViewUsersOrReports() throws Exception {
        mockMvc.perform(get("/api/users")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/reports/workload")).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/reports/recurring")).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/users/5/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"newPassword\":\"test-new-pass\"}"))
                .andExpect(status().isForbidden());
    }

    @Test
    @WithMockUser(roles = "REQUESTER")
    void requesterCanReadCategories() throws Exception {
        when(categoryService.list(isNull())).thenReturn(List.of());

        mockMvc.perform(get("/api/categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
    }

    @Test
    @WithMockUser(roles = "TECHNICIAN")
    void technicianCanReadCategories() throws Exception {
        when(categoryService.list(isNull())).thenReturn(List.of());

        mockMvc.perform(get("/api/categories")).andExpect(status().isOk());
    }

    @Test
    @WithMockUser(roles = "ADMIN")
    void adminCanListUsersAndViewReports() throws Exception {
        when(userService.list(isNull())).thenReturn(List.of());
        when(reportService.summary()).thenReturn(
                new ReportSummaryResponse(0, Map.of(), Map.of(), List.of()));

        mockMvc.perform(get("/api/users"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray());
        mockMvc.perform(get("/api/reports/summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(0));
    }
}
