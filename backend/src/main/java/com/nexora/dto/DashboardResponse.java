package com.nexora.dto;

import java.util.List;
import java.util.Map;

/**
 * Role-aware dashboard payload. Counts are scoped to what the current user is
 * allowed to see: all requests for admins, own requests for requesters and
 * assigned requests for technicians.
 */
public record DashboardResponse(
        String role,
        long total,
        Map<String, Long> byStatus,
        List<RequestSummaryResponse> recentRequests
) {
}
