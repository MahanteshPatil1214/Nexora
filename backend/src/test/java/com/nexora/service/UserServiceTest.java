package com.nexora.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.nexora.dto.CreateUserRequest;
import com.nexora.dto.ResetPasswordRequest;
import com.nexora.dto.UserResponse;
import com.nexora.entity.Department;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.exception.BadRequestException;
import com.nexora.exception.ConflictException;
import com.nexora.exception.ResourceNotFoundException;
import com.nexora.repository.DepartmentRepository;
import com.nexora.repository.UserRepository;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private DepartmentRepository departmentRepository;

    @Mock
    private RefreshTokenService refreshTokenService;

    @Mock
    private AuditService auditService;

    private PasswordEncoder passwordEncoder;
    private UserService userService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder();
        userService = new UserService(userRepository, departmentRepository, passwordEncoder,
                refreshTokenService, auditService);
    }

    @Test
    void createUser_createsTechnicianWithHashedPasswordAndDepartment() {
        Department it = new Department("IT");
        it.setId(3L);
        when(userRepository.existsByEmailIgnoreCase("tech@example.com")).thenReturn(false);
        when(departmentRepository.findById(3L)).thenReturn(Optional.of(it));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User saved = invocation.getArgument(0);
            saved.setId(7L);
            return saved;
        });

        UserResponse response = userService.createUser(new CreateUserRequest(
                "  Ravi Tech ", " Tech@Example.com ", "test-student-pass", 3L));

        assertThat(response.id()).isEqualTo(7L);
        assertThat(response.name()).isEqualTo("Ravi Tech");
        assertThat(response.email()).isEqualTo("tech@example.com");
        assertThat(response.role()).isEqualTo(Role.TECHNICIAN);
        assertThat(response.departmentId()).isEqualTo(3L);
        assertThat(response.departmentName()).isEqualTo("IT");
        assertThat(response.active()).isTrue();

        ArgumentCaptor<User> captor = ArgumentCaptor.forClass(User.class);
        verify(userRepository).save(captor.capture());
        User saved = captor.getValue();
        assertThat(saved.getPasswordHash()).isNotEqualTo("test-student-pass");
        assertThat(saved.getPasswordHash()).startsWith("$2");
        assertThat(passwordEncoder.matches("test-student-pass", saved.getPasswordHash())).isTrue();
        assertThat(saved.getRole()).isEqualTo(Role.TECHNICIAN);
        verify(auditService).record(null, null, AuditActions.USER_CREATED, "USER", 7L,
                "Created TECHNICIAN account for tech@example.com");
    }

    @Test
    void createUser_rejectsDuplicateEmail() {
        when(userRepository.existsByEmailIgnoreCase("tech@example.com")).thenReturn(true);

        assertThatThrownBy(() -> userService.createUser(
                new CreateUserRequest("Ravi", "tech@example.com", "test-student-pass", null)))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("tech@example.com");

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void createUser_rejectsUnknownDepartment() {
        when(userRepository.existsByEmailIgnoreCase("tech@example.com")).thenReturn(false);
        when(departmentRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userService.createUser(
                new CreateUserRequest("Ravi", "tech@example.com", "test-student-pass", 99L)))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("99");

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void createUser_rejectsRequesterRole() {
        assertThatThrownBy(() -> userService.createUser(
                new CreateUserRequest("Ravi", "student@example.com", "test-student-pass", Role.REQUESTER, null)))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("self-registration");

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void changeRole_promotesRequesterToTechnician() {
        User target = user(5L, Role.REQUESTER);
        when(userRepository.findById(5L)).thenReturn(Optional.of(target));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UserResponse response = userService.changeRole(5L, Role.TECHNICIAN, 1L);

        assertThat(response.role()).isEqualTo(Role.TECHNICIAN);
        assertThat(target.getRole()).isEqualTo(Role.TECHNICIAN);
        assertThat(target.getTokenVersion()).isEqualTo(1);
        verify(userRepository).save(target);
        verify(refreshTokenService).revokeAllForUser(5L);
        verify(auditService).record(1L, null, AuditActions.USER_ROLE_CHANGED, "USER", 5L,
                "Changed role of user5@example.com from REQUESTER to TECHNICIAN");
    }

    @Test
    void changeRole_isNoOpWhenRoleIsUnchanged() {
        User admin = user(1L, Role.ADMIN);
        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));

        UserResponse response = userService.changeRole(1L, Role.ADMIN, 1L);

        assertThat(response.role()).isEqualTo(Role.ADMIN);
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void changeRole_rejectsChangingOwnRole() {
        User admin = user(1L, Role.ADMIN);
        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));

        assertThatThrownBy(() -> userService.changeRole(1L, Role.REQUESTER, 1L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("own role");

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void changeRole_rejectsDemotingTheLastAdmin() {
        User admin = user(2L, Role.ADMIN);
        when(userRepository.findById(2L)).thenReturn(Optional.of(admin));
        when(userRepository.countByRole(Role.ADMIN)).thenReturn(1L);

        assertThatThrownBy(() -> userService.changeRole(2L, Role.REQUESTER, 1L))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("At least one admin");

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void changeRole_allowsDemotingAnAdminWhenAnotherAdminRemains() {
        User admin = user(2L, Role.ADMIN);
        when(userRepository.findById(2L)).thenReturn(Optional.of(admin));
        when(userRepository.countByRole(Role.ADMIN)).thenReturn(2L);
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UserResponse response = userService.changeRole(2L, Role.TECHNICIAN, 1L);

        assertThat(response.role()).isEqualTo(Role.TECHNICIAN);
    }

    @Test
    void changeRole_throwsWhenUserDoesNotExist() {
        when(userRepository.findById(404L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userService.changeRole(404L, Role.TECHNICIAN, 1L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void resetTechnicianPassword_replacesStoredHash() {
        User technician = user(5L, Role.TECHNICIAN);
        when(userRepository.findById(5L)).thenReturn(Optional.of(technician));

        userService.resetTechnicianPassword(5L, new ResetPasswordRequest("test-new-pass"));

        assertThat(passwordEncoder.matches("test-new-pass", technician.getPasswordHash())).isTrue();
        assertThat(passwordEncoder.matches("hash", technician.getPasswordHash())).isFalse();
        assertThat(technician.getTokenVersion()).isEqualTo(1);
        verify(userRepository).save(technician);
        verify(refreshTokenService).revokeAllForUser(5L);
        verify(auditService).record(null, null, AuditActions.PASSWORD_RESET, "USER", 5L,
                "Reset password for user5@example.com; existing sessions signed out");
    }

    @Test
    void resetTechnicianPassword_rejectsNonTechnicianAccounts() {
        User student = user(6L, Role.REQUESTER);
        when(userRepository.findById(6L)).thenReturn(Optional.of(student));

        assertThatThrownBy(() -> userService.resetTechnicianPassword(
                6L, new ResetPasswordRequest("test-new-pass")))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("technician");

        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void resetTechnicianPassword_throwsWhenUserDoesNotExist() {
        when(userRepository.findById(404L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> userService.resetTechnicianPassword(
                404L, new ResetPasswordRequest("test-new-pass")))
                .isInstanceOf(ResourceNotFoundException.class);

        verify(userRepository, never()).save(any(User.class));
    }

    private static User user(Long id, Role role) {
        User user = new User("User " + id, "user" + id + "@example.com", "hash", role);
        user.setId(id);
        user.setActive(true);
        return user;
    }
}
