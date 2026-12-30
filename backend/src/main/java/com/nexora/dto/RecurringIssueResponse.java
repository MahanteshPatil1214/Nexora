package com.nexora.dto;

/**
 * Groups requests that share the same category and location, which usually
 * points at a repeating underlying problem.
 */
public record RecurringIssueResponse(
        Long categoryId,
        String categoryName,
        String departmentName,
        String location,
        long count
) {
}
