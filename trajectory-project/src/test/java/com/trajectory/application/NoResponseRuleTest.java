package com.trajectory.application;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class NoResponseRuleTest {

    private static final LocalDate TODAY = LocalDate.of(2026, 12, 14);

    @Test
    @DisplayName("Applied exactly 21 days ago is 'No response'")
    void appliedTwentyOneDaysAgo() {
        assertThat(NoResponseRule.applies(ApplicationStatus.APPLIED, TODAY.minusDays(21), TODAY)).isTrue();
        assertThat(NoResponseRule.applies(ApplicationStatus.APPLIED, TODAY.minusDays(60), TODAY)).isTrue();
    }

    @Test
    @DisplayName("Applied 20 days ago, or with no date, is not flagged yet")
    void appliedRecentlyOrNoDate() {
        assertThat(NoResponseRule.applies(ApplicationStatus.APPLIED, TODAY.minusDays(20), TODAY)).isFalse();
        assertThat(NoResponseRule.applies(ApplicationStatus.APPLIED, null, TODAY)).isFalse();
    }

    @ParameterizedTest
    @EnumSource(value = ApplicationStatus.class, names = "APPLIED", mode = EnumSource.Mode.EXCLUDE)
    @DisplayName("Any status except Applied is never flagged, however old")
    void otherStatusesNeverFlagged(ApplicationStatus status) {
        assertThat(NoResponseRule.applies(status, TODAY.minusDays(100), TODAY)).isFalse();
    }
}
