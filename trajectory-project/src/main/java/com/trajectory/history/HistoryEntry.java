package com.trajectory.history;

import com.trajectory.application.ApplicationStatus;

import java.time.Instant;

public record HistoryEntry(
        Long id,
        ApplicationStatus fromStatus,
        ApplicationStatus toStatus,
        String note,
        Instant changedAt
) {

    public static HistoryEntry from(StatusHistory history) {
        return new HistoryEntry(history.getId(), history.getFromStatus(), history.getToStatus(),
                history.getNote(), history.getChangedAt());
    }
}