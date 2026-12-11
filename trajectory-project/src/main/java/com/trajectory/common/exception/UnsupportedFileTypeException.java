package com.trajectory.common.exception;

public class UnsupportedFileTypeException extends ApiException {

    public UnsupportedFileTypeException() {
        super(ErrorCode.UNSUPPORTED_FILE_TYPE, "Only PDF files are accepted.");
    }
}
