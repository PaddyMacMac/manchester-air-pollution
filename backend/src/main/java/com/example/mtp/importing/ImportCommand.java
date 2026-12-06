package com.example.mtp.importing;

import java.util.Objects;

/** Request to import one CSV on behalf of a user. */
public record ImportCommand(ImportSource source, String requestedBy) {

    public ImportCommand {
        Objects.requireNonNull(source, "source");
        Objects.requireNonNull(requestedBy, "requestedBy");
    }
}
