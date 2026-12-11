package com.trajectory.resume;

import java.time.Instant;
import java.util.List;

/** A resume and all its versions, newest version first (api-design.md 9.1). */
public record ResumeResponse(
        Long id,
        String name,
        Instant createdAt,
        List<ResumeVersionResponse> versions
) {
}
