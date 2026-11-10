package com.trajectory.application;

import com.trajectory.common.exception.ErrorResponse.FieldErrorDetail;
import com.trajectory.common.exception.PossibleDuplicateException;
import com.trajectory.common.exception.ResourceNotFoundException;
import com.trajectory.common.exception.ValidationFailedException;
import com.trajectory.history.StatusHistory;
import com.trajectory.history.StatusHistoryRepository;
import com.trajectory.user.User;
import com.trajectory.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
public class JobApplicationService {

    private final JobApplicationRepository applicationRepository;
    private final StatusHistoryRepository historyRepository;
    private final UserRepository userRepository;
    private final StatusTransitionPolicy transitionPolicy;
    private final Clock clock;

    public JobApplicationService(JobApplicationRepository applicationRepository,
                                 StatusHistoryRepository historyRepository,
                                 UserRepository userRepository,
                                 StatusTransitionPolicy transitionPolicy,
                                 Clock clock) {
        this.applicationRepository = applicationRepository;
        this.historyRepository = historyRepository;
        this.userRepository = userRepository;
        this.transitionPolicy = transitionPolicy;
        this.clock = clock;
    }

    @Transactional
    public ApplicationDetail create(Long userId, CreateApplicationRequest request, boolean allowDuplicate) {
        String companyName = request.companyName().trim();
        String jobTitle = request.jobTitle().trim();
        ApplicationStatus status = request.status() != null ? request.status() : ApplicationStatus.APPLIED;

        validateApplicationDate(status, request.applicationDate());

        if (!allowDuplicate && applicationRepository.existsDuplicate(
                userId, companyName, jobTitle, transitionPolicy.activeStatuses())) {
            throw new PossibleDuplicateException(jobTitle, companyName);
        }

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));

        JobApplication application = new JobApplication(user, companyName, jobTitle, status);
        application.setJobDescription(trimToNull(request.jobDescription()));
        application.setJobUrl(trimToNull(request.jobUrl()));
        application.setLocation(trimToNull(request.location()));
        application.setWorkMode(request.workMode());
        application.setJobSource(request.jobSource());
        application.setEmploymentType(request.employmentType());
        application.setApplicationDate(request.applicationDate());
        application.setNotes(trimToNull(request.notes()));

        applicationRepository.save(application);
        historyRepository.save(new StatusHistory(application, null, status, null));

        return toDetail(application);
    }

    @Transactional(readOnly = true)
    public ApplicationDetail get(Long userId, Long applicationId) {
        return toDetail(findOwned(userId, applicationId));
    }

    @Transactional
    public ApplicationDetail update(Long userId, Long applicationId, UpdateApplicationRequest request) {
        JobApplication application = findOwned(userId, applicationId);

        validateApplicationDate(application.getStatus(), request.applicationDate());

        application.setCompanyName(request.companyName().trim());
        application.setJobTitle(request.jobTitle().trim());
        application.setJobDescription(trimToNull(request.jobDescription()));
        application.setJobUrl(trimToNull(request.jobUrl()));
        application.setLocation(trimToNull(request.location()));
        application.setWorkMode(request.workMode());
        application.setJobSource(request.jobSource());
        application.setEmploymentType(request.employmentType());
        application.setApplicationDate(request.applicationDate());
        application.setNotes(trimToNull(request.notes()));

        applicationRepository.saveAndFlush(application);
        return toDetail(application);
    }

    @Transactional
    public void delete(Long userId, Long applicationId) {
        JobApplication application = findOwned(userId, applicationId);
        applicationRepository.delete(application);
    }

    private JobApplication findOwned(Long userId, Long applicationId) {
        return applicationRepository.findByIdAndUserId(applicationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found."));
    }

    private void validateApplicationDate(ApplicationStatus status, LocalDate applicationDate) {
        List<FieldErrorDetail> errors = new ArrayList<>();

        if (applicationDate == null && status != ApplicationStatus.SAVED) {
            errors.add(new FieldErrorDetail("applicationDate", "Application date is required unless the status is Saved."));
        }
        if (applicationDate != null && applicationDate.isAfter(LocalDate.now(clock))) {
            errors.add(new FieldErrorDetail("applicationDate", "Application date can't be in the future."));
        }

        if (!errors.isEmpty()) {
            throw new ValidationFailedException(errors);
        }
    }

    private ApplicationDetail toDetail(JobApplication application) {
        return ApplicationDetail.from(application, transitionPolicy.allowedNextStatuses(application.getStatus()));
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}