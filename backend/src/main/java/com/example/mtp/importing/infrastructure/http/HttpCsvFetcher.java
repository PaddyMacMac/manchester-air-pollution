package com.example.mtp.importing.infrastructure.http;

import com.example.mtp.importing.application.RemoteCsvFetcher;
import com.example.mtp.importing.application.SourceUnavailableException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.net.InetAddress;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.Objects;
import java.util.Set;

/**
 * Downloads a CSV with the JDK HTTP client. Redirects are followed by hand so that every hop passes
 * the {@link UrlGuard}; the body is read up to the configured size limit and decoded as UTF-8.
 */
@Slf4j
@Component
public class HttpCsvFetcher implements RemoteCsvFetcher, AutoCloseable {

    private static final Set<Integer> REDIRECTS = Set.of(301, 302, 303, 307, 308);
    private static final String ACCEPT = "text/csv, text/plain;q=0.9, */*;q=0.5";

    private final UrlImportProperties properties;
    private final UrlGuard guard;
    private final HttpClient client;

    public HttpCsvFetcher(UrlImportProperties properties) {
        this.properties = properties;
        this.guard = new UrlGuard(properties.allowPrivateHosts(), InetAddress::getAllByName);
        this.client = HttpClient.newBuilder()
                .connectTimeout(properties.connectTimeout())
                .followRedirects(HttpClient.Redirect.NEVER)
                .build();
    }

    @Override
    public String fetch(URI url) {
        var current = guard.check(url);
        for (var hop = 0; hop <= properties.maxRedirects(); hop++) {
            log.info("Downloading CSV from {}", current);
            var response = send(current);
            var status = response.statusCode();
            if (REDIRECTS.contains(status)) {
                discard(response);
                current = guard.check(redirectTarget(current, response));
            } else if (status == 200) {
                return readBody(response, current);
            } else {
                discard(response);
                throw new SourceUnavailableException("The server returned HTTP " + status + " for " + current + ".");
            }
        }
        throw new SourceUnavailableException(
                "Stopped after " + properties.maxRedirects() + " redirects starting from " + url + ".");
    }

    @Override
    public void close() {
        client.close();
    }

    private HttpResponse<InputStream> send(URI url) {
        var request = HttpRequest.newBuilder(url)
                .timeout(properties.readTimeout())
                .header("Accept", ACCEPT)
                .GET()
                .build();
        try {
            return client.send(request, HttpResponse.BodyHandlers.ofInputStream());
        } catch (IOException e) {
            throw new SourceUnavailableException("Could not download " + url + ": " + describe(e), e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new SourceUnavailableException("The download of " + url + " was interrupted.", e);
        }
    }

    private String readBody(HttpResponse<InputStream> response, URI url) {
        var limit = properties.maxSize().toBytes();
        var declared = response.headers().firstValueAsLong("Content-Length");
        if (declared.isPresent() && declared.getAsLong() > limit) {
            discard(response);
            throw tooLarge(url);
        }
        try (var body = response.body()) {
            var bytes = body.readNBytes((int) limit + 1);
            if (bytes.length > limit) {
                throw tooLarge(url);
            }
            return new String(bytes, StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new SourceUnavailableException("Could not read " + url + ": " + describe(e), e);
        }
    }

    private static URI redirectTarget(URI current, HttpResponse<?> response) {
        var location = response.headers().firstValue("Location")
                .orElseThrow(() -> new SourceUnavailableException("A redirect from " + current + " had no Location header."));
        try {
            return current.resolve(location);
        } catch (IllegalArgumentException e) {
            throw new SourceUnavailableException("A redirect from " + current + " pointed to an invalid URL.", e);
        }
    }

    private SourceUnavailableException tooLarge(URI url) {
        return new SourceUnavailableException(
                "The file at " + url + " is larger than the " + properties.maxSize().toMegabytes() + " MB limit.");
    }

    /** Releases the connection of a response whose body is not needed. */
    private static void discard(HttpResponse<InputStream> response) {
        try {
            response.body().close();
        } catch (IOException e) {
            log.debug("Ignoring error while discarding a response body", e);
        }
    }

    private static String describe(IOException e) {
        return Objects.requireNonNullElse(e.getMessage(), e.getClass().getSimpleName());
    }
}
