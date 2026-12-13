package com.trajectory.autofill;

import java.util.List;

/** What POST /api/autofill returns (api-design 10.1). */
public record AutofillResponse(
        AutofillMethod method,
        AutofillFields fields,
        List<String> notes,
        int linkFillsLeftToday
) {
}
