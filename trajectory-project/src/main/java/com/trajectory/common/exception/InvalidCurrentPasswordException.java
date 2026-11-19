package com.trajectory.common.exception;

public class InvalidCurrentPasswordException extends ApiException {

    public InvalidCurrentPasswordException() {
        super(ErrorCode.INVALID_CURRENT_PASSWORD, "Current password is incorrect.");
    }
}