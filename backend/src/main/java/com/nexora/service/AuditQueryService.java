package com.nexora.service;

import com.nexora.dto.AuditLogResponse;
import com.nexora.dto.PageResponse;
import com.nexora.entity.AuditLog;
import com.nexora.exception.BadRequestException;
import com.nexora.repository.AuditLogRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuditQueryService {

    private static final int MAX_PAGE_SIZE = 100;

    private final AuditLogRepository auditLogRepository;

    public AuditQueryService(AuditLogRepository auditLogRepository) {
        this.auditLogRepository = auditLogRepository;
    }

    @Transactional(readOnly = true)
    public PageResponse<AuditLogResponse> list(String action, String actor, String entityType, int page, int size) {
        if (page < 0) {
            throw new BadRequestException("page must be 0 or greater");
        }
        if (size < 1 || size > MAX_PAGE_SIZE) {
            throw new BadRequestException("size must be between 1 and " + MAX_PAGE_SIZE);
        }
        List<Specification<AuditLog>> specs = new ArrayList<>();
        if (action != null && !action.isBlank()) {
            String normalized = action.trim().toUpperCase(Locale.ROOT);
            specs.add((root, query, cb) -> cb.equal(root.get("action"), normalized));
        }
        if (actor != null && !actor.isBlank()) {
            String pattern = "%" + escapeLike(actor.trim().toLowerCase(Locale.ROOT)) + "%";
            specs.add((root, query, cb) -> cb.like(cb.lower(root.get("actorEmail")), pattern, '\\'));
        }
        if (entityType != null && !entityType.isBlank()) {
            String normalized = entityType.trim().toUpperCase(Locale.ROOT);
            specs.add((root, query, cb) -> cb.equal(root.get("entityType"), normalized));
        }
        Pageable pageable = PageRequest.of(page, size,
                Sort.by(Sort.Direction.DESC, "createdAt").and(Sort.by(Sort.Direction.DESC, "id")));
        Page<AuditLog> result = auditLogRepository.findAll(Specification.allOf(specs), pageable);
        return PageResponse.from(result, AuditLogResponse::from);
    }

    private static String escapeLike(String value) {
        return value.replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
    }
}
