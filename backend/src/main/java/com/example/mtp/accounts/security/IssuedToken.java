package com.example.mtp.accounts.security;

import java.time.Instant;

/** A signed access token and when it stops being accepted. */
public record IssuedToken(String value, Instant expiresAt) {

    /** Keeps the token out of logs. */
    @Override
    public String toString() {
        return "IssuedToken[expiresAt=" + expiresAt + "]";
    }
}
