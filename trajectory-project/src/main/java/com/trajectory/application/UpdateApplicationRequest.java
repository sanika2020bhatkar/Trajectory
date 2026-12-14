package com.trajectory.application;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

@JsonIgnoreProperties(ignoreUnknown = true)
public record UpdateApplicationRequest(

        @NotBlank(message = "Company name is required.")
        @Size(max = 150, message = "Company name must be at most 150 characters.")
        String companyName,

        @NotBlank(message = "Job title is required.")
        @Size(max = 150, message = "Job title must be at most 150 characters.")
        String jobTitle,

        @Size(max = 20000, message = "Job description must be at most 20,000 characters.")
        String jobDescription,

        @Size(max = 2048, message = "Job URL must be at most 2,048 characters.")
        @Pattern(regexp = "^https?://\\S+$", message = "Must be a valid http or https URL.")
        String jobUrl,

        @Size(max = 150, message = "Location must be at most 150 characters.")
        String location,

        WorkMode workMode,
        JobSource jobSource,

        @Size(max = 100, message = "Where you found it must be at most 100 characters.")
        String jobSourceOther,

        EmploymentType employmentType,
        LocalDate applicationDate,

        @Size(max = 5000, message = "Notes must be at most 5,000 characters.")
        String notes,

        Long resumeVersionId,

        LocalDate followUpDate
) {
}