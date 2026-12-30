package com.nexora.service;

import com.nexora.dto.RecurringIssueResponse;
import com.nexora.dto.ReportSummaryResponse;
import com.nexora.dto.ReportSummaryResponse.CategoryCount;
import com.nexora.dto.TechnicianWorkloadResponse;
import com.nexora.entity.Priority;
import com.nexora.entity.RequestStatus;
import com.nexora.entity.Role;
import com.nexora.entity.User;
import com.nexora.exception.BadRequestException;
import com.nexora.repository.RequestRepository;
import com.nexora.repository.UserRepository;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ReportService {

    private final RequestRepository requestRepository;
    private final UserRepository userRepository;

    public ReportService(RequestRepository requestRepository, UserRepository userRepository) {
        this.requestRepository = requestRepository;
        this.userRepository = userRepository;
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

    @Transactional(readOnly = true)
    public List<TechnicianWorkloadResponse> workload() {
        // technicianId -> status -> count
        Map<Long, Map<RequestStatus, Long>> counts = new HashMap<>();
        for (Object[] row : requestRepository.countByTechnicianAndStatus()) {
            Long technicianId = ((Number) row[0]).longValue();
            RequestStatus status = (RequestStatus) row[1];
            long count = ((Number) row[2]).longValue();
            counts.computeIfAbsent(technicianId, id -> new EnumMap<>(RequestStatus.class)).put(status, count);
        }

        List<TechnicianWorkloadResponse> result = new ArrayList<>();
        for (User technician : userRepository.findAllByRoleOrderByNameAsc(Role.TECHNICIAN)) {
            Map<RequestStatus, Long> byStatus = counts.getOrDefault(technician.getId(), Map.of());
            long assigned = byStatus.getOrDefault(RequestStatus.ASSIGNED, 0L);
            long inProgress = byStatus.getOrDefault(RequestStatus.IN_PROGRESS, 0L);
            long reopened = byStatus.getOrDefault(RequestStatus.REOPENED, 0L);
            long resolved = byStatus.getOrDefault(RequestStatus.RESOLVED, 0L);
            long closed = byStatus.getOrDefault(RequestStatus.CLOSED, 0L);
            long total = byStatus.values().stream().mapToLong(Long::longValue).sum();
            result.add(new TechnicianWorkloadResponse(
                    technician.getId(),
                    technician.getName(),
                    technician.getEmail(),
                    technician.getDepartment() != null ? technician.getDepartment().getName() : null,
                    total,
                    assigned + inProgress + reopened,
                    assigned,
                    inProgress,
                    resolved,
                    closed));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public List<RecurringIssueResponse> recurring(long minCount) {
        if (minCount < 1) {
            throw new BadRequestException("minCount must be 1 or greater");
        }
        List<RecurringIssueResponse> result = new ArrayList<>();
        for (Object[] row : requestRepository.findRecurringIssues(minCount)) {
            result.add(new RecurringIssueResponse(
                    ((Number) row[0]).longValue(),
                    (String) row[1],
                    (String) row[2],
                    (String) row[3],
                    ((Number) row[4]).longValue()));
        }
        return result;
    }
}
