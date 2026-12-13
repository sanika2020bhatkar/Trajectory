package com.trajectory.details;

import jakarta.validation.constraints.NotNull;

import java.util.List;

/** Every one of the user's quick detail IDs, once each, in the new order. */
public record QuickDetailOrderRequest(
        @NotNull(message = "The list of IDs is required.")
        List<Long> ids
) {
}
