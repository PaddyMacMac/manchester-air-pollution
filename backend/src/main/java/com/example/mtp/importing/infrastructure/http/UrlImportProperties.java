package com.example.mtp.importing.infrastructure.http;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.util.unit.DataSize;

import java.time.Duration;

/**
 * Limits for importing a CSV from a URL.
 *
 * @param allowPrivateHosts allow loopback and private-network addresses; keep false in production
 *                          so the server cannot be used to reach internal services
 */
@ConfigurationProperties("mtp.import.url")
public record UrlImportProperties(
        Duration connectTimeout,
        Duration readTimeout,
        DataSize maxSize,
        int maxRedirects,
        boolean allowPrivateHosts) {

    public UrlImportProperties {
        connectTimeout = connectTimeout == null ? Duration.ofSeconds(10) : connectTimeout;
        readTimeout = readTimeout == null ? Duration.ofSeconds(60) : readTimeout;
        maxSize = maxSize == null ? DataSize.ofMegabytes(20) : maxSize;
        if (maxRedirects < 0) {
            throw new IllegalArgumentException("mtp.import.url.max-redirects must not be negative");
        }
        if (maxSize.toBytes() > Integer.MAX_VALUE - 16) {
            throw new IllegalArgumentException("mtp.import.url.max-size must be below 2 GB");
        }
    }
}
