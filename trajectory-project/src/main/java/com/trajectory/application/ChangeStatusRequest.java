package com.trajectory.application;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record ChangeStatusRequest(

        @NotNull(message = "Status is required.")
        ApplicationStatus status,

        @Size(max = 500, message = "Note must be at most 500 characters.")
        String note,

        LocalDate applicationDate,

        Long resumeVersionId
) {
}