package com.trajectory.details;

import com.trajectory.common.exception.MyDetailsLimitReachedException;
import com.trajectory.common.exception.ResourceNotFoundException;
import com.trajectory.common.exception.ValidationFailedException;
import com.trajectory.user.User;
import com.trajectory.user.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Clock;
import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ProjectServiceTest {

    private static final Long USER_ID = 1L;
    /** 13 Dec 2026, 20:00 UTC is already 14 Dec in India, so "this month" is December 2026. */
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-13T20:00:00Z"), ZoneId.of("Asia/Kolkata"));

    @Mock
    private ProjectRepository repository;

    @Mock
    private UserRepository userRepository;

    private final User sanika = new User("Sanika Bhatkar", "sanika@example.com", "hashed-password");

    private ProjectService service;

    @BeforeEach
    void setUp() {
        service = new ProjectService(repository, userRepository, CLOCK);
    }

    private static ProjectRequest request(String name, YearMonth start, YearMonth end) {
        return new ProjectRequest(name, "  A job tracker.  ", "Java, React", "https://example.com",
                "  ", start, end);
    }

    private Project project(long id, String name, YearMonth start) {
        Project project = new Project(sanika);
        ReflectionTestUtils.setField(project, "id", id);
        project.setName(name);
        project.setStartMonth(start);
        return project;
    }

    @Test
    @DisplayName("create strips text, turns blank optional fields into null and keeps the months")
    void createSavesCleanedValues() {
        when(repository.countByUserId(USER_ID)).thenReturn(0L);
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));
        when(repository.save(any(Project.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ProjectResponse response = service.create(USER_ID,
                request("  Trajectory ", YearMonth.of(2026, 3), YearMonth.of(2026, 12)));

        assertThat(response.name()).isEqualTo("Trajectory");
        assertThat(response.description()).isEqualTo("A job tracker.");
        assertThat(response.sourceUrl()).isNull();
        assertThat(response.startMonth()).isEqualTo(YearMonth.of(2026, 3));
        assertThat(response.endMonth()).isEqualTo(YearMonth.of(2026, 12));
    }

    @Test
    @DisplayName("a month after the current month is refused (the clock says December 2026)")
    void futureMonthRefused() {
        assertThatThrownBy(() -> service.create(USER_ID, request("Trajectory", YearMonth.of(2027, 1), null)))
                .isInstanceOfSatisfying(ValidationFailedException.class, e -> assertThat(e.getFieldErrors())
                        .extracting("field", "message")
                        .containsExactly(tuple("startMonth", "Start month can't be in the future.")));
        verify(repository, never()).save(any());
    }

    @Test
    @DisplayName("an end month before the start month is refused")
    void endBeforeStartRefused() {
        assertThatThrownBy(() -> service.create(USER_ID,
                request("Trajectory", YearMonth.of(2026, 5), YearMonth.of(2026, 4))))
                .isInstanceOfSatisfying(ValidationFailedException.class, e -> assertThat(e.getFieldErrors())
                        .extracting("message")
                        .containsExactly("End month can't be before the start month."));
    }

    @Test
    @DisplayName("a government ID number in the description is refused (BR-20)")
    void governmentIdRefused() {
        ProjectRequest withPan = new ProjectRequest("Trajectory", "My PAN is ABCPE1234F", null, null, null, null, null);
        assertThatThrownBy(() -> service.create(USER_ID, withPan))
                .isInstanceOfSatisfying(ValidationFailedException.class, e -> assertThat(e.getFieldErrors())
                        .extracting("field").containsExactly("description"));
    }

    @Test
    @DisplayName("the 51st project is refused (BR-16)")
    void limitReached() {
        when(repository.countByUserId(USER_ID)).thenReturn(50L);
        assertThatThrownBy(() -> service.create(USER_ID, request("One more", null, null)))
                .isInstanceOf(MyDetailsLimitReachedException.class)
                .hasMessage("You can keep up to 50 projects. Delete one to add another.");
    }

    @Test
    @DisplayName("list: newest start month first, projects without a month last, ties by newest added")
    void listOrder() {
        when(repository.findAllByUserId(USER_ID)).thenReturn(List.of(
                project(1, "No month", null),
                project(2, "Old", YearMonth.of(2024, 1)),
                project(3, "New", YearMonth.of(2026, 6)),
                project(4, "Also old", YearMonth.of(2024, 1))));

        assertThat(service.list(USER_ID)).extracting(ProjectResponse::name)
                .containsExactly("New", "Also old", "Old", "No month");
    }

    @Test
    @DisplayName("another user's project is not found (404, not 403)")
    void otherUsersProjectNotFound() {
        when(repository.findByIdAndUserId(9L, USER_ID)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.update(USER_ID, 9L, request("x", null, null)))
                .isInstanceOf(ResourceNotFoundException.class).hasMessage("Project not found.");
        assertThatThrownBy(() -> service.delete(USER_ID, 9L))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
