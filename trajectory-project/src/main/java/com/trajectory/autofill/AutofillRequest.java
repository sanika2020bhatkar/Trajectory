package com.trajectory.autofill;

import jakarta.validation.constraints.Size;

/** Exactly one of url and text (api-design 10.1). The service checks "exactly one" so both errors can be clear. */
public record AutofillRequest(
        @Size(max = 2000, message = "The link must be at most 2,000 characters.")
        String url,

        @Size(max = 20000, message = "The pasted text must be at most 20,000 characters.")
        String text
) {
}
