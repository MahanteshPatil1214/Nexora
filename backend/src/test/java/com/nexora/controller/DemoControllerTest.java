package com.nexora.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.nexora.dto.AuthResponse;
import com.nexora.dto.DemoAccountResponse;
import com.nexora.dto.DemoInfoResponse;
import com.nexora.dto.UserResponse;
import com.nexora.entity.Role;
import com.nexora.exception.GlobalExceptionHandler;
import com.nexora.exception.ResourceNotFoundException;
import com.nexora.service.DemoAccountService;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

@ExtendWith(MockitoExtension.class)
class DemoControllerTest {

    @Mock
    private DemoAccountService demoAccountService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new DemoController(demoAccountService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void accounts_returnsDisabledInfoByDefault() throws Exception {
        when(demoAccountService.info()).thenReturn(DemoInfoResponse.disabled());

        mockMvc.perform(get("/api/demo/accounts"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(false))
                .andExpect(jsonPath("$.accounts").isEmpty());
    }

    @Test
    void accounts_listsDemoRolesWhenEnabled() throws Exception {
        when(demoAccountService.info()).thenReturn(new DemoInfoResponse(true, List.of(
                new DemoAccountResponse(Role.REQUESTER, "Student", "Priya Sharma",
                        "priya.sharma@nexora.local", "student"))));

        mockMvc.perform(get("/api/demo/accounts"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(true))
                .andExpect(jsonPath("$.accounts[0].role").value("REQUESTER"))
                .andExpect(jsonPath("$.accounts[0].portal").value("student"))
                .andExpect(jsonPath("$.accounts[0].email").value("priya.sharma@nexora.local"));
    }

    @Test
    void login_returnsTokensForRequestedRole() throws Exception {
        UserResponse user = new UserResponse(2L, "Priya Sharma", "priya.sharma@nexora.local",
                Role.REQUESTER, 1L, "Computer Science", true, LocalDateTime.now());
        when(demoAccountService.login(Role.REQUESTER))
                .thenReturn(AuthResponse.of("demo-token", 900, "refresh-token", 1_209_600L, user));

        mockMvc.perform(post("/api/demo/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"role":"REQUESTER"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("demo-token"))
                .andExpect(jsonPath("$.refreshToken").value("refresh-token"))
                .andExpect(jsonPath("$.user.email").value("priya.sharma@nexora.local"))
                .andExpect(jsonPath("$.user.role").value("REQUESTER"));
    }

    @Test
    void login_requiresRole() throws Exception {
        mockMvc.perform(post("/api/demo/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.role").exists());

        verifyNoInteractions(demoAccountService);
    }

    @Test
    void login_returns404WhenDemoModeIsDisabled() throws Exception {
        when(demoAccountService.login(any()))
                .thenThrow(new ResourceNotFoundException("Demo mode is not enabled"));

        mockMvc.perform(post("/api/demo/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"role":"ADMIN"}
                                """))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.message").value("Demo mode is not enabled"));
    }
}
