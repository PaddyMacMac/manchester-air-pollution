package com.example.mtp.airquality;

/**
 * How a value compares with a {@link HealthGuide}. The dashboard shows the three levels in green,
 * amber and red, always together with an icon and the label.
 */
public enum HealthBand {
    SAFE("Safe"),
    WARNING("Warning"),
    HIGH("High");

    private final String label;

    HealthBand(String label) {
        this.label = label;
    }

    public String label() {
        return label;
    }
}
