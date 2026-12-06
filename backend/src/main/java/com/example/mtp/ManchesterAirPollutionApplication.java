package com.example.mtp;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;

/**
 * Entry point of manchester_air_pollution, a Spring Modulith application. Each direct sub-package is an
 * application module with its own API (the module's base package) and internals (its sub-packages):
 * <ul>
 *   <li>{@code airquality} – the shared model of sensors, readings, metrics and health guides</li>
 *   <li>{@code importing} – CSV import from uploads and URLs, and the import history</li>
 *   <li>{@code dashboard} – the read side: catalogue, statistics, series and the readings table</li>
 *   <li>{@code accounts} – user accounts, sign-in and JWT security</li>
 *   <li>{@code shared} – small cross-cutting pieces (HTTP 400 handling, JDBC value conversions)</li>
 * </ul>
 * The module boundaries are verified by {@code ModularityTests}.
 */
@SpringBootApplication
@ConfigurationPropertiesScan
public class ManchesterAirPollutionApplication {

    public static void main(String[] args) {
        SpringApplication.run(ManchesterAirPollutionApplication.class, args);
    }
}
