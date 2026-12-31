package com.nexora.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.nexora.dto.AuthResponse;
import com.nexora.dto.ChangePasswordRequest;
import com.nexora.dto.LoginRequest;
import com.nexora.dto.RegisterRequest;
import com.nexora.dto.UserResponse;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.exception.ConflictException;
import com.nexora.exception.GlobalExceptionHandler;
import com.nexora.exception.InvalidRefreshTokenException;
import com.nexora.exception.RoleMismatchException;
import com.nexora.exception.TooManyRequestsException;
import com.nexora.security.AppUserPrincipal;
import com.nexora.service.AuthService;
import java.time.LocalDateTime;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.core.Authentication;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

@ExtendWith(MockitoExtension.class)
class AuthControllerTest {

    @Mock
    private AuthService authService;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(new AuthController(authService))
                .setControllerAdvice(new GlobalExceptionHandler())
                .build();
    }

    @Test
    void register_returns201WithCreatedUser() throws Exception {
        UserResponse response = new UserResponse(1L, "Asha", "asha@example.com", Role.REQUESTER,
                null, null, true, LocalDateTime.now());
        when(authService.register(any(RegisterRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Asha","email":"asha@example.com","password":"test-student-pass"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.name").value("Asha"))
                .andExpect(jsonPath("$.email").value("asha@example.com"))
                .andExpect(jsonPath("$.role").value("REQUESTER"))
                .andExpect(jsonPath("$.active").value(true))
                .andExpect(jsonPath("$.passwordHash").doesNotExist())
                .andExpect(jsonPath("$.password").doesNotExist());
    }

    @Test
    void register_returns400WhenFieldsAreInvalid() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"A","email":"not-an-email","password":"short"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.fieldErrors.name").exists())
                .andExpect(jsonPath("$.fieldErrors.email").exists())
                .andExpect(jsonPath("$.fieldErrors.password").exists());

        verifyNoInteractions(authService);
    }

    @Test
    void register_returns409ForDuplicateEmail() throws Exception {
        when(authService.register(any(RegisterRequest.class)))
                .thenThrow(new ConflictException("An account with email 'asha@example.com' already exists"));

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"name":"Asha","email":"asha@example.com","password":"test-student-pass"}
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.message").value("An account with email 'asha@example.com' already exists"));
    }

    @Test
    void login_returnsTokenOnSuccess() throws Exception {
        UserResponse user = new UserResponse(1L, "Asha", "asha@example.com", Role.REQUESTER,
                null, null, true, LocalDateTime.now());
        when(authService.login(any(LoginRequest.class)))
                .thenReturn(AuthResponse.of("jwt-token", 3600, user));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"asha@example.com","password":"test-student-pass"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("jwt-token"))
                .andExpect(jsonPath("$.tokenType").value("Bearer"))
                .andExpect(jsonPath("$.expiresInSeconds").value(3600))
                .andExpect(jsonPath("$.user.email").value("asha@example.com"))
                .andExpect(jsonPath("$.user.role").value("REQUESTER"))
                .andExpect(jsonPath("$.user.passwordHash").doesNotExist());
    }

    @Test
    void login_passesRolePortalAndReturns403OnRoleMismatch() throws Exception {
        when(authService.login(any(LoginRequest.class)))
                .thenThrow(new RoleMismatchException(
                        "This account is registered as Technician, not Student. Use the Technician login instead."));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"tech@example.com","password":"test-student-pass","role":"REQUESTER"}
                                """))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403))
                .andExpect(jsonPath("$.message").value(
                        "This account is registered as Technician, not Student. Use the Technician login instead."));
    }

    @Test
    void login_returns401ForBadCredentials() throws Exception {
        when(authService.login(any(LoginRequest.class)))
                .thenThrow(new BadCredentialsException("Invalid email or password"));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"asha@example.com","password":"test-wrong-pass"}
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Invalid email or password"));
    }

    @Test
    void login_returns429WithRetryAfterWhenLockedOut() throws Exception {
        when(authService.login(any(LoginRequest.class)))
                .thenThrow(new TooManyRequestsException(
                        "Too many failed sign-in attempts. Please try again in 10 minutes.", 600));

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"asha@example.com","password":"test-wrong-pass"}
                                """))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string("Retry-After", "600"))
                .andExpect(jsonPath("$.status").value(429))
                .andExpect(jsonPath("$.message").value(
                        "Too many failed sign-in attempts. Please try again in 10 minutes."));
    }

    @Test
    void refresh_returnsNewTokenPair() throws Exception {
        UserResponse user = new UserResponse(1L, "Asha", "asha@example.com", Role.REQUESTER,
                null, null, true, LocalDateTime.now());
        when(authService.refresh("old-refresh-token"))
                .thenReturn(AuthResponse.of("new-jwt-token", 3600, "new-refresh-token", 1_209_600, user));

        mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"refreshToken":"old-refresh-token"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("new-jwt-token"))
                .andExpect(jsonPath("$.refreshToken").value("new-refresh-token"))
                .andExpect(jsonPath("$.refreshExpiresInSeconds").value(1_209_600))
                .andExpect(jsonPath("$.user.email").value("asha@example.com"));
    }

    @Test
    void refresh_returns401ForInvalidToken() throws Exception {
        when(authService.refresh("bad-token"))
                .thenThrow(new InvalidRefreshTokenException("Refresh token is invalid or expired"));

        mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"refreshToken":"bad-token"}
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value("Refresh token is invalid or expired"));
    }

    @Test
    void refresh_validatesMissingToken() throws Exception {
        mockMvc.perform(post("/api/auth/refresh")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"refreshToken":""}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.refreshToken").exists());

        verifyNoInteractions(authService);
    }

    @Test
    void logout_returns204AndRevokesRefreshToken() throws Exception {
        mockMvc.perform(post("/api/auth/logout")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"refreshToken":"refresh-token"}
                                """))
                .andExpect(status().isNoContent());

        verify(authService).logout("refresh-token");
    }

    @Test
    void logout_isIdempotentWithoutBody() throws Exception {
        mockMvc.perform(post("/api/auth/logout")).andExpect(status().isNoContent());

        verify(authService).logout(null);
    }

    @Test
    void logoutAll_requiresAuthenticationAndUsesCurrentUser() throws Exception {
        mockMvc.perform(post("/api/auth/logout-all")).andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/logout-all").principal(authentication(1L, Role.REQUESTER)))
                .andExpect(status().isNoContent());

        verify(authService).logoutAll(1L);
    }

    @Test
    void login_returns400WhenFieldsAreMissing() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"","password":""}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value("Validation failed"))
                .andExpect(jsonPath("$.fieldErrors.email").exists())
                .andExpect(jsonPath("$.fieldErrors.password").exists());

        verifyNoInteractions(authService);
    }

    @Test
    void me_returnsCurrentUser() throws Exception {
        User user = new User("Asha", "asha@example.com", "hash", Role.TECHNICIAN);
        user.setId(1L);
        user.setActive(true);
        AppUserPrincipal principal = new AppUserPrincipal(user);
        UsernamePasswordAuthenticationToken authentication =
                UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.getAuthorities());

        UserResponse response = new UserResponse(1L, "Asha", "asha@example.com", Role.TECHNICIAN,
                2L, "IT", true, LocalDateTime.now());
        when(authService.getCurrentUser(1L)).thenReturn(response);

        mockMvc.perform(get("/api/auth/me").principal(authentication))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.email").value("asha@example.com"))
                .andExpect(jsonPath("$.role").value("TECHNICIAN"))
                .andExpect(jsonPath("$.departmentName").value("IT"));
    }

    @Test
    void me_returns401WithoutAuthentication() throws Exception {
        mockMvc.perform(get("/api/auth/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401))
                .andExpect(jsonPath("$.message").value("Authentication is required"));

        verifyNoInteractions(authService);
    }

    @Test
    void changePassword_returns204AndUsesAuthenticatedUserId() throws Exception {
        Authentication authentication = authentication(1L, Role.REQUESTER);

        mockMvc.perform(post("/api/auth/change-password")
                        .principal(authentication)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"currentPassword":"test-student-pass","newPassword":"test-new-pass"}
                                """))
                .andExpect(status().isNoContent());

        verify(authService).changePassword(eq(1L), any(ChangePasswordRequest.class));
    }

    @Test
    void changePassword_validatesFieldsAndRequiresAuthentication() throws Exception {
        mockMvc.perform(post("/api/auth/change-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"currentPassword":"test-student-pass","newPassword":"test-new-pass"}
                                """))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/auth/change-password")
                        .principal(authentication(1L, Role.REQUESTER))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"currentPassword":"","newPassword":"short"}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.currentPassword").exists())
                .andExpect(jsonPath("$.fieldErrors.newPassword").exists());

        verifyNoInteractions(authService);
    }

    private static Authentication authentication(Long id, Role role) {
        User user = new User("Asha", "asha@example.com", "hash", role);
        user.setId(id);
        user.setActive(true);
        AppUserPrincipal principal = new AppUserPrincipal(user);
        return UsernamePasswordAuthenticationToken.authenticated(principal, null, principal.getAuthorities());
    }
}
