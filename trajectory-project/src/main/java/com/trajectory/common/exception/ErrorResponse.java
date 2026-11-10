package com.trajectory.common.exception;

import org.springframework.http.HttpStatus;

import java.time.Instant;
import java.util.List;

public record ErrorResponse(
        Instant timestamp,
        int status,
        String error,
        String code,
        String message,
        String path,
        List<FieldErrorDetail> fieldErrors
) {

    public record FieldErrorDetail(String field, String message) {
    }

    public static ErrorResponse of(ErrorCode code, String message, String path, List<FieldErrorDetail> fieldErrors) {
        HttpStatus status = code.getStatus();
        return new ErrorResponse(Instant.now(), status.value(), status.getReasonPhrase(),
                code.name(), message, path, fieldErrors);
    }
}