package com.nexora.service;

import com.nexora.dto.CategoryRequest;
import com.nexora.dto.CategoryResponse;
import com.nexora.entity.Category;
import com.nexora.entity.Department;
import com.nexora.exception.ConflictException;
import com.nexora.exception.ResourceNotFoundException;
import com.nexora.repository.CategoryRepository;
import com.nexora.repository.DepartmentRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CategoryService {

    private final CategoryRepository categoryRepository;
    private final DepartmentRepository departmentRepository;

    public CategoryService(CategoryRepository categoryRepository, DepartmentRepository departmentRepository) {
        this.categoryRepository = categoryRepository;
        this.departmentRepository = departmentRepository;
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> list(Long departmentId) {
        List<Category> categories = departmentId == null
                ? categoryRepository.findAllByOrderByNameAsc()
                : categoryRepository.findByDepartmentIdOrderByNameAsc(departmentId);
        return categories.stream()
                .map(CategoryResponse::from)
                .toList();
    }

    @Transactional
    public CategoryResponse create(CategoryRequest request) {
        String name = request.name().trim();
        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw new ConflictException("Category already exists: " + name);
        }
        Department department = departmentRepository.findById(request.departmentId())
                .orElseThrow(() -> new ResourceNotFoundException("Department not found: " + request.departmentId()));
        Category saved = categoryRepository.save(new Category(name, department));
        return CategoryResponse.from(saved);
    }
}
