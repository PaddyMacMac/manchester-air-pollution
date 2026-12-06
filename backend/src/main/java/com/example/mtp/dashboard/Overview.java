package com.example.mtp.dashboard;

import com.example.mtp.airquality.BandLimits;
import com.example.mtp.airquality.HealthGuide;
import com.example.mtp.airquality.Metric;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Objects;

/** Headline numbers for the dashboard's KPI cards. */
public record Overview(
        long readingCount,
        int sensorCount,
        Instant firstReading,
        Instant lastReading,
        long flaggedReadings,
        MetricStatistics statistics) {

    public Overview withStatistics(MetricStatistics replacement) {
        return new Overview(readingCount, sensorCount, firstReading, lastReading, flaggedReadings, replacement);
    }

    /**
     * Summary of one metric over the filtered readings. Values are null when there are no samples.
     *
     * @param zeroFilledSamples samples that were zero-filled during cleaning
     * @param peak              the highest value and where and when it occurred
     * @param bands             samples per health band, or null when the chosen guide does not grade the metric
     */
    public record MetricStatistics(
            Metric metric,
            BigDecimal average,
            BigDecimal minimum,
            BigDecimal maximum,
            long samples,
            long zeroFilledSamples,
            Peak peak,
            BandSummary bands) {

        public MetricStatistics withBands(BandSummary counted) {
            return new MetricStatistics(metric, average, minimum, maximum, samples, zeroFilledSamples, peak, counted);
        }
    }

    public record Peak(String sensorId, String locationName, Instant timestamp, BigDecimal value) {
    }

    /** How many samples fell in each band of {@code guide}, using {@code limits}. */
    public record BandSummary(HealthGuide guide, BandLimits limits, long safe, long warning, long high) {

        public BandSummary {
            Objects.requireNonNull(guide, "guide");
            Objects.requireNonNull(limits, "limits");
            if (safe < 0 || warning < 0 || high < 0) {
                throw new IllegalArgumentException("Band counts cannot be negative.");
            }
        }

        public long total() {
            return safe + warning + high;
        }
    }
}
