package com.nexora.service;

import com.nexora.dto.ReportSummaryResponse;
import com.nexora.entity.RequestStatus;
import com.nexora.repository.RequestRepository;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReportService {

    private final RequestRepository requestRepository;

    public ReportService(RequestRepository requestRepository) {
        this.requestRepository = requestRepository;
    }

    @Transactional(readOnly = true)
    public ReportSummaryResponse summary() {
        Map<RequestStatus, Long> raw = new EnumMap<>(RequestStatus.class);
        for (Object[] row : requestRepository.countByStatus()) {
            raw.put((RequestStatus) row[0], ((Number) row[1]).longValue());
        }

        Map<String, Long> byStatus = new LinkedHashMap<>();
        long total = 0;
        for (RequestStatus status : RequestStatus.values()) {
            long count = raw.getOrDefault(status, 0L);
            byStatus.put(status.name(), count);
            total += count;
        }
        return new ReportSummaryResponse(total, byStatus);
    }
}
