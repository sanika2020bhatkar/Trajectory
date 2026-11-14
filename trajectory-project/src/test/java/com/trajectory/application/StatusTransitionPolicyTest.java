package com.trajectory.application;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;

import java.util.Arrays;
import java.util.List;

import static com.trajectory.application.ApplicationStatus.APPLIED;
import static com.trajectory.application.ApplicationStatus.HIRED;
import static com.trajectory.application.ApplicationStatus.INTERVIEW;
import static com.trajectory.application.ApplicationStatus.IN_PROGRESS;
import static com.trajectory.application.ApplicationStatus.NOT_SELECTED;
import static com.trajectory.application.ApplicationStatus.OFFER_RECEIVED;
import static com.trajectory.application.ApplicationStatus.SAVED;
import static org.assertj.core.api.Assertions.assertThat;

class StatusTransitionPolicyTest {

    private final StatusTransitionPolicy policy = new StatusTransitionPolicy();

    // ---- Every row of SRS section 9.2 ----

    @ParameterizedTest(name = "{0} can move to [{1}]")
    @CsvSource({
            "SAVED,          APPLIED|WITHDRAWN",
            "APPLIED,        IN_PROGRESS|INTERVIEW|NOT_SELECTED|WITHDRAWN",
            "IN_PROGRESS,    INTERVIEW|OFFER_RECEIVED|NOT_SELECTED|WITHDRAWN",
            "INTERVIEW,      OFFER_RECEIVED|NOT_SELECTED|WITHDRAWN",
            "OFFER_RECEIVED, HIRED|NOT_SELECTED|WITHDRAWN",
            "HIRED,          ''",
            "NOT_SELECTED,   ''",
            "WITHDRAWN,      ''"
    })
    @DisplayName("Allowed next statuses match the SRS 9.2 table, in pipeline order")
    void allowedNextStatusesMatchSrsTable(ApplicationStatus from, String expectedText) {
        List<ApplicationStatus> expected = expectedText.isEmpty()
                ? List.of()
                : Arrays.stream(expectedText.split("\\|")).map(ApplicationStatus::valueOf).toList();

        List<ApplicationStatus> actual = policy.allowedNextStatuses(from);

        assertThat(actual).containsExactlyElementsOf(expected);
    }

    @Test
    @DisplayName("isAllowed agrees with allowedNextStatuses for all 64 from/to pairs")
    void isAllowedAgreesWithAllowedNextStatuses() {
        for (ApplicationStatus from : ApplicationStatus.values()) {
            for (ApplicationStatus to : ApplicationStatus.values()) {
                boolean expected = policy.allowedNextStatuses(from).contains(to);

                assertThat(policy.isAllowed(from, to))
                        .as("%s -> %s", from, to)
                        .isEqualTo(expected);
            }
        }
    }

    // ---- Special cases called out in the SRS notes ----

    @ParameterizedTest(name = "{0} cannot move to itself")
    @EnumSource(ApplicationStatus.class)
    @DisplayName("No status can 'change' to the same status")
    void cannotMoveToSameStatus(ApplicationStatus status) {
        assertThat(policy.isAllowed(status, status)).isFalse();
    }

    @Test
    @DisplayName("Applied can skip straight to Interview")
    void appliedCanSkipToInterview() {
        assertThat(policy.isAllowed(APPLIED, INTERVIEW)).isTrue();
    }

    @Test
    @DisplayName("Saved cannot go to Not Selected (it was never submitted)")
    void savedCannotGoToNotSelected() {
        assertThat(policy.isAllowed(SAVED, NOT_SELECTED)).isFalse();
    }

    @Test
    @DisplayName("Applied cannot jump straight to Hired")
    void appliedCannotJumpToHired() {
        assertThat(policy.isAllowed(APPLIED, HIRED)).isFalse();
    }

    // ---- Terminal and active statuses ----

    @ParameterizedTest(name = "{0} is terminal")
    @EnumSource(value = ApplicationStatus.class, names = {"HIRED", "NOT_SELECTED", "WITHDRAWN"})
    @DisplayName("Hired, Not Selected and Withdrawn are terminal")
    void terminalStatuses(ApplicationStatus status) {
        assertThat(policy.isTerminal(status)).isTrue();
    }

    @ParameterizedTest(name = "{0} is not terminal")
    @EnumSource(value = ApplicationStatus.class, mode = EnumSource.Mode.EXCLUDE,
            names = {"HIRED", "NOT_SELECTED", "WITHDRAWN"})
    @DisplayName("Pipeline statuses are not terminal")
    void nonTerminalStatuses(ApplicationStatus status) {
        assertThat(policy.isTerminal(status)).isFalse();
    }

    @Test
    @DisplayName("Active statuses are the five pipeline statuses, in order")
    void activeStatuses() {
        assertThat(policy.activeStatuses())
                .containsExactly(SAVED, APPLIED, IN_PROGRESS, INTERVIEW, OFFER_RECEIVED);
    }
}