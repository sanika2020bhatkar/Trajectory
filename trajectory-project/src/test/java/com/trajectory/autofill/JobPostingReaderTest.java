package com.trajectory.autofill;

import com.trajectory.application.EmploymentType;
import com.trajectory.application.WorkMode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

class JobPostingReaderTest {

    private final JobPostingReader reader = new JobPostingReader();

    private static String page(String jsonLd) {
        return "<html><head><title>Jobs</title><script type=\"application/ld+json\">" + jsonLd
                + "</script></head><body><h1>Hello</h1></body></html>";
    }

    @Test
    @DisplayName("reads title, company, city and state, job type and description")
    void fullPosting() {
        String html = page("""
                {"@context": "https://schema.org", "@type": "JobPosting",
                 "title": "Backend Developer",
                 "hiringOrganization": {"@type": "Organization", "name": "Acme Labs"},
                 "jobLocation": {"@type": "Place", "address": {"@type": "PostalAddress",
                     "addressLocality": "Pune", "addressRegion": "Maharashtra", "addressCountry": "IN"}},
                 "employmentType": "FULL_TIME",
                 "description": "<p>Build APIs.</p><ul><li>Java</li></ul>"}""");

        FieldDraft draft = reader.read(html).orElseThrow();

        assertThat(draft.jobTitle).isEqualTo("Backend Developer");
        assertThat(draft.companyName).isEqualTo("Acme Labs");
        assertThat(draft.location).isEqualTo("Pune, Maharashtra");
        assertThat(draft.employmentType).isEqualTo(EmploymentType.FULL_TIME);
        assertThat(draft.jobDescription).isEqualTo("Build APIs.\n\n• Java");
        assertThat(draft.workMode).isNull();
    }

    @Test
    @DisplayName("finds the JobPosting inside @graph, with @type as a list")
    void graph() {
        String html = page("""
                {"@context": "https://schema.org", "@graph": [
                  {"@type": "WebPage", "name": "Careers"},
                  {"@type": ["JobPosting"], "title": "Data Analyst", "hiringOrganization": "Zeta"}]}""");

        FieldDraft draft = reader.read(html).orElseThrow();

        assertThat(draft.jobTitle).isEqualTo("Data Analyst");
        assertThat(draft.companyName).isEqualTo("Zeta");
    }

    @Test
    @DisplayName("TELECOMMUTE means remote; with no place given, the location is Remote")
    void remote() {
        FieldDraft draft = reader.read(page("""
                {"@type": "JobPosting", "title": "QA Engineer", "jobLocationType": "TELECOMMUTE",
                 "employmentType": ["CONTRACTOR"]}""")).orElseThrow();

        assertThat(draft.workMode).isEqualTo(WorkMode.REMOTE);
        assertThat(draft.location).isEqualTo("Remote");
        assertThat(draft.employmentType).isEqualTo(EmploymentType.CONTRACT);
    }

    @Test
    @DisplayName("two different job types, or an unknown one, leave the type blank")
    void unclearEmploymentType() {
        assertThat(reader.read(page("{\"@type\": \"JobPosting\", \"employmentType\": [\"FULL_TIME\", \"CONTRACTOR\"]}"))
                .orElseThrow().employmentType).isNull();
        assertThat(reader.read(page("{\"@type\": \"JobPosting\", \"employmentType\": \"VOLUNTEER\"}"))
                .orElseThrow().employmentType).isNull();
        assertThat(reader.read(page("{\"@type\": \"JobPosting\", \"employmentType\": \"Intern\"}"))
                .orElseThrow().employmentType).isEqualTo(EmploymentType.INTERNSHIP);
    }

    @Test
    @DisplayName("several places: the first one with a city is used")
    void severalPlaces() {
        FieldDraft draft = reader.read(page("""
                {"@type": "JobPosting", "jobLocation": [
                  {"@type": "Place", "address": {"addressCountry": "IN"}},
                  {"@type": "Place", "address": {"addressLocality": "Bengaluru", "addressRegion": "KA"}},
                  {"@type": "Place", "address": {"addressLocality": "Hyderabad"}}]}""")).orElseThrow();

        assertThat(draft.location).isEqualTo("Bengaluru");
    }

    @Test
    @DisplayName("raw line breaks inside strings (invalid JSON that many sites produce) are accepted")
    void lenientJson() {
        String html = page("{\"@type\": \"JobPosting\", \"title\": \"Intern\", \"description\": \"Line one\nLine two\",}");

        assertThat(reader.read(html).orElseThrow().jobDescription).isEqualTo("Line one\nLine two");
    }

    @Test
    @DisplayName("a broken block is skipped and the next one is read")
    void brokenBlock() {
        String html = "<script type='application/ld+json'>{not json</script>"
                + "<script type=\"application/ld+json\">{\"@type\":\"JobPosting\",\"title\":\"SRE\"}</script>";

        assertThat(reader.read(html).orElseThrow().jobTitle).isEqualTo("SRE");
    }

    @Test
    @DisplayName("a page without JobPosting data gives nothing")
    void none() {
        assertThat(reader.read(page("{\"@type\": \"Organization\", \"name\": \"Acme\"}"))).isEqualTo(Optional.empty());
        assertThat(reader.read("<html><body>No data</body></html>")).isEmpty();
    }

    @Test
    @DisplayName("a title longer than the form allows is left blank rather than cut")
    void longTitle() {
        String title = "A".repeat(151);

        assertThat(reader.read(page("{\"@type\": \"JobPosting\", \"title\": \"" + title + "\"}"))
                .orElseThrow().jobTitle).isNull();
    }
}
