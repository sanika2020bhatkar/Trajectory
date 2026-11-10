package com.trajectory.common.exception;

public class PossibleDuplicateException extends ApiException {

    public PossibleDuplicateException(String jobTitle, String companyName) {
        super(ErrorCode.POSSIBLE_DUPLICATE,
                "You already have an active application for " + jobTitle + " at " + companyName + ".");
    }
}