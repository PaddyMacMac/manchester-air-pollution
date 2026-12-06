package com.example.mtp.dashboard.web;

import com.example.mtp.airquality.Codes;
import com.example.mtp.airquality.HealthBand;
import com.example.mtp.airquality.HealthGuide;
import com.example.mtp.airquality.Metric;
import com.example.mtp.dashboard.TimeBucket;
import org.springframework.core.convert.converter.Converter;
import org.springframework.stereotype.Component;

import java.util.Arrays;
import java.util.stream.Collectors;

/**
 * Lenient request-parameter conversion ({@code NOx}, {@code no2}, {@code pm2.5}, {@code hour},
 * {@code uk-daqi}).
 * Spring Boot registers {@link Converter} beans with Spring MVC automatically.
 */
final class CodeConverters {

    private CodeConverters() {
    }

    @Component
    static final class MetricConverter implements Converter<String, Metric> {

        @Override
        public Metric convert(String source) {
            return Metric.fromCode(source).orElseThrow(() -> new IllegalArgumentException(
                    "Unknown variable '" + source + "'. Use one of " + codes(Metric.values()) + "."));
        }
    }

    @Component
    static final class TimeBucketConverter implements Converter<String, TimeBucket> {

        @Override
        public TimeBucket convert(String source) {
            return TimeBucket.fromCode(source).orElseThrow(() -> new IllegalArgumentException(
                    "Unknown interval '" + source + "'. Use one of " + codes(TimeBucket.values()) + "."));
        }
    }

    @Component
    static final class HealthGuideConverter implements Converter<String, HealthGuide> {

        @Override
        public HealthGuide convert(String source) {
            return HealthGuide.fromCode(source).orElseThrow(() -> new IllegalArgumentException(
                    "Unknown health guide '" + source + "'. Use one of " + codes(HealthGuide.values()) + "."));
        }
    }

    @Component
    static final class HealthBandConverter implements Converter<String, HealthBand> {

        @Override
        public HealthBand convert(String source) {
            return Codes.lookup(HealthBand.class, source).orElseThrow(() -> new IllegalArgumentException(
                    "Unknown health level '" + source + "'. Use one of " + codes(HealthBand.values()) + "."));
        }
    }

    private static String codes(Enum<?>[] values) {
        return Arrays.stream(values).map(Enum::name).collect(Collectors.joining(", "));
    }
}
