package com.example.mtp.importing.infrastructure.http;

import com.example.mtp.importing.application.SourceUnavailableException;

import java.net.Inet4Address;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.util.Locale;
import java.util.Set;

/**
 * Server-side request forgery guard: only http(s) URLs without credentials, and, unless allowed,
 * only hosts that resolve to public addresses. Applied to the first URL and to every redirect.
 */
final class UrlGuard {

    /** Resolves a host name; replaceable in tests. */
    @FunctionalInterface
    interface HostResolver {
        InetAddress[] resolve(String host) throws UnknownHostException;
    }

    private static final Set<String> SCHEMES = Set.of("http", "https");

    private final boolean allowPrivateHosts;
    private final HostResolver resolver;

    UrlGuard(boolean allowPrivateHosts, HostResolver resolver) {
        this.allowPrivateHosts = allowPrivateHosts;
        this.resolver = resolver;
    }

    URI check(URI url) {
        var scheme = url.getScheme() == null ? "" : url.getScheme().toLowerCase(Locale.ROOT);
        if (!SCHEMES.contains(scheme)) {
            throw new SourceUnavailableException("Only http and https URLs can be imported.");
        }
        if (url.getHost() == null || url.getHost().isBlank()) {
            throw new SourceUnavailableException("The URL has no host name.");
        }
        if (url.getRawUserInfo() != null) {
            throw new SourceUnavailableException("URLs with a user name or password are not accepted.");
        }
        if (!allowPrivateHosts) {
            for (var address : resolve(url.getHost())) {
                if (isInternal(address)) {
                    throw new SourceUnavailableException(
                            "The URL points to a local or private network address, which is not allowed.");
                }
            }
        }
        return url;
    }

    private InetAddress[] resolve(String host) {
        try {
            return resolver.resolve(host);
        } catch (UnknownHostException _) {
            throw new SourceUnavailableException("The host name " + host + " could not be found.");
        }
    }

    static boolean isInternal(InetAddress address) {
        return address.isAnyLocalAddress()
                || address.isLoopbackAddress()
                || address.isLinkLocalAddress()
                || address.isSiteLocalAddress()
                || address.isMulticastAddress()
                || isUniqueLocalIpv6(address)
                || isSharedAddressSpace(address);
    }

    /** fc00::/7, the IPv6 equivalent of private ranges. */
    private static boolean isUniqueLocalIpv6(InetAddress address) {
        return address instanceof Inet6Address && (address.getAddress()[0] & 0xFE) == 0xFC;
    }

    /** 100.64.0.0/10, used by carrier-grade NAT and some cloud metadata networks. */
    private static boolean isSharedAddressSpace(InetAddress address) {
        if (!(address instanceof Inet4Address)) {
            return false;
        }
        var bytes = address.getAddress();
        return (bytes[0] & 0xFF) == 100 && (bytes[1] & 0xC0) == 64;
    }
}
