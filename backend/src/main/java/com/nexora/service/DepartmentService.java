package com.nexora.service;

import com.nexora.dto.DepartmentRequest;
import com.nexora.dto.DepartmentResponse;
import com.nexora.entity.Department;
import com.nexora.exception.ConflictException;
import com.nexora.exception.ResourceNotFoundException;
import com.nexora.repository.DepartmentRepository;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final AuditService auditService;

    public DepartmentService(DepartmentRepository departmentRepository, AuditService auditService) {
        this.departmentRepository = departmentRepository;
        this.auditService = auditService;
    }

    @Transactional(readOnly = true)
    public List<DepartmentResponse> list() {
        return departmentRepository.findAllByOrderByNameAsc().stream()
                .map(DepartmentResponse::from)
                .toList();
    }

    @Transactional
    public DepartmentResponse create(DepartmentRequest request) {
        String name = request.name().trim();
        if (departmentRepository.existsByNameIgnoreCase(name)) {
            throw new ConflictException("Department already exists: " + name);
        }
        Department saved = departmentRepository.save(new Department(name));
        auditService.record(null, null, AuditActions.DEPARTMENT_CREATED, "DEPARTMENT", saved.getId(),
                "Created department " + saved.getName());
        return DepartmentResponse.from(saved);
    }

    @Transactional
    public DepartmentResponse update(Long id, DepartmentRequest request) {
        Department department = departmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found: " + id));
        String name = request.name().trim();
        if (!department.getName().equalsIgnoreCase(name) && departmentRepository.existsByNameIgnoreCase(name)) {
            throw new ConflictException("Department already exists: " + name);
        }
        department.setName(name);
        Department saved = departmentRepository.save(department);
        auditService.record(null, null, AuditActions.DEPARTMENT_UPDATED, "DEPARTMENT", saved.getId(),
                "Updated department " + saved.getName());
        return DepartmentResponse.from(saved);
    }
}
