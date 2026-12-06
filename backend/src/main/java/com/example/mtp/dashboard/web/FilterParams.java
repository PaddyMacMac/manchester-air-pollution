package com.example.mtp.dashboard.web;

import com.example.mtp.dashboard.ReadingFilter;

import java.time.Instant;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Query parameters shared by the dashboard endpoints, bound by Spring MVC's constructor binding:
 * {@code ?from=2026-12-02T06:00:00Z&to=...&sensorIds=MCR-001&sensorIds=MCR-002&includeFlagged=false}.
 * Missing flags default to {@code true}.
 */
public record FilterParams(
        Instant from,
        Instant to,
        List<String> sensorIds,
        Boolean includeFlagged,
        Boolean includeZeroFilled) {

    public ReadingFilter toFilter() {
        return new ReadingFilter(from, to, cleanSensorIds(),
                !Boolean.FALSE.equals(includeFlagged),
                !Boolean.FALSE.equals(includeZeroFilled));
    }

    private Set<String> cleanSensorIds() {
        if (sensorIds == null) {
            return Set.of();
        }
        return sensorIds.stream()
                .filter(Objects::nonNull)
                .map(String::strip)
                .filter(id -> !id.isEmpty())
                .collect(Collectors.toUnmodifiableSet());
    }
}
