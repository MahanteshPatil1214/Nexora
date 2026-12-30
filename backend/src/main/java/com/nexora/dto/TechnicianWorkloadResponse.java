package com.nexora.dto;

/**
 * Per-technician request counts. Active work is anything still waiting on the
 * technician: ASSIGNED, IN_PROGRESS or REOPENED.
 */
public record TechnicianWorkloadResponse(
        Long technicianId,
        String name,
        String email,
        String departmentName,
        long totalAssigned,
        long active,
        long assigned,
        long inProgress,
        long resolved,
        long closed
) {
}
