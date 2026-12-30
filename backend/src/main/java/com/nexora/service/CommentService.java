package com.nexora.service;

import com.nexora.dto.CommentRequest;
import com.nexora.dto.CommentResponse;
import com.nexora.entity.Comment;
import com.nexora.entity.Request;
import com.nexora.entity.User;
import com.nexora.exception.ResourceNotFoundException;
import com.nexora.repository.CommentRepository;
import com.nexora.repository.RequestRepository;
import com.nexora.repository.UserRepository;
import com.nexora.security.AppUserPrincipal;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class CommentService {

    private final CommentRepository commentRepository;
    private final RequestRepository requestRepository;
    private final UserRepository userRepository;
    private final RequestAccess requestAccess;

    public CommentService(CommentRepository commentRepository,
                          RequestRepository requestRepository,
                          UserRepository userRepository,
                          RequestAccess requestAccess) {
        this.commentRepository = commentRepository;
        this.requestRepository = requestRepository;
        this.userRepository = userRepository;
        this.requestAccess = requestAccess;
    }

    /**
     * Adds a comment to a request. The caller must be allowed to view the
     * request (owner requester, assigned technician or admin).
     */
    @Transactional
    public CommentResponse addComment(Long requestId, CommentRequest request, AppUserPrincipal principal) {
        Request entity = requestRepository.findDetailedById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Request not found: " + requestId));
        requestAccess.checkCanView(entity, principal);

        User author = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        Comment comment = new Comment(entity, author, request.message().trim());
        return CommentResponse.from(commentRepository.save(comment));
    }

    /**
     * Lists comments of a request in chronological order. Same visibility
     * rules as viewing the request itself.
     */
    @Transactional(readOnly = true)
    public List<CommentResponse> listComments(Long requestId, AppUserPrincipal principal) {
        Request entity = requestRepository.findDetailedById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Request not found: " + requestId));
        requestAccess.checkCanView(entity, principal);
        return commentRepository.findByRequestIdOrderByCreatedAtAscIdAsc(requestId).stream()
                .map(CommentResponse::from)
                .toList();
    }
}
