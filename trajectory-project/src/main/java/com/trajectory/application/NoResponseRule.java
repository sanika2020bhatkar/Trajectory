package com.trajectory.application;

import java.time.LocalDate;

/**
 * BR-23: an application is "No response" when it is still at Applied
 * and was applied for {@value #DAYS} or more days ago. It is a flag, not a status.
 */
public final class NoResponseRule {

    public static final int DAYS = 21;

    private NoResponseRule() {
    }

    public static boolean applies(ApplicationStatus status, LocalDate applicationDate, LocalDate today) {
        return status == ApplicationStatus.APPLIED
                && applicationDate != null
                && !applicationDate.isAfter(today.minusDays(DAYS));
    }
}
