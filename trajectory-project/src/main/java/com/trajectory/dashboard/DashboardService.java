package com.trajectory.dashboard;

import com.trajectory.application.ApplicationStatus;
import com.trajectory.application.ApplicationSummary;
import com.trajectory.application.JobApplicationRepository;
import com.trajectory.application.StatusCount;
import com.trajectory.application.StatusTransitionPolicy;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

import static com.trajectory.application.ApplicationStatus.HIRED;
import static com.trajectory.application.ApplicationStatus.INTERVIEW;
import static com.trajectory.application.ApplicationStatus.NOT_SELECTED;
import static com.trajectory.application.ApplicationStatus.OFFER_RECEIVED;
import static com.trajectory.application.ApplicationStatus.WITHDRAWN;

@Service
public class DashboardService {

    /** How many follow-ups the dashboard lists; the count shows how many there are in all. */
    static final int MAX_FOLLOW_UPS_SHOWN = 10;

    private final JobApplicationRepository applicationRepository;
    private final StatusTransitionPolicy transitionPolicy;
    private final Clock clock;

    public DashboardService(JobApplicationRepository applicationRepository,
                            StatusTransitionPolicy transitionPolicy,
                            Clock clock) {
        this.applicationRepository = applicationRepository;
        this.transitionPolicy = transitionPolicy;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public DashboardSummary getSummary(Long userId) {
        Map<ApplicationStatus, Long> countByStatus = new EnumMap<>(ApplicationStatus.class);
        for (ApplicationStatus status : ApplicationStatus.values()) {
            countByStatus.put(status, 0L);
        }
        for (StatusCount row : applicationRepository.countByStatus(userId)) {
            countByStatus.put(row.status(), row.count());
        }

        long total = countByStatus.values().stream().mapToLong(Long::longValue).sum();
        long active = transitionPolicy.activeStatuses().stream().mapToLong(countByStatus::get).sum();
        long interviews = countByStatus.get(INTERVIEW);
        long offers = countByStatus.get(OFFER_RECEIVED) + countByStatus.get(HIRED);
        long closed = countByStatus.get(NOT_SELECTED) + countByStatus.get(WITHDRAWN);

        List<StatusCount> distribution = countByStatus.entrySet().stream()
                .map(entry -> new StatusCount(entry.getKey(), entry.getValue()))
                .toList();

        LocalDate today = LocalDate.now(clock);
        List<ApplicationSummary> recent = applicationRepository.findTop5ByUserIdOrderByUpdatedAtDescIdDesc(userId)
                .stream()
                .map(application -> ApplicationSummary.from(application, today))
                .toList();

        // BR-22: only active applications remind the user; closed ones keep their date quietly.
        List<ApplicationStatus> activeStatuses = transitionPolicy.activeStatuses();
        List<ApplicationSummary> followUpsDue = applicationRepository
                .findFollowUpsDue(userId, today, activeStatuses, PageRequest.of(0, MAX_FOLLOW_UPS_SHOWN))
                .stream()
                .map(application -> ApplicationSummary.from(application, today))
                .toList();
        long followUpsDueCount = followUpsDue.size() < MAX_FOLLOW_UPS_SHOWN
                ? followUpsDue.size()
                : applicationRepository.countFollowUpsDue(userId, today, activeStatuses);

        return new DashboardSummary(
                new DashboardSummary.Counts(total, active, interviews, offers, closed, followUpsDueCount),
                distribution,
                recent,
                followUpsDue);
    }
}