package com.trajectory.details;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/** An education entry; dates are "yyyy-MM-dd" (api-design.md 10.5). */
public record EducationRequest(
        @NotBlank(message = "Institution is required.")
        @Size(max = 150, message = "Institution must be at most 150 characters.")
        String institution,

        @NotBlank(message = "Degree is required.")
        @Size(max = 150, message = "Degree must be at most 150 characters.")
        String degree,

        @Size(max = 150, message = "Field of study must be at most 150 characters.")
        String fieldOfStudy,

        @Size(max = 150, message = "Location must be at most 150 characters.")
        String location,

        @Size(max = 50, message = "Grade must be at most 50 characters.")
        String grade,

        @NotNull(message = "Start date is required.")
        LocalDate startDate,

        @NotNull(message = "End date is required.")
        LocalDate endDate
) {
}
