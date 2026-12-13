package com.trajectory.autofill;

import com.trajectory.application.EmploymentType;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class PageDetailsReaderTest {

    private final PageDetailsReader reader = new PageDetailsReader(new TextReader());

    @Test
    @DisplayName("'Title | Company Careers' gives the title and the company")
    void titleAndCareers() {
        FieldDraft draft = reader.read("<html><head><title>Backend Developer | Acme Careers</title></head>"
                + "<body><p>Job type: Full-time</p></body></html>");

        assertThat(draft.jobTitle).isEqualTo("Backend Developer");
        assertThat(draft.companyName).isEqualTo("Acme");
        assertThat(draft.employmentType).isEqualTo(EmploymentType.FULL_TIME);
        assertThat(draft.jobDescription).isNull();
    }

    @Test
    @DisplayName("the site name is the company, and the other part of the title is the job")
    void siteName() {
        FieldDraft draft = reader.read("<head><meta property=\"og:site_name\" content=\"Zeta\">"
                + "<meta property=\"og:title\" content=\"Product Designer - Zeta\"></head>");

        assertThat(draft.jobTitle).isEqualTo("Product Designer");
        assertThat(draft.companyName).isEqualTo("Zeta");
    }

    @Test
    @DisplayName("Greenhouse page titles: 'Job Application for X at Y'")
    void greenhouse() {
        FieldDraft draft = reader.read("<title>Job Application for Data Engineer at Northwind</title>");

        assertThat(draft.jobTitle).isEqualTo("Data Engineer");
        assertThat(draft.companyName).isEqualTo("Northwind");
    }

    @Test
    @DisplayName("hiring tools are never taken as the company")
    void hiringTool() {
        FieldDraft draft = reader.read("<head><meta property=\"og:site_name\" content=\"Greenhouse\">"
                + "<title>Careers</title></head>");

        assertThat(draft.companyName).isNull();
        assertThat(draft.jobTitle).isNull();
    }

    @Test
    @DisplayName("a page title with no separator and no company is not guessed")
    void noGuess() {
        FieldDraft draft = reader.read("<title>Join our team</title><h1>Open roles</h1>");

        assertThat(draft.jobTitle).isNull();
        assertThat(draft.hasJobDetails()).isFalse();
    }

    @Test
    @DisplayName("two parts left: the one that matches the main heading is the title")
    void headingDecides() {
        FieldDraft draft = reader.read("<head><meta property=\"og:site_name\" content=\"Acme\">"
                + "<title>Pune | QA Engineer | Acme</title></head><body><h1>QA Engineer</h1></body>");

        assertThat(draft.jobTitle).isEqualTo("QA Engineer");
        assertThat(draft.companyName).isEqualTo("Acme");
    }

    @Test
    @DisplayName("'Careers at Fernbridge' gives the company and no title")
    void careersAtCompany() {
        FieldDraft draft = reader.read("<title>Careers at Fernbridge</title><body><h1>Analyst</h1><h1>More</h1></body>");

        assertThat(draft.companyName).isEqualTo("Fernbridge");
        assertThat(draft.jobTitle).isNull();
    }
}
