package com.example.mtp.importing.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * @param maxReportedErrors how many rejected lines an import response lists (the count is always complete)
 */
@ConfigurationProperties("mtp.import")
public record ImportProperties(int maxReportedErrors) {

    private static final int DEFAULT_MAX_REPORTED_ERRORS = 200;

    public ImportProperties {
        maxReportedErrors = maxReportedErrors <= 0 ? DEFAULT_MAX_REPORTED_ERRORS : maxReportedErrors;
    }
}
