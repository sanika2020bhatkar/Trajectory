package com.trajectory.common.exception;

import com.trajectory.common.exception.ErrorResponse.FieldErrorDetail;

import java.util.List;

public class ValidationFailedException extends ApiException {

    private final List<FieldErrorDetail> fieldErrors;

    public ValidationFailedException(List<FieldErrorDetail> fieldErrors) {
        super(ErrorCode.VALIDATION_FAILED, "One or more fields are invalid.");
        this.fieldErrors = List.copyOf(fieldErrors);
    }

    public List<FieldErrorDetail> getFieldErrors() {
        return fieldErrors;
    }
}