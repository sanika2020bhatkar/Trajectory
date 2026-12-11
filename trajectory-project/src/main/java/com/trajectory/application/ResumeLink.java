package com.trajectory.application;

import com.trajectory.resume.ResumeVersion;

/** Which resume and version was sent for an application, e.g. "Tech Resume v3" (api-design.md 3.3). */
public record ResumeLink(
        Long resumeId,
        String resumeName,
        Long versionId,
        int versionNumber,
        String originalFilename
) {

    /** Null when no version is linked. */
    public static ResumeLink from(ResumeVersion version) {
        if (version == null) {
            return null;
        }
        return new ResumeLink(
                version.getResume().getId(),
                version.getResume().getName(),
                version.getId(),
                version.getVersionNumber(),
                version.getFile().getOriginalFilename()
        );
    }
}
