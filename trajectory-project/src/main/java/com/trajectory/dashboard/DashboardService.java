package com.trajectory.dashboard;

import com.trajectory.application.ApplicationStatus;
import com.trajectory.application.ApplicationSummary;
import com.trajectory.application.JobApplicationRepository;
import com.trajectory.application.StatusCount;
import com.trajectory.application.StatusTransitionPolicy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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

    private final JobApplicationRepository applicationRepository;
    private final StatusTransitionPolicy transitionPolicy;

    public DashboardService(JobApplicationRepository applicationRepository,
                            StatusTransitionPolicy transitionPolicy) {
        this.applicationRepository = applicationRepository;
        this.transitionPolicy = transitionPolicy;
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

        List<ApplicationSummary> recent = applicationRepository.findTop5ByUserIdOrderByUpdatedAtDescIdDesc(userId)
                .stream()
                .map(ApplicationSummary::from)
                .toList();

        return new DashboardSummary(
                new DashboardSummary.Counts(total, active, interviews, offers, closed),
                distribution,
                recent);
    }
}