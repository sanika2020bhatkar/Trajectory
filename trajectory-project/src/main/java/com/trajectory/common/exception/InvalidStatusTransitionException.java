package com.trajectory.common.exception;

public class InvalidStatusTransitionException extends ApiException {

    public InvalidStatusTransitionException(String fromLabel, String toLabel) {
        super(ErrorCode.INVALID_STATUS_TRANSITION,
                "Cannot change status from " + fromLabel + " to " + toLabel + ".");
    }
}