package com.nexora.repository;

import com.nexora.entity.Attachment;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface AttachmentRepository extends JpaRepository<Attachment, Long> {

    @EntityGraph(attributePaths = "uploadedBy")
    List<Attachment> findByRequestIdOrderByCreatedAtAscIdAsc(Long requestId);

    @EntityGraph(attributePaths = {"request", "request.createdBy", "request.assignedTo", "uploadedBy"})
    @Query("select a from Attachment a where a.id = :id")
    Optional<Attachment> findDetailedById(@Param("id") Long id);
}
