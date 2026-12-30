package com.nexora.dto;

import com.nexora.entity.Comment;
import com.nexora.entity.Role;
import java.time.LocalDateTime;

public record CommentResponse(
        Long id,
        Long requestId,
        Long userId,
        String userName,
        Role userRole,
        String message,
        LocalDateTime createdAt
) {

    public static CommentResponse from(Comment comment) {
        return new CommentResponse(
                comment.getId(),
                comment.getRequest().getId(),
                comment.getUser().getId(),
                comment.getUser().getName(),
                comment.getUser().getRole(),
                comment.getMessage(),
                comment.getCreatedAt()
        );
    }
}
