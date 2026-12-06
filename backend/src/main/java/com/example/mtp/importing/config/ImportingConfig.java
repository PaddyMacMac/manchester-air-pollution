package com.example.mtp.importing.config;

import com.example.mtp.importing.ImportHistoryUseCase;
import com.example.mtp.importing.ImportReadingsUseCase;
import com.example.mtp.importing.application.CsvTableReader;
import com.example.mtp.importing.application.ImportBatchRepository;
import com.example.mtp.importing.application.ImportEvents;
import com.example.mtp.importing.application.ImportHistoryQueries;
import com.example.mtp.importing.application.ImportHistoryService;
import com.example.mtp.importing.application.ImportReadingsService;
import com.example.mtp.importing.application.RemoteCsvFetcher;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Clock;
import java.util.UUID;

/**
 * Wires the importing module's framework-free use cases to its Spring-managed adapters. The services
 * stay plain Java, so their tests use small in-memory fakes.
 */
@Configuration(proxyBeanMethods = false)
class ImportingConfig {

    @Bean
    ImportReadingsUseCase importReadingsUseCase(CsvTableReader csvTableReader,
                                                RemoteCsvFetcher remoteCsvFetcher,
                                                ImportBatchRepository importBatchRepository,
                                                ImportEvents importEvents,
                                                Clock clock,
                                                ImportProperties properties) {
        return new ImportReadingsService(csvTableReader, remoteCsvFetcher, importBatchRepository, importEvents, clock,
                UUID::randomUUID, properties.maxReportedErrors());
    }

    @Bean
    ImportHistoryUseCase importHistoryUseCase(ImportHistoryQueries importHistoryQueries) {
        return new ImportHistoryService(importHistoryQueries);
    }
}
