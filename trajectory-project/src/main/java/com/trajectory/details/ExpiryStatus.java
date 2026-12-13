package com.trajectory.details;

/** Where a certification is in its life (BR-18). A certification without an expiry date has none. */
public enum ExpiryStatus {
    ACTIVE,
    EXPIRES_SOON,
    EXPIRED
}
