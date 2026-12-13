package com.trajectory.autofill;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;

import java.io.Serializable;
import java.time.LocalDate;
import java.util.Objects;

/** The two-part key of autofill_usage: which user, on which day. */
@Embeddable
public class AutofillUsageId implements Serializable {

    @Column(name = "user_id")
    private Long userId;

    @Column(name = "usage_date")
    private LocalDate usageDate;

    protected AutofillUsageId() {
    }

    public AutofillUsageId(Long userId, LocalDate usageDate) {
        this.userId = userId;
        this.usageDate = usageDate;
    }

    public Long getUserId() {
        return userId;
    }

    public LocalDate getUsageDate() {
        return usageDate;
    }

    @Override
    public boolean equals(Object other) {
        return other instanceof AutofillUsageId id
                && Objects.equals(userId, id.userId)
                && Objects.equals(usageDate, id.usageDate);
    }

    @Override
    public int hashCode() {
        return Objects.hash(userId, usageDate);
    }
}
