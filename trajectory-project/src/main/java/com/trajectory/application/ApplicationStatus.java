package com.trajectory.application;

public enum ApplicationStatus {
    SAVED("Saved"),
    APPLIED("Applied"),
    IN_PROGRESS("In Progress"),
    INTERVIEW("Interview"),
    OFFER_RECEIVED("Offer Received"),
    HIRED("Hired"),
    NOT_SELECTED("Not Selected"),
    WITHDRAWN("Withdrawn");

    private final String label;

    ApplicationStatus(String label) {
        this.label = label;
    }

    public String getLabel() {
        return label;
    }
}