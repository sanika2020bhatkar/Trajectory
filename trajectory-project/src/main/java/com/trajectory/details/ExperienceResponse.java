package com.trajectory.details;

import com.trajectory.application.EmploymentType;

import java.time.Instant;
import java.time.YearMonth;

public record ExperienceResponse(
        Long id,
        String jobTitle,
        String companyName,
        String location,
        EmploymentType employmentType,
        YearMonth startMonth,
        YearMonth endMonth,
        boolean current,
        String description,
        Instant createdAt,
        Instant updatedAt
) {

    static ExperienceResponse from(Experience experience) {
        return new ExperienceResponse(experience.getId(), experience.getJobTitle(), experience.getCompanyName(),
                experience.getLocation(), experience.getEmploymentType(), experience.getStartMonth(),
                experience.getEndMonth(), experience.isCurrent(), experience.getDescription(),
                experience.getCreatedAt(), experience.getUpdatedAt());
    }
}
