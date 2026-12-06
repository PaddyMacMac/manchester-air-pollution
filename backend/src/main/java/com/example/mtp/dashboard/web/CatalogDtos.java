package com.example.mtp.dashboard.web;

import com.example.mtp.airquality.HealthGuide;
import com.example.mtp.airquality.Metric;

import java.util.List;

/** Catalogue response bodies; they exist only at the HTTP boundary. */
final class CatalogDtos {

    private CatalogDtos() {
    }

    /**
     * A health guide and the limits it sets per graded variable. Values up to {@code safeUpTo} are
     * safe, up to {@code warningUpTo} a warning, and higher values are high.
     */
    record HealthGuideView(String code, String label, String description, String sourceUrl, List<BandView> bands) {

        static HealthGuideView of(HealthGuide guide) {
            var bands = guide.limits().entrySet().stream()
                    .map(entry -> new BandView(entry.getKey().name(), entry.getValue().safeUpTo(),
                            entry.getValue().warningUpTo(), entry.getValue().averaging()))
                    .toList();
            return new HealthGuideView(guide.name(), guide.label(), guide.description(), guide.sourceUrl(), bands);
        }
    }

    record BandView(String metric, double safeUpTo, double warningUpTo, String averaging) {
    }

    /** Entry of the variable picker. {@code code} is what the dashboard endpoints accept. */
    record MetricView(String code, String label, String unit, String category) {

        static MetricView of(Metric metric) {
            return new MetricView(metric.name(), metric.label(), metric.unit(), metric.category().name());
        }
    }
}
