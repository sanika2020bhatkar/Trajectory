package com.trajectory.common.exception;

public class EmailAlreadyExistsException extends ApiException {

    public EmailAlreadyExistsException() {
        super(ErrorCode.EMAIL_ALREADY_EXISTS, "An account with this email already exists.");
    }
}