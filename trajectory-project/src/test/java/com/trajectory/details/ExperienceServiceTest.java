package com.trajectory.details;

import com.trajectory.application.EmploymentType;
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
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ExperienceServiceTest {

    private static final Long USER_ID = 1L;
    /** 13 Dec 2026, 20:00 UTC is already 14 Dec in India, so "this month" is December 2026. */
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-13T20:00:00Z"), ZoneId.of("Asia/Kolkata"));

    @Mock
    private ExperienceRepository repository;

    @Mock
    private UserRepository userRepository;

    private final User sanika = new User("Sanika Bhatkar", "sanika@example.com", "hashed-password");

    private ExperienceService service;

    @BeforeEach
    void setUp() {
        service = new ExperienceService(repository, userRepository, CLOCK);
    }

    private static ExperienceRequest request(YearMonth start, YearMonth end) {
        return new ExperienceRequest(" Software Intern ", " Acme ", "  ", EmploymentType.INTERNSHIP,
                start, end, "Built things.");
    }

    private Experience experience(long id, String title, YearMonth start, YearMonth end) {
        Experience experience = new Experience(sanika);
        ReflectionTestUtils.setField(experience, "id", id);
        experience.setJobTitle(title);
        experience.setStartMonth(start);
        experience.setEndMonth(end);
        return experience;
    }

    @Test
    @DisplayName("create strips text; no end month means a current role")
    void createCurrentRole() {
        when(repository.countByUserId(USER_ID)).thenReturn(0L);
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));
        when(repository.save(any(Experience.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ExperienceResponse response = service.create(USER_ID, request(YearMonth.of(2026, 6), null));

        assertThat(response.jobTitle()).isEqualTo("Software Intern");
        assertThat(response.companyName()).isEqualTo("Acme");
        assertThat(response.location()).isNull();
        assertThat(response.employmentType()).isEqualTo(EmploymentType.INTERNSHIP);
        assertThat(response.current()).isTrue();
    }

    @Test
    @DisplayName("an ended role is not current")
    void endedRoleNotCurrent() {
        when(repository.countByUserId(USER_ID)).thenReturn(0L);
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));
        when(repository.save(any(Experience.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ExperienceResponse response = service.create(USER_ID,
                request(YearMonth.of(2025, 6), YearMonth.of(2026, 12)));

        assertThat(response.current()).isFalse();
        assertThat(response.endMonth()).isEqualTo(YearMonth.of(2026, 12));
    }

    @Test
    @DisplayName("future months and an end before the start are refused")
    void monthRules() {
        assertThatThrownBy(() -> service.create(USER_ID, request(YearMonth.of(2027, 1), YearMonth.of(2027, 2))))
                .isInstanceOfSatisfying(ValidationFailedException.class, e -> assertThat(e.getFieldErrors())
                        .extracting("field").containsExactly("startMonth", "endMonth"));
        assertThatThrownBy(() -> service.create(USER_ID, request(YearMonth.of(2026, 5), YearMonth.of(2026, 1))))
                .isInstanceOfSatisfying(ValidationFailedException.class, e -> assertThat(e.getFieldErrors())
                        .extracting("message").containsExactly("End month can't be before the start month."));
        verify(repository, never()).save(any());
    }

    @Test
    @DisplayName("the 51st entry is refused (BR-16)")
    void limitReached() {
        when(repository.countByUserId(USER_ID)).thenReturn(50L);
        assertThatThrownBy(() -> service.create(USER_ID, request(YearMonth.of(2026, 1), null)))
                .isInstanceOf(MyDetailsLimitReachedException.class)
                .hasMessage("You can keep up to 50 experience entries. Delete one to add another.");
    }

    @Test
    @DisplayName("list: current roles first, then latest end month, then latest start month")
    void listOrder() {
        when(repository.findAllByUserId(USER_ID)).thenReturn(List.of(
                experience(1, "Old job", YearMonth.of(2022, 1), YearMonth.of(2023, 1)),
                experience(2, "Current", YearMonth.of(2025, 1), null),
                experience(3, "Recent", YearMonth.of(2023, 2), YearMonth.of(2024, 12)),
                experience(4, "Recent but shorter", YearMonth.of(2024, 6), YearMonth.of(2024, 12))));

        assertThat(service.list(USER_ID)).extracting(ExperienceResponse::jobTitle)
                .containsExactly("Current", "Recent but shorter", "Recent", "Old job");
    }

    @Test
    @DisplayName("another user's entry is not found (404, not 403)")
    void otherUsersEntryNotFound() {
        when(repository.findByIdAndUserId(9L, USER_ID)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.delete(USER_ID, 9L))
                .isInstanceOf(ResourceNotFoundException.class).hasMessage("Experience entry not found.");
    }
}
