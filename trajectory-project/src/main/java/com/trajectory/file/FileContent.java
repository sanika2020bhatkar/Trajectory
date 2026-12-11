package com.trajectory.file;

/** A file ready to send back to the browser: its name, type and bytes. */
public record FileContent(String filename, String contentType, byte[] data) {
}
