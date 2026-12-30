package com.nexora.repository;

import com.nexora.entity.Category;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    boolean existsByNameIgnoreCase(String name);

    @EntityGraph(attributePaths = "department")
    List<Category> findAllByOrderByNameAsc();

    @EntityGraph(attributePaths = "department")
    List<Category> findByDepartmentIdOrderByNameAsc(Long departmentId);
}
