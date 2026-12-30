package com.nexora.dto;

import java.util.List;
import java.util.Map;

/**
 * Counts used by the admin dashboard. Every status and priority is present,
 * even when its count is zero, so the UI never has to guess missing keys.
 */
public record ReportSummaryResponse(
        long total,
        Map<String, Long> byStatus,
        Map<String, Long> byPriority,
        List<CategoryCount> byCategory
) {

    public record CategoryCount(
            Long categoryId,
            String categoryName,
            String departmentName,
            long count
    ) {
    }
}
