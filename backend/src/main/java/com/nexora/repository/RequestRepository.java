package com.nexora.repository;

import com.nexora.entity.Request;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface RequestRepository extends JpaRepository<Request, Long> {

    Optional<Request> findByRequestNo(String requestNo);

    @EntityGraph(attributePaths = {"category", "category.department", "createdBy", "assignedTo"})
    @Query("select r from Request r where r.id = :id")
    Optional<Request> findDetailedById(@Param("id") Long id);
}
