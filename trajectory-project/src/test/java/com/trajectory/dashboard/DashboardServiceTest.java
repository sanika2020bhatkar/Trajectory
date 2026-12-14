package com.trajectory.dashboard;

import com.trajectory.application.ApplicationStatus;
import com.trajectory.application.JobApplication;
import com.trajectory.application.JobApplicationRepository;
import com.trajectory.application.StatusCount;
import com.trajectory.application.StatusTransitionPolicy;
import com.trajectory.user.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Pageable;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Collections;
import java.util.List;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyCollection;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    private static final Long USER_ID = 1L;
    // 14 Dec 2026, 00:30 in India, but still 13 Dec in UTC.
    private static final Clock JUST_AFTER_MIDNIGHT_INDIA =
            Clock.fixed(Instant.parse("2026-12-13T19:00:00Z"), ZoneId.of("Asia/Kolkata"));
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 14);

    @Mock
    private JobApplicationRepository applicationRepository;

    private final StatusTransitionPolicy transitionPolicy = new StatusTransitionPolicy();
    private final User sanika = new User("Sanika Bhatkar", "sanika@example.com", "hashed-password");

    private DashboardService service;

    @BeforeEach
    void setUp() {
        service = new DashboardService(applicationRepository, transitionPolicy, JUST_AFTER_MIDNIGHT_INDIA);
        when(applicationRepository.countByStatus(USER_ID)).thenReturn(List.of(new StatusCount(ApplicationStatus.APPLIED, 3L)));
        when(applicationRepository.findTop5ByUserIdOrderByUpdatedAtDescIdDesc(USER_ID)).thenReturn(List.of());
    }

    @Test
    @DisplayName("followUpsDue (BR-22): asks for active applications due by today in India time")
    void followUpsDueUsesIndiaTodayAndActiveStatuses() {
        JobApplication acme = application("Acme Corp", TODAY.minusDays(2));
        when(applicationRepository.findFollowUpsDue(eq(USER_ID), eq(TODAY), anyCollection(), any(Pageable.class)))
                .thenReturn(List.of(acme));

        DashboardSummary summary = service.getSummary(USER_ID);

        assertThat(summary.followUpsDue()).extracting("companyName").containsExactly("Acme Corp");
        assertThat(summary.followUpsDue().getFirst().followUpDate()).isEqualTo(TODAY.minusDays(2));
        assertThat(summary.counts().followUpsDue()).isEqualTo(1);
        // Fewer than the limit: no need for a second query.
        verify(applicationRepository, never()).countFollowUpsDue(any(), any(), anyCollection());
        verify(applicationRepository).findFollowUpsDue(eq(USER_ID), eq(TODAY),
                eq(transitionPolicy.activeStatuses()), any(Pageable.class));
    }

    @Test
    @DisplayName("followUpsDue: lists at most 10, and the count shows how many there are in all")
    void followUpsDueShowsTenAndFullCount() {
        List<JobApplication> ten = IntStream.range(0, DashboardService.MAX_FOLLOW_UPS_SHOWN)
                .mapToObj(i -> application("Company " + i, TODAY))
                .toList();
        when(applicationRepository.findFollowUpsDue(eq(USER_ID), eq(TODAY), anyCollection(), any(Pageable.class)))
                .thenReturn(ten);
        when(applicationRepository.countFollowUpsDue(eq(USER_ID), eq(TODAY), anyCollection())).thenReturn(13L);

        DashboardSummary summary = service.getSummary(USER_ID);

        assertThat(summary.followUpsDue()).hasSize(10);
        assertThat(summary.counts().followUpsDue()).isEqualTo(13);
    }

    @Test
    @DisplayName("followUpsDue: none due gives an empty list and a count of 0")
    void noFollowUpsDue() {
        when(applicationRepository.findFollowUpsDue(eq(USER_ID), eq(TODAY), anyCollection(), any(Pageable.class)))
                .thenReturn(Collections.emptyList());

        DashboardSummary summary = service.getSummary(USER_ID);

        assertThat(summary.followUpsDue()).isEmpty();
        assertThat(summary.counts().followUpsDue()).isZero();
        assertThat(summary.counts().total()).isEqualTo(3);
    }

    private JobApplication application(String company, LocalDate followUpDate) {
        JobApplication application = new JobApplication(sanika, company, "Java Developer", ApplicationStatus.APPLIED);
        application.setApplicationDate(TODAY.minusDays(5));
        application.setFollowUpDate(followUpDate);
        return application;
    }
}
