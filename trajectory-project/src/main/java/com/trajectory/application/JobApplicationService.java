package com.trajectory.application;

import com.trajectory.common.dto.PageResponse;
import com.trajectory.common.exception.ErrorResponse.FieldErrorDetail;
import com.trajectory.common.exception.InvalidQueryParameterException;
import com.trajectory.common.exception.InvalidStatusTransitionException;
import com.trajectory.common.exception.PossibleDuplicateException;
import com.trajectory.common.exception.ResourceNotFoundException;
import com.trajectory.common.exception.ValidationFailedException;
import com.trajectory.history.HistoryEntry;
import com.trajectory.history.StatusHistoryService;
import com.trajectory.resume.ResumeVersion;
import com.trajectory.resume.ResumeVersionRepository;
import com.trajectory.user.User;
import com.trajectory.user.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class JobApplicationService {

    private static final Set<String> SORTABLE_FIELDS = Set.of("updatedAt", "applicationDate");
    private static final int MAX_LOCATION_SUGGESTIONS = 20;
    // Enough recent applications to find 20 different places, without reading everything.
    private static final int LOCATION_ROWS_TO_SCAN = 500;

    private final JobApplicationRepository applicationRepository;
    private final StatusHistoryService historyService;
    private final UserRepository userRepository;
    private final StatusTransitionPolicy transitionPolicy;
    private final ResumeVersionRepository resumeVersionRepository;
    private final Clock clock;

    public JobApplicationService(JobApplicationRepository applicationRepository,
                                 StatusHistoryService historyService,
                                 UserRepository userRepository,
                                 StatusTransitionPolicy transitionPolicy,
                                 ResumeVersionRepository resumeVersionRepository,
                                 Clock clock) {
        this.applicationRepository = applicationRepository;
        this.historyService = historyService;
        this.userRepository = userRepository;
        this.transitionPolicy = transitionPolicy;
        this.resumeVersionRepository = resumeVersionRepository;
        this.clock = clock;
    }

    @Transactional
    public ApplicationDetail create(Long userId, CreateApplicationRequest request, boolean allowDuplicate) {
        String companyName = request.companyName().trim();
        String jobTitle = request.jobTitle().trim();
        ApplicationStatus status = request.status() != null ? request.status() : ApplicationStatus.APPLIED;

        // Check the date and the resume together, so the form can show both problems at once.
        List<FieldErrorDetail> errors = applicationDateErrors(status, request.applicationDate());
        ResumeVersion resumeVersion = resolveResumeVersion(userId, status, request.resumeVersionId(), errors);
        throwIfAny(errors);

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
        setSource(application, request.jobSource(), request.jobSourceOther());
        application.setEmploymentType(request.employmentType());
        application.setApplicationDate(request.applicationDate());
        application.setFollowUpDate(request.followUpDate());
        application.setNotes(trimToNull(request.notes()));
        application.setResumeVersion(resumeVersion);

        applicationRepository.save(application);
        historyService.record(application, null, status, null);

        return toDetail(application);
    }

    @Transactional(readOnly = true)
    public PageResponse<ApplicationSummary> list(Long userId, String search, List<ApplicationStatus> statuses,
                                                 int page, int size, String sort) {
        Pageable pageable = buildPageable(page, size, sort);

        Specification<JobApplication> spec = ApplicationSpecifications.belongsTo(userId);

        String term = search == null ? "" : search.trim();
        if (!term.isEmpty()) {
            spec = spec.and(ApplicationSpecifications.matchesSearch(term));
        }
        if (statuses != null && !statuses.isEmpty()) {
            spec = spec.and(ApplicationSpecifications.hasStatusIn(statuses));
        }

        LocalDate today = LocalDate.now(clock);
        Page<ApplicationSummary> result = applicationRepository.findAll(spec, pageable)
                .map(application -> ApplicationSummary.from(application, today));
        return PageResponse.from(result);
    }

    private Pageable buildPageable(int page, int size, String sort) {
        if (page < 0) {
            throw new InvalidQueryParameterException("Page must be 0 or greater.");
        }
        if (size < 1 || size > 50) {
            throw new InvalidQueryParameterException("Size must be between 1 and 50.");
        }

        String[] parts = sort.split(",");
        String field = parts[0].trim();
        if (!SORTABLE_FIELDS.contains(field) || parts.length > 2) {
            throw new InvalidQueryParameterException("Sort must be updatedAt or applicationDate, optionally followed by ,asc or ,desc.");
        }

        Sort.Direction direction = Sort.Direction.ASC;
        if (parts.length == 2) {
            direction = Sort.Direction.fromOptionalString(parts[1].trim())
                    .orElseThrow(() -> new InvalidQueryParameterException("Sort direction must be asc or desc."));
        }

        Sort order = Sort.by(direction, field).and(Sort.by(Sort.Direction.DESC, "id"));
        return PageRequest.of(page, size, order);
    }

    /**
     * FR-APP-12: the places this user has typed, for the location suggestions.
     * One entry per place, ignoring letter case; the most recently used spelling and order win.
     */
    @Transactional(readOnly = true)
    public List<String> recentLocations(Long userId) {
        Map<String, String> unique = new LinkedHashMap<>();
        for (String location : applicationRepository.findRecentLocations(userId, PageRequest.of(0, LOCATION_ROWS_TO_SCAN))) {
            String trimmed = location.trim();
            if (!trimmed.isEmpty()) {
                unique.putIfAbsent(trimmed.toLowerCase(Locale.ROOT), trimmed);
            }
            if (unique.size() == MAX_LOCATION_SUGGESTIONS) {
                break;
            }
        }
        return List.copyOf(unique.values());
    }

    @Transactional(readOnly = true)
    public ApplicationDetail get(Long userId, Long applicationId) {
        return toDetail(findOwned(userId, applicationId));
    }

    @Transactional
    public ApplicationDetail update(Long userId, Long applicationId, UpdateApplicationRequest request) {
        JobApplication application = findOwned(userId, applicationId);

        List<FieldErrorDetail> errors = applicationDateErrors(application.getStatus(), request.applicationDate());
        ResumeVersion resumeVersion = resolveResumeVersion(
                userId, application.getStatus(), request.resumeVersionId(), errors);
        throwIfAny(errors);

        application.setCompanyName(request.companyName().trim());
        application.setJobTitle(request.jobTitle().trim());
        application.setJobDescription(trimToNull(request.jobDescription()));
        application.setJobUrl(trimToNull(request.jobUrl()));
        application.setLocation(trimToNull(request.location()));
        application.setWorkMode(request.workMode());
        setSource(application, request.jobSource(), request.jobSourceOther());
        application.setEmploymentType(request.employmentType());
        application.setApplicationDate(request.applicationDate());
        application.setFollowUpDate(request.followUpDate());
        application.setNotes(trimToNull(request.notes()));
        application.setResumeVersion(resumeVersion);

        applicationRepository.saveAndFlush(application);
        return toDetail(application);
    }

    /** FR-APP-14: set, move or clear the follow-up date without opening the whole form. No history entry. */
    @Transactional
    public ApplicationDetail setFollowUp(Long userId, Long applicationId, FollowUpRequest request) {
        JobApplication application = findOwned(userId, applicationId);
        application.setFollowUpDate(request.followUpDate());
        applicationRepository.saveAndFlush(application);
        return toDetail(application);
    }

    @Transactional
    public void delete(Long userId, Long applicationId) {
        JobApplication application = findOwned(userId, applicationId);
        applicationRepository.delete(application);
    }

    @Transactional
    public ApplicationDetail changeStatus(Long userId, Long applicationId, ChangeStatusRequest request) {
        JobApplication application = findOwned(userId, applicationId);
        ApplicationStatus from = application.getStatus();
        ApplicationStatus to = request.status();

        if (!transitionPolicy.isAllowed(from, to)) {
            throw new InvalidStatusTransitionException(from.getLabel(), to.getLabel());
        }

        if (from == ApplicationStatus.SAVED && to == ApplicationStatus.APPLIED) {
            LocalDate date = request.applicationDate() != null ? request.applicationDate()
                    : application.getApplicationDate() != null ? application.getApplicationDate()
                      : LocalDate.now(clock);
            List<FieldErrorDetail> errors = applicationDateErrors(to, date);

            // FR-RES-11: moving to Applied needs a resume version. Use the one sent, or keep the one it has.
            ResumeVersion chosen = null;
            if (request.resumeVersionId() != null || application.getResumeVersion() == null) {
                chosen = resolveResumeVersion(userId, to, request.resumeVersionId(), errors);
            }
            throwIfAny(errors);
            if (chosen != null) {
                application.setResumeVersion(chosen);
            }
            application.setApplicationDate(date);
        }

        application.setStatus(to);
        historyService.record(application, from, to, trimToNull(request.note()));
        applicationRepository.saveAndFlush(application);

        return toDetail(application);
    }

    @Transactional(readOnly = true)
    public List<HistoryEntry> getHistory(Long userId, Long applicationId) {
        findOwned(userId, applicationId);
        return historyService.getTimeline(applicationId);
    }

    private JobApplication findOwned(Long userId, Long applicationId) {
        return applicationRepository.findByIdAndUserId(applicationId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found."));
    }

    private List<FieldErrorDetail> applicationDateErrors(ApplicationStatus status, LocalDate applicationDate) {
        List<FieldErrorDetail> errors = new ArrayList<>();

        if (applicationDate == null && status != ApplicationStatus.SAVED) {
            errors.add(new FieldErrorDetail("applicationDate", "Application date is required unless the status is Saved."));
        }
        if (applicationDate != null && applicationDate.isAfter(LocalDate.now(clock))) {
            errors.add(new FieldErrorDetail("applicationDate", "Application date can't be in the future."));
        }
        return errors;
    }

    /**
     * BR-12: every status except Saved needs a resume version, and it must be one of the user's own.
     * Problems are added to {@code errors}; returns the version, or null.
     */
    private ResumeVersion resolveResumeVersion(Long userId, ApplicationStatus status, Long resumeVersionId,
                                               List<FieldErrorDetail> errors) {
        if (resumeVersionId == null) {
            if (status != ApplicationStatus.SAVED) {
                errors.add(new FieldErrorDetail("resumeVersionId",
                        "Choose the resume version you sent for this application."));
            }
            return null;
        }
        // Another user's version looks exactly like a missing one.
        return resumeVersionRepository.findByIdAndResumeUserId(resumeVersionId, userId)
                .orElseGet(() -> {
                    errors.add(new FieldErrorDetail("resumeVersionId", "Choose one of your resumes."));
                    return null;
                });
    }

    private static void throwIfAny(List<FieldErrorDetail> errors) {
        if (!errors.isEmpty()) {
            throw new ValidationFailedException(errors);
        }
    }

    /** BR-15: the "Other" text is kept only when the source is OTHER. */
    private static void setSource(JobApplication application, JobSource source, String otherText) {
        application.setJobSource(source);
        application.setJobSourceOther(source == JobSource.OTHER ? trimToNull(otherText) : null);
    }

    private ApplicationDetail toDetail(JobApplication application) {
        return ApplicationDetail.from(application, transitionPolicy.allowedNextStatuses(application.getStatus()),
                LocalDate.now(clock));
    }

    private static String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}