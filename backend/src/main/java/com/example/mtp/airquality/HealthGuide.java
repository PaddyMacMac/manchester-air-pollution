package com.example.mtp.airquality;

import java.util.Collections;
import java.util.EnumMap;
import java.util.Map;
import java.util.Optional;

/**
 * Published health guides that readings can be graded against. Each guide sets {@link BandLimits}
 * for the pollutants it covers; the other variables (weather, traffic, sensor health, NO, NOx and
 * CO2) have no health-based limits and are never graded.
 *
 * <p>The guides define their figures for averaging periods (1, 8 or 24 hours). The dashboard grades
 * single readings and interval averages against them, so its levels are indicative.
 */
public enum HealthGuide {

    /**
     * WHO global air quality guidelines (2021), short-term levels. Safe: at or below the guideline
     * level. Warning: above it, up to the interim target nearest to it. High: above that target.
     */
    WHO_2021(
            "WHO 2021 guidelines",
            "Safe up to the WHO short-term guideline level, high above the interim target nearest to it.",
            "https://www.who.int/publications/i/item/9789240034228",
            Map.of(
                    Metric.PM2_5, new BandLimits(15, 25, "24-hour mean"),
                    Metric.PM10, new BandLimits(45, 50, "24-hour mean"),
                    Metric.NO2, new BandLimits(25, 50, "24-hour mean"),
                    Metric.O3, new BandLimits(100, 120, "8-hour mean"),
                    Metric.CO, new BandLimits(4, 7, "24-hour mean"))),

    /**
     * UK Daily Air Quality Index. Safe: Low (index 1–3). Warning: Moderate (4–6). High: High or
     * Very high (7–10).
     */
    UK_DAQI(
            "UK Daily Air Quality Index",
            "Safe is the DAQI Low band, warning is Moderate, high is High or Very high.",
            "https://www.gov.uk/government/publications/health-effects-of-air-pollution/pollutant-concentrations-for-the-daily-air-quality-index-daqi",
            Map.of(
                    Metric.PM2_5, new BandLimits(35, 53, "24-hour mean"),
                    Metric.PM10, new BandLimits(50, 75, "24-hour mean"),
                    Metric.NO2, new BandLimits(200, 400, "1-hour mean"),
                    Metric.O3, new BandLimits(100, 160, "8-hour running mean")));

    private final String label;
    private final String description;
    private final String sourceUrl;
    private final Map<Metric, BandLimits> limits;

    HealthGuide(String label, String description, String sourceUrl, Map<Metric, BandLimits> limits) {
        this.label = label;
        this.description = description;
        this.sourceUrl = sourceUrl;
        this.limits = Collections.unmodifiableMap(new EnumMap<>(limits));
    }

    public String label() {
        return label;
    }

    public String description() {
        return description;
    }

    public String sourceUrl() {
        return sourceUrl;
    }

    /** Every graded metric, in {@link Metric} order. */
    public Map<Metric, BandLimits> limits() {
        return limits;
    }

    public Optional<BandLimits> limitsFor(Metric metric) {
        return Optional.ofNullable(limits.get(metric));
    }

    /** Accepts the constant name in any case, e.g. {@code who_2021} or {@code uk-daqi}. */
    public static Optional<HealthGuide> fromCode(String code) {
        return Codes.lookup(HealthGuide.class, code);
    }
}
