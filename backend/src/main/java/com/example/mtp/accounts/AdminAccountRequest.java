package com.example.mtp.accounts;

import java.util.Objects;

/** Credentials for the administrator created on first start. */
public record AdminAccountRequest(String username, String displayName, String rawPassword) {

    /** Short enough for the sample account's password, "demo"; use a long one on a public server. */
    public static final int MIN_PASSWORD_LENGTH = 4;

    public AdminAccountRequest {
        Objects.requireNonNull(username, "username");
        Objects.requireNonNull(displayName, "displayName");
        Objects.requireNonNull(rawPassword, "rawPassword");
        if (rawPassword.length() < MIN_PASSWORD_LENGTH) {
            throw new IllegalArgumentException(
                    "the admin password must be at least " + MIN_PASSWORD_LENGTH + " characters long");
        }
    }

    /** Keeps the password out of logs. */
    @Override
    public String toString() {
        return "AdminAccountRequest[username=" + username + ", displayName=" + displayName + "]";
    }
}
