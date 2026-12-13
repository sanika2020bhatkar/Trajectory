package com.trajectory.autofill;

/** How Auto-fill found the fields (api-design 10.1). */
public enum AutofillMethod {
    /** The page's JobPosting data (schema.org JSON-LD). */
    JOB_POSTING_DATA,
    /** A best guess from the page's title, site name and labelled lines. */
    PAGE_DETAILS,
    /** Text the user pasted. */
    PASTED_TEXT,
    /** The page couldn't be opened or had no job details; only the link and source are filled. */
    NOT_READABLE
}
