package com.trajectory.details;

import java.time.Instant;
import java.time.LocalDate;

/** {@code expected} is true while the course is still running: the end date is after today. */
public record EducationResponse(
        Long id,
        String institution,
        String degree,
        String fieldOfStudy,
        String location,
        String grade,
        LocalDate startDate,
        LocalDate endDate,
        boolean expected,
        Instant createdAt,
        Instant updatedAt
) {

    static EducationResponse from(Education education, LocalDate today) {
        return new EducationResponse(education.getId(), education.getInstitution(), education.getDegree(),
                education.getFieldOfStudy(), education.getLocation(), education.getGrade(),
                education.getStartDate(), education.getEndDate(), education.getEndDate().isAfter(today),
                education.getCreatedAt(), education.getUpdatedAt());
    }
}
