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

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class QuickDetailServiceTest {

    private static final Long USER_ID = 1L;

    @Mock
    private QuickDetailRepository repository;

    @Mock
    private UserRepository userRepository;

    private final User sanika = new User("Sanika Bhatkar", "sanika@example.com", "hashed-password");

    private QuickDetailService service;

    @BeforeEach
    void setUp() {
        service = new QuickDetailService(repository, userRepository);
    }

    private static QuickDetail detail(long id, String label, String value, int position) {
        QuickDetail detail = new QuickDetail(null, label, value, position);
        ReflectionTestUtils.setField(detail, "id", id);
        return detail;
    }

    @Test
    @DisplayName("a new quick detail is trimmed and goes to the end")
    void createAddsAtTheEnd() {
        when(repository.countByUserId(USER_ID)).thenReturn(3L);
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));
        when(repository.save(any())).thenAnswer(call -> {
            QuickDetail saved = call.getArgument(0);
            ReflectionTestUtils.setField(saved, "id", 9L);
            return saved;
        });

        QuickDetailResponse created = service.create(USER_ID, new QuickDetailRequest("  LinkedIn ", " https://linkedin.com/in/s  "));

        assertThat(created).isEqualTo(new QuickDetailResponse(9L, "LinkedIn", "https://linkedin.com/in/s", 3));
    }

    @Test
    @DisplayName("the 51st quick detail is refused (BR-16)")
    void limit() {
        when(repository.countByUserId(USER_ID)).thenReturn(50L);

        assertThatThrownBy(() -> service.create(USER_ID, new QuickDetailRequest("GitHub", "https://github.com/s")))
                .isInstanceOf(MyDetailsLimitReachedException.class)
                .hasMessage("You can keep up to 50 quick details. Delete one to add another.");
        verify(repository, never()).save(any());
    }

    @Test
    @DisplayName("a password label and an Aadhaar value are both reported, and nothing is saved (BR-20)")
    void sensitiveDataRefused() {
        assertThatThrownBy(() -> service.create(USER_ID, new QuickDetailRequest("Password", "2345 6789 0124")))
                .isInstanceOfSatisfying(ValidationFailedException.class, error -> assertThat(error.getFieldErrors())
                        .extracting(e -> e.field() + ": " + e.message())
                        .containsExactly("label: " + SensitiveDataGuard.LABEL_MESSAGE,
                                "value: " + SensitiveDataGuard.AADHAAR_MESSAGE));
        verify(repository, never()).save(any());
    }

    @Test
    @DisplayName("editing changes the label and value but keeps the position")
    void update() {
        QuickDetail phone = detail(4L, "Phone", "98765 43210", 1);
        when(repository.findByIdAndUserId(4L, USER_ID)).thenReturn(Optional.of(phone));

        QuickDetailResponse updated = service.update(USER_ID, 4L, new QuickDetailRequest("Mobile", "+91 98765 43210"));

        assertThat(updated).isEqualTo(new QuickDetailResponse(4L, "Mobile", "+91 98765 43210", 1));
    }

    @Test
    @DisplayName("editing someone else's quick detail looks like a missing one (BR-01)")
    void updateOtherUsers() {
        when(repository.findByIdAndUserId(4L, USER_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.update(USER_ID, 4L, new QuickDetailRequest("A", "B")))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    @DisplayName("deleting closes the gap: positions stay 0, 1, 2")
    void deleteRenumbers() {
        QuickDetail a = detail(1L, "A", "a", 0);
        QuickDetail b = detail(2L, "B", "b", 1);
        QuickDetail c = detail(3L, "C", "c", 2);
        when(repository.findByIdAndUserId(2L, USER_ID)).thenReturn(Optional.of(b));
        when(repository.findAllByUserIdOrderByPositionAscIdAsc(USER_ID)).thenReturn(new ArrayList<>(List.of(a, b, c)));

        service.delete(USER_ID, 2L);

        verify(repository).delete(b);
        assertThat(a.getPosition()).isZero();
        assertThat(c.getPosition()).isEqualTo(1);
    }

    @Test
    @DisplayName("reorder saves the new positions")
    void reorder() {
        QuickDetail a = detail(1L, "A", "a", 0);
        QuickDetail b = detail(2L, "B", "b", 1);
        QuickDetail c = detail(3L, "C", "c", 2);
        when(repository.findAllByUserIdOrderByPositionAscIdAsc(USER_ID)).thenReturn(List.of(a, b, c));

        List<QuickDetailResponse> result = service.reorder(USER_ID, new QuickDetailOrderRequest(List.of(3L, 1L, 2L)));

        assertThat(result).extracting(QuickDetailResponse::label).containsExactly("C", "A", "B");
        assertThat(List.of(a.getPosition(), b.getPosition(), c.getPosition())).containsExactly(1, 2, 0);
    }

    @Test
    @DisplayName("reorder refuses a list that misses, repeats or adds an ID")
    void reorderRefusesBadLists() {
        QuickDetail a = detail(1L, "A", "a", 0);
        QuickDetail b = detail(2L, "B", "b", 1);
        when(repository.findAllByUserIdOrderByPositionAscIdAsc(USER_ID)).thenReturn(List.of(a, b));

        for (List<Long> ids : List.of(List.of(1L), List.of(1L, 1L), List.of(1L, 99L), List.of(1L, 2L, 99L))) {
            assertThatThrownBy(() -> service.reorder(USER_ID, new QuickDetailOrderRequest(ids)))
                    .as("ids %s", ids)
                    .isInstanceOf(ValidationFailedException.class);
        }
        assertThat(List.of(a.getPosition(), b.getPosition())).containsExactly(0, 1);
    }
}
