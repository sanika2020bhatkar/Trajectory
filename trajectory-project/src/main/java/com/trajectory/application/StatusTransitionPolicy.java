package com.trajectory.application;

import org.springframework.stereotype.Component;

import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static com.trajectory.application.ApplicationStatus.APPLIED;
import static com.trajectory.application.ApplicationStatus.HIRED;
import static com.trajectory.application.ApplicationStatus.INTERVIEW;
import static com.trajectory.application.ApplicationStatus.IN_PROGRESS;
import static com.trajectory.application.ApplicationStatus.NOT_SELECTED;
import static com.trajectory.application.ApplicationStatus.OFFER_RECEIVED;
import static com.trajectory.application.ApplicationStatus.SAVED;
import static com.trajectory.application.ApplicationStatus.WITHDRAWN;

/**
 * The status transition table from SRS section 9.2. The only place these rules live.
 */
@Component
public class StatusTransitionPolicy {

    private static final Map<ApplicationStatus, Set<ApplicationStatus>> ALLOWED = Map.of(
            SAVED, EnumSet.of(APPLIED, WITHDRAWN),
            APPLIED, EnumSet.of(IN_PROGRESS, INTERVIEW, NOT_SELECTED, WITHDRAWN),
            IN_PROGRESS, EnumSet.of(INTERVIEW, OFFER_RECEIVED, NOT_SELECTED, WITHDRAWN),
            INTERVIEW, EnumSet.of(OFFER_RECEIVED, NOT_SELECTED, WITHDRAWN),
            OFFER_RECEIVED, EnumSet.of(HIRED, NOT_SELECTED, WITHDRAWN),
            HIRED, EnumSet.noneOf(ApplicationStatus.class),
            NOT_SELECTED, EnumSet.noneOf(ApplicationStatus.class),
            WITHDRAWN, EnumSet.noneOf(ApplicationStatus.class)
    );

    public List<ApplicationStatus> allowedNextStatuses(ApplicationStatus from) {
        return List.copyOf(ALLOWED.get(from));
    }

    public boolean isAllowed(ApplicationStatus from, ApplicationStatus to) {
        return ALLOWED.get(from).contains(to);
    }

    public boolean isTerminal(ApplicationStatus status) {
        return ALLOWED.get(status).isEmpty();
    }

    public List<ApplicationStatus> activeStatuses() {
        return EnumSet.allOf(ApplicationStatus.class).stream()
                .filter(status -> !isTerminal(status))
                .toList();
    }
}