package com.example.mtp.importing.application;

import java.io.Serial;

/** A remote CSV could not be downloaded: blocked address, HTTP error, timeout or too large. */
public class SourceUnavailableException extends RuntimeException {

    @Serial
    private static final long serialVersionUID = 1L;

    public SourceUnavailableException(String message) {
        super(message);
    }

    public SourceUnavailableException(String message, Throwable cause) {
        super(message, cause);
    }
}
