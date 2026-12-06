package com.example.mtp.importing;

import java.util.List;

/** Why one CSV line was rejected. Line numbers count the header as line 1. */
public record RowError(long lineNumber, List<String> messages) {

    public RowError {
        messages = List.copyOf(messages);
    }
}
