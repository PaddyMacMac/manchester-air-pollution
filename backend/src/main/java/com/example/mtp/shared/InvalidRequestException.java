package com.example.mtp.shared;

import java.io.Serial;

/** A request the client can fix: empty upload, wrong file type, malformed URL. Mapped to HTTP 400
 * by {@code shared.web.ApiExceptionHandler}; modules extend it for their own bad-request cases. */
public class InvalidRequestException extends RuntimeException {

    @Serial
    private static final long serialVersionUID = 1L;

    public InvalidRequestException(String message) {
        super(message);
    }
}
