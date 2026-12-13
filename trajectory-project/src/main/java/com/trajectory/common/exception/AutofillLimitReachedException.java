package com.trajectory.common.exception;

/** The user has used all of today's link auto-fills (BR-17). */
public class AutofillLimitReachedException extends ApiException {

    public AutofillLimitReachedException(String message) {
        super(ErrorCode.AUTOFILL_LIMIT_REACHED, message);
    }
}
