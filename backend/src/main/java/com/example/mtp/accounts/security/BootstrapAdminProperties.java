package com.example.mtp.accounts.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Administrator created on first start when no account with that name exists.
 *
 * @param password blank means a random password, written once to the log at WARN level
 */
@ConfigurationProperties("mtp.security.bootstrap-admin")
public record BootstrapAdminProperties(boolean enabled, String username, String displayName, String password) {

    public BootstrapAdminProperties {
        username = username == null || username.isBlank() ? "admin" : username.strip();
        displayName = displayName == null || displayName.isBlank() ? "Administrator" : displayName.strip();
    }

    public boolean hasPassword() {
        return password != null && !password.isBlank();
    }

    /** Keeps the password out of logs. */
    @Override
    public String toString() {
        return "BootstrapAdminProperties[enabled=" + enabled + ", username=" + username + "]";
    }
}
