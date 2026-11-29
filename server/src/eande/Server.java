package eande;

import com.sun.net.httpserver.Headers;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.zip.GZIPOutputStream;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

/**
 * The E&E website's server.
 *
 * It serves the site's files and adds the security and caching rules to every
 * response. It's built only from what comes with Java, with no framework or
 * libraries. It started as a copy of the portfolio's server.
 *
 * Run it locally from the repo folder with:
 *
 *     ./run.sh
 *
 * then open http://127.0.0.1:8001
 */
public final class Server {
    private Server() {}

    // The folder holding index.html, style.css and the rest. It's the folder the
    // server is started from, unless SITE_DIR says otherwise.
    static final Path SITE = Path.of(envOr("SITE_DIR", System.getProperty("user.dir")));

    // The towns served, each with its own page (woodland-park.html at /woodland-park), which the
    // areas page links to. Each shows a Google map outlining the town.
    static final List<String> TOWNS = List.of(
            "colorado-springs", "manitou-springs", "fountain", "security-widefield", "monument", "falcon", "peyton",
            "cascade", "green-mountain-falls", "woodland-park", "divide", "florissant", "lake-george", "hartsel",
            "buena-vista", "twin-lakes", "aspen",
            "castle-rock", "castle-pines", "parker", "lone-tree", "highlands-ranch", "centennial",
            "littleton", "englewood", "aurora", "lakewood", "denver");

    // The site's pages: the address, then the file it comes from. The home page's question
    // bar ("What do you need help with?") links to one page for each service; the questions
    // and the towns served have pages of their own.
    static final Map<String, String> PAGES = pages();

    private static Map<String, String> pages() {
        Map<String, String> pages = orderedMap(
                "/", "index.html",
                "/electrical", "electrical.html",
                "/maintenance", "maintenance.html",
                "/trees", "trees.html",
                "/concrete", "concrete.html",
                "/remodels", "remodels.html",
                "/faq", "faq.html",
                "/privacy", "privacy.html",
                "/areas", "areas.html");
        for (String town : TOWNS) {
            pages.put("/" + town, town + ".html");
        }
        return pages;
    }

    // GSAP, which runs the motion (js/motion.js), as downloaded from npm.
    static final String GSAP = "js/gsap-3.12.5.min.js";
    static final String SCROLL_TRIGGER = "js/ScrollTrigger-3.12.5.min.js";

    // Only these files are ever served, besides the pages, the stylesheet and the site's own
    // scripts. Everything else in the repo (README, notes, the server's own code) stays
    // private, even if someone guesses its name. The number is how many seconds a browser
    // may keep its copy.
    static final Map<String, Integer> PUBLIC_FILES = Map.of(
            "favicon.svg", 60 * 60 * 24,    // 1 day
            "logo.webp", 60 * 60 * 24,
            "apple-touch-icon.png", 60 * 60 * 24,
            "og-image.png", 60 * 60 * 24,
            "robots.txt", 60 * 60 * 24,     // 1 day
            "sitemap.xml", 60 * 60 * 24,    // 1 day
            // The two typefaces (the same files as the portfolio's). Fonts never change, so 30 days.
            "space-grotesk.woff2", 60 * 60 * 24 * 30,
            "plex-mono.woff2", 60 * 60 * 24 * 30,
            // GSAP, for the motion. The version is in the name, so a browser may keep it a year.
            GSAP, 60 * 60 * 24 * 365,
            SCROLL_TRIGGER, 60 * 60 * 24 * 365);

    static final Map<String, String> CONTENT_TYPES = Map.of(
            "js", "text/javascript; charset=utf-8",
            "svg", "image/svg+xml",
            "png", "image/png",
            "jpg", "image/jpeg",
            "webp", "image/webp",
            "woff2", "font/woff2",
            "txt", "text/plain; charset=utf-8",
            "xml", "application/xml; charset=utf-8",
            "css", "text/css; charset=utf-8",
            "html", "text/html; charset=utf-8");

    // Google Analytics (js/analytics.js, only after a visitor accepts the cookie banner) loads
    // Google's tag from here, and the tag reports to these addresses.
    static final String GOOGLE_TAG = "https://www.googletagmanager.com";
    static final String GOOGLE_REPORTS = "https://*.google-analytics.com https://*.analytics.google.com "
            + "https://*.googletagmanager.com";

