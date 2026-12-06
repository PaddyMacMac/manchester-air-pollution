package com.example.mtp.importing.domain;

import com.example.mtp.airquality.Codes;
import com.example.mtp.airquality.Pollutant;

import java.util.Arrays;
import java.util.EnumSet;
import java.util.Set;

/**
 * Reads the optional {@code qc_flag} column written by the cleaning step,
 * e.g. {@code O3_ZERO_FILLED;SENSOR_CHECK_CAL}. Unknown tokens are ignored.
 */
public final class QcFlags {

    private static final String ZERO_FILLED_SUFFIX = "_ZERO_FILLED";

    private QcFlags() {
    }

    /** Pollutants the flag marks as zero-filled; empty for a blank flag. */
    public static Set<Pollutant> zeroFilledPollutants(String qcFlag) {
        if (qcFlag == null || qcFlag.isBlank()) {
            return Set.of();
        }
        var pollutants = EnumSet.noneOf(Pollutant.class);
        Arrays.stream(qcFlag.split("[;,|\\s]+"))
                .map(Codes::normalise)
                .filter(token -> token.endsWith(ZERO_FILLED_SUFFIX))
                .map(token -> token.substring(0, token.length() - ZERO_FILLED_SUFFIX.length()))
                .flatMap(code -> Pollutant.fromCode(code).stream())
                .forEach(pollutants::add);
        return Set.copyOf(pollutants);
    }
}
