package com.example.mtp.dashboard;

import com.example.mtp.shared.InvalidRequestException;

import java.io.Serial;

/**
 * A dashboard query asked for something impossible, e.g. a start date after the end date.
 * Extends {@link InvalidRequestException}, so the shared exception handler answers it with HTTP 400.
 */
public class InvalidQueryException extends InvalidRequestException {

    @Serial
    private static final long serialVersionUID = 1L;

    public InvalidQueryException(String message) {
        super(message);
    }
}
