package com.nexora.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.nexora.dto.UserResponse;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.exception.BadRequestException;
import com.nexora.exception.ResourceNotFoundException;
import com.nexora.repository.UserRepository;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;

    private UserService userService;

    @BeforeEach
    void setUp() {
        userService = new UserService(userRepository);
    }

    @Test
    void changeRole_promotesRequesterToTechnician() {
        User target = user(5L, Role.REQUESTER);
        when(userRepository.findById(5L)).thenReturn(Optional.of(target));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        UserResponse response = userService.changeRole(5L, Role.TECHNICIAN, 1L);

        assertThat(response.role()).isEqualTo(Role.TECHNICIAN);
        assertThat(target.getRole()).isEqualTo(Role.TECHNICIAN);
        verify(userRepository).save(target);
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

    private static User user(Long id, Role role) {
        User user = new User("User " + id, "user" + id + "@example.com", "hash", role);
        user.setId(id);
        user.setActive(true);
        return user;
    }
}
