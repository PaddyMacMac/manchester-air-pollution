package com.example.mtp.airquality;

import java.util.Arrays;
import java.util.Locale;
import java.util.Optional;

/**
 * Lenient lookup of enum constants from the codes used in CSV files and query strings
 * ({@code urban_roadside}, {@code check-cal}, {@code Sw}).
 */
public final class Codes {

    private Codes() {
    }

    public static <E extends Enum<E>> Optional<E> lookup(Class<E> type, String code) {
        if (code == null || code.isBlank()) {
            return Optional.empty();
        }
        var normalised = normalise(code);
        return Arrays.stream(type.getEnumConstants())
                .filter(constant -> constant.name().equals(normalised))
                .findFirst();
    }

    public static String normalise(String code) {
        return code.strip()
                .toUpperCase(Locale.ROOT)
                .replace('-', '_')
                .replace(' ', '_')
                .replace('.', '_');
    }
}
