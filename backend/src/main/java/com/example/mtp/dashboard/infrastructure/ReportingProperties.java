package com.example.mtp.dashboard.infrastructure;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.ZoneId;

/**
 * @param zone IANA time zone used for day/week buckets and the hour-of-day profile, e.g. Europe/London
 */
@ConfigurationProperties("mtp.reporting")
public record ReportingProperties(String zone) {

    private static final String DEFAULT_ZONE = "Europe/London";

    public ReportingProperties {
        zone = ZoneId.of(zone == null || zone.isBlank() ? DEFAULT_ZONE : zone).getId();
    }
}
