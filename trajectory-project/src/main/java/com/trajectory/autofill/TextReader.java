package com.trajectory.autofill;

import com.trajectory.application.EmploymentType;
import com.trajectory.application.WorkMode;
import org.springframework.stereotype.Component;

import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Fixed rules for plain text (SRS 6.7.1, second column). The rule everywhere: fill a field only from a clear
 * signal, and leave it blank when signals conflict. A blank field is fine; a wrong one is not (NFR-15).
 */
@Component
public class TextReader {

    /** Job sites put the title, company, place, work mode and job type at the top, on short lines. */
    static final int HEADER_LINES = 15;
    /** Longer lines are sentences ("…in software, data and hybrid cloud…"), not a job site's header. */
    static final int HEADER_LINE_MAX = 80;
    private static final int MAX_TITLE = 100;
    private static final int MAX_TEXT = 150;

    private enum Label { TITLE, COMPANY, LOCATION, WORK_MODE, EMPLOYMENT }

    /** "Location: Pune" and similar. The label must be at the start of a line and end with a colon. */
    private static final Pattern LABELLED_LINE = Pattern.compile(
            "^[\\s•*\\-–]*([A-Za-z][A-Za-z ()/]{1,30}?)\\s*[:：]\\s*(.+?)\\s*$");

    private static final Map<String, Label> LABELS = Map.ofEntries(
            // Not "Role:": on Naukri it's a job category ("Role: Back End Developer"), not the job's title.
            Map.entry("job title", Label.TITLE), Map.entry("title", Label.TITLE), Map.entry("position", Label.TITLE),
            Map.entry("position title", Label.TITLE), Map.entry("job position", Label.TITLE),
            Map.entry("designation", Label.TITLE), Map.entry("role title", Label.TITLE),
            Map.entry("company", Label.COMPANY), Map.entry("company name", Label.COMPANY),
            Map.entry("organisation", Label.COMPANY), Map.entry("organization", Label.COMPANY),
            Map.entry("employer", Label.COMPANY), Map.entry("hiring company", Label.COMPANY),
            Map.entry("location", Label.LOCATION), Map.entry("job location", Label.LOCATION),
            Map.entry("work location", Label.LOCATION), Map.entry("location(s)", Label.LOCATION),
            Map.entry("locations", Label.LOCATION), Map.entry("office location", Label.LOCATION),
            Map.entry("city", Label.LOCATION),
            Map.entry("work mode", Label.WORK_MODE), Map.entry("workplace type", Label.WORK_MODE),
            Map.entry("workplace", Label.WORK_MODE), Map.entry("work type", Label.WORK_MODE),
            Map.entry("mode of work", Label.WORK_MODE), Map.entry("work model", Label.WORK_MODE),
            Map.entry("work arrangement", Label.WORK_MODE), Map.entry("work mode type", Label.WORK_MODE),
            Map.entry("job type", Label.EMPLOYMENT), Map.entry("employment type", Label.EMPLOYMENT),
            Map.entry("type of employment", Label.EMPLOYMENT), Map.entry("employment", Label.EMPLOYMENT),
            Map.entry("position type", Label.EMPLOYMENT), Map.entry("engagement type", Label.EMPLOYMENT),
            Map.entry("role type", Label.EMPLOYMENT));

    /** Words that turn "hybrid" or "remote" into something else: "hybrid cloud", "remote teams". */
    private static final String NOT_A_WORK_MODE =
            "(?!\\s+(cloud|apps?|applications?|mobile|infrastructure|solutions?|environments?|systems?|"
            + "architecture|models? of|debugging|servers?|teams?|access|monitoring|sensing|sites?|locations?|"
            + "customers?|clients?|support|devices?|work(force)? (tools|software)))";

    private static final Map<WorkMode, Pattern> WORK_MODE_WORDS = Map.of(
            WorkMode.REMOTE, Pattern.compile("\\b(remote|work\\s+from\\s+home|wfh)\\b" + NOT_A_WORK_MODE,
                    Pattern.CASE_INSENSITIVE),
            WorkMode.HYBRID, Pattern.compile("\\bhybrid\\b" + NOT_A_WORK_MODE, Pattern.CASE_INSENSITIVE),
            WorkMode.ONSITE, Pattern.compile(
                    "\\b(on[-\\s]?site|work\\s+from\\s+office|wfo|in[-\\s]office)\\b", Pattern.CASE_INSENSITIVE));

    private static final Map<EmploymentType, Pattern> EMPLOYMENT_WORDS = Map.of(
            EmploymentType.FULL_TIME, Pattern.compile("\\b(full[-\\s]?time|permanent)\\b", Pattern.CASE_INSENSITIVE),
            EmploymentType.PART_TIME, Pattern.compile("\\bpart[-\\s]?time\\b", Pattern.CASE_INSENSITIVE),
            EmploymentType.INTERNSHIP, Pattern.compile("\\b(internship|intern)\\b", Pattern.CASE_INSENSITIVE),
            EmploymentType.CONTRACT, Pattern.compile("\\b(contract|contractual|freelance)\\b", Pattern.CASE_INSENSITIVE));

