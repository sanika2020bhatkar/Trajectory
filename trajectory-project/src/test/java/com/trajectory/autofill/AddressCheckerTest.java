package com.trajectory.autofill;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.api.Test;

import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;

import static org.assertj.core.api.Assertions.assertThat;

class AddressCheckerTest {

    /** DNS replaced: "careers.example.com" is public, "intranet.example.com" points inside a private network. */
    private final AddressChecker checker = new AddressChecker() {
        @Override
        protected InetAddress[] resolve(String host) throws UnknownHostException {
            return switch (host) {
                case "careers.example.com" -> new InetAddress[]{InetAddress.getByName("93.184.215.14")};
                case "intranet.example.com" -> new InetAddress[]{
                        InetAddress.getByName("93.184.215.14"), InetAddress.getByName("10.1.2.3")};
                case "missing.example.com" -> throw new UnknownHostException(host);
                default -> super.resolve(host);
            };
        }
    };

    @Test
    @DisplayName("a public https or http page is allowed")
    void publicPage() {
        assertThat(checker.check(URI.create("https://careers.example.com/jobs/1"))).isEqualTo(AddressChecker.Verdict.ALLOWED);
        assertThat(checker.check(URI.create("http://careers.example.com:80/jobs"))).isEqualTo(AddressChecker.Verdict.ALLOWED);
        assertThat(checker.check(URI.create("https://8.8.8.8/"))).isEqualTo(AddressChecker.Verdict.ALLOWED);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "http://localhost/", "http://api.localhost/", "http://127.0.0.1/", "http://10.0.0.5/", "http://172.16.4.1/",
            "http://192.168.1.1/", "http://169.254.169.254/latest/meta-data/", "http://100.64.0.1/", "http://0.0.0.0/",
            "http://[::1]/", "http://[fd00::1]/", "http://[::ffff:127.0.0.1]/", "http://224.0.0.1/",
            "https://intranet.example.com/"})
    @DisplayName("private, local and special addresses are refused")
    void privateAddresses(String url) {
        assertThat(checker.check(URI.create(url))).isEqualTo(AddressChecker.Verdict.NOT_ALLOWED);
    }

    @ParameterizedTest
    @ValueSource(strings = {"ftp://careers.example.com/", "file:///etc/passwd", "https://careers.example.com:8080/",
            "https://user:pass@careers.example.com/"})
    @DisplayName("other schemes, other ports and links with login details are refused")
    void otherLinks(String url) {
        assertThat(checker.check(URI.create(url))).isEqualTo(AddressChecker.Verdict.NOT_ALLOWED);
    }

    @Test
    @DisplayName("a website that doesn't exist is reported as unknown")
    void unknownHost() {
        assertThat(checker.check(URI.create("https://missing.example.com/"))).isEqualTo(AddressChecker.Verdict.UNKNOWN_HOST);
    }
}
