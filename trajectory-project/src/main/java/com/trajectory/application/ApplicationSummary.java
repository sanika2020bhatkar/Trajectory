package com.trajectory.application;

import java.time.Instant;
import java.time.LocalDate;

public record ApplicationSummary(
        Long id,
        String companyName,
        String jobTitle,
        String location,
        WorkMode workMode,
        JobSource jobSource,
        ApplicationStatus status,
        LocalDate applicationDate,
        LocalDate followUpDate,
        boolean noResponse,
        Instant updatedAt
) {

    /** {@code today} is in the app's time zone; it decides the "No response" flag (BR-23). */
    public static ApplicationSummary from(JobApplication application, LocalDate today) {
        return new ApplicationSummary(
                application.getId(),
                application.getCompanyName(),
                application.getJobTitle(),
                application.getLocation(),
                application.getWorkMode(),
                application.getJobSource(),
                application.getStatus(),
                application.getApplicationDate(),
                application.getFollowUpDate(),
                NoResponseRule.applies(application.getStatus(), application.getApplicationDate(), today),
                application.getUpdatedAt()
        );
    }
}
