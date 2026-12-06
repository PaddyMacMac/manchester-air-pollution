package com.example.mtp.accounts;

import java.util.Objects;
import java.util.regex.Pattern;

/** A dashboard user. The password is stored only as a hash. */
public record UserAccount(String username, String passwordHash, String displayName, Role role, boolean enabled) {

    private static final Pattern USERNAME = Pattern.compile("[A-Za-z0-9._-]{3,50}");

    public UserAccount {
        Objects.requireNonNull(username, "username");
        Objects.requireNonNull(passwordHash, "passwordHash");
        Objects.requireNonNull(displayName, "displayName");
        Objects.requireNonNull(role, "role");
        if (!USERNAME.matcher(username).matches()) {
            throw new IllegalArgumentException(
                    "username must be 3-50 letters, digits, dots, hyphens or underscores but was '" + username + "'");
        }
    }

    /** Keeps the password hash out of logs. */
    @Override
    public String toString() {
        return "UserAccount[username=" + username + ", role=" + role + ", enabled=" + enabled + "]";
    }
}
