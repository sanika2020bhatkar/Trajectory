package com.trajectory.autofill;

import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Turns HTML into readable plain text: paragraphs become line breaks, list items become "• " bullets,
 * and entities such as &amp;amp; become characters. Plain Java, no HTML library (architecture decision 11).
 */
final class HtmlText {

    private static final Pattern HIDDEN_BLOCKS = Pattern.compile(
            "<(script|style|noscript|template|svg|head)\\b[^>]*>.*?</\\1\\s*>",
            Pattern.CASE_INSENSITIVE | Pattern.DOTALL);
    private static final Pattern COMMENTS = Pattern.compile("<!--.*?-->", Pattern.DOTALL);
    private static final Pattern LIST_ITEM = Pattern.compile("<li\\b[^>]*>", Pattern.CASE_INSENSITIVE);
    private static final Pattern BLOCK_TAGS = Pattern.compile(
            "</?(p|div|br|ul|ol|li|h[1-6]|tr|table|section|article|header|footer|blockquote|pre|hr|dl|dt|dd)\\b[^>]*>",
            Pattern.CASE_INSENSITIVE);
    private static final Pattern ANY_TAG = Pattern.compile("<[^>]+>");
    private static final Pattern ENTITY = Pattern.compile("&(#[xX][0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);");
    private static final Pattern LOOKS_LIKE_ESCAPED_HTML = Pattern.compile(
            "&lt;/?(p|div|br|ul|li|strong|b|h[1-6])\\b", Pattern.CASE_INSENSITIVE);

    private static final Map<String, String> NAMED = Map.ofEntries(
            Map.entry("amp", "&"), Map.entry("lt", "<"), Map.entry("gt", ">"), Map.entry("quot", "\""),
            Map.entry("apos", "'"), Map.entry("nbsp", " "), Map.entry("ndash", "–"), Map.entry("mdash", "—"),
            Map.entry("lsquo", "‘"), Map.entry("rsquo", "’"), Map.entry("ldquo", "“"), Map.entry("rdquo", "”"),
            Map.entry("hellip", "…"), Map.entry("bull", "•"), Map.entry("middot", "·"), Map.entry("trade", "™"),
            Map.entry("reg", "®"), Map.entry("copy", "©"), Map.entry("rupee", "₹"), Map.entry("euro", "€"),
            Map.entry("pound", "£"), Map.entry("times", "×"), Map.entry("deg", "°"));

    private HtmlText() {
    }

    /** HTML (or plain text) to plain text with single blank lines between paragraphs. */
    static String toText(String html) {
        if (html == null) {
            return null;
        }
        String s = html;
        // JobPosting descriptions are sometimes HTML that was escaped once more ("&lt;p&gt;").
        if (LOOKS_LIKE_ESCAPED_HTML.matcher(s).find()) {
            s = decodeEntities(s);
        }
        s = COMMENTS.matcher(s).replaceAll(" ");
        s = HIDDEN_BLOCKS.matcher(s).replaceAll(" ");
        s = LIST_ITEM.matcher(s).replaceAll("\n• ");
        s = BLOCK_TAGS.matcher(s).replaceAll("\n");
        s = ANY_TAG.matcher(s).replaceAll("");
        s = decodeEntities(s);
        return tidy(s);
    }

    /** One line of text: tags removed, entities decoded, all whitespace collapsed to single spaces. */
    static String toLine(String html) {
        if (html == null) {
            return null;
        }
        String s = ANY_TAG.matcher(html).replaceAll(" ");
        s = decodeEntities(s);
        s = s.replaceAll("\\s+", " ").strip();
        return s.isEmpty() ? null : s;
    }

    static String decodeEntities(String s) {
        Matcher m = ENTITY.matcher(s);
        StringBuilder out = new StringBuilder();
        while (m.find()) {
            String name = m.group(1);
            String replacement;
            try {
                if (name.startsWith("#x") || name.startsWith("#X")) {
                    replacement = new String(Character.toChars(Integer.parseInt(name.substring(2), 16)));
                } else if (name.startsWith("#")) {
                    replacement = new String(Character.toChars(Integer.parseInt(name.substring(1))));
                } else {
                    replacement = NAMED.getOrDefault(name.toLowerCase(), m.group());
                }
            } catch (IllegalArgumentException e) {
                replacement = m.group();
            }
            m.appendReplacement(out, Matcher.quoteReplacement(replacement));
        }
        m.appendTail(out);
        return out.toString();
    }

    /** Trims every line, collapses runs of spaces, and keeps at most one blank line in a row. */
    static String tidy(String s) {
        StringBuilder out = new StringBuilder();
        int blankLines = 0;
        boolean previousWasBullet = false;
        // Odd spaces (no-break, narrow, zero-width) that copy-pasted job text is full of
        String cleaned = s.replace("\r", "")
                .replaceAll("[\\x{00A0}\\x{2007}\\x{202F}\\x{2000}-\\x{200A}\\x{3000}]", " ")
                .replaceAll("[\\x{200B}\\x{200C}\\x{200D}\\x{2060}\\x{FEFF}]", "");
        for (String line : cleaned.split("\n", -1)) {
            String clean = line.replaceAll("[ \\t\\x0B\\f]+", " ").strip();
            if (clean.equals("•")) {
                continue;
            }
            if (clean.isEmpty()) {
                blankLines++;
                continue;
            }
            boolean bullet = clean.startsWith("• ");
            if (!out.isEmpty()) {
                // A blank line between paragraphs and before a list, but not between the bullets of one list.
                out.append(blankLines > 0 && !(bullet && previousWasBullet) ? "\n\n" : "\n");
            }
            out.append(clean);
            blankLines = 0;
            previousWasBullet = bullet;
        }
        String result = out.toString();
        return result.isEmpty() ? null : result;
    }
}
