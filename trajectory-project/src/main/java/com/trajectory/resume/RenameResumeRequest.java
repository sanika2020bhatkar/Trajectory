package com.trajectory.resume;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RenameResumeRequest(
        @NotBlank(message = "Resume name is required.")
        @Size(max = 100, message = "Resume name must be at most 100 characters.")
        String name
) {
}
