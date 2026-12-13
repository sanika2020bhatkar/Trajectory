package com.trajectory.common.exception;

public class UnsupportedFileTypeException extends ApiException {

    public UnsupportedFileTypeException() {
        this("Only PDF files are accepted.");
    }

    public UnsupportedFileTypeException(String message) {
        super(ErrorCode.UNSUPPORTED_FILE_TYPE, message);
    }
}
