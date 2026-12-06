package com.example.mtp.importing.seed;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.regex.Pattern;

/**
 * Moves the sample month's timestamps by whole days, so that its newest reading falls in the 24 hours
 * before now and the dashboard shows recent data whenever the sample is loaded. Times of day stay as
 * they are, so the rush hours and the daily rhythm keep their place.
 */
final class SampleDates {

    /** An instant in UTC as the sample CSV writes it, e.g. 2026-11-03T00:02:02Z. */
    private static final Pattern INSTANT = Pattern.compile("\\b\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}Z\\b");

    private SampleDates() {
    }

    static String endingBy(String csv, Instant now) {
        Instant latest = null;
        var matcher = INSTANT.matcher(csv);
        while (matcher.find()) {
            var instant = Instant.parse(matcher.group());
            if (latest == null || instant.isAfter(latest)) {
                latest = instant;
            }
        }
        if (latest == null) {
            return csv;
        }
        long days = Math.floorDiv(Duration.between(latest, now).toMillis(), Duration.ofDays(1).toMillis());
        if (days == 0) {
            return csv;
        }
        return INSTANT.matcher(csv).replaceAll(match -> Instant.parse(match.group()).plus(days, ChronoUnit.DAYS).toString());
    }
}
