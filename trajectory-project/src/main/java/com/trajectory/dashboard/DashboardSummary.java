package com.trajectory.dashboard;

import com.trajectory.application.ApplicationSummary;
import com.trajectory.application.StatusCount;

import java.util.List;

public record DashboardSummary(
        Counts counts,
        List<StatusCount> statusDistribution,
        List<ApplicationSummary> recentApplications,
        List<ApplicationSummary> followUpsDue
) {

    /** {@code followUpsDue} is the full number; the list holds at most 10 (FR-DSH-07). */
    public record Counts(long total, long active, long interviews, long offers, long closed, long followUpsDue) {
    }
}
