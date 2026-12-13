package com.trajectory.details;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.YearMonth;

/** A project's details; months are "yyyy-MM" (api-design.md 10.3). */
public record ProjectRequest(
        @NotBlank(message = "Name is required.")
        @Size(max = 150, message = "Name must be at most 150 characters.")
        String name,

        @Size(max = 5000, message = "Description must be at most 5,000 characters.")
        String description,

        @Size(max = 500, message = "Technologies must be at most 500 characters.")
        String technologies,

        @Size(max = 2048, message = "Project link must be at most 2,048 characters.")
        @Pattern(regexp = "^\\s*(https?://\\S+)?\\s*$", message = "Must be a valid http or https URL.")
        String projectUrl,

        @Size(max = 2048, message = "Source code link must be at most 2,048 characters.")
        @Pattern(regexp = "^\\s*(https?://\\S+)?\\s*$", message = "Must be a valid http or https URL.")
        String sourceUrl,

        YearMonth startMonth,
        YearMonth endMonth
) {
}