    // The browser's safety rules: only load files from this site, run only this site's own script
    // files (the motion and analytics, in js/; never code written into a page) plus Google's
    // analytics tag, and never let another site show this one inside a frame.
    static final String CSP = "default-src 'self'; img-src 'self' " + GOOGLE_REPORTS + "; style-src 'self'; "
            + "script-src 'self' " + GOOGLE_TAG + "; connect-src 'self' " + GOOGLE_REPORTS + "; "
            + "object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
    // The 404 page keeps its styles inside itself, so it also needs inline styles allowed.
    // It has no motion or analytics, so it runs no scripts and contacts no one else.
    static final String CSP_404 = "default-src 'self'; img-src 'self'; style-src 'self' 'unsafe-inline'; "
            + "script-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
    // The areas page and the town pages show a Google map in a frame, so they alone may load frames from google.com.
    static final String CSP_MAPS = CSP + "; frame-src https://www.google.com";

    static final Map<String, String> SECURITY_HEADERS = orderedMap(
            "Content-Security-Policy", CSP,
            "X-Content-Type-Options", "nosniff",
            "Referrer-Policy", "strict-origin-when-cross-origin",
            // The page needs none of these, so no add-on or injected code can use them either.
            "Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=(), usb=(), "
                    + "serial=(), bluetooth=(), browsing-topics=()",
            "Cross-Origin-Opener-Policy", "same-origin",
            // Other sites can't pull this site's files into their pages (except the share
            // image, below). It also stops a class of attacks that read memory across sites.
            "Cross-Origin-Resource-Policy", "same-origin",
            // Older browsers that don't understand frame-ancestors in the CSP.
            "X-Frame-Options", "DENY",
            "Strict-Transport-Security", "max-age=31536000; includeSubDomains");

    // Files other sites are meant to show, like the preview a chat app draws for a shared link.
    static final Set<String> SHAREABLE = Set.of("og-image.png", "apple-touch-icon.png");

    // Text responses at least this big are squashed before sending, so pages download faster.
    static final int GZIP_MIN_SIZE = 500;

    // Brotli squashes text about a fifth smaller than gzip, but Java can't write it. So the
    // build squashes the site's text ahead of time (./run.sh and the Dockerfile run the
    // brotli program) into br/, naming each file after a fingerprint of the text inside.
    // A file edited after the build has a new fingerprint, so it falls back to gzip.
    static final Path BROTLI = SITE.resolve("br");
    static Path brotliFile(byte[] body) {
        return BROTLI.resolve(sha256(body).substring(0, 16) + ".br");
    }
    /** The unsquashed copy the brotli program reads, which it replaces with brotliFile. */
    static Path brotliSource(byte[] body) {
        return BROTLI.resolve(sha256(body).substring(0, 16));
    }

    // ---------- Public fingerprints ----------
    // The fingerprints visitors see (the ETag header and the ?v= on the stylesheet and scripts)
    // are keyed hashes (HMAC-SHA256) made with a secret only the server knows, so nobody can
    // match one to a plain SHA-256 of a file. Set the key once on Fly with:
    //
    //     fly secrets set HASH_KEY=$(openssl rand -hex 32)
    //
    // Without HASH_KEY (running locally, say) the server makes up a key each time it starts.
    // That works, but every restart changes the fingerprints, so browsers fetch everything again.
    // The br/ filenames stay plain SHA-256: they never leave the server, and the build has no key.
    static final byte[] HASH_KEY = hashKey(System.getenv("HASH_KEY"));

    static byte[] hashKey(String value) {
        if (value == null || value.isBlank()) {
            byte[] key = new byte[32];
            new SecureRandom().nextBytes(key);
            return key;
        }
        if (value.length() < 32) {
            throw new IllegalStateException("HASH_KEY should be at least 32 characters: openssl rand -hex 32");
        }
        return value.getBytes(StandardCharsets.UTF_8);
    }

    /** The keyed fingerprint of some text, as hex. */
    static String tag(byte[] data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(HASH_KEY, "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(data));
        } catch (Exception error) {
            throw new IllegalStateException(error);
        }
    }

    // ---------- The stylesheet ----------
    // Its address includes a fingerprint of its contents (style.css?v=1a2b3c4d), so
    // browsers can keep it for a year. When the file changes, so does the address.
    static final Path STYLE_CSS = SITE.resolve("style.css");
    static String styleVersion() {
        return file(STYLE_CSS).tag().substring(0, 8);
    }

