package com.nexora.dto;

import com.nexora.entity.Category;
import com.nexora.entity.Department;

public record CategoryResponse(
        Long id,
        String name,
        Long departmentId,
        String departmentName
) {

    public static CategoryResponse from(Category category) {
        Department department = category.getDepartment();
        return new CategoryResponse(
                category.getId(),
                category.getName(),
                department != null ? department.getId() : null,
                department != null ? department.getName() : null
        );
    }
}
