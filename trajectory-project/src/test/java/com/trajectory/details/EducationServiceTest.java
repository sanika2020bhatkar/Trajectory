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
import java.time.LocalDate;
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
class EducationServiceTest {

    private static final Long USER_ID = 1L;
    /** 13 Dec 2026, 20:00 UTC is already 14 Dec in India, so "today" is 14 Dec 2026. */
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-13T20:00:00Z"), ZoneId.of("Asia/Kolkata"));
    private static final LocalDate TODAY = LocalDate.of(2026, 12, 14);

    @Mock
    private EducationRepository repository;

    @Mock
    private UserRepository userRepository;

    private final User sanika = new User("Sanika Bhatkar", "sanika@example.com", "hashed-password");

    private EducationService service;

    @BeforeEach
    void setUp() {
        service = new EducationService(repository, userRepository, CLOCK);
    }

    private static EducationRequest request(LocalDate start, LocalDate end) {
        return new EducationRequest(" MIT World Peace University ", " B.Tech ", "Computer Engineering", "  ",
                "8.7 CGPA", start, end);
    }

    private Education education(long id, String degree, LocalDate start, LocalDate end) {
        Education education = new Education(sanika);
        ReflectionTestUtils.setField(education, "id", id);
        education.setDegree(degree);
        education.setStartDate(start);
        education.setEndDate(end);
        return education;
    }

    private void allowSave() {
        when(repository.countByUserId(USER_ID)).thenReturn(0L);
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));
        when(repository.save(any(Education.class))).thenAnswer(invocation -> invocation.getArgument(0));
    }

    @Test
    @DisplayName("create strips text, turns blank optional fields into null and keeps the exact dates")
    void createSavesCleanedValues() {
        allowSave();

        EducationResponse response = service.create(USER_ID, request(LocalDate.of(2023, 8, 1), LocalDate.of(2026, 5, 31)));

        assertThat(response.institution()).isEqualTo("MIT World Peace University");
        assertThat(response.degree()).isEqualTo("B.Tech");
        assertThat(response.location()).isNull();
        assertThat(response.startDate()).isEqualTo(LocalDate.of(2023, 8, 1));
        assertThat(response.endDate()).isEqualTo(LocalDate.of(2026, 5, 31));
        assertThat(response.expected()).isFalse();
    }

    @Test
    @DisplayName("an end date after today is allowed and marked expected; today itself is not expected")
    void futureEndDateIsExpected() {
        allowSave();

        assertThat(service.create(USER_ID, request(LocalDate.of(2023, 8, 1), LocalDate.of(2027, 5, 31))).expected()).isTrue();
        assertThat(service.create(USER_ID, request(LocalDate.of(2023, 8, 1), TODAY)).expected()).isFalse();
    }

    @Test
    @DisplayName("a start date in the future is refused; today is fine")
    void futureStartRefused() {
        assertThatThrownBy(() -> service.create(USER_ID, request(TODAY.plusDays(1), LocalDate.of(2030, 1, 1))))
                .isInstanceOfSatisfying(ValidationFailedException.class, e -> assertThat(e.getFieldErrors())
                        .extracting("field", "message")
                        .containsExactly(org.assertj.core.groups.Tuple.tuple("startDate", "Start date can't be in the future.")));
        verify(repository, never()).save(any());

        allowSave();
        assertThat(service.create(USER_ID, request(TODAY, LocalDate.of(2030, 1, 1))).startDate()).isEqualTo(TODAY);
    }

    @Test
    @DisplayName("an end date before the start date is refused; the same day is fine")
    void endBeforeStartRefused() {
        assertThatThrownBy(() -> service.create(USER_ID, request(LocalDate.of(2024, 6, 2), LocalDate.of(2024, 6, 1))))
                .isInstanceOfSatisfying(ValidationFailedException.class, e -> assertThat(e.getFieldErrors())
                        .extracting("message").containsExactly("End date can't be before the start date."));

        allowSave();
        assertThat(service.create(USER_ID, request(LocalDate.of(2024, 6, 1), LocalDate.of(2024, 6, 1))).endDate())
                .isEqualTo(LocalDate.of(2024, 6, 1));
    }

    @Test
    @DisplayName("a government ID number in any text field is refused (BR-20)")
    void governmentIdRefused() {
        EducationRequest withPan = new EducationRequest("College", "B.Tech", null, null, "ABCPE1234F",
                LocalDate.of(2023, 8, 1), LocalDate.of(2027, 5, 31));
        assertThatThrownBy(() -> service.create(USER_ID, withPan))
                .isInstanceOfSatisfying(ValidationFailedException.class, e -> assertThat(e.getFieldErrors())
                        .extracting("field").containsExactly("grade"));
    }

    @Test
    @DisplayName("the 51st entry is refused (BR-16)")
    void limitReached() {
        when(repository.countByUserId(USER_ID)).thenReturn(50L);
        assertThatThrownBy(() -> service.create(USER_ID, request(LocalDate.of(2023, 8, 1), LocalDate.of(2027, 5, 31))))
                .isInstanceOf(MyDetailsLimitReachedException.class)
                .hasMessage("You can keep up to 50 education entries. Delete one to add another.");
    }

    @Test
    @DisplayName("list: latest end date first, then latest start date, then newest added")
    void listOrder() {
        when(repository.findAllByUserId(USER_ID)).thenReturn(List.of(
                education(1, "SSC (10th)", LocalDate.of(2018, 6, 1), LocalDate.of(2019, 3, 31)),
                education(2, "B.Tech", LocalDate.of(2023, 8, 1), LocalDate.of(2027, 5, 31)),
                education(3, "HSC (12th)", LocalDate.of(2019, 6, 1), LocalDate.of(2021, 3, 31)),
                education(4, "Diploma", LocalDate.of(2020, 6, 1), LocalDate.of(2021, 3, 31))));

        List<EducationResponse> list = service.list(USER_ID);

        assertThat(list).extracting(EducationResponse::degree)
                .containsExactly("B.Tech", "Diploma", "HSC (12th)", "SSC (10th)");
        assertThat(list).extracting(EducationResponse::expected).containsExactly(true, false, false, false);
    }

    @Test
    @DisplayName("another user's entry is not found (404, not 403)")
    void otherUsersEntryNotFound() {
        when(repository.findByIdAndUserId(9L, USER_ID)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.update(USER_ID, 9L, request(LocalDate.of(2023, 8, 1), LocalDate.of(2027, 5, 31))))
                .isInstanceOf(ResourceNotFoundException.class).hasMessage("Education entry not found.");
        assertThatThrownBy(() -> service.delete(USER_ID, 9L)).isInstanceOf(ResourceNotFoundException.class);
    }
}
