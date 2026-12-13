package com.trajectory.autofill;

import com.trajectory.common.exception.AutofillLimitReachedException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AutofillUsageServiceTest {

    private static final Long USER_ID = 1L;
    /** 13 Dec 2026, 20:00 UTC is already 14 Dec in India. */
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-13T20:00:00Z"), ZoneId.of("Asia/Kolkata"));
    private static final LocalDate TODAY_IN_INDIA = LocalDate.of(2026, 12, 14);

    @Mock
    private AutofillUsageRepository repository;

    private AutofillUsageService service;

    @BeforeEach
    void setUp() {
        service = new AutofillUsageService(repository, CLOCK, 10);
    }

    @Test
    @DisplayName("BR-17: each link fill adds one for today in the app's time zone and returns what's left")
    void countsToday() {
        when(repository.findCount(USER_ID, TODAY_IN_INDIA)).thenReturn(Optional.of(3));

        assertThat(service.recordLinkFill(USER_ID)).isEqualTo(7);
        verify(repository).addOne(USER_ID, TODAY_IN_INDIA);
    }

    @Test
    @DisplayName("BR-17: the 10th fill is allowed, the 11th is refused")
    void eleventhRefused() {
        when(repository.findCount(USER_ID, TODAY_IN_INDIA)).thenReturn(Optional.of(10), Optional.of(11));

        assertThat(service.recordLinkFill(USER_ID)).isZero();
        assertThatThrownBy(() -> service.recordLinkFill(USER_ID))
                .isInstanceOf(AutofillLimitReachedException.class)
                .hasMessage("You've used today's 10 link auto-fills. Paste the job description instead, "
                        + "or try a link again tomorrow.");
    }

    @Test
    @DisplayName("no row today means all 10 are left")
    void leftToday() {
        when(repository.findCount(USER_ID, TODAY_IN_INDIA)).thenReturn(Optional.empty());

        assertThat(service.linkFillsLeftToday(USER_ID)).isEqualTo(10);
    }
}