    // The site's own scripts work the same way: js/motion.js?v=1a2b3c4d.
    static final List<String> OWN_SCRIPTS = List.of("js/intro.js", "js/motion.js", "js/analytics.js", "js/nudge.js");
    static String scriptVersion(String file) {
        return file(SITE.resolve(file)).tag().substring(0, 8);
    }

    // With -Deande.quiet=true the server doesn't log each request, so test output stays readable.
    static final boolean QUIET = Boolean.getBoolean("eande.quiet");

    public static void main(String[] args) throws IOException {
        if (args.length > 0 && args[0].equals("brotli-sources")) {
            writeBrotliSources();
            return;
        }
        int port = Integer.parseInt(envOr("PORT", "8080"));
        String host = envOr("HOST", "0.0.0.0");

        HttpServer server = start(host, port);
        // When the host stops the server, let requests in progress finish (up to a second).
        Runtime.getRuntime().addShutdownHook(new Thread(() -> server.stop(1)));
        System.out.println("serving " + SITE + " on http://" + host + ":" + port);
    }

    /** Starts the server. Port 0 picks any free port, which the tests use. */
    static HttpServer start(String host, int port) throws IOException {
        checkSiteFiles();
        limitSlowConnections();
        HttpServer server = HttpServer.create(new InetSocketAddress(host, port), 0);
        server.createContext("/", Server::handle);
        // A lightweight thread for each request, so one slow visitor can't hold up the rest.
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        server.start();
        return server;
    }

    /**
     * Refuses to start if a file the site needs is missing (or SITE_DIR points at the wrong
     * folder). Otherwise the server would start, pass Fly's health check, and answer every
     * page with an error.
     */
    static void checkSiteFiles() {
        List<Path> needed = new ArrayList<>();
        PAGES.values().forEach(page -> needed.add(SITE.resolve(page)));
        OWN_SCRIPTS.forEach(script -> needed.add(SITE.resolve(script)));
        PUBLIC_FILES.keySet().forEach(name -> needed.add(SITE.resolve(name)));
        needed.add(STYLE_CSS);
        needed.add(SITE.resolve("404.html"));
        for (Path path : needed) {
            read(path); // throws, naming the file, if it can't be read
        }
    }

    /**
     * Time limits, so a visitor can't tie up the server by sending a request very slowly
     * or never reading the answer (a "slowloris" attack). Java reads these settings once,
     * when the first server starts, and they apply to every connection.
     */
    static void limitSlowConnections() {
        setIfMissing("sun.net.httpserver.maxReqTime", "10");      // seconds to send a request
        setIfMissing("sun.net.httpserver.maxRspTime", "30");      // seconds to take the answer
        setIfMissing("sun.net.httpserver.idleInterval", "30");    // seconds a kept-open connection may sit idle
        setIfMissing("sun.net.httpserver.maxIdleConnections", "200");
        setIfMissing("sun.net.httpserver.maxReqHeaders", "100");  // a browser sends about 20
    }

    private static void setIfMissing(String name, String value) {
        if (System.getProperty(name) == null) {
            System.setProperty(name, value);
        }
    }

    static void handle(HttpExchange exchange) {
        int status = 500;
        try {
            Firewall.Refusal refusal = Firewall.check(exchange);
            if (refusal != null) {
                status = refusal.status();
                send(exchange, status, plain(refusal.message()), CONTENT_TYPES.get("txt"),
                        withNoStore(refusal.headers()));
            } else {
                status = route(exchange);
            }
        } catch (Exception error) {
            System.err.println("error handling " + exchange.getRequestURI().getRawPath() + ": " + error);
            try {
                send(exchange, 500, plain("Internal Server Error"), CONTENT_TYPES.get("txt"),
                        Map.of("Cache-Control", "no-store"));
            } catch (IOException ignored) {
                // The visitor has already gone.
            }
        } finally {
            exchange.close();
            if (!QUIET) {
                System.out.println(Firewall.clientIp(exchange) + " \"" + exchange.getRequestMethod() + " "
                        + exchange.getRequestURI().getRawPath() + "\" " + status);
            }
        }
    }

