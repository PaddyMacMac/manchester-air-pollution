package com.example.mtp.importing.application;

import java.io.Serial;

/** The content could not be read as CSV at all (as opposed to individual bad lines). */
public class InvalidCsvException extends RuntimeException {

    @Serial
    private static final long serialVersionUID = 1L;

    public InvalidCsvException(String message) {
        super(message);
    }

    public InvalidCsvException(String message, Throwable cause) {
        super(message, cause);
    }
}
