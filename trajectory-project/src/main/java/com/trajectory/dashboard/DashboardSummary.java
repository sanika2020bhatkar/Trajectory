package com.trajectory.dashboard;

import com.trajectory.application.ApplicationSummary;
import com.trajectory.application.StatusCount;

import java.util.List;

public record DashboardSummary(
        Counts counts,
        List<StatusCount> statusDistribution,
        List<ApplicationSummary> recentApplications
) {

    public record Counts(long total, long active, long interviews, long offers, long closed) {
    }
}