    /** Indeed's "Work Location: In person" is a work mode, not a place. */
    private static final Pattern IN_PERSON = Pattern.compile("^(in[-\\s]person|on[-\\s]?site|in[-\\s]office)$",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern REMOTE_ONLY = Pattern.compile("^(fully\\s+)?remote(\\s*\\(.*\\))?$", Pattern.CASE_INSENSITIVE);
    private static final Pattern TRAILING_BRACKET = Pattern.compile("\\s*[(\\[][^)\\]]*[)\\]]\\s*$");

    /**
     * Pasted text: the description is the text itself; other fields from labelled lines anywhere, then from
     * clear words in the first 15 lines.
     */
    FieldDraft readPasted(String text) {
        FieldDraft draft = readLabels(text);
        draft.jobDescription = HtmlText.tidy(text);

        String header = String.join("\n", firstLines(text, HEADER_LINES));
        if (draft.location == null) {
            Set<String> cities = KnownPlaces.citiesIn(header);
            if (cities.size() == 1) {
                draft.location = cities.iterator().next();
            }
        }
        if (draft.workMode == null) {
            draft.workMode = single(WORK_MODE_WORDS, header);
        }
        if (draft.employmentType == null) {
            draft.employmentType = single(EMPLOYMENT_WORDS, header);
        }
        if (draft.location == null && draft.workMode == WorkMode.REMOTE) {
            draft.location = "Remote";
        }
        return draft;
    }

    /** A web page's text: only labelled lines, because menus and footers are full of loose words. */
    FieldDraft readPageText(String text) {
        return readLabels(text);
    }

    private FieldDraft readLabels(String text) {
        FieldDraft draft = new FieldDraft();
        if (text == null) {
            return draft;
        }
        for (String line : text.split("\n")) {
            Matcher m = LABELLED_LINE.matcher(line);
            if (!m.matches()) {
                continue;
            }
            Label label = LABELS.get(m.group(1).trim().toLowerCase().replaceAll("\\s+", " "));
            String value = m.group(2).strip();
            if (label == null || value.isEmpty()) {
                continue;
            }
            switch (label) {
                case TITLE -> {
                    if (draft.jobTitle == null && value.length() <= MAX_TITLE) draft.jobTitle = value;
                }
                case COMPANY -> {
                    if (draft.companyName == null && value.length() <= MAX_TEXT) draft.companyName = value;
                }
                case LOCATION -> {
                    if (draft.location == null) readLocationValue(value, draft);
                }
                case WORK_MODE -> {
                    if (draft.workMode == null) draft.workMode = single(WORK_MODE_WORDS, withoutTrailingBracket(value));
                }
                case EMPLOYMENT -> {
                    if (draft.employmentType == null) draft.employmentType = single(EMPLOYMENT_WORDS, value);
                }
            }
        }
        return draft;
    }

    /** "Hybrid (3 days in office)" → "Hybrid": the bracket only explains the main word. */
    private static String withoutTrailingBracket(String value) {
        String main = TRAILING_BRACKET.matcher(value).replaceAll("").strip();
        return main.isEmpty() ? value : main;
    }

    /** "Remote" → Remote and work mode Remote; "Pune, Maharashtra (Hybrid)" → "Pune, Maharashtra" and Hybrid. */
    private static void readLocationValue(String value, FieldDraft draft) {
        if (IN_PERSON.matcher(value).matches()) {
            if (draft.workMode == null) {
                draft.workMode = WorkMode.ONSITE;
            }
            return;
        }
        if (REMOTE_ONLY.matcher(value).matches()) {
            draft.location = "Remote";
            draft.workMode = WorkMode.REMOTE;
            return;
        }
        Matcher bracket = TRAILING_BRACKET.matcher(value);
        String place = value;
        if (bracket.find()) {
            WorkMode mode = single(WORK_MODE_WORDS, bracket.group());
            if (mode != null && draft.workMode == null) {
                draft.workMode = mode;
            }
            place = value.substring(0, bracket.start()).strip();
        }
        if (!place.isEmpty() && place.length() <= MAX_TEXT) {
            draft.location = place;
        }
    }

    /** The one value whose words appear in the text, or null when none or more than one appear. */
    private static <T> T single(Map<T, Pattern> words, String text) {
        Set<T> found = new LinkedHashSet<>();
        for (Map.Entry<T, Pattern> entry : words.entrySet()) {
            if (entry.getValue().matcher(text).find()) {
                found.add(entry.getKey());
            }
        }
        return found.size() == 1 ? found.iterator().next() : null;
    }

    private static List<String> firstLines(String text, int count) {
        return text.lines().map(String::strip).filter(l -> !l.isEmpty()).limit(count)
                .filter(l -> l.length() <= HEADER_LINE_MAX).toList();
    }
}
