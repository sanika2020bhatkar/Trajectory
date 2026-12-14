package com.trajectory.application;

import java.time.LocalDate;

/** PATCH /api/applications/{id}/follow-up: a new follow-up date, or null to clear it (FR-APP-14). */
public record FollowUpRequest(LocalDate followUpDate) {
}
