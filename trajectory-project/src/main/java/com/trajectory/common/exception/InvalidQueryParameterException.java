package com.trajectory.common.exception;

public class InvalidQueryParameterException extends ApiException {

    public InvalidQueryParameterException(String message) {
        super(ErrorCode.INVALID_QUERY_PARAMETER, message);
    }
}