    /** Sends the right page for the address, and returns the status code it sent. */
    static int route(HttpExchange exchange) throws IOException {
        String path = exchange.getRequestURI().getPath();
        String method = exchange.getRequestMethod();
        if (path == null || !path.startsWith("/")) {
            path = "/404"; // an odd request target ("*", "mailto:x"): just not found
        }

        if (path.equals("/healthz")) {
            // Fly.io calls this to check the server is up. It skips the firewall, so check the method here.
            if (!method.equals("GET") && !method.equals("HEAD")) {
                send(exchange, 405, plain("Method Not Allowed"), CONTENT_TYPES.get("txt"), Map.of("Allow", "GET, HEAD"));
                return 405;
            }
            send(exchange, 200, plain("ok"), CONTENT_TYPES.get("txt"), Map.of("Cache-Control", "no-store"));
            return 200;
        }
        if (PAGES.containsKey(path)) {
            return page(exchange, PAGES.get(path));
        }
        if (path.equals("/style.css")) {
            String cache = styleVersion().equals(queryValue(exchange, "v"))
                    ? "public, max-age=31536000, immutable"
                    : "public, max-age=600";
            send(exchange, 200, read(STYLE_CSS), CONTENT_TYPES.get("css"), Map.of("Cache-Control", cache));
            return 200;
        }
        if (path.startsWith("/") && OWN_SCRIPTS.contains(path.substring(1))) {
            String file = path.substring(1);
            String cache = scriptVersion(file).equals(queryValue(exchange, "v"))
                    ? "public, max-age=31536000, immutable"
                    : "public, max-age=600";
            send(exchange, 200, read(SITE.resolve(file)), CONTENT_TYPES.get("js"), Map.of("Cache-Control", cache));
            return 200;
        }

        String name = path.substring(1);
        if (PUBLIC_FILES.containsKey(name)) {
            Map<String, String> headers = new LinkedHashMap<>();
            headers.put("Cache-Control", "public, max-age=" + PUBLIC_FILES.get(name));
            if (SHAREABLE.contains(name)) {
                headers.put("Cross-Origin-Resource-Policy", "cross-origin");
            }
            send(exchange, 200, read(SITE.resolve(name)), contentType(name), headers);
            return 200;
        }

        send(exchange, 404, read(SITE.resolve("404.html")), CONTENT_TYPES.get("html"),
                Map.of("Content-Security-Policy", CSP_404, "Cache-Control", "no-cache"));
        return 404;
    }

    // ---------- The pages ----------

    /**
     * A page with the stylesheet's fingerprint filled in, and the visitor counter when it's
     * switched on. Pages are small, so they're read fresh each visit.
     */
    static String pageText(String file) {
        String page = new String(read(SITE.resolve(file)), StandardCharsets.UTF_8);
        page = page.replace("href=\"style.css\"", "href=\"style.css?v=" + styleVersion() + "\"");
        for (String script : OWN_SCRIPTS) {
            page = page.replace("src=\"" + script + "\"", "src=\"" + script + "?v=" + scriptVersion(script) + "\"");
        }
        return withAnalytics(page, ANALYTICS_TOKEN);
    }

    static boolean showsMap(String file) {
        return file.equals("areas.html") || TOWNS.contains(file.replace(".html", ""));
    }

    /** The safety rules for a page: maps where it shows one, and the visitor counter when it's on. */
    static String pageCsp(String file) {
        return withAnalyticsCsp(showsMap(file) ? CSP_MAPS : CSP, ANALYTICS_TOKEN);
    }

    // ---------- Visitor counts ----------
    // Cloudflare Web Analytics counts visits, pages and where visitors came from without
    // cookies or tracking a person, so it needs no consent (Google Analytics, in
    // js/analytics.js, is the one behind the cookie banner). It's off unless
    // ANALYTICS_TOKEN holds the site's token from the Cloudflare dashboard. When it's on,
    // each page gets Cloudflare's one script, and the safety rules allow only that script
    // and the address it reports to. The token shows in every page, so it isn't a secret.
    static final String ANALYTICS_TOKEN = analyticsToken(System.getenv("ANALYTICS_TOKEN"));
    static final String ANALYTICS_SCRIPT = "https://static.cloudflareinsights.com/beacon.min.js";
    static final String ANALYTICS_REPORTS = "https://cloudflareinsights.com";

    /** The token, or "" for off. It goes into every page, so anything but letters and digits is refused. */
    static String analyticsToken(String value) {
        if (value == null || value.isBlank()) {
            return "";
        }
        if (!value.matches("[A-Za-z0-9]{16,64}")) {
            throw new IllegalStateException("ANALYTICS_TOKEN should be the token from Cloudflare Web Analytics");
        }
        return value;
    }

