package com.trajectory.common.exception;

public class FileTooLargeException extends ApiException {

    public FileTooLargeException() {
        super(ErrorCode.FILE_TOO_LARGE, "The file is larger than 2 MB.");
    }
}
