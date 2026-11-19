package com.trajectory.user;

import com.trajectory.common.exception.InvalidCurrentPasswordException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    private static final Long USER_ID = 1L;

    @Mock
    private UserRepository userRepository;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    private UserService userService;
    private User sanika;

    @BeforeEach
    void setUp() {
        userService = new UserService(userRepository, passwordEncoder);
        sanika = new User("Sanika Bhatkar", "sanika@example.com", passwordEncoder.encode("OldPass123"));
        when(userRepository.findById(USER_ID)).thenReturn(Optional.of(sanika));
    }

    @Test
    @DisplayName("updateProfile: trims and saves the new full name")
    void updateProfileChangesName() {
        UserResponse result = userService.updateProfile(USER_ID, new UpdateProfileRequest("  Sanika S. Bhatkar "));

        assertThat(result.fullName()).isEqualTo("Sanika S. Bhatkar");
        assertThat(sanika.getFullName()).isEqualTo("Sanika S. Bhatkar");
    }

    @Test
    @DisplayName("changePassword: with the right current password, the new password works")
    void changePasswordWithCorrectCurrentPassword() {
        userService.changePassword(USER_ID, new ChangePasswordRequest("OldPass123", "NewPass456", "NewPass456"));

        assertThat(passwordEncoder.matches("NewPass456", sanika.getPasswordHash())).isTrue();
        assertThat(passwordEncoder.matches("OldPass123", sanika.getPasswordHash())).isFalse();
    }

    @Test
    @DisplayName("changePassword: a wrong current password is rejected and nothing changes")
    void changePasswordWithWrongCurrentPassword() {
        String hashBefore = sanika.getPasswordHash();

        assertThatThrownBy(() -> userService.changePassword(USER_ID,
                new ChangePasswordRequest("WrongPass1", "NewPass456", "NewPass456")))
                .isInstanceOf(InvalidCurrentPasswordException.class)
                .hasMessage("Current password is incorrect.");

        assertThat(sanika.getPasswordHash()).isEqualTo(hashBefore);
    }
}