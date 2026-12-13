package com.trajectory.autofill;

import com.trajectory.application.EmploymentType;
import com.trajectory.application.WorkMode;
import org.springframework.stereotype.Component;
import tools.jackson.core.JacksonException;
import tools.jackson.core.json.JsonReadFeature;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Reads a page's JobPosting data: the schema.org label that career pages add for search engines, in
 * &lt;script type="application/ld+json"&gt; blocks (SRS 6.7.1, first column). Parsed with Jackson.
 */
@Component
public class JobPostingReader {

    private static final Pattern JSON_LD = Pattern.compile(
            "<script\\b[^>]*type\\s*=\\s*[\"']?application/ld\\+json[\"']?[^>]*>(.*?)</script\\s*>",
            Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    private static final int MAX_TEXT = 150;

    private final JsonMapper mapper = JsonMapper.builder()
            .enable(JsonReadFeature.ALLOW_UNESCAPED_CONTROL_CHARS)   // many sites put raw line breaks in strings
            .enable(JsonReadFeature.ALLOW_TRAILING_COMMA)
            .enable(JsonReadFeature.ALLOW_JAVA_COMMENTS)
            .build();

    /** The fields from the first JobPosting on the page, or empty when the page has none. */
    Optional<FieldDraft> read(String html) {
        if (html == null) {
            return Optional.empty();
        }
        Matcher m = JSON_LD.matcher(html);
        while (m.find()) {
            JsonNode root;
            try {
                root = mapper.readTree(m.group(1).strip());
            } catch (JacksonException e) {
                continue; // a broken block: try the next one
            }
            JsonNode posting = findJobPosting(root, 0);
            if (posting != null) {
                return Optional.of(toDraft(posting));
            }
        }
        return Optional.empty();
    }

    /** JobPosting can sit at the top, in a list, or inside "@graph". */
    private static JsonNode findJobPosting(JsonNode node, int depth) {
        if (node == null || depth > 5) {
            return null;
        }
        if (node.isArray()) {
            for (JsonNode item : node.values()) {
                JsonNode found = findJobPosting(item, depth + 1);
                if (found != null) {
                    return found;
                }
            }
            return null;
        }
        if (!node.isObject()) {
            return null;
        }
        if (hasType(node.get("@type"), "JobPosting")) {
            return node;
        }
        return findJobPosting(node.get("@graph"), depth + 1);
    }

    private static boolean hasType(JsonNode type, String wanted) {
        if (type == null) {
            return false;
        }
        if (type.isArray()) {
            for (JsonNode t : type.values()) {
                if (hasType(t, wanted)) {
                    return true;
                }
            }
            return false;
        }
        String value = type.isString() ? type.stringValue() : null;
        return value != null && (value.equals(wanted) || value.endsWith("/" + wanted) || value.endsWith(":" + wanted));
    }

    private static FieldDraft toDraft(JsonNode posting) {
        FieldDraft draft = new FieldDraft();
        draft.jobTitle = shortText(text(posting.get("title")));
        draft.companyName = shortText(company(posting.get("hiringOrganization")));
        boolean remote = isTelecommute(posting.get("jobLocationType"));
        draft.location = shortText(location(posting.get("jobLocation")));
        if (remote) {
            draft.workMode = WorkMode.REMOTE;
            if (draft.location == null) {
                draft.location = "Remote";
            }
        }
        draft.employmentType = employmentType(posting.get("employmentType"));
        draft.jobDescription = HtmlText.toText(text(posting.get("description")));
        return draft;
    }

    /** A string value, or the "name" of an object, as one clean line. */
    private static String text(JsonNode node) {
        if (node == null || node.isNull()) {
            return null;
        }
        if (node.isArray()) {
            return node.isEmpty() ? null : text(node.get(0));
        }
        if (node.isObject()) {
            return text(node.get("name"));
        }
        return node.isString() ? node.stringValue() : null;
    }

    private static String company(JsonNode organization) {
        String name = text(organization);
        return HtmlText.toLine(name);
    }

    /** "City, State" from the first place that has a city or state, e.g. "Pune, Maharashtra". */
    private static String location(JsonNode jobLocation) {
        if (jobLocation == null || jobLocation.isNull()) {
            return null;
        }
        List<JsonNode> places = new ArrayList<>();
        if (jobLocation.isArray()) {
            jobLocation.values().forEach(places::add);
        } else {
            places.add(jobLocation);
        }
        for (JsonNode place : places) {
            String formatted = formatPlace(place);
            if (formatted != null) {
                return formatted;
            }
        }
        return null;
    }

    private static String formatPlace(JsonNode place) {
        if (place == null) {
            return null;
        }
        if (place.isString()) {
            return HtmlText.toLine(place.stringValue());
        }
        JsonNode address = place.isObject() ? place.get("address") : null;
        if (address == null) {
            return null;
        }
        if (address.isString()) {
            return HtmlText.toLine(address.stringValue());
        }
        String city = HtmlText.toLine(text(address.get("addressLocality")));
        String region = HtmlText.toLine(text(address.get("addressRegion")));
        Set<String> parts = new LinkedHashSet<>();
        if (city != null) {
            parts.add(city);
        }
        if (region != null && !region.equalsIgnoreCase(city) && region.length() > 2) {
            parts.add(region);
        }
        if (parts.isEmpty()) {
            String country = HtmlText.toLine(text(address.get("addressCountry")));
            if (country != null && country.length() > 3) {   // a name like "India", not a code like "IN"
                parts.add(country);
            }
        }
        return parts.isEmpty() ? null : String.join(", ", parts);
    }

    private static boolean isTelecommute(JsonNode jobLocationType) {
        if (jobLocationType == null) {
            return false;
        }
        if (jobLocationType.isArray()) {
            for (JsonNode t : jobLocationType.values()) {
                if (isTelecommute(t)) {
                    return true;
                }
            }
            return false;
        }
        return jobLocationType.isString() && jobLocationType.stringValue().equalsIgnoreCase("TELECOMMUTE");
    }

    /** FULL_TIME, PART_TIME, INTERN, CONTRACTOR or TEMPORARY. Two different types (e.g. full-time or contract) → blank. */
    private static EmploymentType employmentType(JsonNode node) {
        if (node == null) {
            return null;
        }
        List<String> values = new ArrayList<>();
        if (node.isArray()) {
            node.values().forEach(v -> {
                if (v.isString()) values.add(v.stringValue());
            });
        } else if (node.isString()) {
            for (String part : node.stringValue().split(",")) {
                values.add(part);
            }
        }
        Set<EmploymentType> found = new LinkedHashSet<>();
        for (String value : values) {
            String key = value.trim().toUpperCase(Locale.ROOT).replaceAll("[^A-Z]+", "_");
            switch (key) {
                case "FULL_TIME", "FULLTIME", "PERMANENT" -> found.add(EmploymentType.FULL_TIME);
                case "PART_TIME", "PARTTIME" -> found.add(EmploymentType.PART_TIME);
                case "INTERN", "INTERNSHIP" -> found.add(EmploymentType.INTERNSHIP);
                case "CONTRACTOR", "CONTRACT", "TEMPORARY" -> found.add(EmploymentType.CONTRACT);
                default -> { /* PER_DIEM, VOLUNTEER, OTHER: no matching form value */ }
            }
        }
        return found.size() == 1 ? found.iterator().next() : null;
    }

    /** One clean line of at most 150 characters (the form's limit), or null. */
    private static String shortText(String value) {
        String line = HtmlText.toLine(value);
        return line == null || line.length() > MAX_TEXT ? null : line;
    }
}
