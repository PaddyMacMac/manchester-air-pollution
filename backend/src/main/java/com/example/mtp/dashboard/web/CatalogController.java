package com.example.mtp.dashboard.web;

import com.example.mtp.airquality.HealthGuide;
import com.example.mtp.airquality.Metric;
import com.example.mtp.dashboard.web.CatalogDtos.HealthGuideView;
import com.example.mtp.dashboard.web.CatalogDtos.MetricView;
import com.example.mtp.dashboard.DashboardUseCase;
import com.example.mtp.dashboard.SensorSummary;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Arrays;
import java.util.List;

/** What can be filtered on: the variables, the sensors (locations) and the health guides. */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
class CatalogController {

    private static final List<MetricView> METRICS = Arrays.stream(Metric.values()).map(MetricView::of).toList();
    private static final List<HealthGuideView> GUIDES =
            Arrays.stream(HealthGuide.values()).map(HealthGuideView::of).toList();

    private final DashboardUseCase dashboard;

    @GetMapping("/metrics")
    List<MetricView> metrics() {
        return METRICS;
    }

    @GetMapping("/health-guides")
    List<HealthGuideView> healthGuides() {
        return GUIDES;
    }

    @GetMapping("/sensors")
    List<SensorSummary> sensors() {
        return dashboard.sensors();
    }
}
