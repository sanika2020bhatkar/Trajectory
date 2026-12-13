package com.trajectory.common.exception;

/** A My Details section already has 50 items (BR-16). */
public class MyDetailsLimitReachedException extends ApiException {

    public MyDetailsLimitReachedException(String message) {
        super(ErrorCode.MY_DETAILS_LIMIT_REACHED, message);
    }
}
