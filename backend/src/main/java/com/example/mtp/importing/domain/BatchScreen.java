package com.example.mtp.importing.domain;

import com.example.mtp.airquality.Reading;
import com.example.mtp.airquality.Sensor;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Checks accepted rows against each other within one file. The first occurrence wins; later rows
 * are rejected when they repeat a guid, repeat a sensor's timestamp, or describe a sensor
 * differently from its first row.
 */
public final class BatchScreen {

    public List<RowResult> screen(List<RowResult> results) {
        var seen = new Seen();
        var screened = new ArrayList<RowResult>(results.size());
        for (var result : results) {
            screened.add(switch (result) {
                case RowResult.Rejected rejected -> rejected;
                case RowResult.Accepted accepted -> seen.check(accepted);
            });
        }
        return List.copyOf(screened);
    }

    private record SensorSlot(String sensorId, Instant timestamp) {
    }

    private record FirstSighting(Sensor sensor, long lineNumber) {
    }

    /** What earlier accepted rows contained; local to one {@link #screen} call. */
    private static final class Seen {

        private final Map<UUID, Long> lineByReadingId = new HashMap<>();
        private final Map<SensorSlot, Long> lineBySlot = new HashMap<>();
        private final Map<String, FirstSighting> sensors = new HashMap<>();

        RowResult check(RowResult.Accepted accepted) {
            var reading = accepted.reading();
            var errors = conflicts(reading);
            if (!errors.isEmpty()) {
                return new RowResult.Rejected(accepted.lineNumber(), errors);
            }
            remember(reading, accepted.lineNumber());
            return accepted;
        }

        private List<String> conflicts(Reading reading) {
            var errors = new ArrayList<String>();
            var sensor = reading.sensor();
            var sameId = lineByReadingId.get(reading.readingId());
            if (sameId != null) {
                errors.add("guid: " + reading.readingId() + " already appears on line " + sameId);
            }
            var sameSlot = lineBySlot.get(new SensorSlot(sensor.sensorId(), reading.timestamp()));
            if (sameSlot != null) {
                errors.add("time_stamp: sensor " + sensor.sensorId() + " already has a reading at "
                        + reading.timestamp() + " on line " + sameSlot);
            }
            var first = sensors.get(sensor.sensorId());
            if (first != null && !first.sensor().describesSameSiteAs(sensor)) {
                errors.add("sensor_id: " + sensor.sensorId() + " is '" + first.sensor().locationName() + "' ("
                        + first.sensor().siteType().code() + ") on line " + first.lineNumber() + " but '"
                        + sensor.locationName() + "' (" + sensor.siteType().code() + ") here");
            }
            return errors;
        }

        private void remember(Reading reading, long lineNumber) {
            var sensor = reading.sensor();
            lineByReadingId.put(reading.readingId(), lineNumber);
            lineBySlot.put(new SensorSlot(sensor.sensorId(), reading.timestamp()), lineNumber);
            sensors.putIfAbsent(sensor.sensorId(), new FirstSighting(sensor, lineNumber));
        }
    }
}
