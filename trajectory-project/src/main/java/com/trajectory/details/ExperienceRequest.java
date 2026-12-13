package com.trajectory.details;

import com.trajectory.application.EmploymentType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.YearMonth;

/** An experience entry; months are "yyyy-MM", and no end month means a current role (api-design.md 10.4). */
public record ExperienceRequest(
        @NotBlank(message = "Job title is required.")
        @Size(max = 150, message = "Job title must be at most 150 characters.")
        String jobTitle,

        @NotBlank(message = "Company is required.")
        @Size(max = 150, message = "Company must be at most 150 characters.")
        String companyName,

        @Size(max = 150, message = "Location must be at most 150 characters.")
        String location,

        EmploymentType employmentType,

        @NotNull(message = "Start month is required.")
        YearMonth startMonth,

        YearMonth endMonth,

        @Size(max = 5000, message = "Description must be at most 5,000 characters.")
        String description
) {
}
