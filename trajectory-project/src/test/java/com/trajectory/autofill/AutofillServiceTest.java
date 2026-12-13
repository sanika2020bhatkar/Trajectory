package com.trajectory.autofill;

import com.trajectory.application.EmploymentType;
import com.trajectory.application.JobSource;
import com.trajectory.common.exception.AutofillLimitReachedException;
import com.trajectory.common.exception.ErrorResponse.FieldErrorDetail;
import com.trajectory.common.exception.ValidationFailedException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.net.URI;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AutofillServiceTest {

    private static final Long USER_ID = 1L;
    private static final String JOB_PAGE = """
            <html><head><title>Backend Developer | Acme Careers</title>
            <script type="application/ld+json">
            {"@type": "JobPosting", "title": "Backend Developer", "hiringOrganization": {"name": "Acme"},
             "jobLocation": {"address": {"addressLocality": "Pune", "addressRegion": "Maharashtra"}},
             "employmentType": "FULL_TIME", "description": "<p>Hybrid role. Build APIs.</p>"}
            </script></head><body></body></html>""";

    @Mock
    private AddressChecker addressChecker;

    @Mock
    private PageFetcher pageFetcher;

    @Mock
    private AutofillUsageService usage;

    private AutofillService service;

    @BeforeEach
    void setUp() {
        TextReader textReader = new TextReader();
        service = new AutofillService(addressChecker, pageFetcher, new JobPostingReader(),
                new PageDetailsReader(textReader), textReader, usage);
    }

    private void pageReturns(String html) {
        when(addressChecker.check(any())).thenReturn(AddressChecker.Verdict.ALLOWED);
        when(usage.recordLinkFill(USER_ID)).thenReturn(7);
        when(pageFetcher.fetch(any())).thenAnswer(call -> new PageFetcher.Page(call.getArgument(0), html));
    }

    @Test
    @DisplayName("a link with JobPosting data fills every field it can, plus the link and source")
    void linkWithJobPosting() {
        pageReturns(JOB_PAGE);

        AutofillResponse result = service.fill(USER_ID, new AutofillRequest("careers.acme.com/jobs/42", null));

        assertThat(result.method()).isEqualTo(AutofillMethod.JOB_POSTING_DATA);
        AutofillFields f = result.fields();
        assertThat(f.jobTitle()).isEqualTo("Backend Developer");
        assertThat(f.companyName()).isEqualTo("Acme");
        assertThat(f.location()).isEqualTo("Pune, Maharashtra");
        assertThat(f.employmentType()).isEqualTo(EmploymentType.FULL_TIME);
        assertThat(f.jobDescription()).isEqualTo("Hybrid role. Build APIs.");
        assertThat(f.jobUrl()).isEqualTo("https://careers.acme.com/jobs/42");
        assertThat(f.jobSource()).isEqualTo(JobSource.COMPANY_WEBSITE);
        assertThat(result.linkFillsLeftToday()).isEqualTo(7);
        verify(pageFetcher).fetch(URI.create("https://careers.acme.com/jobs/42"));
    }

    @Test
    @DisplayName("gaps in the data are filled from labelled lines in the description, never from loose words")
    void gapsFromDescriptionLabels() {
        pageReturns(JOB_PAGE.replace("<p>Hybrid role. Build APIs.</p>", "<p>Hybrid role.</p><p>Work mode: Hybrid</p>"));

        AutofillResponse result = service.fill(USER_ID, new AutofillRequest("https://careers.acme.com/jobs/42", null));
        assertThat(result.fields().workMode()).isEqualTo(com.trajectory.application.WorkMode.HYBRID);

        pageReturns(JOB_PAGE);
        AutofillResponse loose = service.fill(USER_ID, new AutofillRequest("https://careers.acme.com/jobs/42", null));
        assertThat(loose.fields().workMode()).isNull();
    }

    @Test
    @DisplayName("a page without JobPosting data gives a best guess and says so")
    void pageDetails() {
        pageReturns("<title>QA Engineer | Zeta Careers</title><body><p>Location: Chennai</p></body>");

        AutofillResponse result = service.fill(USER_ID, new AutofillRequest("https://jobs.zeta.in/qa", null));

        assertThat(result.method()).isEqualTo(AutofillMethod.PAGE_DETAILS);
        assertThat(result.fields().jobTitle()).isEqualTo("QA Engineer");
        assertThat(result.fields().companyName()).isEqualTo("Zeta");
        assertThat(result.fields().location()).isEqualTo("Chennai");
        assertThat(result.notes()).contains(
                "This page has no job details label, so these are a best guess. Please check them.",
                "Couldn't find: work mode, employment type, job description.");
    }

    @Test
    @DisplayName("a LinkedIn login wall still fills the link and source, with a note to paste instead")
    void loginWall() {
        when(addressChecker.check(any())).thenReturn(AddressChecker.Verdict.ALLOWED);
        when(usage.recordLinkFill(USER_ID)).thenReturn(9);
        when(pageFetcher.fetch(any())).thenReturn(new PageFetcher.Failed(PageFetcher.Problem.NEEDS_LOGIN));

        AutofillResponse result = service.fill(USER_ID,
                new AutofillRequest("https://www.linkedin.com/jobs/view/123", null));

        assertThat(result.method()).isEqualTo(AutofillMethod.NOT_READABLE);
        assertThat(result.fields().jobSource()).isEqualTo(JobSource.LINKEDIN);
        assertThat(result.fields().jobUrl()).isEqualTo("https://www.linkedin.com/jobs/view/123");
        assertThat(result.fields().jobTitle()).isNull();
        assertThat(result.notes()).containsExactly(
                "LinkedIn needs a login, so Auto-fill can't read the page. Copy the job description and paste it instead.");
    }

    @Test
    @DisplayName("a page with no job details at all is reported as not readable")
    void noDetails() {
        pageReturns("<title>Welcome</title><body>Hello</body>");

        AutofillResponse result = service.fill(USER_ID, new AutofillRequest("https://example.org/", null));

        assertThat(result.method()).isEqualTo(AutofillMethod.NOT_READABLE);
        assertThat(result.notes()).containsExactly(
                "Couldn't find job details on this page. Copy the job description and paste it instead.");
    }

    @Test
    @DisplayName("NFR-16: a private address is refused before anything is counted or opened")
    void privateAddress() {
        when(addressChecker.check(any())).thenReturn(AddressChecker.Verdict.NOT_ALLOWED);

        assertThatThrownBy(() -> service.fill(USER_ID, new AutofillRequest("http://192.168.1.1/admin", null)))
                .isInstanceOfSatisfying(ValidationFailedException.class, ex ->
                        assertThat(ex.getFieldErrors()).containsExactly(
                                new FieldErrorDetail("url", "This link can't be opened.")));
        verifyNoInteractions(usage, pageFetcher);
    }

    @Test
    @DisplayName("a website that doesn't exist is not counted")
    void unknownHost() {
        when(addressChecker.check(any())).thenReturn(AddressChecker.Verdict.UNKNOWN_HOST);
        when(usage.linkFillsLeftToday(USER_ID)).thenReturn(10);

        AutofillResponse result = service.fill(USER_ID, new AutofillRequest("https://no-such-site.example/", null));

        assertThat(result.method()).isEqualTo(AutofillMethod.NOT_READABLE);
        assertThat(result.notes()).containsExactly("Couldn't find that website. Check the link.");
        verify(usage, never()).recordLinkFill(any());
    }

    @Test
    @DisplayName("BR-17: over the daily limit, the page is not opened")
    void limitReached() {
        when(addressChecker.check(any())).thenReturn(AddressChecker.Verdict.ALLOWED);
        when(usage.recordLinkFill(USER_ID)).thenThrow(new AutofillLimitReachedException("limit"));

        assertThatThrownBy(() -> service.fill(USER_ID, new AutofillRequest("https://careers.acme.com/1", null)))
                .isInstanceOf(AutofillLimitReachedException.class);
        verifyNoInteractions(pageFetcher);
    }

    @Test
    @DisplayName("pasted text is not counted and fills the description")
    void pastedText() {
        when(usage.linkFillsLeftToday(USER_ID)).thenReturn(4);

        AutofillResponse result = service.fill(USER_ID,
                new AutofillRequest(null, "  Job title: Analyst\nCompany: Zeta\nWe need an analyst.  "));

        assertThat(result.method()).isEqualTo(AutofillMethod.PASTED_TEXT);
        assertThat(result.fields().jobTitle()).isEqualTo("Analyst");
        assertThat(result.fields().companyName()).isEqualTo("Zeta");
        assertThat(result.fields().jobDescription()).isEqualTo("Job title: Analyst\nCompany: Zeta\nWe need an analyst.");
        assertThat(result.fields().jobUrl()).isNull();
        assertThat(result.fields().jobSource()).isNull();
        assertThat(result.linkFillsLeftToday()).isEqualTo(4);
        verify(usage, never()).recordLinkFill(any());
        verifyNoInteractions(pageFetcher, addressChecker);
    }

    @Test
    @DisplayName("exactly one of link and text is needed, and the link must be http or https")
    void validation() {
        assertThatThrownBy(() -> service.fill(USER_ID, new AutofillRequest("  ", null)))
                .hasFieldOrPropertyWithValue("fieldErrors",
                        java.util.List.of(new FieldErrorDetail("url", "Paste a job link or a job description.")));
        assertThatThrownBy(() -> service.fill(USER_ID, new AutofillRequest("https://a.com", "text")))
                .hasFieldOrPropertyWithValue("fieldErrors",
                        java.util.List.of(new FieldErrorDetail("url", "Use either a job link or pasted text, not both.")));
        assertThatThrownBy(() -> service.fill(USER_ID, new AutofillRequest("ftp://files.acme.com/job", null)))
                .hasFieldOrPropertyWithValue("fieldErrors",
                        java.util.List.of(new FieldErrorDetail("url", "Enter a full link starting with https://")));
        assertThatThrownBy(() -> service.fill(USER_ID, new AutofillRequest("https://exa mple.com", null)))
                .isInstanceOf(ValidationFailedException.class);
    }

    @Test
    @DisplayName("a very long description is cut to 20,000 characters, with a note")
    void longDescription() {
        String longText = "word ".repeat(5000);
        pageReturns("<script type=\"application/ld+json\">{\"@type\":\"JobPosting\",\"title\":\"Dev\","
                + "\"description\":\"" + longText + "\"}</script>");

        AutofillResponse result = service.fill(USER_ID, new AutofillRequest("https://careers.acme.com/1", null));

        assertThat(result.fields().jobDescription()).hasSizeLessThanOrEqualTo(20000);
        assertThat(result.notes()).contains("The job description was longer than 20,000 characters, so it was shortened.");
    }

    @Test
    @DisplayName("Deloitte-style page: the place is only in the description, and 'hybrid cloud' is not a work mode")
    void deloitteStyle() {
        pageReturns("""
                <script type="application/ld+json">
                {"@type": "JobPosting", "title": "Software Engineer II - Fullstack Java With React",
                 "hiringOrganization": {"name": "Deloitte | India Offices of the US"},
                 "jobLocation": {"@type": "Place", "address": {"addressCountry": "IN"}},
                 "description": "<p>AI &amp; Engineering helps build solutions in software, data, AI, network, and hybrid cloud infrastructure.</p><p>Education: BE/B.Tech</p><p>Location: Bengaluru, Hyderabad, Chennai, Pune</p><p>Shift Timings: 11 AM to 8 PM</p>"}
                </script>""");

        AutofillResponse result = service.fill(USER_ID, new AutofillRequest("https://usijobs.deloitte.com/job/350387", null));

        assertThat(result.method()).isEqualTo(AutofillMethod.JOB_POSTING_DATA);
        assertThat(result.fields().location()).isEqualTo("Bengaluru, Hyderabad, Chennai, Pune");
        assertThat(result.fields().workMode()).isNull();
        assertThat(result.fields().employmentType()).isNull();
        assertThat(result.notes()).contains("Couldn't find: work mode, employment type.");
    }
}
