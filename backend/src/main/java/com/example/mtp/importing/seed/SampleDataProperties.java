package com.example.mtp.importing.seed;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.core.io.Resource;

/**
 * @param enabled  import {@code location} on start-up when the database holds no readings yet
 * @param location CSV to import, e.g. {@code classpath:sample-data/...csv} or {@code file:/data/export.csv}
 * @param endsToday move the readings by whole days so the newest is from the last 24 hours (for the
 *                  bundled sample month; turn it off for real data)
 */
@ConfigurationProperties("mtp.sample-data")
public record SampleDataProperties(boolean enabled, Resource location, boolean endsToday) {
}
