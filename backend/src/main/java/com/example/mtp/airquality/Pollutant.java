package com.example.mtp.airquality;

import java.util.Optional;

/**
 * Pollutants measured by the AQMesh pods. {@link #code()} is the key used in the
 * {@code pollutants} table; NOx is reported as NO2-equivalent mass.
 */
public enum Pollutant {
    CO2("CO2", "Carbon dioxide", "ppm"),
    O3("O3", "Ozone", "µg/m³"),
    NO("NO", "Nitric oxide", "µg/m³"),
    NO2("NO2", "Nitrogen dioxide", "µg/m³"),
    NOX("NOx", "Nitrogen oxides (as NO₂)", "µg/m³"),
    CO("CO", "Carbon monoxide", "mg/m³"),
    PM2_5("PM2_5", "Fine particulate matter (PM2.5)", "µg/m³"),
    PM10("PM10", "Particulate matter (PM10)", "µg/m³");

    private final String code;
    private final String label;
    private final String unit;

    Pollutant(String code, String label, String unit) {
        this.code = code;
        this.label = label;
        this.unit = unit;
    }

    public String code() {
        return code;
    }

    public String label() {
        return label;
    }

    public String unit() {
        return unit;
    }

    /** Accepts the storage code or the constant name in any case, e.g. {@code NOx}, {@code nox}, {@code PM2.5}. */
    public static Optional<Pollutant> fromCode(String code) {
        return Codes.lookup(Pollutant.class, code);
    }
}
