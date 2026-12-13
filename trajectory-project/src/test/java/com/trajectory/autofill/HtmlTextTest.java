package com.trajectory.autofill;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class HtmlTextTest {

    @Test
    @DisplayName("paragraphs become blank lines, list items become bullets, entities become characters")
    void htmlToText() {
        String html = "<p>About the role</p><p>You&#39;ll build APIs &amp; tools.</p>"
                + "<ul><li>Java</li><li>Spring&nbsp;Boot</li></ul><p>Salary: &#8377;10 LPA</p>";

        assertThat(HtmlText.toText(html)).isEqualTo("""
                About the role

                You'll build APIs & tools.

                • Java
                • Spring Boot

                Salary: ₹10 LPA""");
    }

    @Test
    @DisplayName("scripts, styles and comments are dropped")
    void hiddenParts() {
        String html = "<style>p{color:red}</style><script>alert(1)</script><!-- note --><p>Hello</p>";

        assertThat(HtmlText.toText(html)).isEqualTo("Hello");
    }

    @Test
    @DisplayName("HTML that was escaped once more is still turned into text")
    void doubleEscaped() {
        assertThat(HtmlText.toText("&lt;p&gt;Build &amp;amp; ship&lt;/p&gt;&lt;ul&gt;&lt;li&gt;Go&lt;/li&gt;&lt;/ul&gt;"))
                .isEqualTo("Build & ship\n\n• Go");
    }

    @Test
    @DisplayName("plain text keeps its lines and loses extra spaces")
    void plainText() {
        assertThat(HtmlText.tidy("  Title  \n\n\n\nLine   two \r\n")).isEqualTo("Title\n\nLine two");
        assertThat(HtmlText.tidy("   \n ")).isNull();
    }

    @Test
    @DisplayName("toLine collapses everything to one line")
    void oneLine() {
        assertThat(HtmlText.toLine("<b>Backend</b>\n  Developer")).isEqualTo("Backend Developer");
        assertThat(HtmlText.toLine("  ")).isNull();
    }

    @Test
    @DisplayName("no-break, narrow and zero-width spaces don't leave stray spaces")
    void oddSpaces() {
        assertThat(HtmlText.tidy("Engineering\u202f\nLine\u00a0two\u200b")).isEqualTo("Engineering\nLine two");
    }
}
