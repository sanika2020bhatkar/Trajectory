package com.trajectory.details;

import com.trajectory.common.exception.ErrorResponse.FieldErrorDetail;
import com.trajectory.common.exception.MyDetailsLimitReachedException;
import com.trajectory.common.exception.ResourceNotFoundException;
import com.trajectory.common.exception.ValidationFailedException;
import com.trajectory.user.User;
import com.trajectory.user.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/** Education entries (FR-DET-10, BR-16, BR-20). Every lookup is scoped to the user. */
@Service
public class EducationService {

    static final int MAX_EDUCATIONS = 50;

    /** The latest end date first (the current course on top), then the latest start, then the most recently added. */
    private static final Comparator<Education> LATEST_FIRST = Comparator
            .comparing(Education::getEndDate, Comparator.reverseOrder())
            .thenComparing(Education::getStartDate, Comparator.reverseOrder())
            .thenComparing(Education::getId, Comparator.reverseOrder());

    private final EducationRepository repository;
    private final UserRepository userRepository;
    private final Clock clock;

    public EducationService(EducationRepository repository, UserRepository userRepository, Clock clock) {
        this.repository = repository;
        this.userRepository = userRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<EducationResponse> list(Long userId) {
        LocalDate today = LocalDate.now(clock);
        return repository.findAllByUserId(userId).stream()
                .sorted(LATEST_FIRST)
                .map(education -> EducationResponse.from(education, today))
                .toList();
    }

    @Transactional
    public EducationResponse create(Long userId, EducationRequest request) {
        validate(request);
        if (repository.countByUserId(userId) >= MAX_EDUCATIONS) {
            throw new MyDetailsLimitReachedException("You can keep up to 50 education entries. Delete one to add another.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        Education education = new Education(user);
        apply(education, request);
        return EducationResponse.from(repository.save(education), LocalDate.now(clock));
    }

    @Transactional
    public EducationResponse update(Long userId, Long id, EducationRequest request) {
        Education education = findOwned(userId, id);
        validate(request);
        apply(education, request);
        return EducationResponse.from(education, LocalDate.now(clock));
    }

    @Transactional
    public void delete(Long userId, Long id) {
        repository.delete(findOwned(userId, id));
    }

    private Education findOwned(Long userId, Long id) {
        // Another user's entry looks exactly like a missing one (BR-01).
        return repository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Education entry not found."));
    }

    private void validate(EducationRequest request) {
        List<FieldErrorDetail> errors = new ArrayList<>();
        LocalDate today = LocalDate.now(clock);
        if (request.startDate().isAfter(today)) {
            errors.add(new FieldErrorDetail("startDate", "Start date can't be in the future."));
        }
        // The end date may be in the future: that's the expected end of a course still running.
        if (request.endDate().isBefore(request.startDate())) {
            errors.add(new FieldErrorDetail("endDate", "End date can't be before the start date."));
        }
        SensitiveDataGuard.checkValue("institution", request.institution(), errors);
        SensitiveDataGuard.checkValue("degree", request.degree(), errors);
        SensitiveDataGuard.checkValue("fieldOfStudy", request.fieldOfStudy(), errors);
        SensitiveDataGuard.checkValue("location", request.location(), errors);
        SensitiveDataGuard.checkValue("grade", request.grade(), errors);
        if (!errors.isEmpty()) {
            throw new ValidationFailedException(errors);
        }
    }

    private static void apply(Education education, EducationRequest request) {
        education.setInstitution(request.institution().strip());
        education.setDegree(request.degree().strip());
        education.setFieldOfStudy(MonthRules.blankToNull(request.fieldOfStudy()));
        education.setLocation(MonthRules.blankToNull(request.location()));
        education.setGrade(MonthRules.blankToNull(request.grade()));
        education.setStartDate(request.startDate());
        education.setEndDate(request.endDate());
    }
}
