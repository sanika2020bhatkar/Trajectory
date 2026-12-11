package com.trajectory.common.exception;

public class ResumeLimitReachedException extends ApiException {

    public ResumeLimitReachedException(String message) {
        super(ErrorCode.RESUME_LIMIT_REACHED, message);
    }
}
