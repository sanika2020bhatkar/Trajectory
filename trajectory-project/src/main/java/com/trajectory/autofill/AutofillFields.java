package com.trajectory.autofill;

import com.trajectory.application.EmploymentType;
import com.trajectory.application.JobSource;
import com.trajectory.application.WorkMode;

/** Suggested form values. null means "not found", and the frontend leaves that field alone (BR-16). */
public record AutofillFields(
        String companyName,
        String jobTitle,
        String location,
        WorkMode workMode,
        EmploymentType employmentType,
        String jobDescription,
        String jobUrl,
        JobSource jobSource
) {
}
