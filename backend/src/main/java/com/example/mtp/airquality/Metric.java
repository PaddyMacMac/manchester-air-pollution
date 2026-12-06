package com.example.mtp.airquality;

import java.util.Optional;

/**
 * Every numeric variable a reading carries. The constant name is the public API code
 * ({@code NO2}, {@code VEHICLE_COUNT}); {@link #storageCode()} is the key of the
 * {@code reading_metric_values} view in PostgreSQL.
 */
public enum Metric {
    CO2(Pollutant.CO2),
    O3(Pollutant.O3),
    NO(Pollutant.NO),
    NO2(Pollutant.NO2),
    NOX(Pollutant.NOX),
    CO(Pollutant.CO),
    PM2_5(Pollutant.PM2_5),
    PM10(Pollutant.PM10),
    TEMPERATURE("Temperature", "°C", MetricCategory.WEATHER),
    HUMIDITY("Relative humidity", "%", MetricCategory.WEATHER),
    PRESSURE("Air pressure", "hPa", MetricCategory.WEATHER),
    WIND_SPEED("Wind speed", "m/s", MetricCategory.WEATHER),
    VEHICLE_COUNT("Vehicles per 15 minutes", "vehicles", MetricCategory.TRAFFIC),
    VEHICLE_SPEED("Average vehicle speed", "km/h", MetricCategory.TRAFFIC),
    BATTERY("Battery voltage", "V", MetricCategory.DEVICE),
    SIGNAL("Signal strength", "dBm", MetricCategory.DEVICE);

    private final String storageCode;
    private final String label;
    private final String unit;
    private final MetricCategory category;

    Metric(Pollutant pollutant) {
        this.storageCode = pollutant.code();
        this.label = pollutant.label();
        this.unit = pollutant.unit();
        this.category = MetricCategory.POLLUTANT;
    }

    Metric(String label, String unit, MetricCategory category) {
        this.storageCode = name();
        this.label = label;
        this.unit = unit;
        this.category = category;
    }

    public String storageCode() {
        return storageCode;
    }

    public String label() {
        return label;
    }

    public String unit() {
        return unit;
    }

    public MetricCategory category() {
        return category;
    }

    /** Accepts the API code or the storage code in any case, e.g. {@code NOX}, {@code NOx}, {@code pm2.5}. */
    public static Optional<Metric> fromCode(String code) {
        return Codes.lookup(Metric.class, code);
    }
}
