package com.trajectory.details;

import com.trajectory.common.exception.ErrorResponse.FieldErrorDetail;

import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Keeps government ID numbers and passwords out of My Details (BR-20, NFR-15).
 * Every My Details service calls it, so the rule is the same everywhere and can't be skipped from the API.
 */
public final class SensitiveDataGuard {

    static final String LABEL_MESSAGE = "Government ID numbers and passwords can't be saved in My Details.";
    static final String AADHAAR_MESSAGE =
            "This looks like an Aadhaar number. Government ID numbers can't be saved in My Details.";
    static final String PAN_MESSAGE = "This looks like a PAN. Government ID numbers can't be saved in My Details.";

    /**
     * Labels that name a government ID or a password. "PAN" counts on its own, but not in "Pan-India";
     * "PwD" (persons with disability) and "PIN code" (postal code) are allowed, because job forms ask for them.
     */
    private static final Pattern SENSITIVE_LABEL = Pattern.compile(
            "\\b(aadhaar|aadhar|adhaar|uidai|pan(?![-\\s]*india)|passport|voter\\s*id|electoral\\s*photo|"
            + "driving\\s*licen[cs]e|driver'?s?\\s*licen[cs]e|password|passwd|passcode)\\b",
            Pattern.CASE_INSENSITIVE);

    /** 12 digits, alone or in groups of 4. Aadhaar numbers never start with 0 or 1. Not after "+" (phone numbers). */
    private static final Pattern AADHAAR_SHAPE = Pattern.compile("(?<![\\d+])([2-9]\\d{3})[ -]?(\\d{4})[ -]?(\\d{4})(?!\\d)");

    /** 5 letters, 4 digits, 1 letter; the 4th letter says who holds it (P for a person, C for a company, ...). */
    private static final Pattern PAN_SHAPE = Pattern.compile(
            "(?<![A-Za-z0-9])[A-Za-z]{3}[ABCFGHJLPTabcfghjlpt][A-Za-z]\\d{4}[A-Za-z](?![A-Za-z0-9])");

    private SensitiveDataGuard() {
    }

    /** Adds an error when a label names a government ID or a password. */
    public static void checkLabel(String field, String label, List<FieldErrorDetail> errors) {
        if (label != null && SENSITIVE_LABEL.matcher(label).find()) {
            errors.add(new FieldErrorDetail(field, LABEL_MESSAGE));
        }
    }

    /** Adds an error when a value contains something that looks like an Aadhaar number or a PAN. */
    public static void checkValue(String field, String value, List<FieldErrorDetail> errors) {
        if (value == null) {
            return;
        }
        if (containsAadhaar(value)) {
            errors.add(new FieldErrorDetail(field, AADHAAR_MESSAGE));
        } else if (PAN_SHAPE.matcher(value).find()) {
            errors.add(new FieldErrorDetail(field, PAN_MESSAGE));
        }
    }

    static boolean containsAadhaar(String value) {
        Matcher matcher = AADHAAR_SHAPE.matcher(value);
        while (matcher.find()) {
            if (Verhoeff.isValid(matcher.group(1) + matcher.group(2) + matcher.group(3))) {
                return true;
            }
        }
        return false;
    }

    /**
     * The Verhoeff check digit, which the last digit of every Aadhaar number is.
     * Only about 1 in 10 random 12-digit numbers pass, so most ordinary numbers aren't refused.
     */
    static final class Verhoeff {

        private static final int[][] D = {
                {0, 1, 2, 3, 4, 5, 6, 7, 8, 9}, {1, 2, 3, 4, 0, 6, 7, 8, 9, 5},
                {2, 3, 4, 0, 1, 7, 8, 9, 5, 6}, {3, 4, 0, 1, 2, 8, 9, 5, 6, 7},
                {4, 0, 1, 2, 3, 9, 5, 6, 7, 8}, {5, 9, 8, 7, 6, 0, 4, 3, 2, 1},
                {6, 5, 9, 8, 7, 1, 0, 4, 3, 2}, {7, 6, 5, 9, 8, 2, 1, 0, 4, 3},
                {8, 7, 6, 5, 9, 3, 2, 1, 0, 4}, {9, 8, 7, 6, 5, 4, 3, 2, 1, 0}};
        private static final int[][] P = {
                {0, 1, 2, 3, 4, 5, 6, 7, 8, 9}, {1, 5, 7, 6, 2, 8, 3, 0, 9, 4},
                {5, 8, 0, 3, 7, 9, 6, 1, 4, 2}, {8, 9, 1, 6, 0, 4, 3, 5, 2, 7},
                {9, 4, 5, 3, 1, 2, 6, 8, 7, 0}, {4, 2, 8, 6, 5, 7, 3, 9, 0, 1},
                {2, 7, 9, 3, 8, 0, 6, 4, 1, 5}, {7, 0, 4, 6, 9, 1, 3, 2, 5, 8}};

        private Verhoeff() {
        }

        static boolean isValid(String digits) {
            int check = 0;
            for (int i = 0; i < digits.length(); i++) {
                int digit = digits.charAt(digits.length() - 1 - i) - '0';
                check = D[check][P[i % 8][digit]];
            }
            return check == 0;
        }
    }
}
