package com.example.mtp.dashboard.config;

import com.example.mtp.dashboard.DashboardUseCase;
import com.example.mtp.dashboard.application.DashboardQueries;
import com.example.mtp.dashboard.application.DashboardService;
import com.example.mtp.dashboard.application.SensorCatalogue;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** Wires the dashboard module's framework-free use case to its JDBC queries and sensor catalogue. */
@Configuration(proxyBeanMethods = false)
class DashboardConfig {

    @Bean
    SensorCatalogue sensorCatalogue(DashboardQueries dashboardQueries) {
        return new SensorCatalogue(dashboardQueries::sensors);
    }

    @Bean
    DashboardUseCase dashboardUseCase(DashboardQueries dashboardQueries, SensorCatalogue sensorCatalogue) {
        return new DashboardService(dashboardQueries, sensorCatalogue);
    }
}
