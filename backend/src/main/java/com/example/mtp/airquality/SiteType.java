package com.example.mtp.airquality;

import java.util.Locale;
import java.util.Optional;

/** Classification of a monitoring site, following the UK air-quality network conventions. */
public enum SiteType {
    URBAN_CENTRE,
    URBAN_ROADSIDE,
    URBAN_BACKGROUND,
    URBAN_INDUSTRIAL,
    SUBURBAN_ROADSIDE,
    SUBURBAN_BACKGROUND,
    RURAL_BACKGROUND,
    KERBSIDE;

    /** The lower-case code used in CSV files and the database, e.g. {@code urban_roadside}. */
    public String code() {
        return name().toLowerCase(Locale.ROOT);
    }

    public static Optional<SiteType> fromCode(String code) {
        return Codes.lookup(SiteType.class, code);
    }
}
