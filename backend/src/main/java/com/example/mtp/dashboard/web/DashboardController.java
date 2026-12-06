package com.example.mtp.dashboard.web;

import com.example.mtp.airquality.HealthBand;
import com.example.mtp.airquality.HealthGuide;
import com.example.mtp.airquality.Metric;
import com.example.mtp.dashboard.Correlation;
import com.example.mtp.dashboard.DashboardUseCase;
import com.example.mtp.dashboard.HourlyProfilePoint;
import com.example.mtp.dashboard.LevelChoice;
import com.example.mtp.dashboard.LocationStatistics;
import com.example.mtp.dashboard.Overview;
import com.example.mtp.dashboard.PageRequest;
import com.example.mtp.dashboard.PageResult;
import com.example.mtp.dashboard.ReadingRow;
import com.example.mtp.dashboard.SensorSeries;
import com.example.mtp.dashboard.TimeBucket;
import com.example.mtp.shared.InvalidRequestException;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Chart data. Every endpoint takes the {@link FilterParams} (dates, sensors, quality flags) and
 * most take a {@code metric} such as {@code NO2}, {@code PM2_5} or {@code VEHICLE_COUNT}. The
 * overview also takes the health {@code guide} its samples are counted against.
 */
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
class DashboardController {

    private final DashboardUseCase dashboard;

    @GetMapping("/dashboard/overview")
    Overview overview(FilterParams filter,
                      @RequestParam(defaultValue = "NO2") Metric metric,
                      @RequestParam(defaultValue = "WHO_2021") HealthGuide guide) {
        return dashboard.overview(filter.toFilter(), metric, guide);
    }

    @GetMapping("/dashboard/time-series")
    List<SensorSeries> timeSeries(FilterParams filter,
                                  @RequestParam(defaultValue = "NO2") Metric metric,
                                  @RequestParam(defaultValue = "RAW") TimeBucket bucket) {
        return dashboard.timeSeries(filter.toFilter(), metric, bucket);
    }

    @GetMapping("/dashboard/locations")
    List<LocationStatistics> locations(FilterParams filter, @RequestParam(defaultValue = "NO2") Metric metric) {
        return dashboard.locations(filter.toFilter(), metric);
    }

    @GetMapping("/dashboard/hourly-profile")
    List<HourlyProfilePoint> hourlyProfile(FilterParams filter, @RequestParam(defaultValue = "NO2") Metric metric) {
        return dashboard.hourlyProfile(filter.toFilter(), metric);
    }

    @GetMapping("/dashboard/correlation")
    Correlation correlation(FilterParams filter,
                            @RequestParam(defaultValue = "VEHICLE_COUNT") Metric x,
                            @RequestParam(defaultValue = "NO2") Metric y) {
        return dashboard.correlation(filter.toFilter(), x, y);
    }

    /**
     * One page of readings, newest first. With {@code level}, only the readings where {@code metric}
     * is at that health level under {@code guide}.
     */
    @GetMapping("/readings")
    PageResult<ReadingRow> readings(FilterParams filter,
                                    @RequestParam(defaultValue = "0") int page,
                                    @RequestParam(defaultValue = "25") int size,
                                    @RequestParam(required = false) Metric metric,
                                    @RequestParam(defaultValue = "WHO_2021") HealthGuide guide,
                                    @RequestParam(required = false) HealthBand level) {
        return dashboard.readings(filter.toFilter(), levelChoice(metric, guide, level), new PageRequest(page, size));
    }

    /** No level means every reading; a level needs the variable it is about. */
    static LevelChoice levelChoice(Metric metric, HealthGuide guide, HealthBand level) {
        if (level == null) {
            return LevelChoice.ANY;
        }
        if (metric == null) {
            throw new InvalidRequestException("Choose the variable whose level to filter by (metric=...).");
        }
        return new LevelChoice.AtLevel(metric, guide, level);
    }
}
