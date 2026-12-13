package com.trajectory.details;

import java.time.Instant;
import java.time.LocalDate;

public record CertificationResponse(
        Long id,
        String name,
        String provider,
        String credentialId,
        String credentialUrl,
        LocalDate issueDate,
        LocalDate expiryDate,
        ExpiryStatus expiryStatus,
        FileInfo file,
        Instant createdAt,
        Instant updatedAt
) {

    /** The attached file's details; the bytes come from the file endpoint. */
    public record FileInfo(String originalFilename, String contentType, int sizeBytes, Instant uploadedAt) {
    }
}
