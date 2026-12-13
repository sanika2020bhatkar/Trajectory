package com.trajectory.details;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/** The details of a certification. The file is uploaded separately (api-design.md 10.2). */
public record CertificationRequest(
        @NotBlank(message = "Name is required.")
        @Size(max = 150, message = "Name must be at most 150 characters.")
        String name,

        @Size(max = 150, message = "Provider must be at most 150 characters.")
        String provider,

        @Size(max = 100, message = "Credential ID must be at most 100 characters.")
        String credentialId,

        @Size(max = 2048, message = "Credential link must be at most 2,048 characters.")
        @Pattern(regexp = "^\\s*(https?://\\S+)?\\s*$", message = "Must be a valid http or https URL.")
        String credentialUrl,

        LocalDate issueDate,
        LocalDate expiryDate
) {
}
