package com.trajectory.details;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record QuickDetailRequest(
        @NotBlank(message = "Label is required.")
        @Size(max = 60, message = "Label must be at most 60 characters.")
        String label,

        @NotBlank(message = "Value is required.")
        @Size(max = 2000, message = "Value must be at most 2,000 characters.")
        String value
) {
}
