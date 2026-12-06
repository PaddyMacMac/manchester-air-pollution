package com.example.mtp.importing.infrastructure.http;

import com.example.mtp.importing.application.SourceUnavailableException;
import org.junit.jupiter.api.Test;

import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class UrlGuardTest {

    /** Fixed DNS so the test does not depend on the network. */
    private static final Map<String, String> DNS = Map.of(
            "data.example.org", "93.184.216.34",
            "intranet.example.org", "10.1.2.3",
            "metadata.example.org", "169.254.169.254",
            "localhost", "127.0.0.1",
            "cgnat.example.org", "100.64.1.1");

    private final UrlGuard strict = new UrlGuard(false, UrlGuardTest::resolve);
    private final UrlGuard lenient = new UrlGuard(true, UrlGuardTest::resolve);

    @Test
    void acceptsPublicHttpsUrls() {
        var url = URI.create("https://data.example.org/aqmesh-vivacity.csv");

        assertEquals(url, strict.check(url));
    }

    @Test
    void rejectsOtherSchemes() {
        var error = assertThrows(SourceUnavailableException.class,
                () -> strict.check(URI.create("file:///etc/passwd")));

        assertEquals("Only http and https URLs can be imported.", error.getMessage());
    }

    @Test
    void rejectsEmbeddedCredentials() {
        assertThrows(SourceUnavailableException.class,
                () -> strict.check(URI.create("https://user:secret@data.example.org/a.csv")));
    }

    @Test
    void rejectsLoopbackPrivateLinkLocalAndSharedAddresses() {
        for (var host : new String[]{"localhost", "intranet.example.org", "metadata.example.org", "cgnat.example.org"}) {
            var url = URI.create("http://" + host + "/a.csv");
            assertThrows(SourceUnavailableException.class, () -> strict.check(url), host);
        }
    }

    @Test
    void allowsPrivateHostsWhenConfigured() {
        var url = URI.create("http://localhost:8000/a.csv");

        assertEquals(url, lenient.check(url));
    }

    @Test
    void reportsUnknownHosts() {
        var error = assertThrows(SourceUnavailableException.class,
                () -> strict.check(URI.create("https://nowhere.example.org/a.csv")));

        assertEquals("The host name nowhere.example.org could not be found.", error.getMessage());
    }

    @Test
    void classifiesIpv6UniqueLocalAddressesAsInternal() throws UnknownHostException {
        assertTrue(UrlGuard.isInternal(InetAddress.getByName("fd12:3456:789a::1")));
        assertTrue(UrlGuard.isInternal(InetAddress.getByName("::1")));
        assertFalse(UrlGuard.isInternal(InetAddress.getByName("2001:4860:4860::8888")));
    }

    private static InetAddress[] resolve(String host) throws UnknownHostException {
        var address = DNS.get(host);
        if (address == null) {
            throw new UnknownHostException(host);
        }
        return new InetAddress[]{InetAddress.getByName(address)};
    }
}
