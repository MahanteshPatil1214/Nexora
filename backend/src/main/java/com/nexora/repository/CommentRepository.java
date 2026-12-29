package com.nexora.repository;

import com.nexora.entity.Comment;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CommentRepository extends JpaRepository<Comment, Long> {

    List<Comment> findByRequestIdOrderByCreatedAtAsc(Long requestId);
}
