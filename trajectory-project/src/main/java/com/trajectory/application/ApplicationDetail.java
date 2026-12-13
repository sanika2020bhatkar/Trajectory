package com.trajectory.application;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record ApplicationDetail(
        Long id,
        String companyName,
        String jobTitle,
        String jobDescription,
        String jobUrl,
        String location,
        WorkMode workMode,
        JobSource jobSource,
        String jobSourceOther,
        EmploymentType employmentType,
        LocalDate applicationDate,
        ApplicationStatus status,
        List<ApplicationStatus> allowedNextStatuses,
        String notes,
        ResumeLink resume,
        Instant createdAt,
        Instant updatedAt
) {

    public static ApplicationDetail from(JobApplication application, List<ApplicationStatus> allowedNextStatuses) {
        return new ApplicationDetail(
                application.getId(),
                application.getCompanyName(),
                application.getJobTitle(),
                application.getJobDescription(),
                application.getJobUrl(),
                application.getLocation(),
                application.getWorkMode(),
                application.getJobSource(),
                application.getJobSourceOther(),
                application.getEmploymentType(),
                application.getApplicationDate(),
                application.getStatus(),
                allowedNextStatuses,
                application.getNotes(),
                ResumeLink.from(application.getResumeVersion()),
                application.getCreatedAt(),
                application.getUpdatedAt()
        );
    }
}