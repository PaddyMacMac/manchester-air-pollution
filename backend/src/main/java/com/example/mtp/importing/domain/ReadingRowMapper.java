package com.example.mtp.importing.domain;

import com.example.mtp.airquality.DataQuality;
import com.example.mtp.airquality.DeviceHealth;
import com.example.mtp.airquality.GeoPoint;
import com.example.mtp.airquality.Pollutant;
import com.example.mtp.airquality.PollutantMeasurement;
import com.example.mtp.airquality.Reading;
import com.example.mtp.airquality.Sensor;
import com.example.mtp.airquality.SensorStatus;
import com.example.mtp.airquality.SiteType;
import com.example.mtp.airquality.TrafficCount;
import com.example.mtp.airquality.WeatherObservation;
import com.example.mtp.airquality.WindDirection;

import java.util.ArrayList;
import java.util.List;

/**
 * Turns a raw CSV line into a {@link Reading}, or into the list of reasons it cannot be one.
 * Pure function: no I/O, no shared state.
 *
 * <p>Cleaning rules applied on the way in, matching the cleaned CSV:
 * <ul>
 *   <li>a placeholder literal (see {@link PlaceholderRule}) becomes 0.0 marked {@code ZERO_FILLED};</li>
 *   <li>a {@code <POLLUTANT>_ZERO_FILLED} token in {@code qc_flag} marks that pollutant {@code ZERO_FILLED}.</li>
 * </ul>
 * So the raw export and the cleaned export load to the same rows.
 */
public final class ReadingRowMapper {

    private static final Bounds LATITUDE = Bounds.between("-90", "90");
    private static final Bounds LONGITUDE = Bounds.between("-180", "180");
    private static final Bounds CONCENTRATION = Bounds.between("0", "100000");
    private static final Bounds TEMPERATURE = Bounds.between("-60", "60");
    private static final Bounds HUMIDITY = Bounds.between("0", "100");
    private static final Bounds PRESSURE = Bounds.between("800", "1100");
    private static final Bounds WIND_SPEED = Bounds.between("0", "100");
    private static final Bounds VEHICLE_COUNT = Bounds.atLeast("0");
    private static final Bounds VEHICLE_SPEED = Bounds.between("0", "250");
    private static final Bounds BATTERY = Bounds.between("0", "10");
    private static final Bounds SIGNAL = Bounds.between("-150", "0");

    private final List<PlaceholderRule> placeholderRules;

    public ReadingRowMapper() {
        this(PlaceholderRule.AQMESH_DEFAULTS);
    }

    public ReadingRowMapper(List<PlaceholderRule> placeholderRules) {
        this.placeholderRules = List.copyOf(placeholderRules);
    }

    public RowResult map(RawCsvRow row) {
        var fields = new FieldReader(row);

        var readingId = fields.uuid(CsvColumn.GUID);
        var sensorId = fields.text(CsvColumn.SENSOR_ID, Sensor.MAX_ID_LENGTH);
        var locationName = fields.text(CsvColumn.LOCATION_NAME, Sensor.MAX_LOCATION_LENGTH);
        var siteType = fields.code(CsvColumn.SITE_TYPE, SiteType::fromCode, "a site type such as urban_roadside");
        var timestamp = fields.timestamp(CsvColumn.TIME_STAMP);
        var latitude = fields.decimal(CsvColumn.LAT, LATITUDE);
        var longitude = fields.decimal(CsvColumn.LONG, LONGITUDE);
        var status = fields.code(CsvColumn.STATUS, SensorStatus::fromCode, "OK, CHECK_CAL or FAULT");
        var measurements = readMeasurements(fields);
        var temperature = fields.decimal(CsvColumn.TEMPERATURE_C, TEMPERATURE);
        var humidity = fields.decimal(CsvColumn.HUMIDITY_PCT, HUMIDITY);
        var pressure = fields.decimal(CsvColumn.PRESSURE_HPA, PRESSURE);
        var windSpeed = fields.decimal(CsvColumn.WIND_SPEED_MS, WIND_SPEED);
        var windDirection = fields.code(CsvColumn.WIND_DIR, WindDirection::fromCode, "a compass point such as SW");
        var vehicleCount = fields.wholeNumber(CsvColumn.VEHICLE_COUNT_15MIN, VEHICLE_COUNT);
        var vehicleSpeed = fields.decimal(CsvColumn.AVG_VEHICLE_SPEED_KMH, VEHICLE_SPEED);
        var battery = fields.decimal(CsvColumn.BATTERY_V, BATTERY);
        var signal = fields.wholeNumber(CsvColumn.SIGNAL_DBM, SIGNAL);

        if (fields.hasErrors()) {
            return new RowResult.Rejected(row.lineNumber(), fields.errors());
        }
        try {
            var reading = new Reading(
                    readingId,
                    new Sensor(sensorId, locationName, siteType),
                    timestamp,
                    new GeoPoint(latitude, longitude),
                    status,
                    measurements,
                    new WeatherObservation(temperature, humidity, pressure, windSpeed, windDirection),
                    new TrafficCount(vehicleCount, vehicleSpeed),
                    new DeviceHealth(battery, signal));
            return new RowResult.Accepted(row.lineNumber(), reading);
        } catch (IllegalArgumentException e) {
            return new RowResult.Rejected(row.lineNumber(), List.of(e.getMessage()));
        }
    }

    private List<PollutantMeasurement> readMeasurements(FieldReader fields) {
        var flaggedAsZeroFilled = QcFlags.zeroFilledPollutants(fields.optional(CsvColumn.QC_FLAG).orElse(""));
        var measurements = new ArrayList<PollutantMeasurement>();
        for (var pollutant : Pollutant.values()) {
            var column = CsvColumn.of(pollutant);
            var raw = fields.optional(column).orElse("");
            if (isPlaceholder(pollutant, raw)) {
                measurements.add(PollutantMeasurement.zeroFilled(pollutant));
            } else {
                var value = fields.decimal(column, CONCENTRATION);
                if (value != null) {
                    var quality = flaggedAsZeroFilled.contains(pollutant) ? DataQuality.ZERO_FILLED : DataQuality.MEASURED;
                    measurements.add(new PollutantMeasurement(pollutant, value, quality));
                }
            }
        }
        return measurements;
    }

    private boolean isPlaceholder(Pollutant pollutant, String raw) {
        return placeholderRules.stream().anyMatch(rule -> rule.matches(pollutant, raw));
    }
}
