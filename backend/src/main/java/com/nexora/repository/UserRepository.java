package com.nexora.repository;

import com.nexora.entity.Role;
import com.nexora.entity.User;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    @EntityGraph(attributePaths = "department")
    List<User> findAllByRoleOrderByNameAsc(Role role);

    @EntityGraph(attributePaths = "department")
    List<User> findAllByOrderByNameAsc();

    long countByRole(Role role);
}
