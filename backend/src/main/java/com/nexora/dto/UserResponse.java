package com.nexora.dto;

import com.nexora.entity.Department;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import java.time.LocalDateTime;

public record UserResponse(
        Long id,
        String name,
        String email,
        Role role,
        Long departmentId,
        String departmentName,
        boolean active,
        LocalDateTime createdAt
) {

    public static UserResponse from(User user) {
        Department department = user.getDepartment();
        return new UserResponse(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole(),
                department != null ? department.getId() : null,
                department != null ? department.getName() : null,
                Boolean.TRUE.equals(user.getActive()),
                user.getCreatedAt()
        );
    }
}
