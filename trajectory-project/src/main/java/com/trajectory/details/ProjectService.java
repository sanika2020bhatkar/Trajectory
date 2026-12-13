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

/** Projects (FR-DET-06, BR-16, BR-20, BR-21). Every lookup is scoped to the user. */
@Service
public class ProjectService {

    static final int MAX_PROJECTS = 50;

    /** Newest start month first, no month last; then the most recently added. */
    private static final Comparator<Project> NEWEST_FIRST = Comparator
            .comparing(Project::getStartMonth, Comparator.nullsLast(Comparator.reverseOrder()))
            .thenComparing(Project::getId, Comparator.reverseOrder());

    private final ProjectRepository repository;
    private final UserRepository userRepository;
    private final Clock clock;

    public ProjectService(ProjectRepository repository, UserRepository userRepository, Clock clock) {
        this.repository = repository;
        this.userRepository = userRepository;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<ProjectResponse> list(Long userId) {
        return repository.findAllByUserId(userId).stream()
                .sorted(NEWEST_FIRST)
                .map(ProjectResponse::from)
                .toList();
    }

    @Transactional
    public ProjectResponse create(Long userId, ProjectRequest request) {
        validate(request);
        if (repository.countByUserId(userId) >= MAX_PROJECTS) {
            throw new MyDetailsLimitReachedException("You can keep up to 50 projects. Delete one to add another.");
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found."));
        Project project = new Project(user);
        apply(project, request);
        return ProjectResponse.from(repository.save(project));
    }

    @Transactional
    public ProjectResponse update(Long userId, Long id, ProjectRequest request) {
        Project project = findOwned(userId, id);
        validate(request);
        apply(project, request);
        return ProjectResponse.from(project);
    }

    @Transactional
    public void delete(Long userId, Long id) {
        repository.delete(findOwned(userId, id));
    }

    private Project findOwned(Long userId, Long id) {
        // Another user's project looks exactly like a missing one (BR-01).
        return repository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Project not found."));
    }

    private void validate(ProjectRequest request) {
        List<FieldErrorDetail> errors = new ArrayList<>();
        MonthRules.check(request.startMonth(), request.endMonth(), YearMonth.now(clock), errors);
        SensitiveDataGuard.checkValue("name", request.name(), errors);
        SensitiveDataGuard.checkValue("description", request.description(), errors);
        SensitiveDataGuard.checkValue("technologies", request.technologies(), errors);
        if (!errors.isEmpty()) {
            throw new ValidationFailedException(errors);
        }
    }

    private static void apply(Project project, ProjectRequest request) {
        project.setName(request.name().strip());
        project.setDescription(MonthRules.blankToNull(request.description()));
        project.setTechnologies(MonthRules.blankToNull(request.technologies()));
        project.setProjectUrl(MonthRules.blankToNull(request.projectUrl()));
        project.setSourceUrl(MonthRules.blankToNull(request.sourceUrl()));
        project.setStartMonth(request.startMonth());
        project.setEndMonth(request.endMonth());
    }
}
