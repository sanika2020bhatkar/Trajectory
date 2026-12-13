package com.trajectory.details;

import com.trajectory.common.exception.ErrorResponse.FieldErrorDetail;

import java.time.YearMonth;
import java.util.List;

/** The month rules shared by projects and experience (SRS 6.7.1, BR-21). */
final class MonthRules {

    private MonthRules() {
    }

    /** Neither month may be after the current month, and the end can't come before the start. */
    static void check(YearMonth start, YearMonth end, YearMonth thisMonth, List<FieldErrorDetail> errors) {
        if (start != null && start.isAfter(thisMonth)) {
            errors.add(new FieldErrorDetail("startMonth", "Start month can't be in the future."));
        }
        if (end != null && end.isAfter(thisMonth)) {
            errors.add(new FieldErrorDetail("endMonth", "End month can't be in the future."));
        }
        if (start != null && end != null && end.isBefore(start)) {
            errors.add(new FieldErrorDetail("endMonth", "End month can't be before the start month."));
        }
    }

    static String blankToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.strip();
    }
}
