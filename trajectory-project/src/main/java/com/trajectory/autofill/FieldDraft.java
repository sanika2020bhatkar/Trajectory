package com.trajectory.autofill;

import com.trajectory.application.EmploymentType;
import com.trajectory.application.JobSource;
import com.trajectory.application.WorkMode;

/**
 * The fields while they are being found. Each reader fills what it can; a value already found is never
 * replaced by a weaker guess (fillIfEmpty).
 */
class FieldDraft {

    String companyName;
    String jobTitle;
    String location;
    WorkMode workMode;
    EmploymentType employmentType;
    String jobDescription;
    String jobUrl;
    JobSource jobSource;

    /** Copies every value from other into the fields that are still empty here. */
    void fillIfEmpty(FieldDraft other) {
        if (companyName == null) companyName = other.companyName;
        if (jobTitle == null) jobTitle = other.jobTitle;
        if (location == null) location = other.location;
        if (workMode == null) workMode = other.workMode;
        if (employmentType == null) employmentType = other.employmentType;
        if (jobDescription == null) jobDescription = other.jobDescription;
        if (jobUrl == null) jobUrl = other.jobUrl;
        if (jobSource == null) jobSource = other.jobSource;
    }

    /** True when at least one of the job's own details was found (not just the link and source). */
    boolean hasJobDetails() {
        return companyName != null || jobTitle != null || location != null || workMode != null
                || employmentType != null || jobDescription != null;
    }

    AutofillFields toFields() {
        return new AutofillFields(companyName, jobTitle, location, workMode, employmentType,
                jobDescription, jobUrl, jobSource);
    }
}
