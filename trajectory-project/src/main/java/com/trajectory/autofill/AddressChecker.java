package com.trajectory.autofill;

import org.springframework.stereotype.Component;

import java.net.Inet4Address;
import java.net.Inet6Address;
import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.util.Locale;

/**
 * Decides whether Auto-fill may open a link (NFR-16, BR-18). Only http and https on their normal ports,
 * and only public internet addresses: never this server, the cloud's metadata address or a home/office network.
 * Without this check anyone could use the server to look inside private networks (server-side request forgery).
 */
@Component
public class AddressChecker {

    public enum Verdict { ALLOWED, NOT_ALLOWED, UNKNOWN_HOST }

    public Verdict check(URI uri) {
        if (uri == null || uri.getScheme() == null || uri.getHost() == null) {
            return Verdict.NOT_ALLOWED;
        }
        String scheme = uri.getScheme().toLowerCase(Locale.ROOT);
        if (!scheme.equals("http") && !scheme.equals("https")) {
            return Verdict.NOT_ALLOWED;
        }
        int port = uri.getPort();
        if (port != -1 && port != 80 && port != 443) {
            return Verdict.NOT_ALLOWED;
        }
        if (uri.getUserInfo() != null) {
            return Verdict.NOT_ALLOWED;
        }
        String host = uri.getHost();
        if (host.equalsIgnoreCase("localhost") || host.toLowerCase(Locale.ROOT).endsWith(".localhost")) {
            return Verdict.NOT_ALLOWED;
        }
        InetAddress[] addresses;
        try {
            addresses = resolve(host);
        } catch (UnknownHostException e) {
            return Verdict.UNKNOWN_HOST;
        }
        for (InetAddress address : addresses) {
            if (!isPublic(address)) {
                return Verdict.NOT_ALLOWED;
            }
        }
        return addresses.length == 0 ? Verdict.UNKNOWN_HOST : Verdict.ALLOWED;
    }

    /** Separate so tests can replace DNS. */
    protected InetAddress[] resolve(String host) throws UnknownHostException {
        String bare = host.startsWith("[") && host.endsWith("]") ? host.substring(1, host.length() - 1) : host;
        return InetAddress.getAllByName(bare);
    }

    static boolean isPublic(InetAddress address) {
        if (address.isAnyLocalAddress() || address.isLoopbackAddress() || address.isLinkLocalAddress()
                || address.isSiteLocalAddress() || address.isMulticastAddress()) {
            return false;
        }
        byte[] b = address.getAddress();
        if (address instanceof Inet4Address) {
            int first = b[0] & 0xff;
            int second = b[1] & 0xff;
            return first != 0                                      // 0.0.0.0/8 "this network"
                    && !(first == 100 && second >= 64 && second <= 127)   // 100.64.0.0/10 carrier-grade NAT
                    && !(first == 192 && second == 0 && (b[2] & 0xff) == 0) // 192.0.0.0/24 protocol assignments
                    && !(first == 198 && (second == 18 || second == 19))  // 198.18.0.0/15 benchmarking
                    && first < 240;                                // 240.0.0.0/4 reserved, broadcast
        }
        if (address instanceof Inet6Address) {
            int first = b[0] & 0xff;
            if ((first & 0xfe) == 0xfc) {                          // fc00::/7 unique local
                return false;
            }
            if (first == 0x20 && (b[1] & 0xff) == 0x01 && (b[2] & 0xff) == 0x0d && (b[3] & 0xff) == 0xb8) {
                return false;                                      // 2001:db8::/32 documentation
            }
            // ::ffff:a.b.c.d (IPv4 inside IPv6): check the IPv4 part
            boolean mapped = true;
            for (int i = 0; i < 10; i++) {
                if (b[i] != 0) {
                    mapped = false;
                    break;
                }
            }
            if (mapped && (b[10] & 0xff) == 0xff && (b[11] & 0xff) == 0xff) {
                try {
                    return isPublic(InetAddress.getByAddress(new byte[]{b[12], b[13], b[14], b[15]}));
                } catch (UnknownHostException e) {
                    return false;
                }
            }
        }
        return true;
    }
}
