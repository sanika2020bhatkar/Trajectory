package com.trajectory.auth;

import com.trajectory.user.UserResponse;

public record LoginResponse(String accessToken, String tokenType, long expiresIn, UserResponse user) {
}