    static String withAnalytics(String page, String token) {
        if (token.isEmpty()) {
            return page;
        }
        String beacon = "    <script defer src=\"" + ANALYTICS_SCRIPT + "\" data-cf-beacon='{\"token\": \""
                + token + "\"}'></script>\n  </body>";
        return page.replace("  </body>", beacon);
    }

    static String withAnalyticsCsp(String csp, String token) {
        if (token.isEmpty()) {
            return csp;
        }
        return csp.replace("script-src 'self'", "script-src 'self' " + ANALYTICS_SCRIPT)
                .replace("connect-src 'self'", "connect-src 'self' " + ANALYTICS_REPORTS);
    }

    // ---------- Squashing ahead of time ----------

    /**
     * Writes each text response, exactly as it would be sent, into br/ under its fingerprint,
     * for the brotli program to squash next. The build runs this with "brotli-sources".
     */
    static void writeBrotliSources() throws IOException {
        Files.createDirectories(BROTLI);
        List<byte[]> bodies = new ArrayList<>();
        for (String file : PAGES.values()) {
            bodies.add(pageText(file).getBytes(StandardCharsets.UTF_8));
        }
        List<String> files = new ArrayList<>(List.of("style.css", "404.html"));
        files.addAll(OWN_SCRIPTS);
        for (String name : PUBLIC_FILES.keySet()) {
            if (isText(contentType(name))) {
                files.add(name);
            }
        }
        for (String file : files) {
            bodies.add(read(SITE.resolve(file)));
        }
        for (byte[] body : bodies) {
            if (body.length >= GZIP_MIN_SIZE) {
                Files.write(brotliSource(body), body);
            }
        }
    }

    static int page(HttpExchange exchange, String file) throws IOException {
        byte[] page = pageText(file).getBytes(StandardCharsets.UTF_8);
        // Weak (W/), because the same page goes out squashed different ways, and a strong tag
        // would promise byte-for-byte identical copies.
        String etag = "W/\"" + tag(page).substring(0, 16) + "\"";
        // "no-cache" means the browser keeps a copy but checks with us before using it.
        // If nothing changed, we answer "304 Not Modified" and it reuses its copy.
        Map<String, String> headers = new LinkedHashMap<>();
        headers.put("Cache-Control", "no-cache");
        headers.put("ETag", etag);
        headers.put("Vary", "Accept-Encoding");
        headers.put("Content-Security-Policy", pageCsp(file));
        if (matches(exchange.getRequestHeaders().getFirst("If-None-Match"), etag)) {
            send(exchange, 304, null, null, headers);
            return 304;
        }
        send(exchange, 200, page, CONTENT_TYPES.get("html"), headers);
        return 200;
    }

    // ---------- Sending responses ----------

    /** Sends a response with the security headers, squashing text when the browser allows it. */
    static void send(HttpExchange exchange, int status, byte[] body, String contentType, Map<String, String> extra)
            throws IOException {
        Headers headers = exchange.getResponseHeaders();
        extra.forEach(headers::set);
        // The page's own headers win; the security headers fill in the rest.
        SECURITY_HEADERS.forEach((name, value) -> {
            if (!headers.containsKey(name)) {
                headers.set(name, value);
            }
        });
        if (contentType != null) {
            headers.set("Content-Type", contentType);
        }

        if (body == null) {
            exchange.sendResponseHeaders(status, -1);
            return;
        }

        if (isText(contentType)) {
            headers.set("Vary", "Accept-Encoding");
            String accepts = exchange.getRequestHeaders().getFirst("Accept-Encoding");
            if (body.length >= GZIP_MIN_SIZE) {
                Path squashed = brotliFile(body);
                if (accepts(accepts, "br") && Files.isRegularFile(squashed)) {
                    body = read(squashed);
                    headers.set("Content-Encoding", "br");
                } else if (accepts(accepts, "gzip")) {
                    body = gzip(body);
                    headers.set("Content-Encoding", "gzip");
                }
            }
        }

        if (exchange.getRequestMethod().equals("HEAD")) {
            // A HEAD request gets the headers it would have got, but no body.
            headers.set("Content-Length", String.valueOf(body.length));
            exchange.sendResponseHeaders(status, -1);
            return;
        }
        exchange.sendResponseHeaders(status, body.length);
        try (OutputStream out = exchange.getResponseBody()) {
            out.write(body);
        }
    }

