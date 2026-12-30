package com.nexora.service;

import com.nexora.dto.UserResponse;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.exception.BadRequestException;
import com.nexora.exception.ResourceNotFoundException;
import com.nexora.repository.UserRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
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
        user.setRole(newRole);
        return UserResponse.from(userRepository.save(user));
    }
}
