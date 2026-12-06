package com.example.mtp.importing.application;

import com.example.mtp.importing.ReadingsImported;

/** Outbound port: tells the rest of the application that new readings were stored. */
@FunctionalInterface
public interface ImportEvents {

    void readingsImported(ReadingsImported event);

    /** For tests and tools that do not need to tell anyone. */
    static ImportEvents none() {
        return _ -> {
        };
    }
}
