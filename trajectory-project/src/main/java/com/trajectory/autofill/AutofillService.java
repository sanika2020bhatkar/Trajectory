package com.trajectory.autofill;

import com.trajectory.common.exception.ErrorResponse.FieldErrorDetail;
import com.trajectory.common.exception.ValidationFailedException;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * Auto-fill (SRS 6.7): reads a job link or pasted text and suggests form values. It never saves anything;
 * the frontend fills only the empty fields and the user saves as usual (BR-16).
 */
@Service
public class AutofillService {

    static final int MAX_DESCRIPTION = 20000;

    private final AddressChecker addressChecker;
    private final PageFetcher pageFetcher;
    private final JobPostingReader jobPostingReader;
    private final PageDetailsReader pageDetailsReader;
    private final TextReader textReader;
    private final AutofillUsageService usage;

    public AutofillService(AddressChecker addressChecker, PageFetcher pageFetcher, JobPostingReader jobPostingReader,
                           PageDetailsReader pageDetailsReader, TextReader textReader, AutofillUsageService usage) {
        this.addressChecker = addressChecker;
        this.pageFetcher = pageFetcher;
        this.jobPostingReader = jobPostingReader;
        this.pageDetailsReader = pageDetailsReader;
        this.textReader = textReader;
        this.usage = usage;
    }

    public AutofillResponse fill(Long userId, AutofillRequest request) {
        String url = request.url() == null ? "" : request.url().strip();
        String text = request.text() == null ? "" : request.text().strip();
        if (url.isEmpty() && text.isEmpty()) {
            throw invalid("url", "Paste a job link or a job description.");
        }
        if (!url.isEmpty() && !text.isEmpty()) {
            throw invalid("url", "Use either a job link or pasted text, not both.");
        }
        return url.isEmpty() ? fromText(userId, text) : fromLink(userId, url);
    }

    private AutofillResponse fromText(Long userId, String text) {
        FieldDraft draft = textReader.readPasted(text);
        List<String> notes = new ArrayList<>();
        notes.add("Filled from the text you pasted. Check each field before saving.");
        addMissingNote(draft, notes);
        return new AutofillResponse(AutofillMethod.PASTED_TEXT, draft.toFields(), notes,
                usage.linkFillsLeftToday(userId));
    }

    private AutofillResponse fromLink(Long userId, String url) {
        URI uri = parseLink(url);
        JobSiteSources.JobSite site = JobSiteSources.find(uri.getHost());
        FieldDraft linkOnly = new FieldDraft();
        linkOnly.jobUrl = uri.toString();
        linkOnly.jobSource = JobSiteSources.sourceFor(uri.getHost());

        AddressChecker.Verdict verdict = addressChecker.check(uri);
        if (verdict == AddressChecker.Verdict.NOT_ALLOWED) {
            throw invalid("url", "This link can't be opened.");
        }
        if (verdict == AddressChecker.Verdict.UNKNOWN_HOST) {
            // Not counted: nothing was opened.
            return notReadable(linkOnly, "Couldn't find that website. Check the link.", usage.linkFillsLeftToday(userId));
        }

        int left = usage.recordLinkFill(userId);   // counted before opening, so failed attempts count too (BR-17)
        PageFetcher.Result result = pageFetcher.fetch(uri);
        if (result instanceof PageFetcher.Failed failed) {
            return notReadable(linkOnly, problemNote(failed.problem(), site), left);
        }
        String html = ((PageFetcher.Page) result).html();

        List<String> notes = new ArrayList<>();
        Optional<FieldDraft> posting = jobPostingReader.read(html);
        FieldDraft draft;
        AutofillMethod method;
        if (posting.isPresent()) {
            draft = posting.get();
            method = AutofillMethod.JOB_POSTING_DATA;
            notes.add("Filled from the job details on the page. Check each field before saving.");
            if (draft.jobDescription != null) {
                // Gaps in the data, from labelled lines in the description ("Location: Bengaluru, Pune").
                // Never from loose words: a description is full of them ("hybrid cloud").
                draft.fillIfEmpty(textReader.readPageText(draft.jobDescription));
            }
        } else {
            draft = pageDetailsReader.read(html);
            if (!draft.hasJobDetails()) {
                String hint = site != null && site.usuallyNeedsLogin()
                        ? site.name() + " didn't share the job details with Auto-fill. Copy the job description and paste it instead."
                        : "Couldn't find job details on this page. Copy the job description and paste it instead.";
                return notReadable(linkOnly, hint, left);
            }
            method = AutofillMethod.PAGE_DETAILS;
            notes.add("This page has no job details label, so these are a best guess. Please check them.");
        }
        draft.fillIfEmpty(linkOnly);
        if (draft.jobDescription != null && draft.jobDescription.length() > MAX_DESCRIPTION) {
            draft.jobDescription = draft.jobDescription.substring(0, MAX_DESCRIPTION).strip();
            notes.add("The job description was longer than 20,000 characters, so it was shortened.");
        }
        addMissingNote(draft, notes);
        return new AutofillResponse(method, draft.toFields(), notes, left);
    }

    /** Adds https:// when the user left it out ("careers.acme.com/jobs/1"). */
    private static URI parseLink(String url) {
        String withScheme = url.contains("://") ? url : "https://" + url;
        try {
            URI uri = new URI(withScheme);
            String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
            if (!(scheme.equals("http") || scheme.equals("https")) || uri.getHost() == null
                    || withScheme.length() > 2000) {
                throw invalid("url", "Enter a full link starting with https://");
            }
            return uri;
        } catch (URISyntaxException e) {
            throw invalid("url", "Enter a full link starting with https://");
        }
    }

    private static AutofillResponse notReadable(FieldDraft linkOnly, String note, int left) {
        return new AutofillResponse(AutofillMethod.NOT_READABLE, linkOnly.toFields(), List.of(note), left);
    }

    private static String problemNote(PageFetcher.Problem problem, JobSiteSources.JobSite site) {
        return switch (problem) {
            case NEEDS_LOGIN -> (site != null ? site.name() : "This site")
                    + " needs a login, so Auto-fill can't read the page. Copy the job description and paste it instead.";
            case NOT_FOUND -> "This page wasn't found. The job may have been taken down; check the link.";
            case TIMED_OUT -> "The page took too long to open. Try again, or paste the job description instead.";
            case NOT_A_WEB_PAGE -> "This link isn't a web page (it may be a PDF). Copy the job description and paste it instead.";
            case BLOCKED_REDIRECT -> "This link leads to an address Auto-fill can't open. Paste the job description instead.";
            case TOO_MANY_REDIRECTS -> "This link redirects too many times. Paste the job description instead.";
            case UNREACHABLE -> "Couldn't open this page. Try again later, or paste the job description instead.";
        };
    }

    private static void addMissingNote(FieldDraft draft, List<String> notes) {
        List<String> missing = new ArrayList<>();
        if (draft.jobTitle == null) missing.add("job title");
        if (draft.companyName == null) missing.add("company");
        if (draft.location == null) missing.add("location");
        if (draft.workMode == null) missing.add("work mode");
        if (draft.employmentType == null) missing.add("employment type");
        if (draft.jobDescription == null) missing.add("job description");
        if (!missing.isEmpty()) {
            notes.add("Couldn't find: " + String.join(", ", missing) + ".");
        }
    }

    private static ValidationFailedException invalid(String field, String message) {
        return new ValidationFailedException(List.of(new FieldErrorDetail(field, message)));
    }
}
