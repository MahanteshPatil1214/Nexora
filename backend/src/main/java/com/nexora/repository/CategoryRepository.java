package com.nexora.repository;

import com.nexora.entity.Category;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, Long> {

    boolean existsByNameIgnoreCase(String name);

    List<Category> findAllByOrderByNameAsc();

    List<Category> findByDepartmentIdOrderByNameAsc(Long departmentId);
}
