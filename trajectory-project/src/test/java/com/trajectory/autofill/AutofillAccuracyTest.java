package com.trajectory.autofill;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.function.Function;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * Runs the sample postings in src/test/resources/autofill-accuracy through Auto-fill
 * and compares the result with answers.json (NFR-15: blank rather than wrong).
 *
 * <ul>
 *   <li>A blank field is always allowed (it only lowers the "found" score).</li>
 *   <li>A filled field must equal the answer (or one of the answers in a list).</li>
 *   <li>A field whose answer is null must stay blank.</li>
 *   <li>Overall, at least 75% of the non-null answers must be found.</li>
 * </ul>
 */
class AutofillAccuracyTest {

    private static final String FOLDER = "/autofill-accuracy/";
    private static final double MIN_FOUND = 0.75;
    private static final Long USER_ID = 1L;

    private static final Map<String, Function<AutofillFields, Object>> FIELDS = Map.of(
            "companyName", AutofillFields::companyName,
            "jobTitle", AutofillFields::jobTitle,
            "location", AutofillFields::location,
            "workMode", AutofillFields::workMode,
            "employmentType", AutofillFields::employmentType,
            "jobSource", AutofillFields::jobSource);

    private static final List<String> FIELD_ORDER =
            List.of("companyName", "jobTitle", "location", "workMode", "employmentType", "jobSource");

    @Test
    @DisplayName("sample postings: no wrong values, and at least 75% of the answers found")
    void accuracy() throws IOException {
        JsonNode answers = JsonMapper.builder().build().readTree(read("answers.json"));
        List<String> wrong = new ArrayList<>();
        int expected = 0;
        int found = 0;

        for (JsonNode answer : answers.values()) {
            String file = answer.get("file").stringValue();
            AutofillFields fields = run(file, answer);
            StringBuilder line = new StringBuilder(String.format("%-32s", file));

            for (String name : FIELD_ORDER) {
                JsonNode key = answer.get(name);
                Object value = FIELDS.get(name).apply(fields);
                String actual = value == null ? null : value.toString();
                boolean keyIsNull = key == null || key.isNull();

                if (!keyIsNull) {
                    expected++;
                }
                if (actual == null) {
                    line.append(keyIsNull ? " ." : " _");
                } else if (keyIsNull) {
                    wrong.add(file + " " + name + ": expected blank, got \"" + actual + "\"");
                    line.append(" X");
                } else if (matches(key, actual)) {
                    found++;
                    line.append(" ✓");
                } else {
                    wrong.add(file + " " + name + ": expected " + key + ", got \"" + actual + "\"");
                    line.append(" X");
                }
            }

            JsonNode starts = answer.get("descriptionStarts");
            if (starts != null) {
                String description = fields.jobDescription();
                if (description == null || !description.startsWith(starts.stringValue())) {
                    wrong.add(file + " jobDescription: expected to start with \"" + starts.stringValue()
                            + "\", got \"" + shorten(description) + "\"");
                }
            }
            System.out.println(line);
        }

        double score = expected == 0 ? 1 : (double) found / expected;
        System.out.printf("Auto-fill accuracy: %d of %d answers found (%.0f%%), %d wrong%n",
                found, expected, score * 100, wrong.size());
        System.out.println("(✓ found, _ left blank, . correctly blank, X wrong)");

        assertThat(wrong).as("wrong values").isEmpty();
        assertThat(score).as("share of answers found").isGreaterThanOrEqualTo(MIN_FOUND);
    }

    private AutofillFields run(String file, JsonNode answer) throws IOException {
        AddressChecker checker = mock(AddressChecker.class);
        PageFetcher fetcher = mock(PageFetcher.class);
        AutofillUsageService usage = mock(AutofillUsageService.class);
        TextReader textReader = new TextReader();
        AutofillService service = new AutofillService(checker, fetcher, new JobPostingReader(),
                new PageDetailsReader(textReader), textReader, usage);
        String content = read(file);

        if (file.endsWith(".txt")) {
            return service.fill(USER_ID, new AutofillRequest(null, content)).fields();
        }
        when(checker.check(any())).thenReturn(AddressChecker.Verdict.ALLOWED);
        when(usage.recordLinkFill(USER_ID)).thenReturn(9);
        when(fetcher.fetch(any())).thenAnswer(call -> new PageFetcher.Page(call.getArgument(0), content));
        String url = answer.get("url").stringValue();
        AutofillFields fields = service.fill(USER_ID, new AutofillRequest(url, null)).fields();
        assertThat(fields.jobUrl()).as(file + " jobUrl").isEqualTo(URI.create(url).toString());
        return fields;
    }

    private static boolean matches(JsonNode key, String actual) {
        if (key.isArray()) {
            for (JsonNode option : key.values()) {
                if (option.stringValue().equals(actual)) {
                    return true;
                }
            }
            return false;
        }
        return key.stringValue().equals(actual);
    }

    private static String shorten(String text) {
        if (text == null) {
            return "null";
        }
        return text.length() > 60 ? text.substring(0, 60) + "…" : text;
    }

    private static String read(String name) throws IOException {
        try (InputStream in = AutofillAccuracyTest.class.getResourceAsStream(FOLDER + name)) {
            assertThat(in).as("missing test file " + name).isNotNull();
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        }
    }
}
