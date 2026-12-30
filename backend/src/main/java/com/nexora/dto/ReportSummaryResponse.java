package com.nexora.dto;

import java.util.Map;

/**
 * Counts used by the admin dashboard. Every status is present, even when its
 * count is zero, so the UI never has to guess missing keys.
 */
public record ReportSummaryResponse(
        long total,
        Map<String, Long> byStatus
) {
}
