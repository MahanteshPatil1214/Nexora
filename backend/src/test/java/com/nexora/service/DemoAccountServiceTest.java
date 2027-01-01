package com.nexora.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.nexora.config.DemoAccounts;
import com.nexora.dto.AuthResponse;
import com.nexora.dto.DemoInfoResponse;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.exception.ResourceNotFoundException;
import com.nexora.repository.UserRepository;
import com.nexora.security.JwtService;
import java.time.LocalDateTime;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class DemoAccountServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private JwtService jwtService;
    @Mock
    private RefreshTokenService refreshTokenService;
    @Mock
    private AuditService auditService;

    @BeforeEach
    void setUp() {
        org.mockito.Mockito.lenient()
                .when(refreshTokenService.issue(any(User.class), any(), any()))
                .thenReturn(new RefreshTokenService.IssuedRefreshToken("refresh-token", 1_209_600L));
        org.mockito.Mockito.lenient().when(jwtService.getExpirationSeconds()).thenReturn(900L);
    }

    @Test
    void info_isDisabledWhenDemoModeIsOff() {
        DemoInfoResponse info = service(false).info();

        assertThat(info.enabled()).isFalse();
        assertThat(info.accounts()).isEmpty();
    }

    @Test
    void info_listsAllThreeDemoAccountsWhenEnabled() {
        DemoInfoResponse info = service(true).info();

        assertThat(info.enabled()).isTrue();
        assertThat(info.accounts()).hasSize(3);
        assertThat(info.accounts()).extracting(account -> account.role())
                .containsExactly(Role.REQUESTER, Role.TECHNICIAN, Role.ADMIN);
        assertThat(info.accounts().get(0).email()).isEqualTo(DemoAccounts.STUDENT_EMAIL);
        assertThat(info.accounts().get(0).label()).isEqualTo("Student");
        assertThat(info.accounts().get(0).portal()).isEqualTo("student");
        assertThat(info.accounts().get(1).email()).isEqualTo(DemoAccounts.TECHNICIAN_EMAIL);
        assertThat(info.accounts().get(2).email()).isEqualTo(DemoAccounts.ADMIN_EMAIL);
        assertThat(info.accounts().get(2).role()).isEqualTo(Role.ADMIN);
    }

    @Test
    void login_rejectsWhenDemoModeIsOff() {
        DemoAccountService service = service(false);

        assertThatThrownBy(() -> service.login(Role.REQUESTER))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Demo mode is not enabled");
        verifyNoInteractions(userRepository, jwtService, refreshTokenService, auditService);
    }

    @Test
    void login_issuesSessionForSeededDemoStudent() {
        User admin = user(1L, DemoAccounts.ADMIN_NAME, DemoAccounts.ADMIN_EMAIL, Role.ADMIN);
        User student = user(2L, DemoAccounts.STUDENT_NAME, DemoAccounts.STUDENT_EMAIL, Role.REQUESTER);
        when(userRepository.findByEmailIgnoreCase(DemoAccounts.ADMIN_EMAIL)).thenReturn(Optional.of(admin));
        when(userRepository.findByEmailIgnoreCase(DemoAccounts.STUDENT_EMAIL)).thenReturn(Optional.of(student));
        when(jwtService.generateToken(student)).thenReturn("demo-access-token");

        AuthResponse response = service(true).login(Role.REQUESTER);

        assertThat(response.token()).isEqualTo("demo-access-token");
        assertThat(response.refreshToken()).isEqualTo("refresh-token");
        assertThat(response.expiresInSeconds()).isEqualTo(900L);
        assertThat(response.user().email()).isEqualTo(DemoAccounts.STUDENT_EMAIL);
        assertThat(response.user().role()).isEqualTo(Role.REQUESTER);
        verify(refreshTokenService).issue(eq(student), any(), any());
        verify(auditService).record(eq(2L), eq(DemoAccounts.STUDENT_EMAIL), eq(AuditActions.LOGIN_SUCCESS),
                eq("USER"), eq(2L), eq("Signed in via demo mode as REQUESTER"));
    }

    @Test
    void login_rejectsWhenDemoDataWasNotSeeded() {
        when(userRepository.findByEmailIgnoreCase(DemoAccounts.ADMIN_EMAIL)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service(true).login(Role.REQUESTER))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Demo account is not available");
        verify(refreshTokenService, never()).issue(any(), any(), any());
        verifyNoInteractions(jwtService, auditService);
    }

    @Test
    void login_rejectsWhenRoleAccountIsMissing() {
        User admin = user(1L, DemoAccounts.ADMIN_NAME, DemoAccounts.ADMIN_EMAIL, Role.ADMIN);
        when(userRepository.findByEmailIgnoreCase(DemoAccounts.ADMIN_EMAIL)).thenReturn(Optional.of(admin));
        when(userRepository.findByEmailIgnoreCase(DemoAccounts.TECHNICIAN_EMAIL)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service(true).login(Role.TECHNICIAN))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Demo account is not available");
        verifyNoInteractions(jwtService, auditService);
    }

    private DemoAccountService service(boolean enabled) {
        return new DemoAccountService(userRepository, jwtService, refreshTokenService, auditService, enabled);
    }

    private static User user(Long id, String name, String email, Role role) {
        User user = new User(name, email, "hash", role);
        user.setId(id);
        user.setActive(true);
        user.setCreatedAt(LocalDateTime.now());
        return user;
    }
}
