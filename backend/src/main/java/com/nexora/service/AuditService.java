package com.nexora.service;

import com.nexora.entity.AuditLog;
import com.nexora.entity.User;
import com.nexora.repository.AuditLogRepository;
import com.nexora.repository.UserRepository;
import com.nexora.security.AppUserPrincipal;
import com.nexora.security.ClientRequestInfo;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Writes security-sensitive and administrative events to the audit_logs
 * table. Audit failures are logged but never allowed to break the business
 * operation that triggered them.
 */
@Service
public class AuditService {

    private static final Logger log = LoggerFactory.getLogger(AuditService.class);

    private final AuditLogRepository auditLogRepository;
    private final UserRepository userRepository;

    public AuditService(AuditLogRepository auditLogRepository, UserRepository userRepository) {
        this.auditLogRepository = auditLogRepository;
        this.userRepository = userRepository;
    }

    public void record(Long actorUserId, String actorEmail, String action,
                       String entityType, Object entityId, String summary) {
        record(actorUserId, actorEmail, action, entityType, entityId, summary, null);
    }

    /**
     * Joins the caller's transaction so the audit row commits or rolls back
     * together with the action it describes.
     */
    @Transactional(propagation = Propagation.REQUIRED)
    public void record(Long actorUserId, String actorEmail, String action,
                       String entityType, Object entityId, String summary, String details) {
        save(actorUserId, actorEmail, action, entityType, entityId, summary, details);
    }

    /**
     * Commits in its own transaction. Used for failed sign-in attempts, where
     * the surrounding login transaction is rolled back when an exception is
     * thrown, and the audit trail must survive anyway.
     */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordIndependent(Long actorUserId, String actorEmail, String action,
                                  String entityType, Object entityId, String summary, String details) {
        save(actorUserId, actorEmail, action, entityType, entityId, summary, details);
    }

    private void save(Long actorUserId, String actorEmail, String action,
                      String entityType, Object entityId, String summary, String details) {
        try {
            Long resolvedUserId = actorUserId;
            String resolvedEmail = actorEmail == null || actorEmail.isBlank() ? null : actorEmail.trim();
            if (resolvedUserId == null && resolvedEmail == null) {
                Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
                if (authentication != null && authentication.getPrincipal() instanceof AppUserPrincipal principal) {
                    resolvedUserId = principal.getId();
                    resolvedEmail = principal.getUsername();
                }
            } else if (resolvedUserId != null && resolvedEmail == null) {
                resolvedEmail = userRepository.findById(resolvedUserId)
                        .map(User::getEmail)
                        .orElse(null);
            }
            AuditLog entry = new AuditLog(
                    resolvedUserId,
                    ClientRequestInfo.truncate(resolvedEmail, 190),
                    ClientRequestInfo.truncate(action, 80),
                    ClientRequestInfo.truncate(entityType, 60),
                    entityId == null ? null : ClientRequestInfo.truncate(String.valueOf(entityId), 64),
                    ClientRequestInfo.truncate(summary, 500),
                    details,
                    ClientRequestInfo.ipAddress(),
                    ClientRequestInfo.userAgent()
            );
            auditLogRepository.save(entry);
        } catch (RuntimeException ex) {
            log.error("Failed to write audit log entry for action {}", action, ex);
        }
    }
}
