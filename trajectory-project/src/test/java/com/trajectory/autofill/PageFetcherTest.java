package com.trajectory.autofill;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

import static org.assertj.core.api.Assertions.assertThat;

/** Runs a tiny web server on this computer. The checker here allows it, except paths under /private. */
class PageFetcherTest {

    private HttpServer server;
    private String base;
    private PageFetcher fetcher;

    @BeforeEach
    void start() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/job", exchange -> send(exchange, 200, "text/html; charset=utf-8", "<h1>Job ₹</h1>"));
        server.createContext("/moved", exchange -> redirect(exchange, "/job"));
        server.createContext("/loop", exchange -> redirect(exchange, "/loop"));
        server.createContext("/to-private", exchange -> redirect(exchange, "/private/admin"));
        server.createContext("/to-login", exchange -> redirect(exchange, "/login?next=/job"));
        server.createContext("/forbidden", exchange -> send(exchange, 403, "text/html", "no"));
        server.createContext("/linkedin", exchange -> send(exchange, 999, "text/html", "no"));
        server.createContext("/gone", exchange -> send(exchange, 404, "text/html", "missing"));
        server.createContext("/broken", exchange -> send(exchange, 500, "text/html", "oops"));
        server.createContext("/pdf", exchange -> send(exchange, 200, "application/pdf", "%PDF-1.7"));
        server.createContext("/big", exchange -> send(exchange, 200, "text/html", "x".repeat(5000)));
        server.createContext("/slow", exchange -> {
            try {
                Thread.sleep(3000);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            send(exchange, 200, "text/html", "late");
        });
        server.start();
        base = "http://127.0.0.1:" + server.getAddress().getPort();
        AddressChecker allowLocalTestServer = new AddressChecker() {
            @Override
            public Verdict check(URI uri) {
                return uri.getPath().startsWith("/private") ? Verdict.NOT_ALLOWED : Verdict.ALLOWED;
            }
        };
        fetcher = new PageFetcher(allowLocalTestServer, Duration.ofSeconds(1), 1000);
    }

    @AfterEach
    void stop() {
        server.stop(0);
    }

    private static void send(com.sun.net.httpserver.HttpExchange exchange, int status, String type, String body)
            throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", type);
        exchange.sendResponseHeaders(status, bytes.length);
        try (OutputStream out = exchange.getResponseBody()) {
            out.write(bytes);
        }
    }

    private static void redirect(com.sun.net.httpserver.HttpExchange exchange, String to) throws IOException {
        exchange.getResponseHeaders().add("Location", to);
        exchange.sendResponseHeaders(302, -1);
        exchange.close();
    }

    private PageFetcher.Result get(String path) {
        return fetcher.fetch(URI.create(base + path));
    }

    @Test
    @DisplayName("a page is read with its character set")
    void page() {
        PageFetcher.Page page = (PageFetcher.Page) get("/job");

        assertThat(page.html()).isEqualTo("<h1>Job ₹</h1>");
    }

    @Test
    @DisplayName("a redirect is followed and the final address is returned")
    void followsRedirect() {
        PageFetcher.Page page = (PageFetcher.Page) get("/moved");

        assertThat(page.finalUri().getPath()).isEqualTo("/job");
    }

    @Test
    @DisplayName("more than 3 redirects stop")
    void redirectLoop() {
        assertThat(get("/loop")).isEqualTo(new PageFetcher.Failed(PageFetcher.Problem.TOO_MANY_REDIRECTS));
    }

    @Test
    @DisplayName("a redirect to an address that isn't allowed is not followed")
    void redirectChecked() {
        assertThat(get("/to-private")).isEqualTo(new PageFetcher.Failed(PageFetcher.Problem.BLOCKED_REDIRECT));
    }

    @Test
    @DisplayName("login walls: a redirect to a login page, 403, and LinkedIn's 999")
    void needsLogin() {
        PageFetcher.Failed needsLogin = new PageFetcher.Failed(PageFetcher.Problem.NEEDS_LOGIN);

        assertThat(get("/to-login")).isEqualTo(needsLogin);
        assertThat(get("/forbidden")).isEqualTo(needsLogin);
        assertThat(get("/linkedin")).isEqualTo(needsLogin);
    }

    @Test
    @DisplayName("404, server errors, PDFs and slow pages each give their own problem")
    void otherProblems() {
        assertThat(get("/gone")).isEqualTo(new PageFetcher.Failed(PageFetcher.Problem.NOT_FOUND));
        assertThat(get("/broken")).isEqualTo(new PageFetcher.Failed(PageFetcher.Problem.UNREACHABLE));
        assertThat(get("/pdf")).isEqualTo(new PageFetcher.Failed(PageFetcher.Problem.NOT_A_WEB_PAGE));
        assertThat(get("/slow")).isEqualTo(new PageFetcher.Failed(PageFetcher.Problem.TIMED_OUT));
    }

    @Test
    @DisplayName("a page over the size limit is cut off at the limit")
    void sizeLimit() {
        PageFetcher.Page page = (PageFetcher.Page) get("/big");

        assertThat(page.html()).hasSize(1000);
    }
}
