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
        Instant updatedAt
) {

    public static ApplicationSummary from(JobApplication application) {
        return new ApplicationSummary(
                application.getId(),
                application.getCompanyName(),
                application.getJobTitle(),
                application.getLocation(),
                application.getWorkMode(),
                application.getJobSource(),
                application.getStatus(),
                application.getApplicationDate(),
                application.getUpdatedAt()
        );
    }
}