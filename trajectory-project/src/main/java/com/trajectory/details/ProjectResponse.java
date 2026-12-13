package com.trajectory.details;

import java.time.Instant;
import java.time.YearMonth;

public record ProjectResponse(
        Long id,
        String name,
        String description,
        String technologies,
        String projectUrl,
        String sourceUrl,
        YearMonth startMonth,
        YearMonth endMonth,
        Instant createdAt,
        Instant updatedAt
) {

    static ProjectResponse from(Project project) {
        return new ProjectResponse(project.getId(), project.getName(), project.getDescription(),
                project.getTechnologies(), project.getProjectUrl(), project.getSourceUrl(),
                project.getStartMonth(), project.getEndMonth(), project.getCreatedAt(), project.getUpdatedAt());
    }
}
