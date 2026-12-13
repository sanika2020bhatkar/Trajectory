package com.trajectory.autofill;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Downloads one job page for Auto-fill, safely (NFR-16, BR-18): no cookies or login details, at most 3 redirects
 * (each new address checked again), 10 seconds in total and at most 3 MB. Uses Java's built-in HttpClient.
 */
@Component
public class PageFetcher {

    /** What happened when we tried to open the page. */
    public sealed interface Result {
    }

    /** The page's HTML, and its address after any redirects. */
    public record Page(URI finalUri, String html) implements Result {
    }

    public record Failed(Problem problem) implements Result {
    }

    public enum Problem {
        /** The site asked for a login, or refused apps (401, 403, LinkedIn's 999, or a redirect to a login page). */
        NEEDS_LOGIN,
        /** 404 or 410: the job may have been taken down. */
        NOT_FOUND,
        TIMED_OUT,
        /** The link isn't a web page (for example a PDF). */
        NOT_A_WEB_PAGE,
        /** A redirect went to an address we may not open. */
        BLOCKED_REDIRECT,
        TOO_MANY_REDIRECTS,
        /** Anything else: the site is down, busy or answered with an error. */
        UNREACHABLE
    }

    static final int MAX_REDIRECTS = 3;
    static final int MAX_BYTES = 3 * 1024 * 1024;
    private static final String USER_AGENT = "Mozilla/5.0 (compatible; TrajectoryAutofill/1.4)";
    private static final Pattern CHARSET = Pattern.compile("charset=\"?([\\w.:-]+)", Pattern.CASE_INSENSITIVE);
    private static final Pattern LOGIN_PATH = Pattern.compile(
            "/(login|signin|sign-in|sign_in|authwall|checkpoint|uas/login|account/login)\\b", Pattern.CASE_INSENSITIVE);

    private final AddressChecker addressChecker;
    private final Duration timeout;
    private final int maxBytes;
    private final HttpClient client;

    @Autowired
    public PageFetcher(AddressChecker addressChecker) {
        this(addressChecker, Duration.ofSeconds(10), MAX_BYTES);
    }

    /** For tests: a shorter time limit or size limit. */
    PageFetcher(AddressChecker addressChecker, Duration timeout, int maxBytes) {
        this.addressChecker = addressChecker;
        this.timeout = timeout;
        this.maxBytes = maxBytes;
        this.client = HttpClient.newBuilder()
                .followRedirects(HttpClient.Redirect.NEVER)   // we follow them ourselves, checking each address
                .connectTimeout(timeout.compareTo(Duration.ofSeconds(5)) < 0 ? timeout : Duration.ofSeconds(5))
                .build();
    }

    /** Opens the page. The caller has already checked the first address with AddressChecker. */
    public Result fetch(URI uri) {
        Instant deadline = Instant.now().plus(timeout);
        URI current = uri;
        for (int hop = 0; hop <= MAX_REDIRECTS; hop++) {
            if (hop > 0 && addressChecker.check(current) != AddressChecker.Verdict.ALLOWED) {
                return new Failed(Problem.BLOCKED_REDIRECT);
            }
            Duration left = Duration.between(Instant.now(), deadline);
            if (left.isNegative() || left.isZero()) {
                return new Failed(Problem.TIMED_OUT);
            }
            HttpRequest request = HttpRequest.newBuilder(current)
                    .timeout(left)
                    .header("User-Agent", USER_AGENT)
                    .header("Accept", "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5")
                    .header("Accept-Language", "en-IN,en;q=0.9")
                    .GET()
                    .build();
            CompletableFuture<HttpResponse<InputStream>> call =
                    client.sendAsync(request, HttpResponse.BodyHandlers.ofInputStream());
            HttpResponse<InputStream> response;
            try {
                response = call.get(left.toMillis(), TimeUnit.MILLISECONDS);
            } catch (TimeoutException e) {
                call.cancel(true);
                return new Failed(Problem.TIMED_OUT);
            } catch (ExecutionException e) {
                return new Failed(e.getCause() instanceof HttpTimeoutException ? Problem.TIMED_OUT : Problem.UNREACHABLE);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return new Failed(Problem.UNREACHABLE);
            }

            int status = response.statusCode();
            if (status == 301 || status == 302 || status == 303 || status == 307 || status == 308) {
                close(response.body());
                Optional<String> location = response.headers().firstValue("Location");
                if (location.isEmpty()) {
                    return new Failed(Problem.UNREACHABLE);
                }
                try {
                    current = current.resolve(location.get().trim().replace(" ", "%20"));
                } catch (IllegalArgumentException e) {
                    return new Failed(Problem.UNREACHABLE);
                }
                if (current.getPath() != null && LOGIN_PATH.matcher(current.getPath()).find()) {
                    return new Failed(Problem.NEEDS_LOGIN);
                }
                continue;
            }
            if (status == 401 || status == 403 || status == 999) {
                close(response.body());
                return new Failed(Problem.NEEDS_LOGIN);
            }
            if (status == 404 || status == 410) {
                close(response.body());
                return new Failed(Problem.NOT_FOUND);
            }
            if (status < 200 || status > 299) {
                close(response.body());
                return new Failed(Problem.UNREACHABLE);
            }
            String contentType = response.headers().firstValue("Content-Type").orElse("").toLowerCase(Locale.ROOT);
            if (!contentType.isEmpty() && !contentType.contains("html")) {
                close(response.body());
                return new Failed(Problem.NOT_A_WEB_PAGE);
            }
            Duration readTime = Duration.between(Instant.now(), deadline);
            InputStream body = response.body();
            CompletableFuture<byte[]> reading = CompletableFuture.supplyAsync(() -> readUpTo(body, maxBytes));
            byte[] bytes;
            try {
                bytes = reading.get(Math.max(1, readTime.toMillis()), TimeUnit.MILLISECONDS);
            } catch (TimeoutException e) {
                close(body);
                return new Failed(Problem.TIMED_OUT);
            } catch (ExecutionException e) {
                return new Failed(Problem.UNREACHABLE);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                close(body);
                return new Failed(Problem.UNREACHABLE);
            }
            return new Page(current, new String(bytes, charsetOf(contentType)));
        }
        return new Failed(Problem.TOO_MANY_REDIRECTS);
    }

    /** Reads at most max bytes; a bigger page is cut off (the job details are usually near the top). */
    private static byte[] readUpTo(InputStream in, int max) {
        try (in) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buffer = new byte[64 * 1024];
            int n;
            while (out.size() < max && (n = in.read(buffer, 0, Math.min(buffer.length, max - out.size()))) != -1) {
                out.write(buffer, 0, n);
            }
            return out.toByteArray();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static Charset charsetOf(String contentType) {
        Matcher m = CHARSET.matcher(contentType);
        if (m.find()) {
            try {
                return Charset.forName(m.group(1));
            } catch (IllegalArgumentException e) {
                return StandardCharsets.UTF_8;
            }
        }
        return StandardCharsets.UTF_8;
    }

    private static void close(InputStream in) {
        try {
            in.close();
        } catch (IOException ignored) {
            // nothing useful to do
        }
    }
}
