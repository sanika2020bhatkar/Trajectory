package com.trajectory.details;

import com.trajectory.common.exception.ErrorResponse.FieldErrorDetail;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class SensitiveDataGuardTest {

    /** 2345 6789 0124 has a valid Aadhaar check digit; it's made up, not a real person's number. */
    private static final String AADHAAR_SHAPED = "234567890124";

    private static List<FieldErrorDetail> label(String label) {
        List<FieldErrorDetail> errors = new ArrayList<>();
        SensitiveDataGuard.checkLabel("label", label, errors);
        return errors;
    }

    private static List<FieldErrorDetail> value(String value) {
        List<FieldErrorDetail> errors = new ArrayList<>();
        SensitiveDataGuard.checkValue("value", value, errors);
        return errors;
    }

    @ParameterizedTest
    @ValueSource(strings = {"Aadhaar", "Aadhar number", "My PAN", "PAN card", "pan no.", "Passport", "Voter ID",
            "Driving licence", "Driving License", "Password", "LinkedIn password", "Gmail passcode"})
    @DisplayName("labels that name a government ID or a password are refused")
    void sensitiveLabels(String label) {
        assertThat(label(label)).singleElement()
                .satisfies(error -> assertThat(error.message()).isEqualTo(SensitiveDataGuard.LABEL_MESSAGE));
    }

    @ParameterizedTest
    @ValueSource(strings = {"LinkedIn", "Full name", "PIN code", "Pan-India relocation", "PwD status", "Phone",
            "Company", "Expanded skills", "Japan visa", "Passing year"})
    @DisplayName("ordinary labels are allowed, even ones that contain similar letters")
    void ordinaryLabels(String label) {
        assertThat(label(label)).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {AADHAAR_SHAPED, "2345 6789 0124", "2345-6789-0124", "My number is 2345 6789 0124."})
    @DisplayName("a 12-digit number with a valid Aadhaar check digit is refused")
    void aadhaarNumbers(String value) {
        assertThat(value(value)).singleElement()
                .satisfies(error -> assertThat(error.message()).isEqualTo(SensitiveDataGuard.AADHAAR_MESSAGE));
    }

    @ParameterizedTest
    @ValueSource(strings = {"234567890125", "+91 98765 43210", "919876543210", "+919876543210", "1234 5678 9012",
            "0123 4567 8901", "98765 43210", "2345678901245", "Order 2345678901240"})
    @DisplayName("phone numbers and other numbers are allowed")
    void otherNumbers(String value) {
        assertThat(value(value)).isEmpty();
    }

    @ParameterizedTest
    @ValueSource(strings = {"ABCPE1234F", "abcpe1234f", "PAN: ABCPE1234F", "ABCCD1234Z"})
    @DisplayName("a PAN-shaped value is refused")
    void panNumbers(String value) {
        assertThat(value(value)).singleElement()
                .satisfies(error -> assertThat(error.message()).isEqualTo(SensitiveDataGuard.PAN_MESSAGE));
    }

    @ParameterizedTest
    @ValueSource(strings = {"https://github.com/sanika", "Java, Spring Boot, React", "ABCDE12345", "ABCXE1234F",
            "UC-1A2B3C4D", "Pune, Maharashtra 411014", "AWS-CCP-2026"})
    @DisplayName("links, skills and credential IDs are allowed")
    void ordinaryValues(String value) {
        assertThat(value(value)).isEmpty();
    }
}
