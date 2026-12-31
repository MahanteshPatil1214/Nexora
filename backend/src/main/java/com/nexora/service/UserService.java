package com.nexora.service;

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
import java.util.List;
import java.util.Locale;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokenService;
    private final AuditService auditService;

    public UserService(UserRepository userRepository,
                       DepartmentRepository departmentRepository,
                       PasswordEncoder passwordEncoder,
                       RefreshTokenService refreshTokenService,
                       AuditService auditService) {
        this.userRepository = userRepository;
        this.departmentRepository = departmentRepository;
        this.passwordEncoder = passwordEncoder;
        this.refreshTokenService = refreshTokenService;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<UserResponse> list(Role role) {
        List<User> users = role == null
                ? userRepository.findAllByOrderByNameAsc()
                : userRepository.findAllByRoleOrderByNameAsc(role);
        return users.stream()
                .map(UserResponse::from)
                .toList();
    }

    /**
     * Creates a login account with the given password. Only admins reach this
     * method (enforced by the security rules). Students create their own
     * accounts through registration, so this is for technicians and admins.
     */
    @Transactional
    public UserResponse createUser(CreateUserRequest request) {
        Role role = request.role() == null ? Role.TECHNICIAN : request.role();
        if (role == Role.REQUESTER) {
            throw new BadRequestException("Student accounts are created through self-registration");
        }
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("An account with email '" + email + "' already exists");
        }
        Department department = null;
        if (request.departmentId() != null) {
            department = departmentRepository.findById(request.departmentId())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Department not found: " + request.departmentId()));
        }
        User user = new User(
                request.name().trim(),
                email,
                passwordEncoder.encode(request.password()),
                role
        );
        user.setDepartment(department);
        user.setActive(true);
        User saved = userRepository.save(user);
        auditService.record(null, null, AuditActions.USER_CREATED, "USER", saved.getId(),
                "Created " + role + " account for " + email);
        return UserResponse.from(saved);
    }

    /**
     * Only admins reach this method (enforced by the security rules). Extra
     * guards stop an admin from locking the organisation out of admin access.
     */
    @Transactional
    public UserResponse changeRole(Long userId, Role newRole, Long actingUserId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        if (user.getRole() == newRole) {
            return UserResponse.from(user);
        }
        if (user.getId().equals(actingUserId)) {
            throw new BadRequestException("You cannot change your own role");
        }
        if (user.getRole() == Role.ADMIN && userRepository.countByRole(Role.ADMIN) <= 1) {
            throw new BadRequestException("At least one admin must remain");
        }
        Role previousRole = user.getRole();
        user.setRole(newRole);
        // The user's permissions and portal change, so end their existing
        // sessions and require a fresh sign-in.
        user.incrementTokenVersion();
        User saved = userRepository.save(user);
        refreshTokenService.revokeAllForUser(user.getId());
        auditService.record(actingUserId, null, AuditActions.USER_ROLE_CHANGED, "USER", user.getId(),
                "Changed role of " + user.getEmail() + " from " + previousRole + " to " + newRole);
        return UserResponse.from(saved);
    }

    /**
     * Only admins reach this method (enforced by the security rules). Admins
     * issue technician logins, so they can also set a new password when a
     * technician forgets theirs. Student and admin passwords are not changed
     * here: admins can change their own via /api/auth/change-password.
     */
    @Transactional
    public void resetTechnicianPassword(Long userId, ResetPasswordRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + userId));
        if (user.getRole() != Role.TECHNICIAN) {
            throw new BadRequestException("Passwords can only be reset for technician accounts");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.incrementTokenVersion();
        userRepository.save(user);
        refreshTokenService.revokeAllForUser(user.getId());
        auditService.record(null, null, AuditActions.PASSWORD_RESET, "USER", user.getId(),
                "Reset password for " + user.getEmail() + "; existing sessions signed out");
    }
}
