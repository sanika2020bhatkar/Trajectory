package com.trajectory.application;

/**
 * Where the job was found. Stored as text (VARCHAR), so adding values needs no migration.
 * The frontend shows them in groups; OTHER lets the user type where (BR-15).
 */
public enum JobSource {
    // Job portals
    LINKEDIN,
    NAUKRI,
    INDEED,
    INTERNSHALA,
    GLASSDOOR,
    WELLFOUND,
    INSTAHYRE,
    FOUNDIT,
    CUTSHORT,
    // Direct
    COMPANY_WEBSITE,
    REFERRAL,
    RECRUITER,
    // Campus and events
    CAMPUS_PLACEMENT,
    JOB_FAIR,
    HACKATHON,
    // Social and communities
    WHATSAPP_GROUP,
    TELEGRAM_GROUP,
    X_TWITTER,
    COMMUNITY,
    // Anything else (with the user's own text in jobSourceOther)
    OTHER
}
