package com.trajectory.autofill;

import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

/** How many link auto-fills one user made on one day (BR-17). Written only by AutofillUsageRepository.addOne. */
@Entity
@Table(name = "autofill_usage")
public class AutofillUsage {

    @EmbeddedId
    private AutofillUsageId id;

    private int fillCount;

    protected AutofillUsage() {
    }

    public AutofillUsageId getId() {
        return id;
    }

    public int getFillCount() {
        return fillCount;
    }
}
