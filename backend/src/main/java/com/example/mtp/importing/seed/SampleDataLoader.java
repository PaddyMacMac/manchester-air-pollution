package com.example.mtp.importing.seed;

import com.example.mtp.importing.ImportCommand;
import com.example.mtp.importing.ImportHistoryUseCase;
import com.example.mtp.importing.ImportReadingsUseCase;
import com.example.mtp.importing.ImportResult;
import com.example.mtp.importing.ImportSource;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.util.Objects;

/**
 * Loads the sample month (ten Manchester locations) into an empty database, through the same import
 * use case the dashboard uses. With {@code mtp.sample-data.ends-today} the month is first moved so
 * that it ends on the day it is loaded.
 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(prefix = "mtp.sample-data", name = "enabled", havingValue = "true")
class SampleDataLoader implements ApplicationRunner {

    static final String SYSTEM_USER = "system";

    private final SampleDataProperties properties;
    private final ImportHistoryUseCase importHistory;
    private final ImportReadingsUseCase importReadings;
    private final Clock clock;

    @Override
    public void run(ApplicationArguments args) throws IOException {
        if (importHistory.hasReadings()) {
            log.info("Sample data not loaded: the database already holds readings.");
            return;
        }
        var resource = Objects.requireNonNull(properties.location(), "mtp.sample-data.location must be set");
        var name = Objects.requireNonNullElse(resource.getFilename(), "sample-data.csv");
        var content = resource.getContentAsString(StandardCharsets.UTF_8);
        if (properties.endsToday()) {
            content = SampleDates.endingBy(content, clock.instant());
        }
        var source = new ImportSource.UploadedFile(name, content);

        switch (importReadings.importCsv(new ImportCommand(source, SYSTEM_USER))) {
            case ImportResult.Completed(var report) -> log.info("Loaded sample data from {}: {} readings from {} sensors.",
                    report.sourceName(), report.rowsInserted(), report.sensorIds().size());
            case ImportResult.Failed(var failure) -> log.warn("Could not load sample data from {}: {}",
                    failure.sourceName(), failure.reason());
        }
    }
}
