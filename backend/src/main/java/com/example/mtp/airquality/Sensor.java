package com.example.mtp.airquality;

import java.util.Objects;

/**
 * A fixed monitoring site: an AQMesh pod measures its air quality and weather, and a VivaCity sensor
 * counts its traffic. The id names the site, so both devices' readings share it.
 */
public record Sensor(String sensorId, String locationName, SiteType siteType) {

    public static final int MAX_ID_LENGTH = 40;
    public static final int MAX_LOCATION_LENGTH = 200;

    public Sensor {
        sensorId = requireText(sensorId, "sensorId", MAX_ID_LENGTH);
        locationName = requireText(locationName, "locationName", MAX_LOCATION_LENGTH);
        Objects.requireNonNull(siteType, "siteType");
    }

    /** True when both records describe the same place in the same way. */
    public boolean describesSameSiteAs(Sensor other) {
        return locationName.equals(other.locationName) && siteType == other.siteType;
    }

    private static String requireText(String value, String name, int maxLength) {
        Objects.requireNonNull(value, name);
        var stripped = value.strip();
        if (stripped.isEmpty()) {
            throw new IllegalArgumentException(name + " must not be blank");
        }
        if (stripped.length() > maxLength) {
            throw new IllegalArgumentException(name + " must be at most " + maxLength + " characters");
        }
        return stripped;
    }
}
