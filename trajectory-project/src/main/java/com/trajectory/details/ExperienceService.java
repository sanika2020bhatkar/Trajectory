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
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/** Experience entries (FR-DET-07, BR-16, BR-20, BR-21). Every lookup is scoped to the user. */
@Service
public class ExperienceService {

    static final int MAX_EXPERIENCES = 50;

    /** Current roles first, then the latest end month, then the latest start month, then the most recently added. */
    private static final Comparator<Experience> LATEST_FIRST = Comparator
            .comparing(Experience::getEndMonth, Comparator.nullsFirst(Comparator.reverseOrder()))
            .thenComparing(Experience::getStartMonth, Comparator.reverseOrder())
            .thenComparing(Experience::getId, Comparator.reverseOrder());

    private final ExperienceRepository repository;
    private final UserRepository userRepository;
    private final Clock clock;

    public ExperienceService(ExperienceRepository repository, UserRepository userRepository, Clock clock) {
        this.repository = repository;
        this.userRepository = userRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<ExperienceResponse> list(Long userId) {
        return repository.findAllByUserId(userId).stream()
                .sorted(LATEST_FIRST)
                .map(ExperienceResponse::from)
                .toList();
    }

    @Transactional
    public ExperienceResponse create(Long userId, ExperienceRequest request) {
        validate(request);
        if (repository.countByUserId(userId) >= MAX_EXPERIENCES) {
            throw new MyDetailsLimitReachedException("You can keep up to 50 experience entries. Delete one to add another.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        Experience experience = new Experience(user);
        apply(experience, request);
        return ExperienceResponse.from(repository.save(experience));
    }

    @Transactional
    public ExperienceResponse update(Long userId, Long id, ExperienceRequest request) {
        Experience experience = findOwned(userId, id);
        validate(request);
        apply(experience, request);
        return ExperienceResponse.from(experience);
    }

    @Transactional
    public void delete(Long userId, Long id) {
        repository.delete(findOwned(userId, id));
    }

    private Experience findOwned(Long userId, Long id) {
        // Another user's entry looks exactly like a missing one (BR-01).
        return repository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Experience entry not found."));
    }

    private void validate(ExperienceRequest request) {
        List<FieldErrorDetail> errors = new ArrayList<>();
        MonthRules.check(request.startMonth(), request.endMonth(), YearMonth.now(clock), errors);
        SensitiveDataGuard.checkValue("jobTitle", request.jobTitle(), errors);
        SensitiveDataGuard.checkValue("companyName", request.companyName(), errors);
        SensitiveDataGuard.checkValue("location", request.location(), errors);
        SensitiveDataGuard.checkValue("description", request.description(), errors);
        if (!errors.isEmpty()) {
            throw new ValidationFailedException(errors);
        }
    }

    private static void apply(Experience experience, ExperienceRequest request) {
        experience.setJobTitle(request.jobTitle().strip());
        experience.setCompanyName(request.companyName().strip());
        experience.setLocation(MonthRules.blankToNull(request.location()));
        experience.setEmploymentType(request.employmentType());
        experience.setStartMonth(request.startMonth());
        experience.setEndMonth(request.endMonth());
        experience.setDescription(MonthRules.blankToNull(request.description()));
    }
}
