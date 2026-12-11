package com.trajectory.resume;

import java.time.Instant;

public record ResumeVersionResponse(
        Long id,
        int versionNumber,
        String originalFilename,
        int sizeBytes,
        Instant uploadedAt,
        long applicationCount
) {
}
