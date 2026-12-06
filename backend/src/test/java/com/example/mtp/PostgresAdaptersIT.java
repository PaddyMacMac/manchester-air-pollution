package com.example.mtp;

import com.example.mtp.accounts.Role;
import com.example.mtp.accounts.UserAccount;
import com.example.mtp.accounts.infrastructure.JdbcUserAccountRepository;
import com.example.mtp.airquality.HealthBand;
import com.example.mtp.airquality.HealthGuide;
import com.example.mtp.airquality.Metric;
import com.example.mtp.dashboard.ReadingFilter;
import com.example.mtp.dashboard.ValueFilter;
import com.example.mtp.dashboard.infrastructure.JdbcDashboardQueries;
import com.example.mtp.dashboard.infrastructure.ReportingProperties;
import com.example.mtp.importing.ImportCommand;
import com.example.mtp.importing.ImportReport;
import com.example.mtp.importing.ImportResult;
import com.example.mtp.importing.ImportSource;
import com.example.mtp.importing.ImportStatus;
import com.example.mtp.importing.application.ImportReadingsService;
import com.example.mtp.importing.application.SourceUnavailableException;
import com.example.mtp.importing.infrastructure.csv.CommonsCsvTableReader;
import com.example.mtp.importing.infrastructure.persistence.JdbcImportBatchRepository;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

import javax.sql.DataSource;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertInstanceOf;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The infrastructure layer against a real PostgreSQL database: Flyway builds the schema, the application's
 * import service stores the 2 December 2026 export through the JDBC adapters, and the dashboard queries
 * read it back. No Spring context: the adapters are plain objects wired by hand.
 *
 * <p>Runs with {@code ./mvnw verify -DskipITs=false}. {@code MTP_TEST_DB_URL} (default
 * {@code jdbc:postgresql://localhost:5432/mtp_test}), {@code MTP_TEST_DB_USERNAME} and
 * {@code MTP_TEST_DB_PASSWORD} choose the database; it is cleaned first, so never point it at real data.
 */
class PostgresAdaptersIT {

    private static final Path DATA = Path.of("..", "data");
    private static final String RAW_EXPORT = "aqmesh_vivacity_manchester_2026-12-02.csv";
    private static final String CLEANED_EXPORT = "aqmesh_vivacity_manchester_2026-12-02_cleaned.csv";
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-03T09:00:00Z"), ZoneOffset.UTC);

    private static DataSource dataSource;
    private static JdbcClient jdbcClient;

    private JdbcImportBatchRepository imports;
    private JdbcDashboardQueries dashboard;
    private ImportReadingsService importer;

    @BeforeAll
    static void buildSchema() {
        dataSource = new DriverManagerDataSource(
                env("MTP_TEST_DB_URL", "jdbc:postgresql://localhost:5432/mtp_test"),
                env("MTP_TEST_DB_USERNAME", "mtp"),
                env("MTP_TEST_DB_PASSWORD", "mtp"));
        var flyway = Flyway.configure()
                .dataSource(dataSource)
                .locations("classpath:db/migration")
                .cleanDisabled(false)
                .load();
        flyway.clean();
        flyway.migrate();
        jdbcClient = JdbcClient.create(dataSource);
    }

    @BeforeEach
    void emptyTablesAndWireAdapters() {
        jdbcClient.sql("""
                TRUNCATE pollutant_measurements, weather_observations, traffic_counts, device_health,
                         readings, import_batches, sensors, app_users
                """).update();
        imports = new JdbcImportBatchRepository(new NamedParameterJdbcTemplate(dataSource), jdbcClient);
        dashboard = new JdbcDashboardQueries(jdbcClient, new ReportingProperties("Europe/London"));
        importer = new ImportReadingsService(new CommonsCsvTableReader(),
                url -> {
                    throw new SourceUnavailableException("This test does not download files.");
                },
                imports, CLOCK, UUID::randomUUID, 200);
    }

    @Test
    void storesTheExportOnceAndSkipsItsDuplicates() throws IOException {
        var first = report(importer.importCsv(upload(RAW_EXPORT)));
        var again = report(importer.importCsv(upload(CLEANED_EXPORT)));

        assertEquals(ImportStatus.SUCCEEDED, first.status());
        assertEquals(100, first.rowsInserted());
        assertEquals(10, first.sensorIds().size());
        assertEquals(0, again.rowsInserted());
        assertEquals(100, again.rowsDuplicate());
        assertEquals(800L, count("SELECT count(*) FROM pollutant_measurements"));
        assertEquals(5L, count("SELECT count(*) FROM pollutant_measurements WHERE data_quality = 'ZERO_FILLED'"));
        assertEquals(2, imports.findRecent(10).size());
        assertTrue(imports.hasReadings());
    }

    @Test
    void answersTheDashboardFromTheStoredReadings() throws IOException {
        report(importer.importCsv(upload(CLEANED_EXPORT)));
        var everything = ReadingFilter.everything();

        var overview = dashboard.overview(everything, Metric.NO2);
        assertEquals(100, overview.readingCount());
        assertEquals(10, overview.sensorCount());
        assertEquals(7, overview.flaggedReadings());
        assertEquals(0, new BigDecimal("42.049").compareTo(overview.statistics().average()));
        assertEquals("MCR-006", overview.statistics().peak().sensorId());

        var no2 = HealthGuide.WHO_2021.limitsFor(Metric.NO2).orElseThrow();
        var bands = dashboard.bandCounts(everything, Metric.NO2, HealthGuide.WHO_2021, no2);
        assertEquals(12, bands.safe());
        assertEquals(58, bands.warning());
        assertEquals(30, bands.high());

        var locations = dashboard.locations(everything, Metric.NO2);
        assertEquals(10, locations.size());
        assertEquals("MCR-007", locations.getFirst().sensorId());
        assertEquals(0, new BigDecimal("25.000").compareTo(locations.getFirst().latestValue()));
        assertEquals("2026-12-02T21:01", locations.getFirst().latestAt().toString().substring(0, 16));
        assertEquals(100L, dashboard.countReadings(everything, ValueFilter.NONE));
        var highNo2 = new ValueFilter.Within(Metric.NO2, no2.rangeOf(HealthBand.HIGH));
        assertEquals(30L, dashboard.countReadings(everything, highNo2));
        var page = dashboard.readings(everything, highNo2, 0, 50);
        assertEquals(30, page.size());
        assertTrue(page.stream().allMatch(row -> row.values().get("NO2").doubleValue() > 50));
        assertEquals(16, page.getFirst().values().size());
        assertEquals(10, dashboard.sensors().size());
    }

    @Test
    void keepsUserAccounts() {
        var users = new JdbcUserAccountRepository(jdbcClient);

        users.create(new UserAccount("analyst", "{noop}secret-password", "Analyst", Role.ANALYST, true));

        var stored = users.findByUsername("analyst").orElseThrow();
        assertEquals(Role.ANALYST, stored.role());
        assertTrue(users.findByUsername("nobody").isEmpty());
    }

    private static ImportCommand upload(String fileName) throws IOException {
        var content = Files.readString(DATA.resolve(fileName), StandardCharsets.UTF_8);
        return new ImportCommand(new ImportSource.UploadedFile(fileName, content), "integration-test");
    }

    private static ImportReport report(ImportResult result) {
        return assertInstanceOf(ImportResult.Completed.class, result).report();
    }

    private static long count(String sql) {
        return jdbcClient.sql(sql).query(Long.class).single();
    }

    private static String env(String name, String fallback) {
        var value = System.getenv(name);
        return value == null || value.isBlank() ? fallback : value;
    }
}
