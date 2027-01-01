package com.nexora.controller;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.nexora.config.SecurityConfig;
import com.nexora.dto.AuthResponse;
import com.nexora.dto.DemoInfoResponse;
import com.nexora.dto.UserResponse;
import com.nexora.entity.Role;
import com.nexora.security.CustomUserDetailsService;
import com.nexora.security.JwtAuthenticationFilter;
import com.nexora.security.JwtService;
import com.nexora.security.RestAccessDeniedHandler;
import com.nexora.security.RestAuthenticationEntryPoint;
import com.nexora.service.DemoAccountService;
import java.time.LocalDateTime;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = DemoController.class)
@Import({
        SecurityConfig.class,
        JwtAuthenticationFilter.class,
        RestAuthenticationEntryPoint.class,
        RestAccessDeniedHandler.class
})
class DemoSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private DemoAccountService demoAccountService;

    @MockitoBean
    private JwtService jwtService;

    @MockitoBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    void demoAccountsEndpointIsPubliclyReadable() throws Exception {
        when(demoAccountService.info()).thenReturn(DemoInfoResponse.disabled());

        mockMvc.perform(get("/api/demo/accounts"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.enabled").value(false))
                .andExpect(jsonPath("$.accounts").isEmpty());
    }

    @Test
    void demoLoginEndpointIsPubliclyAccessible() throws Exception {
        UserResponse user = new UserResponse(2L, "Priya Sharma", "priya.sharma@nexora.local",
                Role.REQUESTER, 1L, "Computer Science", true, LocalDateTime.now());
        when(demoAccountService.login(Role.REQUESTER))
                .thenReturn(AuthResponse.of("demo-token", 900, "demo-refresh", 1_209_600L, user));

        mockMvc.perform(post("/api/demo/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"role":"REQUESTER"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("demo-token"))
                .andExpect(jsonPath("$.user.role").value("REQUESTER"));
    }
}
