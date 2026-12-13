package com.trajectory.autofill;

import com.trajectory.application.EmploymentType;
import com.trajectory.application.WorkMode;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class TextReaderTest {

    private final TextReader reader = new TextReader();

    @Test
    @DisplayName("labelled lines fill title, company, location, work mode and job type")
    void labelledLines() {
        FieldDraft draft = reader.readPasted("""
                Job Title: Backend Developer
                Company: Acme Labs
                Location: Pune, Maharashtra (Hybrid)
                Job type: Full-time

                We are looking for a developer.""");

        assertThat(draft.jobTitle).isEqualTo("Backend Developer");
        assertThat(draft.companyName).isEqualTo("Acme Labs");
        assertThat(draft.location).isEqualTo("Pune, Maharashtra");
        assertThat(draft.workMode).isEqualTo(WorkMode.HYBRID);
        assertThat(draft.employmentType).isEqualTo(EmploymentType.FULL_TIME);
        assertThat(draft.jobDescription).startsWith("Job Title: Backend Developer").endsWith("a developer.");
    }

    @Test
    @DisplayName("Location: Remote means the work mode is Remote too")
    void remoteLocation() {
        FieldDraft draft = reader.readPasted("Location: Remote\nWe hire everywhere.");

        assertThat(draft.location).isEqualTo("Remote");
        assertThat(draft.workMode).isEqualTo(WorkMode.REMOTE);
    }

    @Test
    @DisplayName("one city near the top is used, with its modern name")
    void oneCityInHeader() {
        FieldDraft draft = reader.readPasted("Frontend Engineer\nZeta\nBangalore, Karnataka, India\n\nAbout us...");

        assertThat(draft.location).isEqualTo("Bengaluru");
    }

    @Test
    @DisplayName("two different cities near the top leave the location blank")
    void twoCities() {
        assertThat(reader.readPasted("Engineer\nPune or Hyderabad\n").location).isNull();
    }

    @Test
    @DisplayName("Navi Mumbai is one city, not Mumbai")
    void longestCityName() {
        assertThat(reader.readPasted("Analyst\nNavi Mumbai\n").location).isEqualTo("Navi Mumbai");
    }

    @Test
    @DisplayName("one clear work mode and job type word near the top are used")
    void headerWords() {
        FieldDraft draft = reader.readPasted("Data Intern\nAcme · Hybrid · Internship\n\nDetails");

        assertThat(draft.workMode).isEqualTo(WorkMode.HYBRID);
        assertThat(draft.employmentType).isEqualTo(EmploymentType.INTERNSHIP);
    }

    @Test
    @DisplayName("conflicting words leave the field blank")
    void conflicts() {
        FieldDraft draft = reader.readPasted("Engineer\nRemote or on-site\nFull-time or contract\n");

        assertThat(draft.workMode).isNull();
        assertThat(draft.employmentType).isNull();
    }

    @Test
    @DisplayName("words further down the text (after the first 15 lines) are ignored")
    void bodyWordsIgnored() {
        StringBuilder text = new StringBuilder("Engineer\n");
        for (int i = 0; i < 20; i++) {
            text.append("Line ").append(i).append('\n');
        }
        text.append("Our teams in Pune work remote on hybrid cloud.\n");

        FieldDraft draft = reader.readPasted(text.toString());

        assertThat(draft.location).isNull();
        assertThat(draft.workMode).isNull();
    }

    @Test
    @DisplayName("an unlabelled first line is not taken as the job title")
    void noTitleGuess() {
        FieldDraft draft = reader.readPasted("Backend Developer\nAcme\n");

        assertThat(draft.jobTitle).isNull();
        assertThat(draft.companyName).isNull();
    }

    @Test
    @DisplayName("a 'Title:' line that is really a sentence is not a title")
    void longTitleLine() {
        String sentence = "Title: " + "You will own our payments platform end to end and work closely ".repeat(2);

        assertThat(reader.readPasted(sentence).jobTitle).isNull();
    }

    @Test
    @DisplayName("page text uses labelled lines only, never loose words")
    void pageTextLabelsOnly() {
        FieldDraft draft = reader.readPageText("Remote jobs\nOffices in Pune\nLocation: Chennai\n");

        assertThat(draft.location).isEqualTo("Chennai");
        assertThat(draft.workMode).isNull();
    }

    @Test
    @DisplayName("'hybrid cloud', 'remote teams' and long sentences near the top are not work modes")
    void notWorkModes() {
        assertThat(reader.readPasted("Cloud Engineer\nHybrid cloud platform team\n").workMode).isNull();
        assertThat(reader.readPasted("Support Engineer\nHelp remote teams\n").workMode).isNull();
        assertThat(reader.readPasted("Engineer\nWe build software, data and AI solutions for clients across the world, fully remote.\n")
                .workMode).isNull();
        assertThat(reader.readPasted("Engineer\nPune · Hybrid work model\n").workMode).isEqualTo(WorkMode.HYBRID);
    }

    @Test
    @DisplayName("a location line listing several cities is kept as written")
    void severalCitiesLabelled() {
        assertThat(reader.readPageText("Location: Bengaluru, Hyderabad, Chennai, Pune").location)
                .isEqualTo("Bengaluru, Hyderabad, Chennai, Pune");
    }

    @Test
    @DisplayName("Naukri's 'Role:' is a category, not the title; Indeed's 'Work Location: In person' means on-site")
    void jobSiteLabels() {
        FieldDraft draft = reader.readPasted("Java Developer\nRole: Back End Developer\nWork Location: In person\n");

        assertThat(draft.jobTitle).isNull();
        assertThat(draft.location).isNull();
        assertThat(draft.workMode).isEqualTo(WorkMode.ONSITE);
    }

    @Test
    @DisplayName("a bracket after a work mode only explains it: 'Hybrid (3 days in office)' is Hybrid")
    void workModeWithBracket() {
        FieldDraft draft = reader.readPageText("Work mode: Hybrid (3 days in office)\nBuild pipelines.");

        assertThat(draft.workMode).isEqualTo(WorkMode.HYBRID);
    }
}
