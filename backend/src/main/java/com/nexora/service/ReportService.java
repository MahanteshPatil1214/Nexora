package com.nexora.service;

import com.nexora.dto.ReportSummaryResponse;
import com.nexora.dto.ReportSummaryResponse.CategoryCount;
import com.nexora.entity.Priority;
import com.nexora.entity.RequestStatus;
import com.nexora.repository.RequestRepository;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.LinkedHashMap;
import java.util.List;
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
        Map<RequestStatus, Long> rawStatus = new EnumMap<>(RequestStatus.class);
        for (Object[] row : requestRepository.countByStatus()) {
            rawStatus.put((RequestStatus) row[0], ((Number) row[1]).longValue());
        }

        Map<String, Long> byStatus = new LinkedHashMap<>();
        long total = 0;
        for (RequestStatus status : RequestStatus.values()) {
            long count = rawStatus.getOrDefault(status, 0L);
            byStatus.put(status.name(), count);
            total += count;
        }

        Map<Priority, Long> rawPriority = new EnumMap<>(Priority.class);
        for (Object[] row : requestRepository.countByPriority()) {
            rawPriority.put((Priority) row[0], ((Number) row[1]).longValue());
        }
        Map<String, Long> byPriority = new LinkedHashMap<>();
        for (Priority priority : Priority.values()) {
            byPriority.put(priority.name(), rawPriority.getOrDefault(priority, 0L));
        }

        List<CategoryCount> byCategory = new ArrayList<>();
        for (Object[] row : requestRepository.countByCategory()) {
            byCategory.add(new CategoryCount(
                    ((Number) row[0]).longValue(),
                    (String) row[1],
                    (String) row[2],
                    ((Number) row[3]).longValue()));
        }

        return new ReportSummaryResponse(total, byStatus, byPriority, byCategory);
    }
}
