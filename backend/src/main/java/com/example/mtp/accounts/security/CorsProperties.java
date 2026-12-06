package com.example.mtp.accounts.security;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

/**
 * @param allowedOrigins browser origins allowed to call {@code /api/**} directly, e.g. the Vite dev
 *                       server. Not needed when the dashboard is served by this application.
 */
@ConfigurationProperties("mtp.security.cors")
public record CorsProperties(List<String> allowedOrigins) {

    public CorsProperties {
        allowedOrigins = allowedOrigins == null ? List.of() : List.copyOf(allowedOrigins);
    }
}
