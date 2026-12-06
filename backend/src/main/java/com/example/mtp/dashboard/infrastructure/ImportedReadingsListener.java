package com.example.mtp.dashboard.infrastructure;

import com.example.mtp.dashboard.application.SensorCatalogue;
import com.example.mtp.importing.ReadingsImported;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;

/**
 * Listens to the importing module: new readings change the sensor list (counts, first and last
 * reading), so the cached catalogue is dropped. The only code dependency on importing is this
 * event, which is part of that module's API.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class ImportedReadingsListener {

    private final SensorCatalogue catalogue;

    @EventListener
    void on(ReadingsImported event) {
        log.debug("Import {} stored {} readings; refreshing the sensor catalogue", event.importId(), event.rowsInserted());
        catalogue.invalidate();
    }
}
