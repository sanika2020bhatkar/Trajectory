package com.trajectory.autofill;

import com.trajectory.application.JobSource;

import java.util.List;
import java.util.Locale;

/** Which job source a link's website means (FR-AUTO-06): naukri.com → Naukri, an unknown site → Company website. */
final class JobSiteSources {

    /** A known job site: its domains, the source, its display name, and whether it usually needs a login. */
    record JobSite(List<String> domains, JobSource source, String name, boolean usuallyNeedsLogin) {
    }

    private static final List<JobSite> SITES = List.of(
            new JobSite(List.of("linkedin.com"), JobSource.LINKEDIN, "LinkedIn", true),
            new JobSite(List.of("naukri.com"), JobSource.NAUKRI, "Naukri", true),
            new JobSite(List.of("indeed.com", "indeed.co.in"), JobSource.INDEED, "Indeed", true),
            new JobSite(List.of("internshala.com"), JobSource.INTERNSHALA, "Internshala", false),
            new JobSite(List.of("glassdoor.com", "glassdoor.co.in"), JobSource.GLASSDOOR, "Glassdoor", true),
            new JobSite(List.of("wellfound.com", "angel.co"), JobSource.WELLFOUND, "Wellfound", true),
            new JobSite(List.of("instahyre.com"), JobSource.INSTAHYRE, "Instahyre", true),
            new JobSite(List.of("foundit.in", "monsterindia.com"), JobSource.FOUNDIT, "Foundit", false),
            new JobSite(List.of("cutshort.io"), JobSource.CUTSHORT, "Cutshort", false));

    private JobSiteSources() {
    }

    /** The known job site for a host such as "in.linkedin.com", or null for any other website. */
    static JobSite find(String host) {
        if (host == null) {
            return null;
        }
        String h = host.toLowerCase(Locale.ROOT);
        for (JobSite site : SITES) {
            for (String domain : site.domains()) {
                if (h.equals(domain) || h.endsWith("." + domain)) {
                    return site;
                }
            }
        }
        return null;
    }

    static JobSource sourceFor(String host) {
        JobSite site = find(host);
        return site == null ? JobSource.COMPANY_WEBSITE : site.source();
    }
}
