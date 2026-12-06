package com.example.mtp.shared.config;

import com.zaxxer.hikari.HikariDataSource;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import javax.sql.DataSource;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Runs PostgreSQL inside the application, so nothing has to be installed: the server starts with
 * the app, stops with it, and keeps its data in {@code mtp.database.directory} between runs.
 * Set {@code MTP_DB_URL} to use a PostgreSQL server of your own instead.
 */
@Slf4j
@Configuration(proxyBeanMethods = false)
@ConditionalOnProperty(name = "mtp.database.embedded", havingValue = "true")
class EmbeddedDatabaseConfig {

    @Bean(destroyMethod = "close")
    EmbeddedPostgres embeddedPostgres(@Value("${mtp.database.directory}") Path directory,
                                      @Value("${mtp.database.port}") int port) throws IOException {
        Files.createDirectories(directory);
        log.info("Starting the built-in PostgreSQL on port {}, data in {}", port, directory.toAbsolutePath());
        return EmbeddedPostgres.builder()
                .setDataDirectory(directory)
                .setCleanDataDirectory(false)
                .setPort(port)
                .start();
    }

    @Bean(destroyMethod = "close")
    DataSource dataSource(EmbeddedPostgres postgres) {
        var dataSource = new HikariDataSource();
        dataSource.setJdbcUrl(postgres.getJdbcUrl("postgres", "postgres"));
        dataSource.setUsername("postgres");
        return dataSource;
    }
}
