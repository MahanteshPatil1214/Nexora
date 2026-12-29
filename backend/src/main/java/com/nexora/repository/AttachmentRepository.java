package com.nexora.repository;

import com.nexora.entity.Attachment;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AttachmentRepository extends JpaRepository<Attachment, Long> {

    List<Attachment> findByRequestIdOrderByCreatedAtAsc(Long requestId);
}
