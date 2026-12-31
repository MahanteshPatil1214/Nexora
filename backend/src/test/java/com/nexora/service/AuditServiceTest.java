package com.nexora.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.nexora.entity.AuditLog;
import com.nexora.repository.AuditLogRepository;
import com.nexora.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class AuditServiceTest {

    @Mock
    private AuditLogRepository auditLogRepository;

    @Mock
    private UserRepository userRepository;

    @Test
    void record_persistsTruncatedEntryWithActorAndEntity() {
        AuditService service = new AuditService(auditLogRepository, userRepository);

        service.record(1L, "Admin@Example.com", AuditActions.USER_CREATED, "USER", 9L,
                "Created technician", "details");

        ArgumentCaptor<AuditLog> captor = ArgumentCaptor.forClass(AuditLog.class);
        verify(auditLogRepository).save(captor.capture());
        AuditLog saved = captor.getValue();
        assertThat(saved.getActorUserId()).isEqualTo(1L);
        assertThat(saved.getActorEmail()).isEqualTo("Admin@Example.com");
        assertThat(saved.getAction()).isEqualTo(AuditActions.USER_CREATED);
        assertThat(saved.getEntityType()).isEqualTo("USER");
        assertThat(saved.getEntityId()).isEqualTo("9");
        assertThat(saved.getSummary()).isEqualTo("Created technician");
        assertThat(saved.getDetails()).isEqualTo("details");
    }

    @Test
    void record_resolvesMissingActorEmailFromUserRepository() {
        AuditService service = new AuditService(auditLogRepository, userRepository);
        when(userRepository.findById(1L)).thenReturn(java.util.Optional.of(
                new com.nexora.entity.User("Admin", "admin@example.com", "hash",
                        com.nexora.entity.Role.ADMIN)));

        service.record(1L, null, AuditActions.LOGIN_SUCCESS, "USER", 1L, "Signed in");

        ArgumentCaptor<AuditLog> captor = ArgumentCaptor.forClass(AuditLog.class);
        verify(auditLogRepository).save(captor.capture());
        assertThat(captor.getValue().getActorEmail()).isEqualTo("admin@example.com");
    }

    @Test
    void record_truncatesOverlongFieldsAndNeverThrowsOnFailure() {
        AuditService service = new AuditService(auditLogRepository, userRepository);
        when(auditLogRepository.save(any(AuditLog.class)))
                .thenThrow(new RuntimeException("database unavailable"));

        assertThatCode(() -> service.record(null, "  ", AuditActions.LOGIN_FAILED, "USER", null,
                "x".repeat(600), "details"))
                .doesNotThrowAnyException();

        ArgumentCaptor<AuditLog> captor = ArgumentCaptor.forClass(AuditLog.class);
        verify(auditLogRepository).save(captor.capture());
        AuditLog saved = captor.getValue();
        assertThat(saved.getActorEmail()).isNull();
        assertThat(saved.getSummary()).hasSize(500);
    }
}
