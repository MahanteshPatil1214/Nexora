package com.nexora.dto;

import com.nexora.entity.RequestHistory;
import com.nexora.entity.RequestStatus;
import com.nexora.entity.Role;
import java.time.LocalDateTime;

public record HistoryEntryResponse(
        Long id,
        RequestStatus oldStatus,
        RequestStatus newStatus,
        String note,
        Long changedById,
        String changedByName,
        Role changedByRole,
        LocalDateTime changedAt
) {

    public static HistoryEntryResponse from(RequestHistory history) {
        return new HistoryEntryResponse(
                history.getId(),
                history.getOldStatus(),
                history.getNewStatus(),
                history.getNote(),
                history.getChangedBy().getId(),
                history.getChangedBy().getName(),
                history.getChangedBy().getRole(),
                history.getChangedAt()
        );
    }
}
