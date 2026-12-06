package com.example.mtp;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * End-to-end through HTTP, security, the use cases and PostgreSQL. Needs the database described in
 * application-it.yml (docker compose provides it; CI uses a service container). Run with
 * {@code mvn verify -DskipITs=false}.
 */
@SpringBootTest(classes = ManchesterAirPollutionApplication.class)
@AutoConfigureMockMvc
@ActiveProfiles("it")
class ManchesterAirPollutionApplicationIT {

    private static final int UNPROCESSABLE_CONTENT = 422;
    private static final Path DATA = Path.of("..", "data");
    private static final String RAW_EXPORT = "aqmesh_vivacity_manchester_2026-12-02.csv";
    private static final String CLEANED_EXPORT = "aqmesh_vivacity_manchester_2026-12-02_cleaned.csv";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JdbcClient jdbcClient;

    @BeforeEach
    void startFromAnEmptyDatabase() {
        jdbcClient.sql("TRUNCATE readings, import_batches, sensors CASCADE").update();
    }

    @Test
    void refusesApiCallsWithoutAToken() throws Exception {
        mockMvc.perform(get("/api/sensors")).andExpect(status().isUnauthorized());
    }

    @Test
    void refusesAWrongPassword() throws Exception {
        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin\",\"password\":\"wrong-password\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.title").value("Login failed"));
    }

    @Test
    void importsTheRawExportAndTreatsTheCleanedExportAsDuplicates() throws Exception {
        var token = login();

        upload(token, RAW_EXPORT)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("SUCCEEDED"))
                .andExpect(jsonPath("$.rowsRead").value(100))
                .andExpect(jsonPath("$.rowsInserted").value(100))
                .andExpect(jsonPath("$.rowsRejected").value(0))
                .andExpect(jsonPath("$.sensorIds.length()").value(10));

        upload(token, CLEANED_EXPORT)
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.rowsInserted").value(0))
                .andExpect(jsonPath("$.rowsDuplicate").value(100));

        var zeroFilled = jdbcClient.sql("SELECT count(*) FROM pollutant_measurements WHERE data_quality = 'ZERO_FILLED'")
                .query(Long.class).single();
        assertEquals(5L, zeroFilled);

        mockMvc.perform(get("/api/imports").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2));
    }

    @Test
    void servesDashboardDataForTheTenLocations() throws Exception {
        var token = login();
        upload(token, CLEANED_EXPORT).andExpect(status().isCreated());

        mockMvc.perform(get("/api/sensors").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(10));

        mockMvc.perform(get("/api/dashboard/overview").param("metric", "NO2")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.readingCount").value(100))
                .andExpect(jsonPath("$.flaggedReadings").value(7))
                .andExpect(jsonPath("$.statistics.peak.sensorId").value("MCR-006"))
                .andExpect(jsonPath("$.statistics.peak.value").value(79.8))
                .andExpect(jsonPath("$.statistics.bands.guide").value("WHO_2021"))
                .andExpect(jsonPath("$.statistics.bands.safe").value(12))
                .andExpect(jsonPath("$.statistics.bands.warning").value(58))
                .andExpect(jsonPath("$.statistics.bands.high").value(30));

        mockMvc.perform(get("/api/dashboard/overview").param("metric", "PM2_5").param("guide", "uk-daqi")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.statistics.bands.guide").value("UK_DAQI"))
                .andExpect(jsonPath("$.statistics.bands.limits.safeUpTo").value(35.0))
                .andExpect(jsonPath("$.statistics.bands.safe").value(100));

        mockMvc.perform(get("/api/dashboard/overview").param("metric", "TEMPERATURE")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.statistics.bands").doesNotExist());

        mockMvc.perform(get("/api/health-guides").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].code").value("WHO_2021"))
                .andExpect(jsonPath("$[0].bands.length()").value(5))
                .andExpect(jsonPath("$[1].bands[1].metric").value("NO2"))
                .andExpect(jsonPath("$[1].bands[1].safeUpTo").value(200.0));

        mockMvc.perform(get("/api/dashboard/time-series").param("metric", "pm2.5").param("bucket", "day")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(10));

        mockMvc.perform(get("/api/dashboard/correlation").param("x", "VEHICLE_COUNT").param("y", "NO2")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.samples").value(100))
                .andExpect(jsonPath("$.points.length()").value(100));

        mockMvc.perform(get("/api/readings").param("includeFlagged", "false").param("size", "10")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(93))
                .andExpect(jsonPath("$.items.length()").value(10));

        mockMvc.perform(get("/api/dashboard/locations")
                        .param("sensorIds", "MCR-001", "MCR-002", "MCR-003")
                        .param("from", "2026-12-02T07:00:00Z")
                        .param("to", "2026-12-02T09:00:00Z")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(3));
    }

    @Test
    void answers422ForAFileWithoutTheRequiredColumns() throws Exception {
        var token = login();
        var file = new MockMultipartFile("file", "wrong.csv", "text/csv", "a,b\n1,2\n".getBytes());

        mockMvc.perform(multipart("/api/imports/file").file(file).header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().is(UNPROCESSABLE_CONTENT))
                .andExpect(jsonPath("$.title").value("Import failed"));
    }

    @Test
    void refusesUrlImportsFromPrivateAddresses() throws Exception {
        var token = login();

        mockMvc.perform(post("/api/imports/url")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"url\":\"http://127.0.0.1:5432/readings.csv\"}"))
                .andExpect(status().is(UNPROCESSABLE_CONTENT))
                .andExpect(jsonPath("$.detail").value("The URL points to a local or private network address, which is not allowed."));
    }

    @Test
    void rejectsAnUnknownMetric() throws Exception {
        var token = login();

        mockMvc.perform(get("/api/dashboard/overview").param("metric", "SMOG")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/dashboard/overview").param("guide", "EPA_AQI")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isBadRequest());
    }

    private String login() throws Exception {
        var response = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"admin\",\"password\":\"it-admin-password\"}"))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return JsonPath.read(response, "$.accessToken");
    }

    private ResultActions upload(String token, String fileName) throws Exception {
        var file = new MockMultipartFile("file", fileName, "text/csv", Files.readAllBytes(DATA.resolve(fileName)));
        return mockMvc.perform(multipart("/api/imports/file").file(file).header(HttpHeaders.AUTHORIZATION, bearer(token)));
    }

    private static String bearer(String token) {
        return "Bearer " + token;
    }
}
