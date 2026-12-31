package com.nexora.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.nexora.dto.AuditLogResponse;
import com.nexora.dto.PageResponse;
import com.nexora.entity.AuditLog;
import com.nexora.exception.BadRequestException;
import com.nexora.repository.AuditLogRepository;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.ArgumentMatchers;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

@ExtendWith(MockitoExtension.class)
class AuditQueryServiceTest {

    @Mock
    private AuditLogRepository auditLogRepository;

    @Test
    void list_validatesPaging() {
        AuditQueryService service = new AuditQueryService(auditLogRepository);

        assertThatThrownBy(() -> service.list(null, null, null, -1, 25))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.list(null, null, null, 0, 0))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> service.list(null, null, null, 0, 101))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void list_returnsNewestFirstPageWithFilters() {
        AuditQueryService service = new AuditQueryService(auditLogRepository);
        AuditLog entry = new AuditLog(1L, "admin@example.com", AuditActions.LOGIN_SUCCESS,
                "USER", "1", "Signed in", null, "203.0.113.9", "test-agent");
        PageRequest pageRequest = PageRequest.of(0, 25);
        when(auditLogRepository.findAll(ArgumentMatchers.<Specification<AuditLog>>any(), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(entry), pageRequest, 1));

        PageResponse<AuditLogResponse> response = service.list(" login_success ", "ADMIN", "user", 0, 25);

        assertThat(response.totalElements()).isEqualTo(1);
        assertThat(response.content()).hasSize(1);
        assertThat(response.content().get(0).action()).isEqualTo(AuditActions.LOGIN_SUCCESS);
        assertThat(response.content().get(0).actorEmail()).isEqualTo("admin@example.com");

        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(auditLogRepository).findAll(ArgumentMatchers.<Specification<AuditLog>>any(),
                pageableCaptor.capture());
        Sort.Order createdAtOrder = pageableCaptor.getValue().getSort().getOrderFor("createdAt");
        assertThat(createdAtOrder).isNotNull();
        assertThat(createdAtOrder.getDirection()).isEqualTo(Sort.Direction.DESC);
        Sort.Order idOrder = pageableCaptor.getValue().getSort().getOrderFor("id");
        assertThat(idOrder).isNotNull();
        assertThat(idOrder.getDirection()).isEqualTo(Sort.Direction.DESC);
    }
}
