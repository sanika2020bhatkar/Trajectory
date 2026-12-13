package com.trajectory.autofill;

import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * A best guess for pages without JobPosting data (FR-AUTO-02): the job title and company from the page's title
 * ("Backend Developer | Acme Careers"), its site name and its main heading; the rest from labelled lines in
 * the page's text. Guesses only when the pieces agree, so most pages give a blank rather than a wrong value.
 */
@Component
public class PageDetailsReader {

    private static final Pattern META = Pattern.compile("<meta\\b[^>]*>", Pattern.CASE_INSENSITIVE);
    private static final Pattern ATTRIBUTE = Pattern.compile(
            "([a-zA-Z:-]+)\\s*=\\s*(\"([^\"]*)\"|'([^']*)')");
    private static final Pattern TITLE_TAG = Pattern.compile("<title\\b[^>]*>(.*?)</title\\s*>",
            Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    private static final Pattern H1 = Pattern.compile("<h1\\b[^>]*>(.*?)</h1\\s*>",
            Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    private static final Pattern BODY = Pattern.compile("<body\\b[^>]*>(.*)</body", Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    private static final Pattern GREENHOUSE_TITLE = Pattern.compile("^Job Application for (.+?) at (.+)$",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern SEPARATORS = Pattern.compile("\\s+[|\\-–—·:]\\s+");
    private static final Pattern AT = Pattern.compile("^(.+?)\\s+at\\s+(.+)$", Pattern.CASE_INSENSITIVE);
    private static final Pattern JOBS_WORDS = Pattern.compile(
            "\\b(careers?|jobs?|job openings|openings|vacancies|hiring|join us|work with us)\\b", Pattern.CASE_INSENSITIVE);
    private static final Pattern COMPANY_DECORATION = Pattern.compile(
            "^(careers at|jobs at|work at|join)\\s+|\\s+(careers?( page| site)?|jobs?)$", Pattern.CASE_INSENSITIVE);

    private static final Pattern CAREERS_AT = Pattern.compile("^(careers at|jobs at|work at)\\s+\\S.*$",
            Pattern.CASE_INSENSITIVE);

    /** Hiring tools and job sites: their name is never the employer's. */
    private static final Set<String> NOT_A_COMPANY = Set.of("greenhouse", "lever", "workday", "myworkdayjobs",
            "smartrecruiters", "ashby", "ashbyhq", "workable", "recruitee", "breezy", "jobvite", "icims", "taleo",
            "successfactors", "keka", "darwinbox", "zoho recruit", "freshteam", "linkedin", "naukri", "naukri.com",
            "indeed", "glassdoor", "internshala", "wellfound", "instahyre", "foundit", "cutshort", "careers", "jobs");

    private static final int MAX_TITLE = 100;

    private final TextReader textReader;

    public PageDetailsReader(TextReader textReader) {
        this.textReader = textReader;
    }

    FieldDraft read(String html) {
        Map<String, String> meta = metaTags(html);
        String pageTitle = firstNonBlank(meta.get("og:title"), meta.get("twitter:title"), tagText(TITLE_TAG, html));
        String siteName = cleanCompany(firstNonBlank(meta.get("og:site_name"), meta.get("application-name")));
        String heading = onlyHeading(html);

        FieldDraft draft = new FieldDraft();
        guessTitleAndCompany(pageTitle, siteName, heading, draft);
        if (draft.companyName == null) {
            draft.companyName = siteName;
        }

        Matcher body = BODY.matcher(html);
        String text = HtmlText.toText(body.find() ? body.group(1) : html);
        if (text != null) {
            FieldDraft labelled = textReader.readPageText(text);
            draft.fillIfEmpty(labelled);
        }
        return draft;
    }

    private static void guessTitleAndCompany(String pageTitle, String siteName, String heading, FieldDraft draft) {
        if (pageTitle == null) {
            return;
        }
        Matcher greenhouse = GREENHOUSE_TITLE.matcher(pageTitle);
        if (greenhouse.matches()) {
            draft.jobTitle = shortTitle(greenhouse.group(1));
            draft.companyName = cleanCompany(greenhouse.group(2));
            return;
        }
        List<String> parts = new ArrayList<>(List.of(SEPARATORS.split(pageTitle)));
        if (parts.size() == 1) {
            Matcher at = AT.matcher(pageTitle);
            if (at.matches() && !JOBS_WORDS.matcher(at.group(1)).find()) {
                draft.jobTitle = shortTitle(at.group(1));
                draft.companyName = cleanCompany(at.group(2));
            } else if (CAREERS_AT.matcher(pageTitle.strip()).matches()) {
                draft.companyName = cleanCompany(pageTitle);   // "Careers at Fernbridge" names only the company
            } else if (heading != null && heading.equalsIgnoreCase(pageTitle.strip()) && siteName != null
                    && !JOBS_WORDS.matcher(heading).find()) {
                draft.jobTitle = shortTitle(heading);   // the page's title and heading agree, and we know the company
            }
            return;
        }
        // Take away the parts that name the company or the careers site; one part left is the job title.
        String company = siteName;
        List<String> left = new ArrayList<>();
        for (String part : parts) {
            String p = part.strip();
            String asCompany = cleanCompany(p);
            boolean isSite = siteName != null && asCompany != null && asCompany.equalsIgnoreCase(siteName);
            boolean isCareersPart = JOBS_WORDS.matcher(p).find();
            if (isCareersPart && company == null) {
                company = asCompany;
            }
            if (!isSite && !isCareersPart && !p.isEmpty()) {
                left.add(p);
            }
        }
        if (company != null) {
            draft.companyName = company;
        }
        if (left.size() == 1 && company != null) {
            draft.jobTitle = shortTitle(left.get(0));
        } else if (heading != null) {
            for (String part : left) {
                if (part.equalsIgnoreCase(heading)) {
                    draft.jobTitle = shortTitle(part);
                }
            }
        }
    }

    /** "Acme Careers" → "Acme"; hiring tools and job sites → null. */
    static String cleanCompany(String value) {
        String line = HtmlText.toLine(value);
        if (line == null) {
            return null;
        }
        String cleaned = COMPANY_DECORATION.matcher(line).replaceAll("").strip();
        if (cleaned.isEmpty() || cleaned.length() > 150 || NOT_A_COMPANY.contains(cleaned.toLowerCase(Locale.ROOT))) {
            return null;
        }
        return cleaned;
    }

    private static String shortTitle(String value) {
        String line = HtmlText.toLine(value);
        return line == null || line.length() > MAX_TITLE ? null : line;
    }

    /** The page's main heading, only when there is exactly one. */
    private static String onlyHeading(String html) {
        Matcher m = H1.matcher(html);
        String first = null;
        int count = 0;
        while (m.find()) {
            count++;
            if (count == 1) {
                first = HtmlText.toLine(m.group(1));
            }
        }
        return count == 1 ? first : null;
    }

    private static Map<String, String> metaTags(String html) {
        Map<String, String> found = new HashMap<>();
        Matcher m = META.matcher(html);
        while (m.find()) {
            String key = null;
            String content = null;
            Matcher a = ATTRIBUTE.matcher(m.group());
            while (a.find()) {
                String name = a.group(1).toLowerCase(Locale.ROOT);
                String value = a.group(3) != null ? a.group(3) : a.group(4);
                if (name.equals("property") || name.equals("name")) {
                    key = value.toLowerCase(Locale.ROOT);
                } else if (name.equals("content")) {
                    content = value;
                }
            }
            if (key != null && content != null) {
                found.putIfAbsent(key, HtmlText.toLine(content));
            }
        }
        return found;
    }

    private static String tagText(Pattern tag, String html) {
        Matcher m = tag.matcher(html);
        return m.find() ? HtmlText.toLine(m.group(1)) : null;
    }

    private static String firstNonBlank(String... values) {
        for (String v : values) {
            if (v != null && !v.isBlank()) {
                return v.strip();
            }
        }
        return null;
    }
}