    // ---------- Small helpers ----------

    /** Whether a type is text, which squashes well. */
    static boolean isText(String contentType) {
        return contentType != null && (contentType.startsWith("text/") || contentType.startsWith("image/svg")
                || contentType.startsWith("application/xml"));
    }

    /**
     * Whether an If-None-Match header names this ETag. Browsers send the tag back as given,
     * but proxies may weaken it (W/) or send a list, and "*" matches anything.
     */
    static boolean matches(String ifNoneMatch, String etag) {
        if (ifNoneMatch == null) {
            return false;
        }
        String bare = etag.startsWith("W/") ? etag.substring(2) : etag;
        for (String tag : ifNoneMatch.split(",")) {
            tag = tag.strip();
            if (tag.equals("*") || (tag.startsWith("W/") ? tag.substring(2) : tag).equals(bare)) {
                return true;
            }
        }
        return false;
    }

    static byte[] plain(String text) {
        return text.getBytes(StandardCharsets.UTF_8);
    }

    static Map<String, String> withNoStore(Map<String, String> headers) {
        Map<String, String> all = new LinkedHashMap<>(headers);
        all.put("Cache-Control", "no-store");
        return all;
    }

    /** Whether an Accept-Encoding header like "gzip, deflate, br" allows the coding (";q=0" means no). */
    static boolean accepts(String header, String coding) {
        if (header == null) {
            return false;
        }
        for (String part : header.split(",")) {
            String[] pieces = part.split(";");
            if (pieces[0].trim().equalsIgnoreCase(coding)) {
                return pieces.length == 1 || !pieces[1].replace(" ", "").matches("(?i)q=0(\\.0*)?");
            }
        }
        return false;
    }

    static String contentType(String name) {
        return CONTENT_TYPES.getOrDefault(name.substring(name.lastIndexOf('.') + 1), "application/octet-stream");
    }

    static String queryValue(HttpExchange exchange, String key) {
        String query = exchange.getRequestURI().getQuery();
        if (query == null) {
            return "";
        }
        for (String pair : query.split("&")) {
            int equals = pair.indexOf('=');
            if (equals > 0 && pair.substring(0, equals).equals(key)) {
                return pair.substring(equals + 1);
            }
        }
        return "";
    }

    static byte[] read(Path path) {
        return file(path).bytes();
    }

    /** A file's contents and keyed fingerprint, as of when it was last changed. */
    record Cached(long modified, long size, byte[] bytes, String tag) {}

    private static final Map<Path, Cached> FILES = new ConcurrentHashMap<>();

    /**
     * A file's contents and fingerprint. Each is read and fingerprinted once, then kept until
     * the file changes, so a page visit doesn't re-read and re-hash the stylesheet and scripts.
     * (Edits while the server runs still show up at once, which helps when working locally.)
     */
    static Cached file(Path path) {
        try {
            long modified = Files.getLastModifiedTime(path).toMillis();
            long size = Files.size(path);
            Cached known = FILES.get(path);
            if (known != null && known.modified() == modified && known.size() == size) {
                return known;
            }
            byte[] bytes = Files.readAllBytes(path);
            Cached fresh = new Cached(modified, size, bytes, tag(bytes));
            FILES.put(path, fresh);
            return fresh;
        } catch (IOException error) {
            throw new IllegalStateException("couldn't read " + path, error);
        }
    }

    static byte[] gzip(byte[] body) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream(body.length / 3);
        try (GZIPOutputStream zip = new GZIPOutputStream(out)) {
            zip.write(body);
        }
        return out.toByteArray();
    }

    static String sha256(byte[] data) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(data));
        } catch (Exception error) {
            throw new IllegalStateException(error);
        }
    }

    static String envOr(String name, String fallback) {
        String value = System.getenv(name);
        return value == null || value.isEmpty() ? fallback : value;
    }

    /** A map that keeps the order its entries were given in. */
    static Map<String, String> orderedMap(String... namesAndValues) {
        Map<String, String> map = new LinkedHashMap<>();
        for (int i = 0; i < namesAndValues.length; i += 2) {
            map.put(namesAndValues[i], namesAndValues[i + 1]);
        }
        return map;
    }
}
