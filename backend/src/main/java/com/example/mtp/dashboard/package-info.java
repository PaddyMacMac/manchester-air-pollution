/**
 * Dashboard: the read side. The catalogue of sensors, metrics and health guides, the overview,
 * time series, location statistics, hourly profile, correlation and the paged readings table.
 *
 * <p>API (this package): {@link com.example.mtp.dashboard.DashboardUseCase} and its read models.
 * Internals: {@code application}, {@code infrastructure} (SQL), {@code web} and {@code config}.
 * It reads the tables the importing module writes, and listens to its
 * {@link com.example.mtp.importing.ReadingsImported} event to refresh the cached sensor catalogue.
 */
@ApplicationModule(displayName = "Dashboard", allowedDependencies = {"airquality", "importing", "shared", "shared :: jdbc"})
package com.example.mtp.dashboard;

import org.springframework.modulith.ApplicationModule;
