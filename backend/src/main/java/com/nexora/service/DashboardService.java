package com.nexora.service;

import com.nexora.dto.DashboardResponse;
import com.nexora.dto.RequestSummaryResponse;
import com.nexora.entity.RequestStatus;
import com.nexora.entity.Role;
import com.nexora.repository.RequestRepository;
import com.nexora.security.AppUserPrincipal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DashboardService {

    private static final int RECENT_REQUEST_LIMIT = 5;

    private final RequestRepository requestRepository;
    private final RequestService requestService;

    public DashboardService(RequestRepository requestRepository, RequestService requestService) {
        this.requestRepository = requestRepository;
        this.requestService = requestService;
    }

    @Transactional(readOnly = true)
    public DashboardResponse dashboard(AppUserPrincipal principal) {
        List<Object[]> rows = switch (principal.getRole()) {
            case ADMIN -> requestRepository.countByStatus();
            case REQUESTER -> requestRepository.countByStatusForCreator(principal.getId());
            case TECHNICIAN -> requestRepository.countByStatusForAssignee(principal.getId());
        };

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (RequestStatus status : RequestStatus.values()) {
            byStatus.put(status.name(), 0L);
        }

        long total = 0;
        for (Object[] row : rows) {
            RequestStatus status = (RequestStatus) row[0];
            long count = ((Number) row[1]).longValue();
            byStatus.put(status.name(), count);
            total += count;
        }

        List<RequestSummaryResponse> recentRequests = requestService
                .list(null, null, null, 0, RECENT_REQUEST_LIMIT, principal)
                .content();

        return new DashboardResponse(principal.getRole().name(), total, byStatus, recentRequests);
    }
}
