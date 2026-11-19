package com.trajectory.user;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ChangePasswordRequest(

        @NotBlank(message = "Current password is required.")
        String currentPassword,

        @NotBlank(message = "New password is required.")
        @Size(min = 8, max = 72, message = "New password must be 8 to 72 characters.")
        @Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).*$",
                message = "New password must contain at least one letter and one number.")
        String newPassword,

        @NotBlank(message = "Please confirm your new password.")
        String confirmNewPassword
) {

    @AssertTrue(message = "New passwords do not match.")
    public boolean isNewPasswordsMatch() {
        return newPassword == null || newPassword.equals(confirmNewPassword);
    }

    @AssertTrue(message = "New password must be different from the current password.")
    public boolean isNewPasswordDifferent() {
        return newPassword == null || !newPassword.equals(currentPassword);
    }
}