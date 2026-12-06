/**
 * Importing: turns AQMesh and VivaCity CSV files (uploaded or fetched from a URL) into validated
 * readings, stores them and keeps the import history.
 *
 * <p>API (this package): {@link com.example.mtp.importing.ImportReadingsUseCase},
 * {@link com.example.mtp.importing.ImportHistoryUseCase} and their commands and results.
 * Internals: {@code domain} (CSV row rules), {@code application} (services and ports),
 * {@code infrastructure} (CSV reader, guarded URL fetcher, JDBC repository), {@code web},
 * {@code seed} (sample data) and {@code config}.
 */
@ApplicationModule(displayName = "Importing", allowedDependencies = {"airquality", "shared", "shared :: jdbc"})
package com.example.mtp.importing;

import org.springframework.modulith.ApplicationModule;
