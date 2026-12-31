package com.nexora.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import com.nexora.dto.AuthResponse;
import com.nexora.dto.ChangePasswordRequest;
import com.nexora.dto.LoginRequest;
import com.nexora.dto.RegisterRequest;
import com.nexora.dto.UserResponse;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.exception.BadRequestException;
import com.nexora.exception.ConflictException;
import com.nexora.exception.ResourceNotFoundException;
import com.nexora.exception.RoleMismatchException;
import com.nexora.repository.UserRepository;
import com.nexora.security.JwtService;
import java.time.LocalDateTime;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private JwtService jwtService;

    private PasswordEncoder passwordEncoder;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        authService = new AuthService(userRepository, passwordEncoder, jwtService);
    }

    @Test
    void register_createsRequesterWithHashedPassword() {
        when(userRepository.existsByEmailIgnoreCase("student@example.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User user = invocation.getArgument(0);
            user.setId(1L);
            user.setCreatedAt(LocalDateTime.now());
            return user;
        });

        UserResponse response = authService.register(
                new RegisterRequest("  Asha Student ", " Student@Example.com ", "test-student-pass"));

        assertThat(response.id()).isEqualTo(1L);
        assertThat(response.name()).isEqualTo("Asha Student");
        assertThat(response.email()).isEqualTo("student@example.com");
        assertThat(response.role()).isEqualTo(Role.REQUESTER);
        assertThat(response.active()).isTrue();

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User saved = captor.getValue();
        assertThat(saved.getPasswordHash()).isNotEqualTo("test-student-pass");
        assertThat(saved.getPasswordHash()).startsWith("$2");
        assertThat(passwordEncoder.matches("test-student-pass", saved.getPasswordHash())).isTrue();
        assertThat(saved.getRole()).isEqualTo(Role.REQUESTER);
        assertThat(saved.getActive()).isTrue();
    }

    @Test
    void register_rejectsDuplicateEmail() {
        when(userRepository.existsByEmailIgnoreCase("duplicate@example.com")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(
                new RegisterRequest("Asha", "duplicate@example.com", "test-student-pass")))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("duplicate@example.com");

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void register_neverAcceptsRoleFromCaller() {
        when(userRepository.existsByEmailIgnoreCase("student@example.com")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User user = invocation.getArgument(0);
            user.setId(2L);
            return user;
        });

        authService.register(new RegisterRequest("Asha", "student@example.com", "test-student-pass"));

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        assertThat(captor.getValue().getRole()).isEqualTo(Role.REQUESTER);
    }

    @Test
    void login_returnsTokenForValidCredentials() {
        User user = activeUser("student@example.com");
        when(userRepository.findByEmailIgnoreCase("student@example.com")).thenReturn(Optional.of(user));
        when(jwtService.generateToken(user)).thenReturn("signed.jwt.token");
        when(jwtService.getExpirationSeconds()).thenReturn(3600L);

        AuthResponse response = authService.login(new LoginRequest(" Student@Example.com ", "test-student-pass"));

        assertThat(response.token()).isEqualTo("signed.jwt.token");
        assertThat(response.tokenType()).isEqualTo("Bearer");
        assertThat(response.expiresInSeconds()).isEqualTo(3600L);
        assertThat(response.user().id()).isEqualTo(1L);
        assertThat(response.user().email()).isEqualTo("student@example.com");
        assertThat(response.user().role()).isEqualTo(Role.REQUESTER);
    }

    @Test
    void login_allowsMatchingRolePortal() {
        User user = activeUser("student@example.com");
        when(userRepository.findByEmailIgnoreCase("student@example.com")).thenReturn(Optional.of(user));
        when(jwtService.generateToken(user)).thenReturn("signed.jwt.token");
        when(jwtService.getExpirationSeconds()).thenReturn(3600L);

        AuthResponse response = authService.login(
                new LoginRequest("student@example.com", "test-student-pass", Role.REQUESTER));

        assertThat(response.user().role()).isEqualTo(Role.REQUESTER);
    }

    @Test
    void login_rejectsWrongRolePortal() {
        User user = activeUser("student@example.com");
        when(userRepository.findByEmailIgnoreCase("student@example.com")).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> authService.login(
                new LoginRequest("student@example.com", "test-student-pass", Role.ADMIN)))
                .isInstanceOf(RoleMismatchException.class)
                .hasMessage("This account is registered as Student, not College Admin. Use the Student login instead.");

        verifyNoInteractions(jwtService);
    }

    @Test
    void login_withoutRoleStaysBackwardCompatible() {
        User user = activeUser("student@example.com");
        when(userRepository.findByEmailIgnoreCase("student@example.com")).thenReturn(Optional.of(user));
        when(jwtService.generateToken(user)).thenReturn("signed.jwt.token");
        when(jwtService.getExpirationSeconds()).thenReturn(3600L);

        AuthResponse response = authService.login(new LoginRequest("student@example.com", "test-student-pass"));

        assertThat(response.token()).isEqualTo("signed.jwt.token");
    }

    @Test
    void login_rejectsUnknownEmail() {
        when(userRepository.findByEmailIgnoreCase("nobody@example.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(new LoginRequest("nobody@example.com", "test-student-pass")))
                .isInstanceOf(BadCredentialsException.class)
                .hasMessage("Invalid email or password");

        verifyNoInteractions(jwtService);
    }

    @Test
    void login_rejectsWrongPassword() {
        User user = activeUser("student@example.com");
        when(userRepository.findByEmailIgnoreCase("student@example.com")).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> authService.login(new LoginRequest("student@example.com", "test-wrong-pass")))
                .isInstanceOf(BadCredentialsException.class)
                .hasMessage("Invalid email or password");

        verifyNoInteractions(jwtService);
    }

    @Test
    void login_rejectsInactiveUser() {
        User user = activeUser("student@example.com");
        user.setActive(false);
        when(userRepository.findByEmailIgnoreCase("student@example.com")).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> authService.login(new LoginRequest("student@example.com", "test-student-pass")))
                .isInstanceOf(BadCredentialsException.class)
                .hasMessage("Invalid email or password");

        verifyNoInteractions(jwtService);
    }

    @Test
    void getCurrentUser_returnsUser() {
        User user = activeUser("student@example.com");
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        UserResponse response = authService.getCurrentUser(1L);

        assertThat(response.id()).isEqualTo(1L);
        assertThat(response.email()).isEqualTo("student@example.com");
        assertThat(response.role()).isEqualTo(Role.REQUESTER);
    }

    @Test
    void getCurrentUser_throwsWhenMissing() {
        when(userRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.getCurrentUser(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void changePassword_updatesHashWhenCurrentPasswordMatches() {
        User user = activeUser("student@example.com");
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        authService.changePassword(1L, new ChangePasswordRequest("test-student-pass", "test-new-pass"));

        assertThat(passwordEncoder.matches("test-new-pass", user.getPasswordHash())).isTrue();
        assertThat(passwordEncoder.matches("test-student-pass", user.getPasswordHash())).isFalse();
        verify(userRepository).save(user);
    }

    @Test
    void changePassword_rejectsWrongCurrentPassword() {
        User user = activeUser("student@example.com");
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> authService.changePassword(
                1L, new ChangePasswordRequest("test-wrong-pass", "test-new-pass")))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Current password is incorrect");

        assertThat(passwordEncoder.matches("test-student-pass", user.getPasswordHash())).isTrue();
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void changePassword_rejectsReusingCurrentPassword() {
        User user = activeUser("student@example.com");
        when(userRepository.findById(1L)).thenReturn(Optional.of(user));

        assertThatThrownBy(() -> authService.changePassword(
                1L, new ChangePasswordRequest("test-student-pass", "test-student-pass")))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("different");

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void changePassword_throwsWhenUserMissing() {
        when(userRepository.findById(404L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.changePassword(
                404L, new ChangePasswordRequest("test-student-pass", "test-new-pass")))
                .isInstanceOf(ResourceNotFoundException.class);

        verify(userRepository, never()).save(any(User.class));
    }

    private User activeUser(String email) {
        User user = new User("Asha", email, passwordEncoder.encode("test-student-pass"), Role.REQUESTER);
        user.setId(1L);
        user.setActive(true);
        return user;
    }
}
